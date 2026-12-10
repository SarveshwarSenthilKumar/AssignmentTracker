import { useEffect, useRef, useState } from 'react'
import TaskSchedule from './TaskSchedule'
import { readApiJson } from '../lib/apiResponse'

export default function StudyTaskFollowUp({ task, account, token, attempt, onSaved }) {
  const key = 'assignmenttracker:study-attempt:' + account + ':' + task._id
  const recorded = useRef(null)
  const [last, setLast] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) }
    catch { return null }
  })
  const [schedule, setSchedule] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [storageError, setStorageError] = useState(false)
  useEffect(() => {
    if (!attempt || recorded.current === attempt.id) return
    recorded.current = attempt.id
    const value = { ...attempt, at: new Date().toISOString() }
    setLast(value)
    try { localStorage.setItem(key, JSON.stringify(value)) }
    catch { setStorageError(true) }
  }, [attempt, key])

  async function complete() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/todos/' + task._id, {
        method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      })
      const saved = await readApiJson(response)
      if (!response.ok || saved.status !== 'completed') throw new Error(saved.message || 'Could not complete the task.')
      onSaved(saved)
      window.dispatchEvent(new Event('calendar-changed'))
    } catch (cause) { setError(cause.message) }
    finally { setBusy(false) }
  }

  return <section className="study-card" aria-label="Practice task">
    <h3>{task.text}</h3>
    {last && <p role="status">Last attempt · {new Date(last.at).toLocaleString()} · {last.correct} of {last.total} correct · {last.misses} missed</p>}
    {storageError && <p role="status">This browser could not save the attempt for later.</p>}
    {task.status === 'completed' ? <p role="status">Task completed.</p> : last && <div className="study-table-actions">
      <button type="button" disabled={busy || schedule} onClick={complete}>{busy ? 'Completing…' : 'Mark task complete'}</button>
      <button type="button" disabled={busy} aria-expanded={schedule} onClick={() => setSchedule(value => !value)}>Schedule another try</button>
    </div>}
    {schedule && task.status !== 'completed' && <TaskSchedule task={task} token={token} onSaved={onSaved}/>}
    {error && <p role="alert">{error}</p>}
  </section>
}
