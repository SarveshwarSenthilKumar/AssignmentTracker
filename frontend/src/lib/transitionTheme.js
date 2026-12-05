import { flushSync } from 'react-dom'

export function transitionTheme(update) {
  if (!document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.appMotion === 'reduced') {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}
