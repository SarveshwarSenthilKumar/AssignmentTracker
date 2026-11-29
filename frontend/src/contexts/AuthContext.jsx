import { appearanceAttributes, normalizeAppearance, wallpaperStyle } from '../lib/appearance'
import { createContext, useContext, useState, useEffect, useLayoutEffect, useRef } from 'react'
import { setTimeZone } from '../lib/timeZone'
import PolicyGate from '../components/PolicyGate'
import { clearOfflineWorkspace } from '../lib/offlineWorkspace'

const AuthContext = createContext(null)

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

function cachedAppearance() {
  try {
    if (!localStorage.getItem('token')) return null
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch { return null }
}

export function GuestAuthProvider({ children }) {
  const [preferences, setPreferences] = useState(cachedAppearance)
  usePlatformAppearance(preferences, Boolean(preferences))
  useEffect(() => {
    const changed = event => { if (event.key === 'user' || event.key === 'token' || event.key === null) setPreferences(cachedAppearance()) }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  return <AuthContext.Provider value={preferences ? { ...guestAuth, user: { ...guestAuth.user, aiEnabled: preferences.aiEnabled } } : guestAuth}>{children}</AuthContext.Provider>
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const appearanceRevision=useRef(0)
  const aiRevision = useRef(0)
  usePlatformAppearance(user, token, loading)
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

  useEffect(() => {
    // Check for stored token on mount
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    
    if (storedToken && storedUser) {
      try{
        const restored=JSON.parse(storedUser)
        if(!restored||typeof restored.id!=='string')throw new Error('Invalid stored session')
        setToken(storedToken);setUser(restored)
      }catch{localStorage.removeItem('token');localStorage.removeItem('user')}
    }
    setLoading(false)
  }, [])

  const login = (token, user) => {
    setToken(token)
    setUser(user)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
  }

  const logout = () => {
    clearOfflineWorkspace(token).catch(() => {})
    setToken(null)
    setUser(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  const value = {
    user,
    token,
    login,
    logout,
    updatePreferences,
    isAuthenticated: !!token,
    loading
  }

  return <AuthContext.Provider value={value}>{token?<PolicyGate key={token} token={token} onSignOut={logout}>{children}</PolicyGate>:children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
