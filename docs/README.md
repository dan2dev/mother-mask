# Documentation website

The [mother-mask documentation and live examples](https://mother-mask.js.org/)
are built with [Nuclo](https://nuclo.dev) and Vite, prerendered at build time
to one static HTML file per page, and hosted on GitHub Pages. The browser
`hydrate()`s onto that markup once, and from there it behaves as a
single-page app.

## How a page gets to the browser

1. `vite build` bundles the client — entry is `src/main.ts`, not an
   `index.html` (there isn't one) — into `dist/`, and writes
   `dist/.vite/manifest.json` mapping that entry to its real hashed output
   files.
2. A request (or, at build time, a URL from `scripts/prerender.ts`) arrives at `src/app-handler.ts`'s `appFetch()`: resolve the URL
   to a route (`src/router/url.ts`, `src/router/routes.ts`) for its status and
   canonical redirect, then render it (`src/entry-server.ts`):
   [nuclo-router](https://github.com/dan2dev/nuclo/tree/main/packages/nuclo-router)'s
   `router.start(url)` resolves the page, and `renderToString(App)` runs inside
   that request's `route.run()`. The result goes into an HTML template string,
   using the manifest to inject the real `<script>`/`<link>` tags.
3. Two callers invoke that same `appFetch()`, unchanged: Vite's dev server
   (`vite/plugin-ssr-dev.ts`, so `bun run dev` server-renders too), and
   `scripts/prerender.ts`, which renders every route into `dist/<path>.html`
   plus `dist/404.html`. GitHub Pages serves `quick-start.html` at
   `/quick-start` and `404.html` (with a 404 status) for unknown paths.
4. In the browser, `src/main.ts` calls `router.start()` and then Nuclo's
   `hydrate(App, …)`, which adopts the server-rendered nodes instead of
   replacing them. Nothing re-renders on load.
5. From then on nuclo-router handles navigation: `router.outlet()` swaps the
   page inside `<main>`, the `onNavigate` hook in `src/router/router.ts`
   updates the `<head>`, scroll and focus, and the router leaves the browser
   alone for anything that is not a plain left click on a link this site
   owns.

`bun run build` runs `bun run generate` (see Writing content and SEO below —
the git-derived page dates, the bundle-size stats, and the Shiki-highlighted
snippets, each written to a real file under `src/generated/` rather than
computed per-request), typechecks, then `vite build`, then prerenders every
page, then writes `dist/sitemap.xml`.

## Layout

| Path | What lives there |
| --- | --- |
| `src/router/routes.ts` | The one list of pages — URL, nav label and group, title, description, sitemap weight |
| `src/router/router.ts` | The nuclo-router instance built from `routes.ts`, `activeRoute()`, and the `onNavigate` hook: head, scroll, focus |
| `src/router/head.ts` | Per-route `<head>`, serialized by the server and applied by the router |
| `src/router/url.ts` | Base path and the pathname → route mapping the server uses for status codes and canonical redirects |
| `src/app.ts` | `App`, the shell (header, sidebar, `<main>` with `router.outlet()`, "On this page", footer), used by both renderers |
| `src/app-handler.ts` | The shared render handler (dev server and prerender) — resolves a URL to a route, renders it, fills in the HTML template |
| `src/entry-server.ts` | `renderPage()`: a request URL in, `{ head, html, bodyClass }` out |
| `src/pages/*.ts` | One module per page: `view()` for markup, its root's `onMount` for live demos |
| `src/content/snippets.ts` | Every code sample on the site |
| `src/generated/` | Build output committed to the repo and refreshed by `bun run build`: page dates, package/bundle-size stats, highlighted snippets — see `scripts/` |
| `src/components/`, `src/demos/`, `src/lib/` | Shared pieces, demo bindings, theme + copy behaviour |
| `scripts/` | Build-time-only generators: page dates, package meta, highlighted snippets, prerendered pages, sitemap |
| `vite/` | Vite plugins: the dev-mode SSR middleware (`plugin-ssr-dev.ts`) |
| `src/styles/global.css` | All styling |

## Run locally

Build the library first — the docs import its compiled package through
`file:../packages/mother-mask`, and the homepage measures its gzipped size:

```bash
cd packages/mother-mask && bun install --no-save && bun run build
```

Then, from `docs/`:

```bash
bun install --no-save && bun run dev
```

The dev server server-renders too (`vite/plugin-ssr-dev.ts`), so `bun run dev`
already exercises the real request → route → render → hydrate path, not a
client-only stand-in. `bun run build` writes the static production site to
`dist/`, exactly as GitHub Pages serves it.

Bun is the supported runtime: every `scripts/*.ts` generator runs under it, and
it is what the deploy workflow uses.

## Adding a page

1. Create `src/pages/<name>.ts` exporting `view()`. If it has live `bind()`
   demos, bind them in the page root's `onMount` and return their teardown.
2. Add one entry to `ROUTES` in `src/router/routes.ts`. That alone registers
   the route, gives it a sidebar and mobile-menu link, wires prev/next, writes
   its `<head>`, makes it renderable by `appFetch()`, and adds it to
   `sitemap.xml`.

A page's `view()` returns a single `<div class="page">`. Everything it renders
must be isomorphic — Nuclo builders only, no `document`, no bound inputs. Those
belong in the root's `onMount` (by convention a local `setup()`), which Nuclo
runs once the page is in the DOM — claimed by `hydrate()` or inserted by a
navigation — and whose return value it calls when the router removes the page.

Every `SectionHeading` and `ExampleCard` lists itself in the "On this page"
rail with Nuclo's `into()` (`src/components/Toc.ts`), so a new section shows up
there without touching anything else.

## SEO

The site is server-rendered, which is most of the work: every URL answers with
a complete document (real HTTP status included — a genuinely unknown path gets
a real `404`, not a `200` with "not found" text), so nothing depends on a
crawler running JavaScript. On top of that:

- **`src/router/routes.ts` owns each page's title and description.** They are
  unique per page, and the build fails loudly on a missing one because the same
  entry drives the file, the sitemap and the `<head>`.
- **Each page carries `TechArticle` + `WebPage` + `BreadcrumbList` structured
  data**, generated in `src/router/head.ts`; the home page instead describes the
  library itself as `SoftwareSourceCode`, and every other page's `about` points
  back at that one node. The 404 page gets none — it asks not to be indexed.
- **`lastmod` and `dateModified` come from git**, per page, via
  `scripts/update-page-dates.ts` (writes `src/generated/page-dates.ts`, read by
  both `src/router/head.ts` and `scripts/build-sitemap.ts`). A page whose
  history cannot supply a date gets no date rather than the build date: a
  `lastmod` that changes on every deploy carries no information and teaches
  crawlers to ignore the field. This is why the deploy workflow checks out
  with `fetch-depth: 0`.
- **Prose sections are linkable.** `SectionHeading` gives each one a slug id and
  a `#` link that appears on hover or keyboard focus, so readers can share a
  section and search engines can offer a jump to it. Demo cards get an id too
  (`examples#cnpj`). Passing an explicit id keeps a published anchor working
  after a heading is reworded.
- **One `<h1>` per page, no skipped heading levels**, every image has `alt`,
  and canonical URLs are extensionless (`src/router/routes.ts`'s `path`,
  never `.html`) — `src/app-handler.ts`'s `appFetch` 301-redirects any other
  spelling (a lingering `.html` bookmark or backlink, a trailing slash,
  `/index.html`) to it, so no URL competes with its own canonical form.
- No web fonts, one stylesheet, one deferred module — nothing blocks the first
  paint but the CSS.

## Writing content

- Keep the root and package READMEs identical. From the repository root, run
  `cp README.md packages/mother-mask/README.md` after editing the root copy.
- Check API names, options, and defaults against `packages/mother-mask/src/`.
- Code samples live in `src/content/snippets.ts` and are highlighted at build
  time by Shiki (`scripts/build-snippets.ts`, writing `src/generated/snippets/`)
  — there is no highlighter in the browser bundle. A snippet whose key starts with `ex-` is the code for the
  demo input with that id, so `ExampleCard` finds it without being told; keep
  it in step with the matching `bind()` call in the page's `setup()`.
- Token colors come from the site's own CSS variables. `src/styles/code-theme.ts`
  maps each Shiki scope group to a `tk-*` class, and global.css points those at
  `--accent`, `--text-dim`, and friends — so the theme toggle needs no second
  palette, and changing a brand color changes the code samples with it.
- Every page must have exactly one `<h1>` (its own topic, not the site name) —
  it's a real ranking/accessibility signal, not just styling. Use the
  `page-title` class if it needs to render at section-heading size rather than
  hero size; don't reach for `<h2>` just to get a smaller heading.
- `public/og-image.png` (1200×630) is the shared social preview image for every
  page and is rendered from `public/og-image-source.svg`. Keep the SVG/ICO/16px/32px
  favicon set, Apple touch icon, and 192px/512px manifest icons in sync with
  `public/mother-mask-logo.svg`.
- Formatting is not validation. Demo hints report completeness, not valid dates,
  checksums, card networks, or identifiers.
- Use custom-token transforms for case conversion instead of rewriting the
  bound input in an `onChange` callback.
- Build the package and docs, then check any changed examples. Run `make test`
  from the repository root for the library suite; see
  [the repository guide](../REPOSITORY.md) for real-browser checks.

## Framework code examples

The header's **Code examples** dropdown selects Vanilla JS or a framework for
all integration samples. The preference is restored after hydration and survives
navigation and reloads. Only highlighted code changes; live demos continue using
the raw binders and keep their current inputs.

`src/content/frameworks.ts` owns the choices. `scripts/framework-samples.ts`
adapts each demo's existing snippet into its framework API, preserving masks,
options, and callback behavior. New `ex-` snippets must use the supported
literal bind format or provide an explicit mapping there; unsupported samples
fail the build. Pattern notation, shared core types, and install commands
remain framework-neutral. `scripts/build-snippets.ts` writes a separate
highlighted file per adapter (`src/generated/snippets/<adapter>.ts`),
lazy-`import()`ed by `src/lib/framework.ts` on selection, so the site never
loads a framework runtime for its demos.

Run `bun run test` in `docs/` to check adapter coverage and sample contracts.

## Nuclo notes

Two things about the versions currently pinned (`nuclo` 0.3.30, `nuclo-router`
0.1.7) shape the code here. Both are invisible on a fresh `render()` and only
show up once markup is hydrated, which is worth knowing before reaching for
either pattern:

- **A state-dependent attribute is applied but never removed.** A value that
  becomes `undefined` leaves the previous one in place, so `aria-current` would
  accumulate on every page it visited. It is spelled `'page'` / `'false'`
  instead — both valid ARIA — in `src/components/aria-current.ts`.
- **A state-dependent `className` cannot drop a class the server rendered.**
  Nuclo records whatever class an element already carries as permanent
  "static" classes, and hydration runs after the server-rendered class is in
  the DOM — so on a hydrated element the first value is merged into every
  later one and can never come off. The home-vs-docs layout switch therefore
  lives on `body.home-page`, set imperatively by the router, rather than on
  `.layout` itself.

## Deployment

[Publish to NPM](../.github/workflows/publish.yml) passes its newly published tag
to [Deploy docs](../.github/workflows/deploy-docs.yml), which builds the library
and website from that exact tag and deploys `docs/dist` to GitHub Pages
(`actions/upload-pages-artifact` + `actions/deploy-pages`). The docs
workflow can also be run manually for a selected ref. Do not commit generated
`dist/` files (unlike `src/generated/` — see Layout above — `dist/` is a full
build output, gitignored as always).

The repository's Pages source is **GitHub Actions**, with the custom domain
`mother-mask.js.org` set under Settings → Pages (a `CNAME` file is ignored for
workflow deployments). The `js.org` side is a CNAME `mother-mask` →
`dan2dev.github.io/mother-mask`, listed in
[js-org/js.org's `cnames_active.js`](https://github.com/js-org/js.org/blob/master/cnames_active.js).
