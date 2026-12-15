import type { BindDecimalOptions, BindOptions, MaskPattern, MaskTokens } from 'mother-mask'

export interface TokenInput {
  key: string
  match: string
  flags: string
  transform: string
}

export const builderDefaults = {
  kind: 'pattern',
  mask: '(99) 99999-9999',
  segmented: true,
  eager: true,
  decimalPlaces: '2',
  numberPlaces: '',
  grouping: true,
  separator: ',',
  decimalSeparator: '.',
  prefix: '$',
  suffix: '',
  allowNegative: false,
  allowDecimalPush: false,
  dynamic: false,
  startsWith: '1',
  alternateMask: '(999) 999-9999',
  onChange: false,
  autocomplete: 'off',
  autocorrect: 'off',
  autocapitalize: 'off',
  spellcheck: false,
}

export type BuilderValues = typeof builderDefaults & { tokens: TokenInput[] }

interface BuilderPreset {
  id: string
  label: string
  category: string
  sample: string
  formatted: string
  description?: string
  settings: Partial<BuilderValues>
}

/** Starting examples are explicit, so their sample values match their masks. */
export const builderPresets: readonly BuilderPreset[] = [
  { id: 'phone', label: 'Brazilian phone', category: 'Contact & IDs', sample: '11987654321', formatted: '(11) 98765-4321', settings: { kind: 'pattern', mask: '(99) 99999-9999' } },
  { id: 'us-phone', label: 'US phone', category: 'Contact & IDs', sample: '2025550123', formatted: '(202) 555-0123', settings: { kind: 'pattern', mask: '(999) 999-9999' } },
  { id: 'phone-flex', label: 'Phone with two lengths', category: 'Contact & IDs', sample: '11987654321', formatted: '(11) 98765-4321', settings: { kind: 'pattern', mask: '(99) 9999-9999\n(99) 99999-9999' } },
  { id: 'postal', label: 'Brazilian postal code', category: 'Contact & IDs', sample: '12345678', formatted: '12345-678', settings: { kind: 'pattern', mask: '99999-999' } },
  { id: 'zip', label: 'US ZIP code', category: 'Contact & IDs', sample: '90210', formatted: '90210', settings: { kind: 'pattern', mask: '99999' } },
  { id: 'cpf', label: 'CPF', category: 'Contact & IDs', sample: '12345678909', formatted: '123.456.789-09', settings: { kind: 'pattern', mask: '999.999.999-99' } },
  { id: 'cnpj', label: 'CNPJ (alphanumeric)', category: 'Contact & IDs', sample: '12abc34501de35', formatted: '12.ABC.345/01DE-35', description: '12 letters or digits + 2 check digits', settings: { kind: 'pattern', mask: 'AA.AAA.AAA/AAAA-99', tokens: [{ key: 'A', match: '[A-Za-z0-9]', flags: '', transform: 'uppercase' }] } },
  { id: 'card', label: 'Credit card', category: 'Contact & IDs', sample: '4111111111111111', formatted: '4111 1111 1111 1111', settings: { kind: 'pattern', mask: '9999 9999 9999 9999' } },
  { id: 'date', label: 'Date · day first', category: 'Dates & time', sample: '31122026', formatted: '31/12/2026', settings: { kind: 'pattern', mask: '99/99/9999' } },
  { id: 'iso-date', label: 'Date · year first', category: 'Dates & time', sample: '20261231', formatted: '2026-12-31', settings: { kind: 'pattern', mask: '9999-99-99' } },
  { id: 'time', label: 'Time · 24 hour', category: 'Dates & time', sample: '1430', formatted: '14:30', settings: { kind: 'pattern', mask: '99:99' } },
  { id: 'usd', label: 'US dollars', category: 'Numbers & currency', sample: '1234.56', formatted: '$1,234.56', settings: { kind: 'decimal', prefix: '$', separator: ',', decimalSeparator: '.' } },
  { id: 'brl', label: 'Brazilian reais', category: 'Numbers & currency', sample: '1234.56', formatted: 'R$ 1.234,56', settings: { kind: 'decimal', prefix: 'R$ ', separator: '.', decimalSeparator: ',' } },
  { id: 'eur', label: 'Euros', category: 'Numbers & currency', sample: '1234.56', formatted: '1.234,56 €', settings: { kind: 'decimal', prefix: '', suffix: ' €', separator: '.', decimalSeparator: ',' } },
  { id: 'percent', label: 'Percentage', category: 'Numbers & currency', sample: '12.5', formatted: '12.5%', settings: { kind: 'decimal', prefix: '', suffix: '%', decimalPlaces: '1', grouping: false } },
  { id: 'quantity', label: 'Whole numbers', category: 'Numbers & currency', sample: '12345', formatted: '12,345', settings: { kind: 'decimal', prefix: '', decimalPlaces: '0', allowNegative: true } },
  { id: 'editing', label: 'Continuous editing', category: 'Editing behavior', sample: '123456', formatted: '123-456', description: 'Characters shift across groups · segmented: false', settings: { mask: '999-999', segmented: false } },
  { id: 'lazy', label: 'Lazy punctuation', category: 'Editing behavior', sample: '123', formatted: '123', description: 'Wait for the next character · eager: false', settings: { mask: '999-999', eager: false } },
  { id: 'dynamic', label: 'Choose by prefix', category: 'Editing behavior', sample: '223456', formatted: '22/3456', description: 'Starts with 2 → alternative mask · resolveMask', settings: { mask: '999-999', dynamic: true, startsWith: '2', alternateMask: '99/9999' } },
  { id: 'unlimited', label: 'Unlimited precision', category: 'Number options', sample: '1234.56789', formatted: '1234.56789', description: 'No fixed precision or grouping', settings: { kind: 'decimal', prefix: '', decimalPlaces: '', grouping: false } },
  { id: 'padded', label: 'Padded integer digits', category: 'Number options', sample: '42', formatted: '00042', description: 'Five digits, padded with zeros · numberPlaces', settings: { kind: 'decimal', prefix: '', numberPlaces: '5', decimalPlaces: '0', grouping: false } },
  { id: 'negative', label: 'Negative amounts', category: 'Number options', sample: '-1234.56', formatted: '-$1,234.56', description: 'Accept a minus sign · allowNegative', settings: { kind: 'decimal', allowNegative: true } },
  { id: 'calculator', label: 'Calculator-style entry', category: 'Number options', sample: '12.34', formatted: '$12.34', description: 'Type another digit to shift left · allowDecimalPush', settings: { kind: 'decimal', allowDecimalPush: true } },
  { id: 'hex', label: 'Uppercase hexadecimal', category: 'Custom characters', sample: 'ab12', formatted: 'AB-12', description: 'Custom H token · regex · ignore case · uppercase', settings: { mask: 'HH-HH', tokens: [{ key: 'H', match: '[a-f0-9]', flags: 'i', transform: 'uppercase' }] } },
  { id: 'lowercase', label: 'Lowercase letters', category: 'Custom characters', sample: 'ABCD', formatted: 'ab-cd', description: 'Letters-only token · lowercase transform', settings: { mask: 'LL-LL', tokens: [{ key: 'L', match: '[A-Za-z]', flags: '', transform: 'lowercase' }] } },
  { id: 'unicode', label: 'Unicode letters', category: 'Custom characters', sample: 'Été', formatted: 'Été', description: 'Unicode matching · u modifier · no transform', settings: { mask: 'UUU', tokens: [{ key: 'U', match: String.raw`\p{L}`, flags: 'u', transform: 'none' }] } },
  { id: 'regex-flags', label: 'Custom regex modifiers', category: 'Custom characters', sample: 'Ab12', formatted: 'Ab-12', description: 'Custom expression with the s modifier (dotAll)', settings: { mask: 'XX-XX', tokens: [{ key: 'X', match: '.', flags: 's', transform: 'none' }] } },
  { id: 'alphanumeric', label: 'Letters and digits', category: 'Custom characters', sample: 'AB12', formatted: 'AB-12', description: 'Alphanumeric custom token', settings: { mask: 'XX-XX', tokens: [{ key: 'X', match: '[A-Za-z0-9]', flags: '', transform: 'none' }] } },
  { id: 'browser', label: 'Browser writing aids', category: 'Browser & callbacks', sample: 'Alice', formatted: 'Alice', description: 'Name autocomplete · autocorrect · word capitalization · spellcheck', settings: { mask: 'ZZZZZZZZZZZZZZZZZZZZ', eager: false, autocomplete: 'given-name', autocorrect: 'on', autocapitalize: 'words', spellcheck: true } },
  { id: 'pattern-callback', label: 'Read a formatted value', category: 'Browser & callbacks', sample: '2025550123', formatted: '(202) 555-0123', description: 'Phone autocomplete · value-change callback', settings: { mask: '(999) 999-9999', autocomplete: 'tel', onChange: true } },
  { id: 'decimal-callback', label: 'Read a numeric value', category: 'Browser & callbacks', sample: '12.5', formatted: '12.50 kg', description: 'Formatted and numeric values in the callback', settings: { kind: 'decimal', prefix: '', suffix: ' kg', onChange: true } },
]

