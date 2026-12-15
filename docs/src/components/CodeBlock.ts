/**
 * Code samples, highlighted at build time.
 *
 * `generated/snippets/index.ts` (written by scripts/build-snippets.ts) hands
 * over each sample already tokenized — a list of lines, each a list of
 * `[text, class]` pairs — so rendering is a plain walk over arrays. Framework
 * selection replaces only the token contents. Static docs need no runtime
 * highlighter; the playground loads its own on demand for editable examples.
 *
 * The markup is ordinary elements rather than an HTML string, which is what
 * lets `hydrate()` claim the server-rendered code instead of re-creating it,
 * and keeps `textContent` equal to the original source — the copy button just
 * reads the element.
 */
import snippets, { snippetLangs } from '../generated/snippets/index.ts'
import type { SnippetLang, SnippetName, SnippetToken } from '../content/snippets.ts'
import { icon } from './icons.ts'

function tokens(line: readonly SnippetToken[]) {
  return line.map(([text, className]) => (className ? span({ className }, text) : text))
}

// A generic "index.<ext>" covers docs snippets. Pass an explicit `filename`
// to CodeBlock() for a spot that names a real file instead (a framework
// component, a landing-page "main.ts"). This is only the *initial* tab: the
// Frameworks page's own `framework-guide` block relabels it too when another
// framework is picked (see refreshFrameworkCode in src/lib/framework.ts).
const DEFAULT_FILENAME: Record<SnippetLang, string> = {
  html: 'index.html',
  ts: 'index.ts',
  tsx: 'App.tsx',
  vue: 'App.vue',
  svelte: 'App.svelte',
  bash: 'terminal',
}

/** A highlighted code sample with its filename and copy action. */
export function CodeBlock(name: SnippetName, filename?: string) {
  const lines = snippets[name]
  const tab = filename ?? DEFAULT_FILENAME[snippetLangs[name]]

  return div(
    { className: 'code-block', 'data-snippet': name },
    div(
      { className: 'code-chrome' },
      span({ className: 'code-chrome-filename' }, tab),
      CopyButton('Copy code'),
    ),
    // Lines are joined with real newlines rather than wrapped in per-line
    // elements, so `textContent` is the original source and the copy button
    // needs nothing but the element. `tabindex` lets keyboard users scroll
    // lines wider than the block.
    pre({ className: 'shiki', tabindex: '0' }, code(...lines.flatMap((line, i) => (i === 0 ? tokens(line) : ['\n', ...tokens(line)])))),
  )
}

export function CopyButton(label: string) {
  return button({ className: 'copy-btn', type: 'button', 'aria-label': label }, icon('copy-icon'))
}
