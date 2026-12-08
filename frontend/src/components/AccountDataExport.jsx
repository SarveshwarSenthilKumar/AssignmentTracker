import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { readApiJson } from '../lib/apiResponse'
import { downloadBlob } from '../lib/documentFormats'

export default function AccountDataExport({ token, documentsOnly = false, onClose }) {
  const lock = useRef(false)
  const request = useRef(null)
  const [open, setOpen] = useState(documentsOnly)
  const [password, setPassword] = useState('')
  const [lockPassword, setLockPassword] = useState('')
  const [requireLockPassword, setRequireLockPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const title = documentsOnly ? 'Download all documents' : 'Export account data'

  useEffect(() => () => request.current?.abort(), [token])

  function clear() {
    setOpen(false)
    setPassword('')
    setLockPassword('')
    setRequireLockPassword(false)
    setError('')
    onClose?.()
  }

  async function exportData(event) {
    event.preventDefault()
    if (lock.current) return
    lock.current = true
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(documentsOnly ? '/api/user/export/documents' : '/api/user/export', {
        method: 'POST', cache: 'no-store', signal: controller.signal,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, ...(requireLockPassword && { lockPassword }) }),
      })
      if (!response.ok) {
        const data = await readApiJson(response)
        if (data.code === 'EXPORT_LOCK_PASSWORD_REQUIRED') setRequireLockPassword(true)
        throw new Error(data.message || 'Could not prepare your data export.')
      }
      if (!response.headers.get('content-type')?.includes('application/zip')) {
        throw new Error('The export endpoint did not return a ZIP. Restart the updated backend and try again.')
      }
      const archive = await response.blob()
      if (controller.signal.aborted) return
      const filename = response.headers.get('content-disposition')?.match(/filename="(AssignmentTracker-(?:data|documents)-\d{4}-\d{2}-\d{2}\.zip)"/)?.[1]
      const saved = await downloadBlob(archive, filename || (documentsOnly ? 'AssignmentTracker-documents.zip' : 'AssignmentTracker-data.zip'))
      clear()
      setNotice(saved ? 'Account export downloaded.' : 'Download canceled.')
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message || 'Could not download your data export.')
    } finally {
      request.current = null
      lock.current = false
      setBusy(false)
    }
  }

  const headingId = documentsOnly ? 'document-export-title' : 'account-export-title'
  return <section className="my-4 rounded-xl border border-slate-600 bg-slate-800/40 p-4" aria-labelledby={headingId}>
    <h4 id={headingId} className="flex items-center gap-2 font-semibold"><Download size={17} aria-hidden="true" />{title}</h4>
    {documentsOnly
      ? <p className="mt-2 text-sm">Download your saved files in their original formats. The ZIP follows your library folders and includes a separate Trash folder for deleted files.</p>
      : <>
        <p className="mt-2 text-sm">Download one ZIP with your saved files, annotations, tasks, calendar, study tables, workspace settings, and other account records.</p>
        <p className="mt-1 text-sm">The export covers data saved to your account. Browser-only data uses its own export tools.</p>
      </>}
    {!open ? <button type="button" className="mt-4 rounded-lg border border-slate-500 px-3 py-2 text-sm"
      onClick={() => { setNotice(''); setOpen(true) }}>Export my data…</button> : <form className="mt-4 space-y-3" onSubmit={exportData} aria-busy={busy}>
      <label className="block text-sm">Account password
        <input className="mt-1 block rounded-lg p-2" type="password" autoComplete="current-password" maxLength={1024} autoFocus={documentsOnly}
          required disabled={busy} value={password} onChange={event => setPassword(event.target.value)} />
      </label>
      {requireLockPassword && <label className="block text-sm">Custom lock password
        <input className="mt-1 block rounded-lg p-2" type="password" autoComplete="off" maxLength={1024}
          required disabled={busy} value={lockPassword} onChange={event => setLockPassword(event.target.value)} />
      </label>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="rounded-lg border border-slate-500 px-3 py-2 text-sm disabled:opacity-50">
          {busy ? 'Preparing ZIP…' : 'Download ZIP'}
        </button>
        <button type="button" disabled={busy} className="rounded-lg px-3 py-2 text-sm disabled:opacity-50" onClick={clear}>Cancel</button>
      </div>
    </form>}
    {error && <p className="mt-2 text-sm text-red-400" role="alert">{error}</p>}
    {notice && <p className="mt-2 text-sm" role="status">{notice}</p>}
  </section>
}