/** The step below the minimum restores the optional, unlimited setting. */
export function stepBuilderNumber(value: string, direction: number, minimum: number) {
  const current = Number(value)
  if (!value.trim() || !Number.isInteger(current)) return direction > 0 ? String(minimum) : ''
  const next = Math.min(100, current + direction)
  return next < minimum ? '' : String(next)
}

export class BuilderError extends Error {
  constructor(public field: string, message: string) {
    super(message)
  }
}

function patterns(value: string, field: string): MaskPattern {
  const lines = value.split(/\r?\n/).filter((line) => line.length > 0)
  if (!lines.length) throw new BuilderError(field, 'Enter at least one mask pattern.')
  return lines.length === 1 ? lines[0]! : lines
}

function width(value: string, field: string, minimum: number): number | undefined {
  if (!value.trim()) return undefined
  const n = Number(value)
  if (!Number.isInteger(n) || n < minimum || n > 100) {
    throw new BuilderError(field, `Enter a whole number from ${minimum} to 100, or leave it blank.`)
  }
  return n
}

const quote = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e')
const objectSource = (entries: string[]) => `{${entries.length ? '\n' + entries.join('\n') + '\n' : ''}}`

function customTokens(rows: TokenInput[]) {
  const tokens: MaskTokens = Object.create(null)
  const source: string[] = []
  for (const [index, row] of rows.entries()) {
    if (!row.key) continue
    if ([...row.key].length !== 1 || row.key === '\\') {
      throw new BuilderError(`tokens.${index}.key`, 'Each token must be one character. Backslash is reserved for escaping.')
    }
    if (Object.hasOwn(tokens, row.key)) throw new BuilderError(`tokens.${index}.key`, `Token ${quote(row.key)} is defined twice.`)
    if (!row.match) throw new BuilderError(`tokens.${index}.match`, `Enter a regular expression for token ${quote(row.key)}.`)
    try {
      new RegExp('', row.flags)
    } catch {
      throw new BuilderError(`tokens.${index}.flags`, 'Use valid regex modifiers once each. Unicode mode (u) cannot be combined with v.')
    }
    let match: RegExp
    try {
      match = new RegExp(row.match, row.flags)
    } catch {
      throw new BuilderError(`tokens.${index}.match`, `Check the regular expression for ${quote(row.key)}. For example, [A-Fa-f0-9] accepts hexadecimal characters.`)
    }
    if (!['none', 'uppercase', 'lowercase'].includes(row.transform)) {
      throw new BuilderError(`tokens.${index}.transform`, 'Choose no transform, uppercase, or lowercase.')
    }
    const transform = row.transform === 'uppercase' ? (char: string) => char.toUpperCase()
      : row.transform === 'lowercase' ? (char: string) => char.toLowerCase() : undefined
    tokens[row.key] = { match, ...(transform ? { transform } : {}) }
    source.push(`    ${quote(row.key)}: {\n      match: new RegExp(${quote(row.match)}, ${quote(row.flags)}),${transform ? `\n      transform: (char) => char.to${row.transform === 'uppercase' ? 'Upper' : 'Lower'}Case(),` : ''}\n    },`)
  }
  return { tokens, source }
}

