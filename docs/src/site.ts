/**
 * Facts about the published site that the browser bundle and the
 * SSR handler both need, and that must not drift between them.
 */

/**
 * Path the site is deployed under, always with both slashes. Until js.org
 * activates mother-mask.js.org, the site is served from
 * https://dan2dev.github.io/mother-mask/, so this is `/mother-mask/`; switch
 * it back to `/` when the custom domain is set on GitHub Pages.
 *
 * Read by vite.config.ts (as Vite's `base`, which is what fills
 * `import.meta.env.BASE_URL` for the client bundle) and by
 * `router/url.ts`'s `BASE` (used isomorphically, including by
 * scripts/prerender.ts under plain Bun, which is why it reads this plain constant rather than
 * `import.meta.env.BASE_URL` directly — see url.ts). One value, so a move to
 * another path or another host is a one-line change.
 */
export const BASE_PATH = '/mother-mask/'

/** Production origin. Always ends in a slash. */
export const SITE_URL = 'https://mother-mask.js.org/'

export const SITE_NAME = 'mother-mask'

export const AUTHOR = {
  name: 'Danilo Celestino de Castro',
  url: 'https://github.com/dan2dev',
} as const

export const REPO_URL = 'https://github.com/dan2dev/mother-mask'
export const NPM_URL = 'https://www.npmjs.com/package/mother-mask'

/** The framework this site is built with, credited in the footer. */
export const NUCLO_URL = 'https://nuclo.dev/'

/** Shared 1200x630 social card, rendered from public/og-image-source.svg. */
export const SOCIAL_IMAGE = `${SITE_URL}og-image.png`
export const SOCIAL_IMAGE_ALT = 'mother-mask — TypeScript input masks without the rough edges'

export const THEME_COLOR = '#07080e'
