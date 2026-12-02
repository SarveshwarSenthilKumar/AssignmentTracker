import { useId, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import PaginatedList from './ListPagination'
import { studyRequest } from '../lib/study'

export default function StudyTopicChecklist({ topics, token, onSaved, loading }) {
  const id = useId()
  const [title, setTitle] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')
  const requestLock = useRef(false)
  const studied = topics.filter(topic => topic.studied).length

  const save = async (key, path, method, fields) => {
    if (requestLock.current) return false
    requestLock.current = true
    setPending(key)
    setError('')
    try {
      const topic = await studyRequest(token, path, { method, body: JSON.stringify(fields) })
      onSaved(topic)
      return true
    } catch (failure) {
      setError(failure.message)
      return false
    } finally {
      requestLock.current = false
      setPending(null)
    }
  }

  const addTopic = async event => {
    event.preventDefault()
    const name = title.trim()
    if (name && await save('new', '', 'POST', { title: name, kind: 'topic' })) setTitle('')
  }

  return (
    <section className="study-topic-checklist" aria-labelledby={id}>
      <header>
        <h3 id={id}>Study checklist</h3>
        <p role="status">{loading ? 'Loading topics…' : `${studied} of ${topics.length} studied`}</p>
      </header>
      <form onSubmit={addTopic}>
        <input aria-label="Study topic" placeholder="Add a topic to study" value={title}
          maxLength={500} readOnly={pending === 'new'} onChange={event => setTitle(event.target.value)} />
        <button type="submit" disabled={pending !== null || !title.trim()}>
          <Plus size={16} aria-hidden="true" />{pending === 'new' ? 'Adding…' : 'Add topic'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {topics.length > 0 && <ul>
        <PaginatedList items={topics} label="Study checklist" as="li" pageSize={15}>
          {topic => <li key={topic._id}>
            <label>
              <input type="checkbox" checked={!!topic.studied} aria-disabled={pending !== null}
                onChange={event => {
                  if (!requestLock.current) save(topic._id, `/${topic._id}`, 'PATCH', { studied: event.target.checked })
                }} />
              <span className={topic.studied ? 'is-studied' : undefined}>{topic.title}</span>
            </label>
          </li>}
        </PaginatedList>
      </ul>}
    </section>
  )
}
