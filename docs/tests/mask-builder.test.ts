import { expect, test } from 'bun:test'
import { process, processDecimal, formatDecimalValue } from 'mother-mask'
import { builderDefaults, builderPresets, BuilderError, compileBuilder, stepBuilderNumber, type BuilderValues } from '../src/lib/mask-builder.ts'

const build = (changes: Partial<BuilderValues> = {}) => compileBuilder({ ...builderDefaults, tokens: [], ...changes })

test('pattern alternatives and editing options drive the actual formatter', () => {
  const result = build({ mask: '999-99\n999-999', eager: false, segmented: false })
  if (result.kind !== 'pattern') throw new Error('Expected a pattern')
  expect(result.mask).toEqual(['999-99', '999-999'])
  expect(process('123456', result.mask, result.options)).toBe('123-456')
  expect(result.options).toMatchObject({ eager: false, segmented: false })
  expect(result.script).toContain('segmented: false')
})

test('custom token regex and transform agree with generated code', () => {
  const result = build({ mask: 'HH-HH', tokens: [{ key: 'H', match: '[a-f0-9]', flags: 'i', transform: 'uppercase' }] })
  if (result.kind !== 'pattern') throw new Error('Expected a pattern')
  expect(process('ab12', result.mask, result.options)).toBe('AB-12')
  expect(result.script).toContain('new RegExp("[a-f0-9]", "i")')
  expect(result.script).toContain('char.toUpperCase()')
})

test('dynamic masks use the configured prefix and preserve the fallback', () => {
  const result = build({ mask: '999-999', dynamic: true, startsWith: '1', alternateMask: '99/9999' })
  if (result.kind !== 'pattern') throw new Error('Expected a pattern')
  expect(process('123456', result.mask, result.options)).toBe('12/3456')
  expect(process('223456', result.mask, result.options)).toBe('223-456')
  expect(result.script).toContain('value.startsWith("1")')
})

test('decimal options format localized currency and appear in the script', () => {
  const result = build({ kind: 'decimal', separator: '.', decimalSeparator: ',', prefix: '€ ', suffix: ' EUR', allowNegative: true, allowDecimalPush: true, numberPlaces: '5' })
  if (result.kind !== 'decimal') throw new Error('Expected a decimal')
  expect(processDecimal('-1234,5', result.options)).toBe('-€ 01.234,50 EUR')
  expect(result.options).toMatchObject({ numberPlaces: 5, decimalPlaces: 2, allowDecimalPush: true, allowNegative: true })
  expect(result.script).toContain('numberPlaces: 5')
  expect(result.script).toContain('decimalSeparator: ","')
})

test('blank precision remains unlimited and grouping can be disabled', () => {
  const result = build({ kind: 'decimal', decimalPlaces: '', numberPlaces: '', grouping: false, prefix: '' })
  expect(result.options).not.toHaveProperty('decimalPlaces')
  expect(result.options).not.toHaveProperty('numberPlaces')
  expect(result.options.segmented).toBe(false)
  expect(processDecimal('1234.5678', result.options)).toBe('1234.5678')
})

test('input attributes and callback signatures are included for both mask types', () => {
  for (const kind of ['pattern', 'decimal']) {
    const result = build({ kind, autocomplete: 'tel', autocorrect: 'on', autocapitalize: 'characters', spellcheck: true, onChange: true })
    expect(result.options).toMatchObject({ autocomplete: 'tel', autocorrect: 'on', autocapitalize: 'characters', spellcheck: true })
    expect(result.script).toContain(kind === 'pattern' ? 'onChange: (value)' : 'onChange: (value, numericValue)')
    expect(() => new Bun.Transpiler({ loader: 'ts' }).transformSync(result.script)).not.toThrow()
  }
})

test('invalid configurations provide actionable errors instead of broken scripts', () => {
  expect(() => build({ mask: '' })).toThrow('Enter at least one mask pattern')
  for (const value of ['-1', '2.5', '101', 'abc']) {
    expect(() => build({ kind: 'decimal', decimalPlaces: value })).toThrow('whole number')
  }
  expect(() => build({ kind: 'decimal', separator: '.', decimalSeparator: '.' })).toThrow('different thousands and decimal')
  expect(() => build({ kind: 'decimal', decimalPlaces: '', allowDecimalPush: true })).toThrow('fixed decimal place')
  expect(() => build({ tokens: [{ key: 'H', match: '[', flags: '', transform: 'none' }] })).toThrow('regular expression')
  expect(() => build({ tokens: [{ key: 'HH', match: '.', flags: '', transform: 'none' }] })).toThrow('one character')
})

test('quotes, backslashes, and multiline patterns remain valid generated source', () => {
  const result = build({ mask: String.raw`\A-999`, dynamic: true, startsWith: "'", alternateMask: '99/99\n999/99', onChange: true })
  expect(() => new Bun.Transpiler({ loader: 'ts' }).transformSync(result.script)).not.toThrow()
  expect(result.html).toContain('id="masked-input"')
})


test('every starting example produces the value described by its label', () => {
  builderPresets.forEach((preset) => {
    const result = build(preset.settings)
    const formatted = result.kind === 'pattern'
      ? process(preset.sample, result.mask, result.options)
      : formatDecimalValue(Number(preset.sample), result.options)
    expect(formatted).toBe(preset.formatted)
    expect(() => new Bun.Transpiler({ loader: 'ts' }).transformSync(result.script)).not.toThrow()
  })
})

test('CNPJ preset accepts letters and legacy numbers with numeric check digits', () => {
  const preset = builderPresets.find(({ id }) => id === 'cnpj')!
  const result = build(preset.settings)
  if (result.kind !== 'pattern') throw new Error('Expected a pattern')
  expect(process('12abc34501de35', result.mask, result.options)).toBe('12.ABC.345/01DE-35')
  expect(process('12345678000195', result.mask, result.options)).toBe('12.345.678/0001-95')
  expect(process('12abc34501deXY35', result.mask, result.options)).toBe('12.ABC.345/01DE-35')
  expect(result.script).toContain('AA.AAA.AAA/AAAA-99')
})

test('numeric steppers preserve unlimited values and respect bounds', () => {
  expect(stepBuilderNumber('', 1, 0)).toBe('0')
  expect(stepBuilderNumber('', 1, 1)).toBe('1')
  expect(stepBuilderNumber('0', -1, 0)).toBe('')
  expect(stepBuilderNumber('1', -1, 1)).toBe('')
  expect(stepBuilderNumber('2', 1, 0)).toBe('3')
  expect(stepBuilderNumber('2', -1, 0)).toBe('1')
  expect(stepBuilderNumber('100', 1, 0)).toBe('100')
  expect(stepBuilderNumber('', -1, 0)).toBe('')
  expect(stepBuilderNumber('invalid', 1, 0)).toBe('0')
})

test('regex modifier errors identify the modifier field rather than the expression', () => {
  for (const flags of ['x', 'ii', 'uv']) {
    try {
      build({ tokens: [{ key: 'H', match: '[A-F]', flags, transform: 'none' }] })
      throw new Error('Expected invalid modifiers to fail')
    } catch (error) {
      expect(error).toBeInstanceOf(BuilderError)
      expect((error as BuilderError).field).toBe('tokens.0.flags')
    }
  }
})
