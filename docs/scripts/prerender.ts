/**
 * Prerenders every route to static HTML in `dist/` for GitHub Pages, which
 * serves `quick-start.html` at `/quick-start` and `404.html` for unknown paths.
 * Each file is exactly what the dev-mode SSR middleware renders for that URL
 * (src/app-handler.ts), so `src/main.ts` hydrates onto the same markup.
 * Run after `vite build` so `dist/.vite/manifest.json` exists.
 */
import { readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { appFetch, buildProdTransform, type ViteManifest } from '../src/app-handler.ts'
import { NOT_FOUND } from '../src/router/not-found.ts'
import { ROUTES } from '../src/router/routes.ts'
import { SITE_URL } from '../src/site.ts'
import { href } from '../src/router/url.ts'

const OUT_DIR = resolve(import.meta.dirname, '../dist')
const manifestPath = resolve(OUT_DIR, '.vite/manifest.json')

const transform = buildProdTransform(JSON.parse(await readFile(manifestPath, 'utf8')) as ViteManifest)

for (const route of [...ROUTES, NOT_FOUND]) {
  const response = await appFetch(new Request(new URL(href(route.path), SITE_URL)), transform)
  if (response.status !== (route === NOT_FOUND ? 404 : 200)) throw new Error(`/${route.path} rendered with status ${response.status}`)
  const file = `${route.path || 'index'}.html`
  await writeFile(resolve(OUT_DIR, file), await response.text(), 'utf8')
  console.log(`  ${file}`)
}

await rm(resolve(OUT_DIR, '.vite'), { recursive: true })
