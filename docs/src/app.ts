/**
 * The shell every page renders inside — one component, built on both sides.
 *
 * The server renders `App` inside the request's `route.run()`; the browser
 * `hydrate()`s the same component after `router.start()`, so the two trees are
 * structurally identical and the client claims the server's nodes instead of
 * rebuilding them.
 *
 * Navigation swaps what `router.outlet()` renders inside `<main>` and nothing
 * else. The header, sidebar, footer and prev/next are created once and read
 * the active route through state-dependent values, so moving between pages
 * neither rebuilds the chrome nor loses a sticky sidebar's scroll position.
 */
import { Footer } from './components/Footer.ts'
import { Header } from './components/Header.ts'
import { IconSprite } from './components/icons.ts'
import { PageNav } from './components/PageNav.ts'
import { Sidebar } from './components/Sidebar.ts'
import { activeRoute, router } from './router/router.ts'

/**
 * The home page and playground have their own layouts. Documentation pages
 * share the sidebar and reading-order navigation.
 */
const isDocs = () => activeRoute().path !== '' && activeRoute().slug !== 'playground'

export function App() {
  return div(
    { className: 'app-root' },

    IconSprite(),
    Header(),

    div(
      // The router applies page layout classes directly to body so they can
      // change after hydration. Navigation follows the active route.
      { className: 'layout' },

      when(isDocs, Sidebar()),

      div(
        { className: 'content' },
        // `tabindex="-1"` makes this focusable without adding it to the tab
        // order, so the router can move focus here after a navigation — a page
        // change a screen reader would otherwise have no way to notice.
        main({ id: 'main-content', tabindex: '-1' }, router.outlet(), when(isDocs, PageNav())),
        when(() => activeRoute().slug !== 'playground', Footer()),
      ),

    ),
  )
}
