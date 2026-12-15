/** A short introduction and a direct path into the interactive playground. */
import { bundleGzipSize } from '../generated/package-meta.ts'
import { InstallBox } from '../components/InstallBox.ts'
import { icon } from '../components/icons.ts'
import { href } from '../router/url.ts'

export function view() {
  return div(
    { className: 'page' },
    section(
      { className: 'hero', id: 'top' },
      div(
        { className: 'hero-inner' },
        div(
          { className: 'hero-copy' },
          h1('Input masks ', span({ className: 'hero-accent' }, 'for TypeScript.')),
          p({ className: 'hero-sub' }, 'Format phone numbers, dates, and currency as people type.'),
          div(
            { className: 'hero-actions' },
            a({ className: 'button-link', href: href('playground') }, 'Open playground', icon('arrow-right-icon')),
            a({ className: 'hero-docs-link', href: href('quick-start') }, 'Read the docs', icon('arrow-right-icon')),
          ),
        ),
        span(
          { className: 'hero-logo', 'aria-hidden': 'true' },
          img({ src: href('mother-mask-logo.svg'), alt: '', width: 312, height: 312 }),
        ),
      ),
      div(
        { className: 'hero-meta' },
        InstallBox('npm install mother-mask', '-hero'),
        p({ className: 'hero-note' }, span('Zero dependencies'), span('Fully typed'), span({ className: 'bundle-size' }, bundleGzipSize, ' gzipped')),
      ),
    ),
    section(
      { className: 'home-next', 'aria-labelledby': 'home-next-heading' },
      div(
        h2({ id: 'home-next-heading' }, 'Use it in your app'),
        p('Start with plain TypeScript, or choose a binding for your framework.'),
      ),
      nav(
        { className: 'home-next-links', 'aria-label': 'Next steps' },
        a({ href: href('quick-start') }, 'Quick start', icon('arrow-right-icon')),
        a({ href: href('frameworks') }, 'Framework guides', icon('arrow-right-icon')),
        a({ href: href('api') }, 'API reference', icon('arrow-right-icon')),
      ),
    ),
  )
}
