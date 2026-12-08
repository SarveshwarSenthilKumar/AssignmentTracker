import { appearanceAttributes, normalizeAppearance, wallpaperStyle } from '../lib/appearance'
import { createContext, useContext, useState, useEffect, useLayoutEffect, useRef } from 'react'
import { setTimeZone } from '../lib/timeZone'
import PolicyGate from '../components/PolicyGate'
import { clearOfflineWorkspace } from '../lib/offlineWorkspace'

const AuthContext = createContext(null)
const sessionIdPattern = /^[a-f\d]{24}$/i
const sessionPath = '/api/auth/session'
const sessionHeaders = id => ({ Authorization: 'Bearer ' + id })

// Public editors need preference defaults, without restoring an account session
// or passing through the signed-in account's policy gate.
const guestAuth = {
  user: { studyPhoneEnabled: false },
  token: null,
  isAuthenticated: false,
  loading: false,
  updatePreferences: () => {},
  login: () => {},
  logout: () => {}
}

function usePlatformAppearance(user, token, loading = false) {
  useLayoutEffect(()=>{
    if(loading)return
    const preference=token?user?.themeMode:'dark'
    const media=typeof window.matchMedia==='function'?window.matchMedia('(prefers-color-scheme: dark)'):null
    const apply=()=>{
      const mode=preference==='light'?'light':preference==='system'&&media?(media.matches?'dark':'light'):'dark'
      document.documentElement.setAttribute('data-app-theme',mode)
      document.documentElement.style.colorScheme=mode
    }
    apply()
    if(preference!=='system'||!media)return
    if(media.addEventListener){media.addEventListener('change',apply);return()=>media.removeEventListener('change',apply)}
    media.addListener(apply);return()=>media.removeListener(apply)
  },[loading,token,user?.themeMode])
  useLayoutEffect(() => {
    if (loading) return
    const root = document.documentElement
    const preference = token ? user?.appearance : null
    const normalized = normalizeAppearance(preference)
    const { accent } = normalized
    const wallpaper = wallpaperStyle(normalized)
    const attributes = appearanceAttributes(preference)
    for (const [key, value] of Object.entries(attributes)) {
      if (value !== undefined) root.setAttribute(key, value)
    }
    if (wallpaper) root.style.setProperty('--app-wallpaper-image', wallpaper)
    if (accent !== 'default') root.style.setProperty('--app-custom-accent', accent)
    return () => {
      for (const key of Object.keys(attributes)) root.removeAttribute(key)
      root.style.removeProperty('--app-custom-accent')
      root.style.removeProperty('--app-wallpaper-image')
    }
  }, [loading, token, user?.appearance])
  useLayoutEffect(() => {
    if (token && user?.aiEnabled === false) document.documentElement.dataset.appAi = 'off'
    return () => { delete document.documentElement.dataset.appAi }
  }, [token, user?.aiEnabled])
}

function readCachedSessionId() {
  try { return localStorage.getItem('sessionId') } catch { return null }
}

function cacheSession(id, user) {
  try {
    localStorage.setItem('user', JSON.stringify(user))
    localStorage.setItem('sessionId', id)
  } catch { /* The server cookie still supports online sessions. */ }
}

function removeCachedSession(id) {
  if (!id || readCachedSessionId() !== id) return
  try {
    localStorage.removeItem('user')
    localStorage.removeItem('sessionId')
  } catch { /* Browser storage may be blocked. */ }
}

