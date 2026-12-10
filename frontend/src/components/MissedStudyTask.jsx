import { useRef, useState } from 'react'
import { studySourceHref } from '../lib/studySources'

export default function MissedStudyTask({ token, prompt, correction, sources = [], documents, followUp, onCreated, onClose }) {
  const existingSource = sources.find(source => source.kind === 'pdf')
  const [documentId, setDocumentId] = useState(existingSource?.documentId || '')
  const [page, setPage] = useState(String(existingSource?.page || 1))
  const [notes, setNotes] = useState(correction.slice(0, 4000))
  const [taskId, setTaskId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const requestId = useRef(null)

  async function save(event) {
    event.preventDefault()
    if (pending.current) return
    setError('')
    pending.current = true
    setBusy(true)
    try {
      const source = documentId ? studySourceHref({ kind: 'pdf', documentId, page: Number(page) }) : ''
      requestId.current ||= Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('')
      const practice = (await followUp()) + '?task=' + requestId.current
      const links = [source, practice].filter(Boolean).map(path => new URL(path, window.location.href).href)
      const response = await fetch('/api/todos', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offlineId: requestId.current,
          text: ('Study: ' + prompt.replace(/\s+/g, ' ')).slice(0, 160),
          description: 'Missed prompt\n' + prompt.slice(0, 1000) + '\n\nCorrection\n' + notes.trim(),
          links,
        }),
      })
      const task = await response.json()
      if (!response.ok || !task?._id) throw new Error(task?.message || 'Could not create your study task.')
      onCreated(task)
      setTaskId(task._id)
    } catch (cause) {
      setError(cause.message)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  if (taskId) return <div className="study-form" role="status">Study task created.
    <a href={'#/tasks/' + taskId} target="_blank" rel="noopener noreferrer">Open study task</a>
    <button type="button" onClick={onClose}>Done</button>
  </div>

  return <form className="study-form" onSubmit={save}>
    <h3>Create study task</h3>
    <fieldset className="study-answer-fields" disabled={busy}>
      <label>Your correction<textarea required maxLength={4000} value={notes} onChange={event => setNotes(event.target.value)} /></label>
      <label>Original PDF<select value={documentId} onChange={event => setDocumentId(event.target.value)}>
        <option value="">No PDF source</option>
        {existingSource && !documents.some(file => file._id === existingSource.documentId) &&
          <option value={existingSource.documentId}>Previously linked PDF</option>}
        {documents.map(file => <option key={file._id} value={file._id}>{file.name}</option>)}
      </select></label>
      {documentId && <label>Source page<input type="number" required min={1} max={10000} value={page} onChange={event => setPage(event.target.value)} /></label>}
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <div className="study-table-actions">
      <button type="submit" disabled={busy || !notes.trim()}>{busy ? 'Creating task…' : 'Save study task'}</button>
      <button type="button" disabled={busy} onClick={onClose}>Cancel</button>
    </div>
  </form>
}
