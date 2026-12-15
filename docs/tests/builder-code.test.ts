import { expect, test } from 'bun:test'
import { FRAMEWORKS } from '../src/content/frameworks.ts'
import { builderDefaults, builderPresets, compileBuilder } from '../src/lib/mask-builder.ts'
import { builderCode } from '../src/lib/builder-code.ts'
import { highlightBuilderCode } from '../src/lib/builder-highlight.ts'

const ts = new Bun.Transpiler({ loader: 'ts' })
const tsx = new Bun.Transpiler({ loader: 'tsx' })

for (const framework of FRAMEWORKS) {
  test(`${framework.label} generates every preset with its configured options`, () => {
    for (const preset of builderPresets) {
      const values = { ...builderDefaults, tokens: [], ...preset.settings }
      const built = compileBuilder(values)
      const sample = builderCode(built, framework.id, values.onChange)
      expect(sample.code).toContain(framework.id === 'vanilla' ? "from 'mother-mask'" : `mother-mask/${framework.id}`)
      if (framework.id !== 'vanilla') expect(sample.code.replace(/^ +/gm, '')).toContain(built.optionsSource.replace(/^ +/gm, ''))
      if (built.kind === 'pattern') expect(sample.code).toContain(JSON.stringify(built.mask))
      expect(sample.code.includes('console.log')).toBe(values.onChange)
      const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(sample.code)?.[1]
      if (script) expect(() => ts.transformSync(script)).not.toThrow()
      else if (framework.id !== 'ember') expect(() => (sample.lang === 'tsx' ? tsx : ts).transformSync(sample.code)).not.toThrow()
    }
  })
}

test('every customization has a starting example with a non-default setting', () => {
  for (const [key, initial] of Object.entries(builderDefaults)) {
    expect(builderPresets.filter(({ settings }) => key in settings && settings[key as keyof typeof builderDefaults] !== initial).map((preset) => preset.id), key).not.toEqual([])
  }
  for (const transform of ['none', 'uppercase', 'lowercase']) {
    expect(builderPresets.some(({ settings }) => settings.tokens?.some((token) => token.transform === transform))).toBe(true)
  }
  for (const flag of ['i', 'u', 's']) {
    expect(builderPresets.some(({ settings }) => settings.tokens?.some((token) => token.flags.includes(flag)))).toBe(true)
  }
})

test('framework templates keep custom expressions outside HTML attributes', () => {
  const built = compileBuilder({ ...builderDefaults, mask: String.raw`\A-999`, dynamic: true, startsWith: '"</script>', alternateMask: '99/99', tokens: [{ key: 'H', match: '[a-f]', flags: 'i', transform: 'uppercase' }] })
  for (const framework of FRAMEWORKS) {
    const sample = builderCode(built, framework.id, false)
    expect(sample.code).toContain('\\u003c/script\\u003e')
    expect(sample.code).toContain('new RegExp(')
    expect(sample.code).toContain('resolveMask:')
    if (framework.id === 'angular') {
      expect(sample.code).toContain('[motherMaskOptions]="options"')
      expect(sample.code).toContain('options = options')
    }
    if (framework.id === 'alpine' || framework.id === 'knockout') expect(sample.code).toContain('options: options')
    if (framework.id === 'nuclo') expect(sample.code).toContain('...options')
  }
})

test('syntax highlighting preserves copyable source in every generated language', async () => {
  const built = compileBuilder({ ...builderDefaults, tokens: [] })
  for (const framework of ['vanilla', 'react', 'vue', 'svelte', 'lit'] as const) {
    const sample = builderCode(built, framework, false)
    const highlighted = await highlightBuilderCode(sample.code, sample.lang)
    expect(highlighted.map((line) => line.map(([text]) => text).join('')).join('\n')).toBe(sample.code)
    expect(highlighted.flat().some(([, name]) => name === 'tk-key')).toBe(true)
    expect(highlighted.flat().some(([, name]) => name === 'tk-str')).toBe(true)
  }
  const source = '<input value="<script>alert(1)</script>" />'
  const tokens = await highlightBuilderCode(source, 'html')
  expect(tokens.flat().map(([text]) => text).join('')).toBe(source)
})
