import { useEffect } from 'react'
import './LandingMotion.css'

export function useLandingMotion(root) {
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.dataset.landingEntered = 'true'
        observer.unobserve(entry.target)
      }
    }, { threshold: .18 })
    root.current.querySelectorAll(
      '.landing-workflow-card, .landing-toolkit article, .landing-faq > div, .product-demo-explorer, .landing-cta',
    ).forEach(element => observer.observe(element))
    return () => observer.disconnect()
  }, [root])
}

export function movePreviewLight(event) {
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const frame = event.currentTarget
  if (document.documentElement.dataset.appMotion === 'reduced') return
  const bounds = frame.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width
  const y = (event.clientY - bounds.top) / bounds.height
  frame.style.setProperty('--preview-turn-y', `${(x - .5) * 18}deg`)
  frame.style.setProperty('--preview-turn-x', `${(.5 - y) * 14}deg`)
  frame.style.setProperty('--preview-light-x', `${x * 100}%`)
  frame.style.setProperty('--preview-light-y', `${y * 100}%`)
}

export function resetPreviewLight(event) {
  const style = event.currentTarget.style
  for (const key of ['--preview-turn-y', '--preview-turn-x', '--preview-light-x', '--preview-light-y']) {
    style.removeProperty(key)
  }
}

export default function LandingMotionBackdrop() {
  return <div className="landing-motion-backdrop" aria-hidden="true">
    <div className="landing-motion-depth">
      <div className="landing-motion-tracks">
        <i /><i /><i />
      </div>
    </div>
  </div>
}
