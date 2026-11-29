import { useEffect, useRef, useState } from 'react'
import AssistantMarkdown from './AssistantMarkdown'
import { studyRequest } from '../lib/study'
import { StudySourceLinks } from './StudySources'

export function AIStudyGrade({ questionId, token, onGraded, disabled }) {
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(null)
  useEffect(() => () => pending.current?.abort(), [])

  async function submit(event) {
    event.preventDefault()
    if (!answer.trim() || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const grade = await studyRequest(token, '/' + questionId + '/grade', {
        method: 'POST', body: JSON.stringify({ answer }), signal: controller.signal,
      })
      if (!controller.signal.aborted) { setResult(grade); onGraded?.(grade) }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message)
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function saveGrade() {
    if (!result?.proposalId || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      await studyRequest(token, '/' + questionId + '/confirm-grade', {
        method: 'POST', body: JSON.stringify({ proposalId: result.proposalId }), signal: controller.signal,
      })
      if (!controller.signal.aborted) setResult(previous => ({ ...previous, proposalId: null, saved: true }))
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message)
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return <div className="study-ai-grade">
    <form onSubmit={submit}>
      <label>Write your answer<textarea rows={4} maxLength={6000} required value={answer} disabled={busy || disabled}
        onChange={event => { setAnswer(event.target.value); setResult(null) }}/></label>
      <small>Gemini receives your answer, the saved question, and its rubric for safety review and grading.</small>
      <button type="submit" disabled={busy || disabled || !answer.trim()}>{busy ? 'Grading…' : 'Grade with AI'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {result && <div className="study-grade-result" role="status">
      <strong>{result.score === null ? 'Could not grade this answer' : 'AI score ' + result.score + '/100'}</strong>
      <p>AI confidence: {result.confidence}. Check the feedback against your rubric before relying on it.</p>
      <AssistantMarkdown content={result.feedback}/>
      {result.focus && <p>Practice next: {result.focus}</p>}
      {result.saved && <p>Reviewed grade saved for practice suggestions.</p>}
      {result.proposalId && <>
        <button type="button" disabled={busy || disabled} onClick={saveGrade}>Save reviewed grade</button>
        <button type="button" disabled={busy} onClick={() => setResult(null)}>Discard grade</button>
        <small>Revise your answer or update the saved rubric to request a new grade.</small>
      </>}
    </div>}
  </div>
}

export default function StudyAIPractice({ token, items, documents, notes, onClose }) {
  const [selected, setSelected] = useState([])
  const [focus, setFocus] = useState('')
  const [count, setCount] = useState(3)
  const [practiceDraft, setPracticeDraft] = useState(null)
  const [generated, setGenerated] = useState([])
  const [index, setIndex] = useState(0)
  const [graded, setGraded] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(null)
  useEffect(() => () => pending.current?.abort(), [])
  const weak = item => ['again', 'hard'].includes(item.review?.rating) || (item.aiGrade?.reviewed && Number.isFinite(item.aiGrade.score) && item.aiGrade.score < 70)
  const questions = items.filter(item => item.kind === 'question').sort((a, b) => Number(weak(b)) - Number(weak(a)))
  const suggested = questions.filter(weak).slice(0, 5)
  const current = generated[index]

  async function generate(event) {
    event.preventDefault()
    if (pending.current || (!focus.trim() && !selected.length)) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      const data = await studyRequest(token, '/practice/generate', {
        method: 'POST', body: JSON.stringify({ focus, count, referenceIds: selected }), signal: controller.signal,
      })
      if (!controller.signal.aborted) {
        setPracticeDraft(data)
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message)
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function savePractice() {
    if (!practiceDraft?.proposalId || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      const data = await studyRequest(token, '/practice/confirm', {
        method: 'POST', body: JSON.stringify({ proposalId: practiceDraft.proposalId }), signal: controller.signal,
      })
      if (!controller.signal.aborted) {
        setPracticeDraft(null)
        setGenerated(data.questions)
        select(0)
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message)
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  function select(index) {
    setIndex(index)
    setGraded(null)
    setRevealed(false)
  }

  return <section className="study-review" aria-label="AI practice">
    <header className="study-review-header"><div><h2>AI practice</h2><p>Generate short-answer questions tailored to what you need to practice.</p></div>
      <button type="button" disabled={busy} onClick={onClose}>Back to question bank</button>
    </header>
    <form className="study-form" onSubmit={generate}>
      <label>What do you want to practice?<textarea rows={2} maxLength={800} value={focus} disabled={busy}
        onChange={event => setFocus(event.target.value)} placeholder="e.g. When to use the chain rule instead of the product rule"/></label>
      {!!questions.length && <fieldset className="study-answer-fields" disabled={busy}>
        <legend>Use up to five saved questions as references</legend>
        <p>Questions with low confidence or recent scores below 70 appear first.</p>
        {!!suggested.length && <button type="button" onClick={() => setSelected(suggested.map(item => item._id))}>Use suggested weaknesses</button>}
        <div className="study-reference-list">{questions.map(item => <label className="study-reference-choice" key={item._id}>
          <input type="checkbox" checked={selected.includes(item._id)} disabled={!selected.includes(item._id) && selected.length >= 5}
            onChange={event => setSelected(previous => event.target.checked ? [...previous, item._id] : previous.filter(id => id !== item._id))}/>
          <span>{item.title}{weak(item) && <small> · Needs practice{item.aiGrade?.reviewed && item.aiGrade?.focus ? ' · ' + item.aiGrade.focus : ''}</small>}</span>
        </label>)}</div>
      </fieldset>}
      <label>Number of questions<select value={count} disabled={busy} onChange={event => setCount(Number(event.target.value))}>
        {[1, 2, 3, 4, 5].map(value => <option key={value}>{value}</option>)}</select></label>
      <p>Gemini receives your focus and selected questions and answers. Review the generated questions before saving them to your bank.</p>
      <button type="submit" disabled={busy || (!focus.trim() && !selected.length)}>{busy ? 'Generating…' : 'Generate questions'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
    {practiceDraft && <article>
      <h3>Review draft questions</h3>
      {practiceDraft.questions.map((question, index) => <div key={index}>
        <h4>{question.title}</h4>
        <AssistantMarkdown content={question.answer}/>
      </div>)}
      <button type="button" disabled={busy} onClick={savePractice}>Save reviewed questions</button>
      <button type="button" disabled={busy} onClick={() => setPracticeDraft(null)}>Discard draft</button>
    </article>}
    {current && <article>
      <p className="study-review-meta">Question {index + 1} of {generated.length} · {current.topic}</p>
      <h3>{current.title}</h3>
      <AIStudyGrade key={current._id} questionId={current._id} token={token} disabled={busy} onGraded={setGraded}/>
      {(graded || revealed) && <>
        <h4>Model answer</h4><AssistantMarkdown content={current.answer}/>
        <StudySourceLinks sources={current.sources} documents={documents} notes={notes}/>
      </>}
      <div className="study-review-actions">
        {!graded && !revealed && <button type="button" onClick={() => setRevealed(true)}>Reveal model answer</button>}
        <button type="button" disabled={index === 0} onClick={() => select(index - 1)}>Previous</button>
        <button type="button" disabled={index + 1 >= generated.length} onClick={() => select(index + 1)}>Next</button>
      </div>
    </article>}
  </section>
}
