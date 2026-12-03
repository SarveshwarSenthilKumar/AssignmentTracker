const pages={
  'slide-restyler':['#645174','M3 4h18v12H3zM12 16v4m-5 0h10M7 12l3-3 3 2 4-4'],
  workspace:['#335775','M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5'],
  tasks:['#356248','M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6M9 11l4 4 8-10'],
  calendar:['#5b497e','M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 3v4m8-4v4M4 10h16m-12 4h1m5 0h1m-7 3h1'],
  documents:['#3d637d','M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 10h18'],
  whiteboards:['#23646a','M4 4h16v12H4zM8 20l4-4 4 4M8 12l3-3 3 2 2-3'],
  'detective-wall':['#784b34','M12 14v7m-5-7h10l-2-3V6l2-3H7l2 3v5z'],
  visualization:['#286177','M6 6h.01m12 1h.01m-7 11h.01M8 7l8 1m-9 1 3 7m7-6-5 6M6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12 1a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-7 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  study:['#446245','M4 5h6a2 2 0 0 1 2 2v13a4 4 0 0 0-3-2H4zM20 5h-6a2 2 0 0 0-2 2v13a4 4 0 0 1 3-2h5zM7 9h2m6 0h2'],
  canvas:['#a34440','M12 3 3 8l9 5 9-5-9-5Zm-6 7v6c3 3 9 3 12 0v-6m3-2v7'],
  account:['#525f75','M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m8-18a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z'],
  shortcuts:['#50576d','M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm3 4h1m3 0h1m3 0h1m-9 4h1m3 0h6'],
  assistant:['#5d4684','M11 3l2.4 6.6L20 12l-6.6 2.4L11 21l-2.4-6.6L2 12l6.6-2.4L11 3Zm8 0v6m-3-3h6'],
  prep:['#735b32','M7 4h10v13H7zM10 3h4v3h-4zM10 10h4m-4 3h4M7 20h10'],
  analytics:['#315b71','M4 19h16M7 16v-5m5 5V7m5 9V4'],
  terms:['#655075','M12 3v18m-5 0h10M4 7h16M6 7l-3 7h6L6 7Zm12 0-3 7h6l-3-7Z'],
  privacy:['#3d6657','M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Zm-3 9 2 2 4-4'],
  roadmap:['#426456','M5 4v16m14 0V4M5 7h8l-2 4 2 4H5m8-8h6m-6 8h6'],
  'report-bug':['#804742','M8 8h8v8a4 4 0 0 1-8 0V8Zm1 0-2-3m8 3 2-3M4 10h4m8 0h4M3 15h5m8 0h5M5 20l3-2m8 0 3 2m-7-7v6'],
  'suggest-feature':['#795b28','M8 16a6 6 0 1 1 8 0l-1 2H9l-1-2Zm2 5h4m-2-18v-1m8 4 2-1M4 6 2 5'],
  resumes:['#37616e','M6 3h9l3 3v15H6zM14 3v4h4m-9 5h6m-6 4h6'],
  jobs:['#6f5838','M8 7V4h8v3M3 7h18v13H3zM3 12l9 2 9-2m-9 0v4'],
  'cover-letters':['#754c62','M3 5h18v14H3zM4 6l8 7 8-7'],
  tutorial:['#4c6682','M4 5h16v13H4zM9 21h6m-3-3v3m-2-13 5 3-5 3z'],
  admin:['#694960','M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Zm0 5v6m-3-3h6'],
  'admin/stats':['#694960','M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3ZM9 14v-3m3 3V8m3 6v-4'],
  logbook:['#685744','M7 3h12v18H7ZM4 7h5m-5 5h5m-5 5h5m3-10h4m-4 5h4'],
  handbook:['#5b537b','M5 4h14v16H7a2 2 0 0 1-2-2V4Zm0 13h14M9 8h6m-6 4h6'],
  bookmarks:['#62527c','M6 3h12v18l-6-4-6 4z'],
  'document-activity':['#3c6175','M4 5h16l2 11v4H2v-4L4 5Zm-1 11h5l2 2h4l2-2h5'],
  'document-discussion':['#496a68','M4 4h16v12H9l-5 4zM8 8h8m-8 4h6'],
  'friend-invite':['#655278','M11 19H3v-2a4 4 0 0 1 4-4h4m-2-3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 1v8m-4-4h8'],
  'shared-calendar-event':['#5c527f','M4 5h16v15H4zM8 3v4m8-4v4M4 10h16m-12 5 3 3 5-5'],
  'shared-document':['#386b74','M5 3h9l4 4v4m-4-8v4h4M5 3v18h6m3-3 4-4m-1-3h4v4m-8 0h-1v5h5v-1'],
  'shared-task-folder':['#427152','M3 6h6l2 2h10v12H3zM8 14l3 3 5-5'],
}

const defaultIcon=['#245a78','M3 11.5 12 4l9 7.5M5.5 10v10H10v-5h4v5h4.5V10']
const colorKeyPrefix='platform-favicon-color:'
const sessionColors=new Map()
const preferenceKey='platform-favicon-mode'
const disabledPagesKey='platform-favicon-disabled-pages'
let sessionDisabledPages='{}'
const preferenceChanged='platform-favicon-mode-changed'
let sessionMode='page'

export function readFaviconMode(){
  try{
    const stored=localStorage.getItem(preferenceKey)
    return stored==='default'||stored==='hidden'?stored:'page'
  }catch{return sessionMode}
}

export function saveFaviconMode(mode){
  sessionMode=mode
  try{localStorage.setItem(preferenceKey,mode)}catch{/* Keep the choice for this tab. */}
  window.dispatchEvent(new Event(preferenceChanged))
}

export function subscribeToFaviconPreferences(callback){
  const storage=event=>{
    if(event.key===preferenceKey||event.key===disabledPagesKey||event.key===null||event.key.startsWith(colorKeyPrefix))callback()
  }
  window.addEventListener(preferenceChanged,callback)
  window.addEventListener('storage',storage)
  return()=>{
    window.removeEventListener(preferenceChanged,callback)
    window.removeEventListener('storage',storage)
  }
}

function pageIdentity(hash){
  const [rawPath,rawQuery]=hash.replace(/^#\/?/,'').split('?')
  const path=(rawPath.replace(/\/+$/,'')||'home').replace(/^(detective-wall\/[a-f0-9]{24})\/overview$/i,'$1')
  const query=new URLSearchParams(rawQuery)
  query.sort()
  const search=query.toString()
  return search?path+'?'+search:path
}

export const faviconColorScopes = ['page', 'section', 'browser']

function faviconColorKey(hash, scope){
  if (scope === 'browser') return colorKeyPrefix + 'browser'
  const identity = pageIdentity(hash)
  const path = scope === 'section' ? identity.split(/[/?]/)[0] :
    identity.replace(/^whiteboards\/(?=[a-f0-9]{24}$)/i, 'documents/')
  // Fingerprint the URL so bearer tokens from shared pages are never saved as keys.
  let fingerprint=14695981039346656037n
  for(const character of path){
    fingerprint=BigInt.asUintN(64,(fingerprint^BigInt(character.codePointAt(0)))*1099511628211n)
  }
  return colorKeyPrefix+(scope==='section'?'section:':'')+fingerprint.toString(16)
}

const pageLabels = {
  home: 'Home', 'admin/stats': 'Admin statistics', 'account/personalization': 'Personalization',
  'tutorial/pdf': 'PDF tutorial', 'documents/folder/inbox': 'Unfiled documents',
  'documents/folder/starred': 'Starred documents', 'documents/folder/trash': 'Document Trash',
  'documents/folder/shared': 'Shared with me', 'tasks/folder/starred': 'Starred tasks',
  'slide-restyler': 'Slide Restyler', 'shared-document': 'Shared document', 'shared-task-folder': 'Shared task folder',
}
const readable = value => value.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
export const faviconSettingsPages = [...new Set([...Object.keys(pages), ...Object.keys(pageLabels)])]
  .map(path => ({ path: '#/' + path, label: pageLabels[path] || readable(path) }))
  .sort((a, b) => a.label.localeCompare(b.label))

export function readDisabledFaviconPages() {
  try { return localStorage.getItem(disabledPagesKey) ?? '{}' }
  catch { return sessionDisabledPages }
}

export function disabledFaviconPageEntries(snapshot = readDisabledFaviconPages()) {
  try {
    return Object.entries(JSON.parse(snapshot)).filter(([key, label]) => /^[a-f0-9]{1,16}$/.test(key) && typeof label === 'string')
  } catch { return [] }
}

const disabledPageId = hash => faviconColorKey(hash, 'page').slice(colorKeyPrefix.length)
export const isPageFaviconDisabled = hash =>
  disabledFaviconPageEntries().some(([key]) => key === disabledPageId(hash))

function saveDisabledPages(entries) {
  sessionDisabledPages = JSON.stringify(Object.fromEntries(entries))
  try { localStorage.setItem(disabledPagesKey, sessionDisabledPages) }
  catch { /* Keep this choice in the current tab. */ }
  window.dispatchEvent(new Event(preferenceChanged))
}

export function enableFaviconPage(id) {
  saveDisabledPages(disabledFaviconPageEntries().filter(([key]) => key !== id))
}

export function setPageFaviconDisabled(hash, disabled, label) {
  const id = disabledPageId(hash)
  if (!disabled) { enableFaviconPage(id); return }
  const entries = new Map(disabledFaviconPageEntries())
  if (entries.has(id)) return
  const section = pageIdentity(hash).split(/[/?]/)[0]
  const name = label || faviconSettingsPages.find(page => page.path === hash)?.label ||
    `${pageLabels[section] || readable(section)} page (${id.slice(-6)})`
  entries.set(id, name.slice(0, 130))
  saveDisabledPages(entries)
}

const validColor=color=>typeof color==='string'&&/^#[a-f\d]{6}$/i.test(color)

export function readPageFaviconColor(hash, scope = 'page'){
  const key=faviconColorKey(hash, scope)
  if(sessionColors.has(key))return sessionColors.get(key)
  try{
    const color=localStorage.getItem(key)
    return validColor(color)?color:null
  }catch{return null}
}

export function savePageFaviconColor(hash,color,scope = 'page'){
  if (!faviconColorScopes.includes(scope)) return
  if(color!==null&&!validColor(color))return
  const key=faviconColorKey(hash, scope)
  try{
    if(color===null)localStorage.removeItem(key)
    else localStorage.setItem(key,color)
    sessionColors.delete(key)
  }catch{sessionColors.set(key,color)}
  window.dispatchEvent(new Event(preferenceChanged))
}

export function effectivePageFaviconColor(hash) {
  return faviconColorScopes.map(scope => readPageFaviconColor(hash, scope)).find(Boolean) || null
}

function iconForPage(hash){
  const segments=pageIdentity(hash).split('?')[0].split('/')
  const section=segments[0],subsection=segments.slice(0,2).join('/')
  return Object.hasOwn(pages,subsection)?pages[subsection]:Object.hasOwn(pages,section)?pages[section]:null
}

export const OPEN_PAGE_FAVICON_PICKER='open-page-favicon-picker'
export function openPageFaviconPicker(){
  window.dispatchEvent(new Event(OPEN_PAGE_FAVICON_PICKER))
}

export function previewPageFavicon(hash,color){
  const icon=iconForPage(hash)??defaultIcon
  return faviconUrl(color,icon[1])
}

export function defaultPageFaviconColor(hash){
  return (iconForPage(hash)??defaultIcon)[0]
}

export function updatePageFavicon(hash,mode,color){
  const link=document.getElementById('page-favicon')
  if(!link)return
  const icon=iconForPage(hash)
  const href=mode==='hidden'?link.dataset.hiddenHref:
    mode==='page'&&(icon||color)?faviconUrl(color??icon[0],(icon??defaultIcon)[1]):link.dataset.defaultHref
  if(link.getAttribute('href')!==href)link.setAttribute('href',href)
}

function faviconUrl(color,path){
  const [r,g,b]=color.slice(1).match(/../g).map(value=>parseInt(value,16))
  const stroke=r*.299+g*.587+b*.114>=156?'#18212d':'#fff'
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'+
    '<rect width="32" height="32" rx="7" fill="'+color+'"/>'+
    '<path transform="translate(4 4)" d="'+path+'" fill="none" stroke="'+stroke+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'+
    '</svg>'
  return 'data:image/svg+xml,'+encodeURIComponent(svg)
}
