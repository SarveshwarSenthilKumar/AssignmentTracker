import { useRef, useState, useSyncExternalStore } from 'react'
import { createDocument } from '../lib/createDocument'
import { clearLandingDemoCopy, landingDemoCopyChanged, readLandingDemoCopy } from '../lib/landingDemoCopy'

function subscribe(listener) {
  window.addEventListener(landingDemoCopyChanged, listener)
  return () => window.removeEventListener(landingDemoCopyChanged, listener)
}

export default function LandingDemoImport({ token, onSaved }) {
  const pending = useSyncExternalStore(subscribe, readLandingDemoCopy)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  if (!pending) return null

  async function save() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const bytes = Uint8Array.from(atob(pending), character => character.charCodeAt(0))
      const file = await createDocument({ token, name:'PDF editor demo', content:bytes, mime:'application/pdf', extension:'pdf' })
      clearLandingDemoCopy(pending)
      onSaved(file)
    } catch (failure) {
      setError(failure.message || 'Could not save your demo PDF. Try again.')
    } finally {
      setBusy(false)
      lock.current = false
    }
  }

  return <section className="app-inline-panel rounded-lg border p-4 my-4 space-y-2" aria-label="Import your demo PDF">
    <p>You have a demo PDF ready to save to your library.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="rounded border px-3 py-2" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save demo PDF'}</button>
      <button type="button" className="rounded border px-3 py-2" disabled={busy} onClick={() => clearLandingDemoCopy(pending)}>Discard copy</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </section>
}
