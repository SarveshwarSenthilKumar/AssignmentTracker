export const loadBrochurePage = () => import('../components/BrochurePage.jsx')

export function warmBrochurePage(event) {
  if (event.type === 'pointerenter' && event.pointerType !== 'mouse') return
  if (navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType ?? '')) return
  loadBrochurePage().catch(() => {})
}
