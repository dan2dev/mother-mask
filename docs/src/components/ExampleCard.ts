/**
 * One live demo: a title, the `bind()` call that produced it, the input that
 * call is bound to, and whatever hint or output the page passes as children.
 *
 * The card takes only the input's id. That id is also the snippet's key in
 * src/content/snippets.ts and the id the page's demo script binds, so the code
 * a reader sees and the mask actually running on the field next to it cannot
 * drift apart without the build failing.
 */
import { CodeBlock } from './CodeBlock.ts'
import type { SnippetName } from '../content/snippets.ts'
import { demoInputAttributes } from './demo-input-attributes.ts'

export interface ExampleCardOptions {
  /** Card heading. An array when it needs inline markup, e.g. a `<code>`. */
  title: NodeModLike<'h2'> | readonly NodeModLike<'h2'>[]
  /** The input's id, and the key of the snippet shown above it. */
  inputId: SnippetName
  ariaLabel?: string
  placeholder?: string
  inputmode?: string
  value?: string
  /** Span the full grid, for cards with wide code or two outputs. */
  wide?: boolean
  /** Lead with the live field and let the reader expand its code. */
  collapsibleCode?: boolean
}

export function ExampleCard(options: ExampleCardOptions, ...children: NodeModLike<'div'>[]) {
  const { title, inputId, ariaLabel, placeholder, inputmode, value, wide = false, collapsibleCode = false } = options
  // Each demo is a thing worth linking to on its own — "see the CNPJ
  // example" should be a URL. The input already owns `ex-cpf`, so the card
  // takes the readable half: `examples#cpf`.
  const id = inputId.replace(/^ex-/, '')
  const heading = Array.isArray(title) ? title : [title]
  const field = input({
    ...demoInputAttributes,
    id: inputId,
    'aria-label': ariaLabel,
    'aria-describedby': children.length ? `${inputId}-help` : undefined,
    placeholder,
    inputmode,
    value,
  })
  const feedback = div({ id: `${inputId}-help`, className: 'example-feedback' }, ...children)

  return div(
    { id, className: wide ? 'example example-wide' : 'example', role: 'group', 'aria-labelledby': `${id}-heading` },
    collapsibleCode
      ? h3({ id: `${id}-heading` }, label({ htmlFor: inputId }, ...heading))
      : h2({ id: `${id}-heading` }, label({ htmlFor: inputId }, ...heading)),
    ...(collapsibleCode
      ? [field, feedback, details({ className: 'example-code' }, summary('Show code'), CodeBlock(inputId))]
      : [CodeBlock(inputId), field, feedback]),
  )
}
