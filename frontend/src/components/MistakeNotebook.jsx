import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { changeMistakes, groupMistakes, mistakeCategories, readMistakes } from '../lib/mistakeNotebook'
import AssistantMarkdown from './AssistantMarkdown'

function MistakeForm({ entry, onSave, onClose }) {
  const [category, setCategory] = useState(entry.category || mistakeCategories[0])
  const [correction, setCorrection] = useState(entry.correction.slice(0, 4000))
  const [error, setError] = useState('')
  return <form className="study-form" onSubmit={event => {
    event.preventDefault()
    if (!correction.trim()) return
    try { onSave({ ...entry, category, correction: correction.trim() }) }
    catch (cause) { setError(cause.message || 'Could not save this mistake.') }
  }}>
    <label>Mistake category<select value={category} onChange={event => setCategory(event.target.value)}>
      {mistakeCategories.map(value => <option key={value}>{value}</option>)}
    </select></label>
    <label>Correction<textarea required maxLength={4000} value={correction} onChange={event => setCorrection(event.target.value)}/></label>
    {error && <p role="alert">{error}</p>}
    <div><button type="submit">Save correction</button><button type="button" onClick={onClose}>Cancel</button></div>
  </form>
}

export function SaveMistake({ prompt, correction }) {
  const { user } = useAuth()
  const [status, setStatus] = useState('')
  if (!user?.id) return null
  if (status === 'saved') return <p role="status">Saved to mistake notebook.</p>
  if (status !== 'open') return <button type="button" onClick={() => setStatus('open')}>Save to mistake notebook</button>
  return <MistakeForm entry={{ prompt: prompt.slice(0, 2000), correction }} onClose={() => setStatus('')} onSave={entry => {
    changeMistakes(localStorage, user.id, current => {
      if (current.length >= 250) throw new Error('The notebook is full. Remove an older correction first.')
      return [{ ...entry, id: crypto.randomUUID() }, ...current]
    })
    setStatus('saved')
  }}/>
}

export default function MistakeNotebook({ account, onClose }) {
  const [entries, setEntries] = useState(() => {
    try { return readMistakes(localStorage, account) }
    catch { return null }
  })
  const [editing, setEditing] = useState(null)
  const [practice, setPractice] = useState(null)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [missed, setMissed] = useState([])
  const [error, setError] = useState('')
  const card = practice?.[index]
  function start(cards) {
    setPractice(cards)
    setIndex(0)
    setRevealed(false)
    setMissed([])
  }
  function rate(correct) {
    if (!correct) setMissed(previous => [...previous, card])
    setIndex(index + 1)
    setRevealed(false)
  }

  return <section className="study-page" aria-label="Mistake notebook">
    <header className="study-banner"><div><h2>Mistake notebook</h2><p>Corrections saved in this browser.</p></div>
      <button type="button" onClick={onClose}>Back to question bank</button></header>
    {error && <p role="alert">{error}</p>}
    {practice ? <article className="study-card">
      {card ? <>
        <p role="status">{index + 1} of {practice.length} · {card.category}</p>
        <AssistantMarkdown content={card.prompt}/>
        {revealed ? <>
          <AssistantMarkdown content={card.correction}/>
          <button type="button" onClick={() => rate(false)}>Missed it</button>
          <button type="button" onClick={() => rate(true)}>Got it</button>
        </> : <button type="button" onClick={() => setRevealed(true)}>Reveal correction</button>}
      </> : <>
        <p role="status">{practice.length - missed.length} of {practice.length} correct</p>
        {!!missed.length && <button type="button" onClick={() => start(missed)}>Retry missed corrections</button>}
      </>}
      <button type="button" onClick={() => setPractice(null)}>Back to notebook</button>
    </article> : entries === null ? <p role="alert">Could not read the notebook from this browser.</p> : <>
      {!entries.length && <p>Save a missed answer from table practice or the Review Queue to get started.</p>}
      {groupMistakes(entries).map(([category, cards]) => <section key={category} className="study-card">
        <h3>{category} · {cards.length}</h3>
        <button type="button" onClick={() => { setEditing(null); start(cards) }}>Practice {category.toLowerCase()}</button>
        {cards.map(entry => <details key={entry.id}>
          <summary>{entry.prompt}</summary>
          {editing === entry.id ? <MistakeForm entry={entry} onClose={() => setEditing(null)} onSave={saved => {
            setEntries(changeMistakes(localStorage, account, current => current.map(item => item.id === saved.id ? saved : item)))
            setEditing(null)
          }}/> : <>
            <AssistantMarkdown content={entry.correction}/>
            <button type="button" onClick={() => setEditing(entry.id)}>Edit correction</button>
            <button type="button" onClick={() => {
              try { setEntries(changeMistakes(localStorage, account, current => current.filter(item => item.id !== entry.id))) }
              catch (cause) { setError(cause.message) }
            }}>Remove correction</button>
          </>}
        </details>)}
      </section>)}
    </>}
  </section>
}
