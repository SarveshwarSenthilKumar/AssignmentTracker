import React from 'react'
import ReactDOM from 'react-dom/client'
import { createPortal } from 'react-dom'
import { Palette } from 'lucide-react'
import './components/FaviconColorDialog.css'
import App from './App.jsx'
import LandingPage from './components/LandingPage'
import LoadingSkeleton from './components/LoadingSkeleton'
import { loadBrochurePage } from './lib/loadBrochurePage'
import { installOfflineWorkspace } from './lib/offlineWorkspace'
import { watchGuestExpiry } from './lib/guestWorkspace'
import { SHORTCUTS, matchesShortcut } from './lib/shortcuts'
import { OPEN_PAGE_FAVICON_PICKER, defaultPageFaviconColor, readFaviconMode, effectivePageFaviconColor, isPageFaviconDisabled, setPageFaviconDisabled, savePageFaviconColor, subscribeToFaviconPreferences, updatePageFavicon } from './lib/pageFavicon'
import { canTogglePlatformFullscreen, togglePlatformFullscreen } from './lib/platformFullscreen'
import './index.css'
import './components/AssistantLauncher.css'
import './responsive.css'
import { AuthProvider, GuestAuthProvider } from './contexts/AuthContext'
import './mobile.css'
import './light-mode.css'
import './interface-appearance.css'
import './checkboxes.css'
import './lib/download.css'

const fullscreenShortcut=SHORTCUTS.find(shortcut=>shortcut.id==='platform-fullscreen')

// This shortcut is intentionally kept out of navigation and the shortcuts list.
const faviconColorShortcut={key:'f',mod:true,alt:true,shift:true}

const GuestWorkspace = React.lazy(() => import('./components/GuestWorkspace'))
const BrochurePage = React.lazy(loadBrochurePage)
const PublicDocumentEditor = React.lazy(() => import('./components/PublicDocumentEditor'))

const PublicTaskFolder = React.lazy(() => import('./components/PublicTaskFolder'))

const FaviconColorDialog = React.lazy(() => import('./components/FaviconColorDialog'))

function Root() {
  React.useEffect(watchGuestExpiry, [])
  const [faviconPage,setFaviconPage]=React.useState(null)
  const [colorEditor,setColorEditor]=React.useState(null)
  const [fullscreenHost,setFullscreenHost]=React.useState(()=>document.fullscreenElement)
  React.useEffect(()=>{
    const change=()=>setFullscreenHost(document.fullscreenElement)
    document.addEventListener('fullscreenchange',change)
    return()=>document.removeEventListener('fullscreenchange',change)
  },[])
  const hash=React.useSyncExternalStore(subscribeToHash,readHash)
  const brochurePage=/^#\/brochure\/?(?:\?.*)?$/.test(hash)
  const landingPage=/^#\/landing\/?$/.test(hash)
  const guestPage=/^#\/guest(?:\/|$)/.test(hash)
  const publicPage=guestPage||landingPage||brochurePage||hash.startsWith('#/shared-document/')||hash.startsWith('#/shared-task-folder/')
  const route=publicPage?hash:faviconPage??hash
  const currentRoute=React.useRef(route)
  currentRoute.current=route
  const faviconMode=React.useSyncExternalStore(subscribeToFaviconPreferences,readFaviconMode)
  const faviconColor=React.useSyncExternalStore(subscribeToFaviconPreferences,()=>effectivePageFaviconColor(route))
  const faviconDisabled=React.useSyncExternalStore(subscribeToFaviconPreferences,()=>isPageFaviconDisabled(route))
  const effectiveMode=faviconDisabled && faviconMode==='page' ? 'default' : faviconMode
  React.useEffect(()=>updatePageFavicon(route,effectiveMode,faviconColor),[route,effectiveMode,faviconColor])
  React.useEffect(()=>{setColorEditor(previous=>previous===route?previous:null)},[route])
  React.useLayoutEffect(()=>{
    const openColorEditor=()=>setColorEditor(currentRoute.current)
    const handleFullscreen=event=>{
      if(event.isComposing)return
      if(event.key==='Escape'){
        const picker=document.querySelector('[data-favicon-color-dialog][open]')
        if(picker){
          event.preventDefault()
          event.stopImmediatePropagation()
          picker.close()
          return
        }
      }
      if(matchesShortcut(event,faviconColorShortcut)){
        event.preventDefault()
        event.stopImmediatePropagation()
        if(!event.repeat)openColorEditor()
        return
      }
      if(!matchesShortcut(event,fullscreenShortcut))return
      if(!canTogglePlatformFullscreen())return
      event.preventDefault()
      event.stopImmediatePropagation()
      if(event.repeat)return
      togglePlatformFullscreen()
    }
    window.addEventListener('keydown',handleFullscreen,true)
    window.addEventListener(OPEN_PAGE_FAVICON_PICKER,openColorEditor)
    return()=>{
      window.removeEventListener('keydown',handleFullscreen,true)
      window.removeEventListener(OPEN_PAGE_FAVICON_PICKER,openColorEditor)
    }
  },[])

  const shareToken = /^#\/shared-document\/([A-Za-z0-9_-]{43})$/.exec(hash)?.[1]
  let content
  if(guestPage){
    content=<GuestAuthProvider useAccountAppearance={false}><GuestWorkspace hash={hash} /></GuestAuthProvider>
  }else if(landingPage){
    content=<AuthProvider><LandingPage /></AuthProvider>
  }else if(brochurePage){
    content=<AuthProvider enforcePolicy={false}><BrochurePage /></AuthProvider>
  }else if(shareToken||hash.startsWith('#/shared-document/')){
    content=<GuestAuthProvider><PublicDocumentEditor key={shareToken||hash} shareToken={shareToken||''}/></GuestAuthProvider>
  }else if(hash.startsWith('#/shared-task-folder/')){
    const folderToken=/^#\/shared-task-folder\/([A-Za-z0-9_-]{43})$/.exec(hash)?.[1]
    content=<GuestAuthProvider><PublicTaskFolder key={hash} token={folderToken}/></GuestAuthProvider>
  }else{
    content=<AuthProvider><App onFaviconPage={setFaviconPage} currentHash={hash}/></AuthProvider>
  }
  return <>
    <React.Suspense fallback={<main className="platform-viewport py-4"><LoadingSkeleton
      label={guestPage ? 'Loading guest workspace…' : brochurePage ? 'Loading feature brochure…' : 'Opening shared workspace…'}
      layout={shareToken ? 'page' : 'list'} /> </main>}>{content}</React.Suspense>
    {!guestPage && !landingPage && !brochurePage && !faviconDisabled && createPortal(<button type="button" className="global-tab-color" aria-label="Tab icon color"
      title="Tab icon color" onClick={()=>setColorEditor(route)}><Palette size={18} aria-hidden="true"/></button>,
      fullscreenHost || document.body)}
    <React.Suspense fallback={null}>{!guestPage&&!landingPage&&!brochurePage&&colorEditor===route&&<FaviconColorDialog key={route} page={route} color={faviconColor} defaultColor={defaultPageFaviconColor(route)} mode={faviconMode}
      disabled={faviconDisabled} onToggleDisabled={()=>setPageFaviconDisabled(route,!faviconDisabled)}
      onSave={(color,scope)=>savePageFaviconColor(route,color,scope)} onClose={()=>setColorEditor(null)}/>}</React.Suspense>
  </>
}

const readHash=()=>window.location.hash

function subscribeToHash(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

installOfflineWorkspace()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
)
