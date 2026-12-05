import { flushSync } from 'react-dom'

let activeTransition

export function transitionTheme(update) {
  const previous = activeTransition
  activeTransition = null
  previous?.skipTransition()
  if (previous) {
    update()
    return
  }

  if (!document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.appMotion === 'reduced') {
    update()
    return
  }
  const transition = document.startViewTransition(() => {
    if (activeTransition === transition) flushSync(update)
  })
  activeTransition = transition
  const clear = () => {
    if (activeTransition === transition) activeTransition = null
  }
  transition.finished.then(clear, clear)
}
