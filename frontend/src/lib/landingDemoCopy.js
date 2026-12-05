import { blobBase64 } from './documentFormats'

const key = 'assignmenttracker:pending-demo-pdf'
export const landingDemoCopyChanged = 'assignmenttracker:landing-demo-copy'

export function readLandingDemoCopy() {
  try { return window.sessionStorage.getItem(key) } catch { return null }
}

export async function stageLandingDemoCopy(blob) {
  if (blob.size > 2 * 1024 * 1024) throw new Error('This PDF is too large to carry over. Download a copy and upload it after signing in.')
  const bytes = await blobBase64(blob)
  try { window.sessionStorage.setItem(key, bytes) }
  catch { throw new Error('This browser could not hold the PDF for sign-in. Download a copy instead.') }
  window.dispatchEvent(new Event(landingDemoCopyChanged))
}

export function clearLandingDemoCopy(expected) {
  if (readLandingDemoCopy() !== expected) return
  window.sessionStorage.removeItem(key)
  window.dispatchEvent(new Event(landingDemoCopyChanged))
}