/** Both the live binding and the generated script come from these options. */
export function compileBuilder(values: BuilderValues) {
  const attributes: BindOptions = {}
  if (values.autocomplete !== 'off') attributes.autocomplete = values.autocomplete as HTMLInputElement['autocomplete']
  if (values.autocorrect !== 'off') attributes.autocorrect = 'on'
  if (values.autocapitalize !== 'off') attributes.autocapitalize = values.autocapitalize as BindOptions['autocapitalize']
  if (values.spellcheck) attributes.spellcheck = true

  const entries = (options: object) => Object.entries(options).map(([key, value]) => `  ${key}: ${quote(value)},`)
  const html = `<label for="masked-input">Your value</label>\n<input id="masked-input" type="text" inputmode="${values.kind === 'decimal' ? 'decimal' : 'text'}" />`
  const script = (kind: 'pattern' | 'decimal', source: string[], mask?: MaskPattern) => {
    const decimal = kind === 'decimal'
    const binding = decimal ? 'bindDecimal' : 'bind'
    const type = decimal ? 'BindDecimalOptions' : 'BindOptions'
    if (values.onChange) source = [...source, decimal
      ? '  onChange: (value, numericValue) => {\n    console.log(value, numericValue)\n  },'
      : '  onChange: (value) => {\n    console.log(value)\n  },']
    return `import { ${binding}, type ${type} } from 'mother-mask'\n\nconst input = document.querySelector<HTMLInputElement>('#masked-input')!\n\n${decimal ? '' : `const mask = ${quote(mask)}\n\n`}const options: ${type} = ${objectSource(source)}\n\nconst dispose = ${binding}(input, ${decimal ? '' : 'mask, '}options)\n\n// Call dispose() before removing the input or binding a different mask.\n`
  }

  if (values.kind === 'decimal') {
    const decimalPlaces = width(values.decimalPlaces, 'decimalPlaces', 0)
    const numberPlaces = width(values.numberPlaces, 'numberPlaces', 1)
    if (!values.decimalSeparator) throw new BuilderError('decimalSeparator', 'Enter a decimal separator.')
    if (values.grouping && values.separator === values.decimalSeparator) {
      throw new BuilderError('separator', 'Use different thousands and decimal separators, or turn off grouping.')
    }
    if (values.allowDecimalPush && (decimalPlaces == null || decimalPlaces === 0)) {
      throw new BuilderError('decimalPlaces', 'Decimal push needs at least one fixed decimal place.')
    }
    const options: BindDecimalOptions = {
      ...attributes,
      ...(decimalPlaces == null ? {} : { decimalPlaces }),
      ...(numberPlaces == null ? {} : { numberPlaces }),
      ...(!values.grouping ? { segmented: false } : {}),
      ...(values.separator !== ',' ? { separator: values.separator } : {}),
      ...(values.decimalSeparator !== '.' ? { decimalSeparator: values.decimalSeparator } : {}),
      ...(values.prefix ? { prefix: values.prefix } : {}),
      ...(values.suffix ? { suffix: values.suffix } : {}),
      ...(values.allowNegative ? { allowNegative: true } : {}),
      ...(values.allowDecimalPush ? { allowDecimalPush: true } : {}),
    }
    return { kind: 'decimal' as const, options, html, optionsSource: objectSource(entries(options)), script: script('decimal', entries(options)) }
  }

  const mask = patterns(values.mask, 'mask')
  const options: BindOptions = { ...attributes, ...(!values.segmented ? { segmented: false } : {}), ...(!values.eager ? { eager: false } : {}) }
  const source = entries(options)
  const custom = customTokens(values.tokens)
  if (custom.source.length) {
    options.tokens = custom.tokens
    source.push(`  tokens: {\n${custom.source.join('\n')}\n  },`)
  }
  if (values.dynamic) {
    if (!values.startsWith) throw new BuilderError('startsWith', 'Enter the prefix that selects the alternative mask.')
    const alternate = patterns(values.alternateMask, 'alternateMask')
    options.resolveMask = (value) => value.startsWith(values.startsWith) ? alternate : mask
    source.push(`  resolveMask: (value) => value.startsWith(${quote(values.startsWith)})\n    ? ${quote(alternate)}\n    : mask,`)
  }
  return { kind: 'pattern' as const, mask, options, html, optionsSource: objectSource(source), script: script('pattern', source, mask) }
}

export type BuiltMask = ReturnType<typeof compileBuilder>
