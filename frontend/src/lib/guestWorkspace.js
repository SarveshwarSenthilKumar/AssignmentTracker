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
