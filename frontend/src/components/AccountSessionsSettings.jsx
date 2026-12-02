import PaginatedList from './ListPagination'
import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { readApiJson } from '../lib/apiResponse'
import { clearOfflineWorkspace } from '../lib/offlineWorkspace'

const devicesPath = '/api/auth/session/devices'

export default function AccountSessionsSettings() {
  const { token, endSession } = useAuth()
  const [sessions, setSessions] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [storageNotice, setStorageNotice] = useState('')
  const headers = { Authorization: 'Bearer ' + token }

  useEffect(() => {
    const controller = new AbortController()
    fetch(devicesPath, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', signal: controller.signal })
      .then(async response => {
        const data = await readApiJson(response)
        if (!response.ok) throw new Error(data.message || 'Could not load active sessions.')
        if (!controller.signal.aborted) setSessions(data)
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [token])

  async function revoke(session) {
    if (busy) return
    if (!session && !window.confirm('Sign out of Assignment Tracker on every device, including this one?')) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(session ? devicesPath + '/' + session._id : devicesPath, { method: 'DELETE', headers })
      if (!response.ok) throw new Error((await readApiJson(response)).message || 'Could not revoke the session.')
      if (!session || session.current) endSession()
      else setSessions(previous => previous.filter(item => item._id !== session._id))
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function clearDeviceStorage() {
    if (!window.confirm('Remove downloaded files and unsynced changes from this browser?')) return
    setBusy(true)
    setError('')
    setStorageNotice('')
    try { await clearOfflineWorkspace(token); setStorageNotice('Offline files and pending changes cleared from this browser.') }
    catch { setError('Could not clear offline storage. Check your browser site settings.') }
    finally { setBusy(false) }
  }

  return <section className="confirmation-settings" aria-label="Active sessions" aria-busy={busy}>
    <h3>Active sessions</h3>
    <p>Review signed-in browsers and sign out any session you no longer use.</p>
    {!sessions && !error && <p role="status">Loading sessions…</p>}
    {!!sessions?.length && <ul><PaginatedList items={sessions} label="Sessions" as="li">{session => <li key={session._id}>
      <strong>{session.current ? 'This browser' : session.device}</strong>
      <div>Last active {new Date(session.lastSeen).toLocaleString()}</div>
      <button type="button" disabled={busy} onClick={() => revoke(session)}>Sign out this session</button>
    </li>}</PaginatedList></ul>}
    <button type="button" disabled={busy} onClick={() => revoke(null)}>Sign out on all devices</button>
    <button type="button" disabled={busy} onClick={clearDeviceStorage}>Clear offline storage</button>
    {storageNotice && <p role="status">{storageNotice}</p>}
    {error && <p role="alert">{error}</p>}
  </section>
}
