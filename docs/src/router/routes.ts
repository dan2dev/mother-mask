/**
 * The one list of pages.
 *
 * Adding an entry here is the whole job of adding a page: it registers the
 * route with nuclo-router (src/router/router.ts), gives the sidebar, mobile menu, footer and
 * prev/next links their entry, supplies the `<title>`/description/JSON-LD
 * src/app-handler.ts renders into the page on every request, and tells the
 * build which URL to put in the sitemap.
 *
 * Order is the reading order of the docs, and drives prev/next.
 *
 * Pages are imported statically rather than behind `import()`. The whole site
 * is a few pages of markup plus the mask demos, so a single bundle downloads in
 * one round trip, every navigation is synchronous, and there is no loading
 * state to design, flash, or hydrate around. Split them if that stops being
 * true.
 */
import type { PageModule } from './page.ts'

import * as overview from '../pages/overview.ts'
import * as quickStart from '../pages/quick-start.ts'
import * as frameworks from '../pages/frameworks.ts'
import * as examples from '../pages/examples.ts'
import * as playground from '../pages/playground.ts'
import * as advancedPatterns from '../pages/advanced-patterns.ts'
import * as editing from '../pages/editing.ts'
import * as decimals from '../pages/decimals.ts'
import * as regional from '../pages/regional.ts'
import * as patterns from '../pages/patterns.ts'
import * as cdn from '../pages/cdn.ts'
import * as api from '../pages/api.ts'

export interface Route {
  /** Stable id used to mark the active nav link. */
  slug: string
  /**
   * The canonical URL this page answers to, relative to the deploy base,
   * with no `.html` extension. `''` is the home page. Doubles as the route
   * key and the link target — src/app-handler.ts's `appFetch` 301-redirects
   * any other spelling (a legacy `.html` link, a trailing slash) here.
   */
  path: string
  /** Sidebar, mobile menu and breadcrumb label. */
  label: string
  /** Sidebar section. Keep each group's routes consecutive; the 404 page has none. */
  group?: 'Getting started' | 'Guides' | 'Reference'
  /** `<title>` — each page's own, not the site name. */
  title: string
  /** `<meta name="description">`, and the og/twitter description. */
  description: string
  /** Home page only; every other page ranks on its content. */
  keywords?: string
  /** Relative sitemap weight. */
  priority: number
  /** Keep this page out of search results and out of the sitemap. */
  noindex?: boolean
  page: PageModule
}

export const ROUTES: readonly Route[] = [
  {
    slug: 'overview',
    group: 'Getting started',
    path: '',
    label: 'Overview',
    title: 'mother-mask — TypeScript input masks for browser forms',
    description:
      'Zero-dependency TypeScript input masks with custom tokens, Unicode, dynamic patterns and decimal formatting. Documentation, API reference and live examples.',
    keywords:
      'input mask, input masking, TypeScript input mask, JavaScript input mask, browser form masks, currency mask, phone mask, CPF mask, CNPJ mask',
    priority: 1.0,
    page: overview,
  },
  {
    slug: 'quick-start',
    group: 'Getting started',
    path: 'quick-start',
    label: 'Quick start',
    title: 'Quick start — mother-mask docs',
    description:
      'Install mother-mask and bind your first TypeScript input mask in a few lines: HTML input, bind(), and cleanup on dispose.',
    priority: 0.8,
    page: quickStart,
  },
  {
    slug: 'playground',
    path: 'playground',
    label: 'Playground',
    title: 'Mask playground — mother-mask',
    description: 'Build a pattern or decimal input mask, configure its options, test it live, and copy ready-to-use TypeScript and HTML.',
    priority: 0.9,
    page: playground,
  },
  {
    slug: 'frameworks',
    group: 'Getting started',
    path: 'frameworks',
    label: 'Frameworks',
    title: 'Framework integrations — mother-mask docs',
    description:
      'Integrate masked text and decimal inputs with React, Vue, Angular, Svelte and every mother-mask framework adapter. Copy static code samples and run example apps.',
    priority: 0.8,
    page: frameworks,
  },
  {
    slug: 'examples',
    group: 'Getting started',
    path: 'examples',
    label: 'Examples',
    title: 'Examples — mother-mask docs',
    description:
      'Live mother-mask examples: CPF, CNPJ, CEP, phone, date, time, license plates, credit cards, and currency input masks.',
    priority: 0.8,
    page: examples,
  },
  {
    slug: 'advanced-patterns',
    group: 'Guides',
    path: 'advanced-patterns',
    label: 'Custom patterns',
    title: 'Custom tokens & dynamic patterns — mother-mask docs',
    description:
      'Define custom mask tokens, transforms, Unicode letters, and content-dependent patterns with resolveMask in mother-mask.',
    priority: 0.7,
    page: advancedPatterns,
  },
  {
    slug: 'editing',
    group: 'Guides',
    path: 'editing',
    label: 'Editing',
    title: 'Segmented editing — mother-mask docs',
    description:
      'How mother-mask handles segmented editing, eager literals, and backspace behavior across independent mask fields.',
    priority: 0.7,
    page: editing,
  },
  {
    slug: 'decimals',
    group: 'Guides',
    path: 'decimals',
    label: 'Decimals',
    title: 'Decimal formatting — mother-mask docs',
    description:
      'Format currency, quantities, and decimals with bindDecimal — prefixes, suffixes, locale separators, and fixed widths.',
    priority: 0.7,
    page: decimals,
  },
  {
    slug: 'regional',
    group: 'Guides',
    path: 'regional',
    label: 'Regional',
    title: 'Regional formats — mother-mask docs',
    description:
      'US, Canada, Germany, and Poland input mask examples with mother-mask: phone, SSN, ZIP+4, dates, postal code, SIN, IBAN, and VAT ID.',
    priority: 0.7,
    page: regional,
  },
  {
    slug: 'patterns',
    group: 'Reference',
    path: 'patterns',
    label: 'Patterns',
    title: 'Pattern syntax — mother-mask docs',
    description:
      'mother-mask pattern syntax reference: digit, letter, and alphanumeric tokens, bounded quantifiers, custom tokens, and escaped literals.',
    priority: 0.7,
    page: patterns,
  },
  {
    slug: 'cdn',
    group: 'Reference',
    path: 'cdn',
    label: 'CDN',
    title: 'UMD / CDN — mother-mask docs',
    description:
      'Use mother-mask directly from a CDN with the UMD build and the global MotherMask object — no bundler required.',
    priority: 0.6,
    page: cdn,
  },
  {
    slug: 'api',
    group: 'Reference',
    path: 'api',
    label: 'API',
    title: 'API reference — mother-mask docs',
    description:
      'Full mother-mask API reference: bind and bindDecimal, the pure formatting helpers applyMask, process and unmaskDecimal, and every TypeScript type.',
    priority: 0.8,
    page: api,
  },
]

export const DOC_ROUTES = ROUTES.filter((route) => route.group)
const BY_PATH = new Map(ROUTES.map((route) => [route.path, route]))

export const HOME: Route = ROUTES[0]!

export function routeByPath(path: string): Route | undefined {
  return BY_PATH.get(path)
}

/**
 * The pages either side of this one, for the prev/next footer links. A slug
 * outside the reading order — the 404 page — simply has no neighbours, rather
 * than being an error.
 */
export function neighbours(slug: string): { prev?: Route; next?: Route } {
  const i = DOC_ROUTES.findIndex((item) => item.slug === slug)
  if (i === -1) return {}
  return { prev: DOC_ROUTES[i - 1], next: DOC_ROUTES[i + 1] }
}
