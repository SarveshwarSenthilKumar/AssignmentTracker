import { useEffect, useState } from 'react'

const key = 'assignmenttracker:navigation-auto-hide'
const changeEvent = 'navigation-auto-hide-changed'

function readPreference() {
  try { return localStorage.getItem(key) !== 'off' }
  catch { return true }
}

function writePreference(value) {
  localStorage.setItem(key, value ? 'on' : 'off')
  window.dispatchEvent(new Event(changeEvent))
}

export function toggleNavigationAutoHide() {
  try { writePreference(!readPreference()) }
  catch { return false }
}

export function useNavigationAutoHidePreference() {
  const [enabled, setEnabled] = useState(readPreference)
  useEffect(() => {
    const refresh = event => {
      if (event.type !== 'storage' || event.key === key || event.key === null) setEnabled(readPreference())
    }
    window.addEventListener(changeEvent, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(changeEvent, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  return [enabled, writePreference]
}

export function useNavigationAutoHide(root, enabled, menuOpen, page) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    setHidden(false)
    if (!enabled || menuOpen) return

    function scrollPosition() {
      const scroller = document.scrollingElement
      const maximum = scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : window.scrollY
      return Math.max(0, Math.min(window.scrollY, maximum))
    }

    let frame = null
    let concealed = false
    let anchor = scrollPosition()

    function reset() {
      anchor = scrollPosition()
      concealed = false
      setHidden(false)
    }

    function sample() {
      frame = null
      const y = scrollPosition()
      if (y <= 24 || root.current?.querySelector(':focus-visible')) {
        if (concealed) reset()
        else anchor = y
        return
      }
      const hideAfter = Math.max(96, (root.current?.offsetHeight || 0) + 24)
      if (concealed) {
        anchor = Math.max(anchor, y)
        if (anchor - y >= 12) reset()
      } else {
        anchor = Math.min(anchor, y)
        if (y >= hideAfter && y - anchor >= 28) {
          anchor = y
          concealed = true
          setHidden(true)
        }
      }
    }

    const handleScroll = () => {
      if (frame === null) frame = window.requestAnimationFrame(sample)
    }
    const handleFocus = event => {
      if (event.target.matches(':focus-visible')) reset()
    }
    const nav = root.current
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('hashchange', reset)
    window.addEventListener('resize', reset)
    window.addEventListener('pageshow', reset)
    nav?.addEventListener('focusin', handleFocus)
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('hashchange', reset)
      window.removeEventListener('resize', reset)
      window.removeEventListener('pageshow', reset)
      nav?.removeEventListener('focusin', handleFocus)
    }
  }, [root, enabled, menuOpen, page])

  return enabled && !menuOpen && hidden
}
