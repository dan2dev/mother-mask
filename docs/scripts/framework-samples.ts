/** Build-time only: keep the exact demo masks/options and adapt the surrounding API. */
import { snippets, type RawSnippet, type SnippetName } from '../src/content/snippets.ts'
import { integrationSample as renderIntegration, type SampleField } from '../src/lib/integration-sample.ts'
import type { Adapter } from '../src/content/frameworks.ts'

/** Read the deliberately small bind(input, literal, options) format used by demo snippets.
 * No code is evaluated. Fail the build if a new demo uses an unrecognized shape. */
export function demoField(name: SnippetName): SampleField {
  if (name === 'ex-raw') return { mask: "'999.999.999-99'", options: '{}', raw: true }
  if (name === 'ex-decimal-callback') return { options: "{ suffix: ' kg' }" }
  const source = snippets[name].code
  const decimal = /^bindDecimal\(input(?:, ([\s\S]*))?\)$/.exec(source)
  if (decimal) return { options: decimal[1] ?? '{}' }
  const mask = /^bind\(input, ('(?:\\.|[^'\\])*'|\[.*?\])(?:, ([\s\S]*))?\)$/.exec(source)
  if (!mask) throw new Error(`Framework sample needs an explicit mapping: ${name}`)
  return { mask: mask[1]!, options: mask[2] ?? '{}' }
}

function integrationSample(adapter: Adapter, fields: readonly SampleField[]) {
  const typed = !['lit', 'stencil', 'web-components', 'alpine', 'knockout', 'riot', 'ember'].includes(adapter)
  const preamble = fields.some((field) => /uppercaseLetter|uppercaseAlphanumeric/.test(field.options))
    ? (typed ? snippets['examples-tokens'].code : snippets['examples-tokens'].code.replaceAll(': string', '')) + '\n\n'
    : ''
  return renderIntegration(adapter, fields, preamble)
}

/** Only integrations vary; pattern notation, core type definitions and install commands are shared. */
export function frameworkSamples(adapter: Adapter): Partial<Record<SnippetName, RawSnippet>> {
  const result: Partial<Record<SnippetName, RawSnippet>> = {}
  for (const name of Object.keys(snippets) as SnippetName[]) {
    if (name.startsWith('ex-')) result[name] = integrationSample(adapter, [demoField(name)])
  }
  result['framework-guide'] = snippets[`framework-${adapter}`]
  result['quick-start-ts'] = integrationSample(adapter, [{ mask: "'(99) 99999-9999'", options: "{ autocomplete: 'tel' }", initial: "'(11) 98765-4321'" }])
  for (const name of ['patterns-quantifier-bind', 'patterns-quantifier-standin', 'patterns-escapes'] as const) {
    const fields = snippets[name].code.split('\n').filter((line) => line.startsWith('bind(')).map((line) => {
      const match = /^bind\(\w+, ('(?:\\.|[^'\\])*')\)/.exec(line)
      if (!match) throw new Error(`Unrecognized pattern example: ${line}`)
      return { mask: match[1]!, options: '{}' }
    })
    result[name] = integrationSample(adapter, fields)
  }
  result['decimals-helpers'] = integrationSample(adapter, [{ options: "{ decimalPlaces: 2, separator: '.', decimalSeparator: ',', suffix: ' €' }", initial: "'1.234,50 €'" }])
  const helpers = `import { formatDecimalValue, unmaskDecimal } from 'mother-mask'
const euro = { decimalPlaces: 2, separator: '.', decimalSeparator: ',', suffix: ' €' }
formatDecimalValue(1234.5, euro) // '1.234,50 €'
unmaskDecimal('1.234,50 €', euro) // 1234.5
`
  const sample = result['decimals-helpers']!
  if (sample.code.includes('<script')) {
    sample.code = sample.code.replace(/(<script[^>]*>\n)/, `$1${helpers}\n`)
  } else {
    // Preserve React's directive at the very start of the module.
    sample.code = sample.code.startsWith("'use client'")
      ? sample.code.replace("'use client'\n", "'use client'\n" + helpers + '\n')
      : helpers + '\n' + sample.code
  }
  result['cdn-umd'] = integrationSample(adapter, [{ mask: "'999.999.999-99'", options: '{}' }])
  return result
}
