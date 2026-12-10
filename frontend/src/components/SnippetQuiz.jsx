import { useRef, useState } from 'react'
import { coverRectangle, missedCovers } from '../lib/snippetQuiz'

export default function SnippetQuiz({ item, onChange, onClose, pending }) {
  const covers = item.covers || []
  const [draft, setDraft] = useState(null)
  const gesture = useRef(null)
  const [session, setSession] = useState(null)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [results, setResults] = useState({})
  const active = session?.[index]
  const misses = missedCovers(session || [], results)
  const point = event => {
    const bounds = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height }
  }
  function start(next) {
    setSession(next)
    setIndex(0)
    setResults({})
    setRevealed(false)
  }
  function rate(correct) {
    setResults(previous => ({ ...previous, [active.id]: correct }))
    setIndex(index + 1)
    setRevealed(false)
  }

  return <section aria-label="Snippet quiz">
    <p>{session ? active ? 'Recall the covered answer, then reveal it.' : 'Practice complete.' : 'Drag over each answer you want to hide.'}</p>
    <div className={'snippet-quiz-image' + (!session ? ' is-editing' : '')}
      onPointerDown={event => {
        if (session || pending || event.button !== 0 || gesture.current) return
        event.currentTarget.setPointerCapture(event.pointerId)
        gesture.current = { id: event.pointerId, start: point(event) }
      }}
      onPointerMove={event => {
        if (gesture.current?.id === event.pointerId) setDraft(coverRectangle(gesture.current.start, point(event)))
      }}
      onPointerUp={event => {
        if (gesture.current?.id !== event.pointerId) return
        const area = coverRectangle(gesture.current.start, point(event))
        gesture.current = null
        setDraft(null)
        if (area && covers.length < 30) onChange(current => [...current, { ...area, id: crypto.randomUUID() }])
      }}
      onLostPointerCapture={event => {
        if (gesture.current?.id !== event.pointerId) return
        gesture.current = null
        setDraft(null)
      }}>
      <img src={item.dataUrl} alt="Snippet being studied" draggable={false}/>
      {(session ? active && !revealed ? [active] : [] : [...covers, ...(draft ? [draft] : [])]).map((area, position) =>
        <span key={area.id || 'draft'} className="snippet-quiz-cover" aria-hidden="true"
          style={{ left: area.x * 100 + '%', top: area.y * 100 + '%', width: area.width * 100 + '%', height: area.height * 100 + '%' }}>
          {session ? '?' : position + 1}
        </span>)}
    </div>
    {!session ? <div className="pdf-snippet-actions">
      {covers.map((cover, i) => <button key={cover.id} type="button" disabled={pending}
        onClick={() => onChange(current => current.filter(area => area.id !== cover.id))}>Remove cover {i + 1}</button>)}
      <button type="button" disabled={!covers.length || pending} onClick={() => start(covers)}>Start quiz</button>
    </div> : active ? <div className="pdf-snippet-actions">
      <span role="status">{index + 1} of {session.length}</span>
      {revealed ? <>
        <button type="button" onClick={() => rate(false)}>Missed it</button>
        <button type="button" onClick={() => rate(true)}>Got it</button>
      </> : <button type="button" onClick={() => setRevealed(true)}>Reveal answer</button>}
    </div> : <div className="pdf-snippet-actions">
      <span role="status">{session.length - misses.length} / {session.length} correct</span>
      {!!misses.length && <button type="button" onClick={() => start(misses)}>Practice misses</button>}
      <button type="button" onClick={() => setSession(null)}>Edit covers</button>
    </div>}
    <button type="button" onClick={onClose}>Back to tray</button>
  </section>
}
