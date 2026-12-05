import { useEffect } from 'react'

export function readLandingVariant() {
  try {
    const saved = window.sessionStorage.getItem('assignmenttracker:landing-variant')
    if (saved === 'deadline' || saved === 'week') return saved
  } catch { /* A temporary variant still works. */ }
  return Math.random() < .5 ? 'deadline' : 'week'
}

export function emitLandingEvent(name, variant, detail) {
  window.dispatchEvent(new CustomEvent('assignmenttracker:landing-event', {
    detail: { name, variant, ...detail },
  }))
}

export function useLandingMeasurement(root, variant) {
  useEffect(() => {
    try { window.sessionStorage.setItem('assignmenttracker:landing-variant', variant) } catch { /* Browser storage is optional. */ }
    const seen = new Set()
    const thresholds = [25, 50, 75, 100]
    let frame = null

    function measure() {
      frame = null
      if (!root.current) return
      const bounds = root.current.getBoundingClientRect()
      const depth = Math.floor((window.innerHeight - bounds.top + 1) * 100 / bounds.height)
      for (const percent of thresholds) {
        if (depth < percent || seen.has(percent)) continue
        seen.add(percent)
        emitLandingEvent('scroll_depth', variant, { percent })
      }
    }

    function queue() {
      if (frame === null) frame = requestAnimationFrame(measure)
    }

    window.addEventListener('scroll', queue, { passive: true })
    queue()
    return () => {
      window.removeEventListener('scroll', queue)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [root, variant])
}
