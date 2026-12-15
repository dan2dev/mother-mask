import type { Framework } from '../content/frameworks.ts'
import type { BuiltMask } from './mask-builder.ts'
import { integrationSample } from './integration-sample.ts'

/** Reuse the docs' adapter templates with declarations outside template attributes. */
export function builderCode(built: BuiltMask, framework: Framework, logChanges: boolean) {
  if (framework === 'vanilla') return { code: built.script, lang: 'ts' as const, filename: 'main.ts' }
  const typed = !['lit', 'stencil', 'web-components', 'alpine', 'knockout', 'riot', 'ember'].includes(framework)
  const type = built.kind === 'pattern' ? 'BindOptions' : 'BindDecimalOptions'
  const mask = built.kind === 'pattern' ? JSON.stringify(built.mask).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e') : undefined
  const declarations = `${typed ? `import type { ${type} } from 'mother-mask'\n\n` : ''}${mask ? `const mask = ${mask}\n\n` : ''}const options${typed ? `: ${type}` : ''} = ${built.optionsSource}\n\n`
  const sample = integrationSample(framework, [{ mask: mask ? 'mask' : undefined, options: 'options', hoisted: true, logChanges }], declarations)
  const filename = framework === 'ember' ? 'example.gjs' : sample.lang === 'html' ? 'index.html' : `Example.${sample.lang}`
  return { ...sample, filename }
}