function cachedAppearance() {
  try {
    if (!sessionIdPattern.test(localStorage.getItem('sessionId') || '')) return null
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch { return null }
}

export function GuestAuthProvider({ children, useAccountAppearance = true }) {
  const [preferences, setPreferences] = useState(() => useAccountAppearance ? cachedAppearance() : null)
  usePlatformAppearance(preferences, Boolean(preferences), !useAccountAppearance)
  useEffect(() => {
    if (!useAccountAppearance) return
    const changed = event => { if (event.key === 'user' || event.key === 'sessionId' || event.key === null) setPreferences(cachedAppearance()) }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [useAccountAppearance])
  return <AuthContext.Provider value={preferences ? { ...guestAuth, user: { ...guestAuth.user, aiEnabled: preferences.aiEnabled } } : guestAuth}>{children}</AuthContext.Provider>
}

export const AuthProvider = ({ children, enforcePolicy = true }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionUnavailable, setSessionUnavailable] = useState(false)
  const appearanceRevision=useRef(0)
  const aiRevision = useRef(0)
  usePlatformAppearance(user, token, loading)
  useLayoutEffect(() => {
    if (!loading) return
    const root = document.documentElement
    root.dataset.appLoadingAnimations = normalizeAppearance(cachedAppearance()?.appearance).loadingAnimations
    return () => { delete root.dataset.appLoadingAnimations }
  }, [loading])
  setTimeZone(user?.timeZone)
  const updatePreferences = preferences => {
    if(preferences.themeMode!==undefined||preferences.appearance!==undefined)appearanceRevision.current++
    setUser(previous => {
    if (!previous) return previous
    const next = {...previous,...preferences}
    try{localStorage.setItem('user',JSON.stringify(next))}catch{/* Account preferences still work for this visit. */}
    return next
    })
  }
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    const changed = event => {
      aiRevision.current++
      updatePreferences({ aiEnabled: event.detail.enabled !== false })
    }
    const revision = aiRevision.current
    fetch('/api/account/ai-access', { cache: 'no-store', headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(value => {
        if (value && !controller.signal.aborted && revision === aiRevision.current) updatePreferences({ aiEnabled: value.enabled !== false })
      }).catch(() => {})
    window.addEventListener('ai-access-changed', changed)
    return () => { controller.abort(); window.removeEventListener('ai-access-changed', changed) }
  }, [token])
  useEffect(()=>{
    const changed=event=>{
      if(event.key!=='user'||!event.newValue)return
      try{const updated=JSON.parse(event.newValue);appearanceRevision.current++;setUser(previous=>previous&&updated.id===previous.id?{...previous,themeMode:['light','system'].includes(updated.themeMode)?updated.themeMode:'dark',appearance:updated.appearance??null,aiEnabled:updated.aiEnabled??previous.aiEnabled}:previous)}catch{/* Ignore malformed cache updates. */}
    }
    window.addEventListener('storage',changed)
    return()=>window.removeEventListener('storage',changed)
  },[])
  useEffect(()=>{
    if(!token)return
    const controller=new AbortController()
    const before=appearanceRevision.current
    fetch('/api/account/preferences',{headers:{Authorization:`Bearer ${token}`},signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{if(data&&!controller.signal.aborted){if(before!==appearanceRevision.current){delete data.themeMode;delete data.appearance;}updatePreferences(data)}}).catch(()=>{})
    return()=>controller.abort()
  },[token])

  const currentSession = useRef(null)
  const signingOut = useRef(null)
  const retrySession = useRef(null)

  function adoptSession(id, account) {
    const previous = currentSession.current
    currentSession.current = id
    if (previous && previous !== id) clearOfflineWorkspace(previous).catch(() => {})
    setToken(id)
    setUser(account)
    setSessionUnavailable(false)
  }

  function clearSession(id) {
    if (currentSession.current !== id) return
    removeCachedSession(id)
    adoptSession(null, null)
  }

  useEffect(() => {
    let controller, retryTimer
    let attempts = 0
    async function restore(replace = false) {
      if (controller && !replace) return
      controller?.abort()
      window.clearTimeout(retryTimer)
      const request = new AbortController()
      controller = request
      const { signal } = request
      let timedOut = false
      const timeout = window.setTimeout(() => { timedOut = true; request.abort() }, 12000)
      const previous = currentSession.current
      const cachedId = readCachedSessionId()
      try {
        const response = await fetch(sessionPath, { signal, cache: 'no-store', credentials: 'same-origin' })
        if (signal.aborted || currentSession.current !== previous) return
        if (response.status === 401) {
          attempts = 0
          setSessionUnavailable(false)
          removeCachedSession(cachedId)
          if (cachedId && cachedId !== previous) clearOfflineWorkspace(cachedId).catch(() => {})
          clearSession(previous)
          return
        }
        if (!response.ok) throw new Error('Session status unavailable')
        const { sessionId, user } = await response.json()
        if (signal.aborted || currentSession.current !== previous) return
        if (!sessionIdPattern.test(sessionId) || typeof user?.id !== 'string') throw new Error('Invalid session response')
        attempts = 0
        setSessionUnavailable(false)
        if (sessionId !== previous) adoptSession(sessionId, user)
        if (readCachedSessionId() !== sessionId) cacheSession(sessionId, user)
      } catch {
        if (controller !== request || (signal.aborted && !timedOut) || currentSession.current !== previous) return
        const cachedSession = sessionIdPattern.test(cachedId || '')
        if (!previous && navigator.onLine === false && cachedSession) {
          const cached = cachedAppearance()
          if (typeof cached?.id === 'string') adoptSession(cachedId, cached)
          else setSessionUnavailable(true)
        } else if (!previous && cachedSession) {
          setSessionUnavailable(true)
        }
        const delay = Math.min(30000, 2000 * 2 ** Math.min(attempts++, 4))
        retryTimer = window.setTimeout(() => restore(), delay)
      } finally {
        window.clearTimeout(timeout)
        if (controller === request) {
          controller = null
          setLoading(false)
        }
      }
    }
    const changed = event => {
      if (event.key === 'sessionId' || event.key === null) restore(true)
    }
    const recheck = () => restore()
    try {
      const legacyToken = localStorage.getItem('token')
      if (legacyToken) {
        localStorage.removeItem('token')
        if (!readCachedSessionId()) localStorage.removeItem('user')
        clearOfflineWorkspace(legacyToken).catch(() => {})
      }
    } catch { /* Legacy cleanup is optional when browser storage is blocked. */ }
    restore()
    retrySession.current = recheck
    window.addEventListener('storage', changed)
    window.addEventListener('online', recheck)
    window.addEventListener('focus', recheck)
    const timer = setInterval(recheck, 60000)
    return () => {
      controller?.abort()
      controller = null
      retrySession.current = null
      window.clearTimeout(retryTimer)
      clearInterval(timer)
      window.removeEventListener('storage', changed)
      window.removeEventListener('online', recheck)
      window.removeEventListener('focus', recheck)
    }
  }, [])

  const login = (id, user) => {
    adoptSession(id, user)
    cacheSession(id, user)
  }

  async function logout() {
    if (!token || signingOut.current === token) return
    signingOut.current = token
    try {
      const response = await fetch(sessionPath + '/logout', { method: 'POST', credentials: 'same-origin', headers: sessionHeaders(token) })
      if (!response.ok) throw new Error('Could not sign out')
      clearSession(token)
    } catch {
      if (currentSession.current === token) window.alert('Could not sign out securely. Check your connection and try again.')
    } finally {
      if (signingOut.current === token) signingOut.current = null
    }
  }

  const value = {
    user,
    token,
    login,
    logout,
    endSession: () => clearSession(token),
    updatePreferences,
    isAuthenticated: !!token,
    loading,
    sessionUnavailable,
    retrySession: () => retrySession.current?.()
  }

  return <AuthContext.Provider value={value}>{token&&enforcePolicy?<PolicyGate key={token} token={token} onSignOut={logout}>{children}</PolicyGate>:children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
