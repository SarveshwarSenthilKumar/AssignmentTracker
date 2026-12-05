import { useId, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import PaginatedList from './ListPagination'
import { studyRequest } from '../lib/study'

export default function StudyTopicChecklist({ topics, token, onSaved, onToggle, loading, busy }) {
  const id = useId()
  const [title, setTitle] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const requestLock = useRef(false)
  const studied = topics.filter(topic => topic.studied).length

  async function addTopic(event) {
    event.preventDefault()
    const name = title.trim()
    if (!name || busy || requestLock.current) return
    requestLock.current = true
    setPending(true)
    setError('')
    try {
      const topic = await studyRequest(token, '', { method:'POST', body:JSON.stringify({ title:name, kind:'topic' }) })
      onSaved(topic)
      setTitle('')
    } catch (failure) {
      setError(failure.message)
    } finally {
      requestLock.current = false
      setPending(false)
    }
  }

  return (
    <section className="study-topic-checklist" aria-labelledby={id}>
      <header>
        <h3 id={id}>Study checklist</h3>
        <p role="status">{loading ? 'Loading topics…' : `${studied} of ${topics.length} studied`}</p>
      </header>
      <form onSubmit={addTopic}>
        <input aria-label="Study topic" placeholder="Add a topic to study" value={title}
          maxLength={500} readOnly={pending} onChange={event => setTitle(event.target.value)} />
        <button type="submit" disabled={pending || busy || !title.trim()}>
          <Plus size={16} aria-hidden="true" />{pending ? 'Adding…' : 'Add topic'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {topics.length > 0 && <ul>
        <PaginatedList items={topics} label="Study checklist" as="li" pageSize={15}>
          {topic => <li key={topic._id}>
            <label>
              <input type="checkbox" checked={!!topic.studied} aria-disabled={pending || busy}
                onChange={event => {
                  if (!requestLock.current && !busy) onToggle(topic, event.target.checked)
                }} />
              <span className={topic.studied ? 'is-studied' : undefined}>{topic.title}</span>
            </label>
          </li>}
        </PaginatedList>
      </ul>}
    </section>
  )
}
