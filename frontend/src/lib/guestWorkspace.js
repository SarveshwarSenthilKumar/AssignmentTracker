const key = 'assignmenttracker:guest-workspace:v1'
export const guestExpiryKey = 'assignmenttracker:guest-expires-at'
const legacyExpiryKey = 'assignmenttracker:guest-legacy-expires-at'
const expiryChanged = 'assignmenttracker:guest-expiry-changed'
const retention = 24 * 60 * 60 * 1000
const empty = { tasks:[], events:[], topics:[], notes:'', jobs:[] }
let opening

export function guestExpiry() {
  try { return Number(localStorage.getItem(guestExpiryKey)) || 0 }
  catch { return 0 }
}

function clearGuestSettings() {
  localStorage.removeItem(key)
  localStorage.removeItem('assignmenttracker:guest-theme')
  localStorage.removeItem('home-stat-cards:local-guest-workspace')
}

export function startGuestWorkspace() {
  const expiresAt = guestExpiry()
  if (expiresAt > Date.now()) return expiresAt
  const next = Date.now() + retention
  try {
    if (expiresAt) clearGuestSettings()
    if (!localStorage.getItem(legacyExpiryKey)) localStorage.setItem(legacyExpiryKey, String(next))
    localStorage.setItem(guestExpiryKey, String(next))
    window.dispatchEvent(new Event(expiryChanged))
  } catch { /* The workspace can still be used in memory. */ }
  return next
}

export function readGuestWorkspace() {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(key) || '{}') } }
  catch { return { ...empty } }
}

export function saveGuestWorkspace(state, expiresAt) {
  requireActiveWorkspace(expiresAt)
  localStorage.setItem(key, JSON.stringify(state))
}

function requireActiveWorkspace(expiresAt) {
  if (expiresAt <= Date.now() || expiresAt !== guestExpiry()) throw new Error('This guest workspace has expired or storage is unavailable.')
}

function fileExpiry(file) {
  return file.expiresAt ?? (Number(localStorage.getItem(legacyExpiryKey)) || 0)
}

export async function purgeExpiredGuestData() {
  const expiresAt = guestExpiry()
  if (!expiresAt) return
  if (expiresAt <= Date.now()) clearGuestSettings()

  await operate('readwrite', store => {
    const request = store.openCursor()
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) return
      if (fileExpiry(cursor.value) <= Date.now()) cursor.delete()
      cursor.continue()
    }
    return request
  })
}

export function watchGuestExpiry() {
  let timer
  function schedule() {
    window.clearTimeout(timer)
    const remaining = guestExpiry() - Date.now()
    if (remaining > 0) timer = window.setTimeout(schedule, remaining)
    void purgeExpiredGuestData().catch(() => {
      // Storage can be temporarily unavailable. Retry when the app regains focus.
    })
  }
  function sync(event) {
    if (event.key === guestExpiryKey) schedule()
  }
  try {
    if (!guestExpiry() && localStorage.getItem(key) !== null) startGuestWorkspace()
  } catch { /* Browser storage may be disabled. */ }
  schedule()
  window.addEventListener(expiryChanged, schedule)
  window.addEventListener('storage', sync)
  window.addEventListener('focus', schedule)
  window.addEventListener('pageshow', schedule)
  return () => {
    window.clearTimeout(timer)
    window.removeEventListener(expiryChanged, schedule)
    window.removeEventListener('storage', sync)
    window.removeEventListener('focus', schedule)
    window.removeEventListener('pageshow', schedule)
  }
}

function database() {
  if (!opening) {
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open('assignmenttracker-guest', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('files', { keyPath:'id' })
      request.onsuccess = () => {
        request.result.onversionchange = () => { request.result.close(); opening = null }
        resolve(request.result)
      }
      request.onerror = () => reject(request.error)
    }).catch(error => { opening = null; throw error })
  }
  return opening
}

async function operate(mode, action) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('files', mode)
    const request = action(transaction.objectStore('files'))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error || request.error)
    transaction.onerror = () => reject(transaction.error || request.error)
  })
}

export async function readGuestFile(id) {
  const file = await operate('readonly', store => store.get(id))
  return file && fileExpiry(file) > Date.now() ? file : undefined
}
export const saveGuestFile = (file, expiresAt) => operate('readwrite', store => {
  requireActiveWorkspace(expiresAt)
  return store.put({ ...file, expiresAt })
})
export const deleteGuestFile = id => operate('readwrite', store => store.delete(id))
export async function listGuestFiles() {
  await purgeExpiredGuestData()
  return (await operate('readonly', store => store.getAll())).filter(file => fileExpiry(file) > Date.now())
}
export function guestFileSummary({ id, name, originalName, starred, iconColor, createdAt, updatedAt, deletedAt }) {
  return { _id:id, name, originalName:originalName || name, mimeType:'application/pdf', starred, iconColor, createdAt, updatedAt, deletedAt }
}

export async function updateGuestFiles(ids, patch) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('files', 'readwrite')
    const store = transaction.objectStore('files')
    const changed = []
    for (const id of new Set(ids)) {
      const get = store.get(id)
      get.onsuccess = () => {
        if (get.result?.kind !== 'pdf' || fileExpiry(get.result) <= Date.now()) return
        store.put({ ...get.result, ...patch })
        changed.push(id)
      }
    }
    transaction.oncomplete = () => resolve(changed)
    transaction.onabort = () => reject(transaction.error || new Error('Could not update the library.'))
  })
}

export async function guestLibraryRequest(path, method, body) {
  if (method === 'GET' && path.startsWith('/api/pdfs?')) return (await listGuestFiles()).filter(file => file.kind === 'pdf').map(guestFileSummary)
  if (method === 'GET' && path === '/api/pdf-folders') return []
  const now = new Date().toISOString()
  if (method === 'POST' && path === '/api/documents/actions' && ['trash','restore'].includes(body.action)) {
    const deletedAt = body.action === 'trash' ? now : null
    return { ids:await updateGuestFiles(body.ids,{ deletedAt, updatedAt:now }), deletedAt }
  }
  const match = /^\/api\/pdfs\/([^/]+)(?:\/(star|icon-color|permanent))?$/.exec(path)
  if (match) {
    const [, id, action] = match
    if (method === 'DELETE' && action === 'permanent') {
      await deleteGuestFile(id)
      return {}
    }
    if (method === 'PUT') {
      const fields = action === 'star' ? { starred:body.starred } : action === 'icon-color' ? { iconColor:body.color } : { name:body.name }
      if (!(await updateGuestFiles([id], { ...fields, updatedAt:now })).length) throw new Error('This document is no longer available.')
      return fields
    }
  }
  throw new Error('This action is available in the signed-in workspace.')
}
