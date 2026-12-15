import { createHighlighterCore, type ThemeRegistrationRaw } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { codeTheme, TOKEN_CLASS } from '../styles/code-theme.ts'
import type { HighlightedSnippet } from '../content/snippets.ts'

const languages = {
  ts: () => import('shiki/langs/typescript.mjs'),
  tsx: () => import('shiki/langs/tsx.mjs'),
  html: () => import('shiki/langs/html.mjs'),
  vue: () => import('shiki/langs/vue.mjs'),
  svelte: () => import('shiki/langs/svelte.mjs'),
}

const highlighter = createHighlighterCore({
  themes: [codeTheme as unknown as ThemeRegistrationRaw],
  langs: [],
  engine: createJavaScriptRegexEngine(),
})
const loading = new Map<string, Promise<void>>()

/** Token text stays plain text; no generated HTML is inserted into the page. */
export async function highlightBuilderCode(source: string, lang: keyof typeof languages): Promise<HighlightedSnippet> {
  const instance = await highlighter
  if (!loading.has(lang)) loading.set(lang, instance.loadLanguage(languages[lang]()))
  await loading.get(lang)
  return instance.codeToTokens(source, { lang, theme: codeTheme.name }).tokens.map((line) => line.map((token) => [
    token.content,
    TOKEN_CLASS[token.color?.toLowerCase() as keyof typeof TOKEN_CLASS] ?? '',
  ]))
}
