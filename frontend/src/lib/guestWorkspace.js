const key = 'assignmenttracker:guest-workspace:v1'
const empty = { tasks:[], events:[], topics:[], notes:'', jobs:[] }
let opening

export function readGuestWorkspace() {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(key) || '{}') } }
  catch { return { ...empty } }
}

export function saveGuestWorkspace(state) {
  localStorage.setItem(key, JSON.stringify(state))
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

export const readGuestFile = id => operate('readonly', store => store.get(id))
export const saveGuestFile = file => operate('readwrite', store => store.put(file))
export const deleteGuestFile = id => operate('readwrite', store => store.delete(id))
export const listGuestFiles = () => operate('readonly', store => store.getAll())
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
        if (get.result?.kind !== 'pdf') return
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
