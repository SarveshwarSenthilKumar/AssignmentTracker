import { tableAttempt } from '../lib/studyTaskFollowUp'
import { SaveMistake } from './MistakeNotebook'
import { lazy, memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, Flame, HelpCircle, Layers, Shuffle, Target, Trash2, Trophy, X } from 'lucide-react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { formatPracticeTable, formulaSheetMarkdown, formulaTableMarkdown, parsePracticeTable, practiceMathParts, practiceMissKey, shuffle, tableFromClipboard } from '../lib/studyTablePractice'
import { studyRequest } from '../lib/study'
import MissedStudyTask from './MissedStudyTask'
import StudyPracticeTime from './StudyPracticeTime'
import './StudyTablePractice.css'

const FormulaSheetEditor = lazy(() => import('./FormulaSheetEditor'))

const Cell = memo(function Cell({ value }) {
  return <span className="study-table-cell">{practiceMathParts(value).map((part, index) => {
    if (part.text !== undefined) return <span key={index}>{part.text}</span>
    const html = katex.renderToString(part.latex, {
      trust: false, throwOnError: false, strict: 'ignore', maxExpand: 1000, maxSize: 20,
    })
    return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />
  })}</span>
})

const defaultLayout = { shufflePrompts: true, shuffleAnswers: true, promptsOnRight: false }

function moveChoice(items, index, offset) {
  const next = [...items]
  ;[next[index], next[index + offset]] = [next[index + offset], next[index]]
  return next
}

function OrderButtons({ index, count, label, onMove }) {
  return <div className="study-practice-order">
    <button type="button" disabled={index === 0} aria-label={`Move ${label} earlier`} onClick={() => onMove(-1)}><ArrowUp size={15} aria-hidden="true" /></button>
    <button type="button" disabled={index === count - 1} aria-label={`Move ${label} later`} onClick={() => onMove(1)}><ArrowDown size={15} aria-hidden="true" /></button>
  </div>
}

function LayoutControls({ layout, onChange, matching = true }) {
  return <>
    <label><input type="checkbox" checked={layout.shufflePrompts}
      onChange={event => onChange('shufflePrompts', event.target.checked)} />{matching ? 'Shuffle prompts and flashcards' : 'Shuffle flashcards'}</label>
    {matching && <>
      <label><input type="checkbox" checked={layout.shuffleAnswers}
        onChange={event => onChange('shuffleAnswers', event.target.checked)} />Shuffle choices within each answer column</label>
      <label><input type="checkbox" checked={layout.promptsOnRight}
        onChange={event => onChange('promptsOnRight', event.target.checked)} />Place prompts on the right</label>
    </>}
  </>
}

function makeSession(cards, mode, answerLabels, layout, { count = cards.length, previous = [], reviewIds } = {}) {
  const shuffled = layout.shufflePrompts ? shuffle(cards) : cards
  if (layout.shufflePrompts && shuffled.length > 1 && previous.length === count &&
      shuffled.slice(0, count).every((card, index) => card.id === previous[index].id)) {
    shuffled.push(shuffled.shift())
  }
  const selected = shuffled.slice(0, count)
  const groups = mode === 'matching' ? answerLabels.map((label, column) => {
    const choices = selected.filter(item => item.answers[column])
      .map(item => ({ id: item.id, value: item.answers[column] }))
    return { label, column, choices: layout.shuffleAnswers ? shuffle(choices) : choices.sort((a, b) => a.id - b.id) }
  }).filter(group => group.choices.length) : []
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join('')
  return { id, mode, cards: selected, groups, answerLabels, reviewIds }
}

const emptyScore = { correct: 0, attempts: 0, streak: 0, best: 0 }

function PracticeScore({ completed, total, correct, attempts, streak, best, label }) {
  return <div className="study-practice-score">
    <div className="study-practice-stats">
      <div><Layers size={16} aria-hidden="true" /><span>{label}</span><strong>{completed}/{total}</strong></div>
      <div><Target size={16} aria-hidden="true" /><span>Accuracy</span><strong>{attempts ? `${Math.round(100 * correct / attempts)}%` : '—'}</strong><small>{correct} of {attempts} {label === 'Matched' ? 'attempts correct' : 'rated as known'}</small></div>
      {streak !== undefined && <div><Flame size={16} aria-hidden="true" /><span>Streak</span><strong>{streak}</strong><small>Best {best}</small></div>}
    </div>
    <progress aria-label={label} value={completed} max={total} />
  </div>
}

function MatchConnections({ boardRef, matches, prompts, groups, arranging, promptsOnRight }) {
  const [lines, setLines] = useState([])

  useLayoutEffect(() => {
    const board = boardRef.current
    if (!board) return
    function measure() {
      const bounds = board.getBoundingClientRect()
      const next = []
      for (const [column, group] of Object.entries(matches)) {
        for (const [promptId, answerId] of Object.entries(group)) {
          const prompt = board.querySelector(`[data-match-prompt="${promptId}"]`)
          const answer = board.querySelector(`[data-match-answer="${column}-${answerId}"]`)
          if (!prompt || !answer) continue
          const from = prompt.getBoundingClientRect()
          const to = answer.getBoundingClientRect()
          const leftToRight = from.left < to.left
          const x1 = (leftToRight ? from.right + 3 : from.left - 3) - bounds.left
          const y1 = from.top + from.height / 2 - bounds.top
          const x2 = (leftToRight ? to.left - 3 : to.right + 3) - bounds.left
          const y2 = to.top + to.height / 2 - bounds.top
          const middle = (x1 + x2) / 2
          next.push({ key: `${promptId}-${column}`, x1, y1, x2, y2, middle, hue: (Number(promptId) * 137 + 166) % 360 })
        }
      }
      setLines(next)
    }

    measure()
    if (!Object.keys(matches).length) return
    const observer = new ResizeObserver(measure)
    observer.observe(board)
    board.querySelectorAll('section').forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [boardRef, matches, prompts, groups, arranging, promptsOnRight])

  return <svg className="study-match-connections" aria-hidden="true" focusable="false">
    {lines.map(({ key, x1, y1, x2, y2, middle, hue }) => (
      <g key={key} style={{ '--match-hue': hue }}>
        <path d={`M ${x1} ${y1} C ${middle} ${y1}, ${middle} ${y2}, ${x2} ${y2}`} />
        <circle cx={x1} cy={y1} r="3" />
        <circle cx={x2} cy={y2} r="3" />
      </g>
    ))}
  </svg>
}

function MatchingBoard({ prompts, groups, promptLabel, promptsOnRight, onAttempt, onMove }) {
  const boardRef = useRef(null)
  const [arranging, setArranging] = useState(false)
  const [selected, setSelected] = useState(null)
  const [matches, setMatches] = useState({})
  const [feedback, setFeedback] = useState(null)
  const goal = groups.reduce((count, group) => count + group.choices.length, 0)
  const matched = Object.values(matches).reduce((count, group) => count + Object.keys(group).length, 0)
  const complete = matched === goal
  const finishedPrompt = (item, progress) => item.answers.every((answer, column) =>
    !answer || Object.hasOwn(progress[column] || {}, item.id))

  function match(column, choice) {
    if (!selected) {
      setFeedback({ text: 'Select a prompt first.' })
      return
    }
    const group = matches[column] || {}
    // Equal-looking prompts can be matched in either order.
    const candidates = [selected, ...prompts.filter(item => item.id !== selected.id && item.prompt === selected.prompt)]
    const available = candidates.filter(item => !Object.hasOwn(group, item.id) && item.answers[column])
    if (!available.length) {
      setFeedback({ text: 'This prompt has no remaining matches in that column.' })
      return
    }
    const prompt = available.find(item => item.answers[column] === choice.value)
    if (!prompt) {
      onAttempt(false, { card: available[0], column, chosen: choice.value })
      setFeedback({ kind: 'incorrect', column, id: choice.id, text: 'Try again. Your prompt is still selected.' })
      return
    }
    const next = { ...matches, [column]: { ...group, [prompt.id]: choice.id } }
    setMatches(next)
    if (finishedPrompt(selected, next)) setSelected(null)
    onAttempt(true)
    setFeedback({ kind: 'correct', text: matched + 1 === goal ? 'All answers matched.' : 'Correct match!' })
  }

  return <>
    <p>{prompts.length} {prompts.length === 1 ? 'prompt' : 'prompts'} on this board. Select a prompt, then find its match in each answer column.</p>
    <div className="study-practice-feedback" data-feedback={feedback?.kind} role="status">
      {feedback?.kind === 'correct' ? <Check size={18} aria-hidden="true" /> :
        feedback?.kind === 'incorrect' ? <X size={18} aria-hidden="true" /> : <HelpCircle size={18} aria-hidden="true" />}
      <span>{feedback?.text || (selected ? 'Matching' : 'Choose a prompt to begin.')}</span>
      {selected && <Cell value={selected.prompt} />}
    </div>
    <button type="button" aria-pressed={arranging} onClick={() => setArranging(value => !value)}>
      {arranging ? 'Done arranging' : 'Arrange choices'}
    </button>
    {arranging && <p>Use the arrows to move a choice up or down. Your matches stay connected.</p>}
    <div className="study-table-match" data-prompts-right={promptsOnRight} ref={boardRef}>
      <MatchConnections boardRef={boardRef} matches={matches} prompts={prompts} groups={groups}
        arranging={arranging} promptsOnRight={promptsOnRight} />
      <section aria-label="Prompts"><h3><Cell value={promptLabel} /></h3>
        {prompts.map((item, index) => {
          const done = finishedPrompt(item, matches)
          const required = item.answers.filter(Boolean).length
          const found = item.answers.filter((answer, column) => answer && Object.hasOwn(matches[column] || {}, item.id)).length
          return <div className="study-practice-choice" key={item.id}>
          <button type="button" data-match-prompt={item.id}
            aria-pressed={selected?.id === item.id} data-result={done ? 'correct' : undefined}
            disabled={done || arranging} onClick={() => { setSelected(item); setFeedback(null) }}>
            <Cell value={item.prompt} /><span>{done ? <><Check size={14} aria-hidden="true" />Matched</> : `${found}/${required}`}</span>
          </button>
          {arranging && <OrderButtons index={index} count={prompts.length} label={`prompt ${index + 1}`}
            onMove={offset => onMove(null, index, offset)} />}
          </div>
        })}
      </section>
      <div className="study-table-answer-groups">
        {groups.map(({ column, choices, label }) => {
          const used = Object.values(matches[column] || {})
          return <section key={column} aria-labelledby={`study-table-answer-${column}`}>
            <h3 id={`study-table-answer-${column}`}><Cell value={label} /></h3>
            {choices.map((choice, index) => {
              const done = used.includes(choice.id)
              const incorrect = feedback?.kind === 'incorrect' && feedback.column === column && feedback.id === choice.id
              return <div className="study-practice-choice" key={choice.id}>
              <button type="button" disabled={done || arranging} data-match-answer={`${column}-${choice.id}`}
                data-result={done ? 'correct' : incorrect ? 'incorrect' : undefined} onClick={() => match(column, choice)}>
                <Cell value={choice.value} />
                {done && <span><Check size={14} aria-hidden="true" />Matched</span>}
                {incorrect && <span><X size={14} aria-hidden="true" />Try again</span>}
              </button>
              {arranging && <OrderButtons index={index} count={choices.length} label={`answer ${index + 1} in column ${column + 1}`}
                onMove={offset => onMove(column, index, offset)} />}
              </div>
            })}
          </section>
        })}
      </div>
    </div>
    {complete && <div className="study-practice-finish"><Trophy size={22} aria-hidden="true" />
      <strong>Practice complete!</strong>
    </div>}
  </>
}

function Flashcards({ cards, promptLabel, answerLabels, ratings, onRate, finished, onFinish }) {
  const [activeId, setActiveId] = useState(cards[0].id)
  const [revealed, setRevealed] = useState(false)
  const index = cards.findIndex(card => card.id === activeId)
  const card = cards[index]
  const rated = Object.keys(ratings).length
  const known = Object.values(ratings).filter(Boolean).length
  function goTo(next) {
    setActiveId(cards[next].id)
    setRevealed(false)
  }
  return <>
    <PracticeScore completed={rated} total={cards.length} correct={known} attempts={rated} label="Cards rated" />
    <div className="study-table-card" data-revealed={revealed}>
      <div className="study-practice-card-meta"><BookOpen size={17} aria-hidden="true" /><span role="status">Card {index + 1} of {cards.length}</span></div>
      <h3><Cell value={promptLabel} /></h3>
      <p className="study-practice-card-prompt"><Cell value={card.prompt} /></p>
      {revealed && <div className="study-practice-card-answers">
        {card.answers.map((answer, column) => answer && <div key={column}>
          <h3><Cell value={answerLabels[column]} /></h3><p><Cell value={answer} /></p>
        </div>)}
      </div>}
    </div>
    <div className="study-table-actions">
      <button type="button" disabled={index === 0} onClick={() => goTo(index - 1)}>Previous</button>
      <button type="button" className="study-practice-primary" aria-expanded={revealed} onClick={() => setRevealed(value => !value)}>{revealed ? 'Hide answer' : 'Reveal answer'}</button>
      <button type="button" disabled={index === cards.length - 1} onClick={() => goTo(index + 1)}>Next</button>
    </div>
    {revealed && <div className="study-table-actions" role="group" aria-label="Rate your recall">
      <button type="button" disabled={finished} aria-pressed={ratings[card.id] === true} data-result={ratings[card.id] === true ? 'correct' : undefined}
        onClick={() => onRate(card.id, true)}><Check size={17} aria-hidden="true" /> I knew it</button>
      <button type="button" disabled={finished} aria-pressed={ratings[card.id] === false} data-result={ratings[card.id] === false ? 'incorrect' : undefined}
        onClick={() => onRate(card.id, false)}><X size={17} aria-hidden="true" /> Needs practice</button>
    </div>}
    {rated === cards.length && <div className="study-practice-finish"><Trophy size={22} aria-hidden="true" />
      {finished ? <strong>Deck complete!</strong> : <button type="button" className="study-practice-primary" onClick={onFinish}>Finish and review misses</button>}
    </div>}
  </>
}

function TroubleSpots({ history, cards, promptLabel, answerLabels, onPractice }) {
  const [spots, setSpots] = useState([])

  useEffect(() => {
    let current = true
    const counts = new Map(history.map(item => [item.key, item.count]))
    setSpots([])
    async function load() {
      const candidates = cards.flatMap(card => [
        { card }, ...card.answers.flatMap((answer, column) => answer ? [{ card, column }] : []),
      ])
      const rows = await Promise.all(candidates.map(async item => ({
        ...item, count: counts.get(await practiceMissKey(item.card, promptLabel, answerLabels, item.column)) || 0,
      })))
      if (current) setSpots(rows.filter(item => item.count > 0).sort((a, b) => b.count - a.count))
    }
    if (history.length && cards.length && globalThis.crypto?.subtle) void load().catch(() => {})
    return () => { current = false }
  }, [history, cards, promptLabel, answerLabels])

  if (!spots.length) return null
  const ids = [...new Set(spots.map(({ card }) => card.id))]
  return <details className="study-practice-live-settings study-table-answer-options">
    <summary>Miss history · {ids.length} {ids.length === 1 ? 'prompt' : 'prompts'}</summary>
    <div className="study-table-actions">
      <button type="button" onClick={() => onPractice(ids, 'matching')}>Practice missed prompts</button>
      <button type="button" onClick={() => onPractice(ids, 'flashcards')}>Review as flashcards</button>
    </div>
    <ul className="study-practice-misses">
      {spots.map(({ card, column, count }) => <li key={`${card.id}-${column}`}>
        <Cell value={card.prompt} />
        <span>{column === undefined ? 'Flashcard recall' : <Cell value={answerLabels[column]} />}</span>
        <strong>Missed in {count} {count === 1 ? 'session' : 'sessions'}</strong>
      </li>)}
    </ul>
  </details>
}

function MissReview({ misses, answerLabels, onPractice, saveError, onRetry, createTask, renderTask }) {
  const [taskKey, setTaskKey] = useState(null)
  if (!misses.length) return <p role="status">No misses this session.</p>
  const ids = [...new Set(misses.map(({ card }) => card.id))]
  return <section className="study-practice-score" aria-label="Review missed prompts">
    <h3>{ids.length} missed {ids.length === 1 ? 'prompt' : 'prompts'}</h3>
    <div className="study-table-actions">
      <button type="button" className="study-practice-primary" onClick={() => onPractice(ids)}>Practice my misses</button>
    </div>
    <details>
      <summary>Review answers</summary>
      <ul className="study-practice-misses">
        {misses.map(({ card, column, chosen }) => <li key={`${card.id}-${column}`}>
          <strong><Cell value={card.prompt} /></strong>
          {column === undefined ? card.answers.map((answer, index) => answer && <div key={index}>
            <Cell value={answerLabels[index]} /><Cell value={answer} />
          </div>) : <>
            <Cell value={answerLabels[column]} />
            <div>Last choice <Cell value={chosen} /></div>
            <div>Correct answer <Cell value={card.answers[column]} /></div>
          </>}
          <SaveMistake prompt={column === undefined ? card.prompt : card.prompt + ' · ' + answerLabels[column]}
            correction={column === undefined ? card.answers.filter(Boolean).join('\n\n') : card.answers[column]}/>
          {createTask && <button type="button" onClick={() => setTaskKey(card.id + '-' + column)}>Create study task</button>}
          {taskKey === card.id + '-' + column && renderTask({ card, column }, () => setTaskKey(null))}
        </li>)}
      </ul>
    </details>
    {saveError && <div role="alert">{saveError} <button type="button" onClick={onRetry}>Retry saving history</button></div>}
  </section>
}

export default function StudyTablePractice({ token, onClose, documents, onTaskCreated, followUp, renderTaskFollowUp }) {
  const [source, setSource] = useState('')
  const [table, setTable] = useState(null)
  const [columns, setColumns] = useState({ prompt: 0, answers: [1] })
  const [layout, setLayout] = useState(defaultLayout)
  const [showTimer, setShowTimer] = useState(false)
  const [showClock, setShowClock] = useState(false)
  const [timerMinutes, setTimerMinutes] = useState('5')
  const [practiceCount, setPracticeCount] = useState('')
  const [session, setSession] = useState(null)
  const [shuffleCount, setShuffleCount] = useState(0)
  const [score, setScore] = useState(emptyScore)
  const [matchingMisses, setMatchingMisses] = useState({})
  const [ratings, setRatings] = useState({})
  const [finishedFlashcards, setFinishedFlashcards] = useState(false)
  const [historyError, setHistoryError] = useState(null)
  const [error, setError] = useState('')
  const [editRows, setEditRows] = useState(false)
  const [savedTables, setSavedTables] = useState([])
  const [libraryLoading, setLibraryLoading] = useState(true)
  const [savedTable, setSavedTable] = useState(null)
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetDraft, setSheetDraft] = useState(null)
  const saveLock = useRef(false)
  const historyRequests = useRef(new Set())
  const practiceHeading = useRef(null)
  const cards = useMemo(() => (table?.rows || []).map((row, id) => ({
    id, prompt: row[columns.prompt], answers: columns.answers.map(column => row[column]),
  })).filter(card => card.prompt && card.answers.some(Boolean)), [table, columns])
  const answerLabels = useMemo(() => columns.answers.map(column => table?.headers[column]), [table, columns.answers])
  const selectedCount = Number(practiceCount) < cards.length ? practiceCount : ''
  const promptLabel = table?.headers[columns.prompt]
  const matchGoal = session?.cards.reduce((sum, card) => sum + card.answers.filter(Boolean).length, 0)
  const misses = session?.mode === 'matching'
    ? Object.values(matchingMisses)
    : (session?.cards || []).filter(card => ratings[card.id] === false).map(card => ({ card }))
  const complete = session && (session.mode === 'matching' ? score.correct === matchGoal : finishedFlashcards)

  useEffect(() => {
    const request = new AbortController()
    setLibraryLoading(true)
    studyRequest(token, '/tables', { signal: request.signal }).then(data => {
      if (!Array.isArray(data)) throw new Error('Could not read your saved tables.')
      if (!request.signal.aborted) setSavedTables(data)
    }).catch(failure => {
      if (!request.signal.aborted) setError(failure.message)
    }).finally(() => {
      if (!request.signal.aborted) setLibraryLoading(false)
    })
    return () => request.abort()
  }, [token])

  const openedFollowUp = useRef(false)
  const followUpRoute = followUp?.[0]
  useEffect(() => {
    if (!followUpRoute || libraryLoading || openedFollowUp.current) return
    let active = true
    async function resume() {
      const [, , id, key, mode, selection] = followUp
      const item = savedTables.find(entry => entry._id === id)
      if (!item || !selection) throw new Error('This saved practice table is no longer available.')
      const [prompt, ...answers] = selection.split('-').map(Number)
      if ([prompt, ...answers].some(index => index >= item.headers.length)) throw new Error('The practice columns have changed.')
      const labels = answers.map(index => item.headers[index])
      const pool = item.rows.map((row, id) => ({ id, prompt: row[prompt], answers: answers.map(index => row[index]) }))
        .filter(card => card.prompt && card.answers.some(Boolean))
      const keys = await Promise.all(pool.map(card => practiceMissKey(card, item.headers[prompt], labels)))
      if (!active) return
      openedFollowUp.current = true
      openSaved(item)
      const index = keys.indexOf(key)
      if (index < 0) {
        setError('This prompt has changed or was removed. Choose a prompt from the saved table to continue.')
        return
      }
      setColumns({ prompt, answers })
      const card = pool[index]
      beginSession(makeSession([card], mode, labels, defaultLayout, { reviewIds: [card.id] }))
    }
    resume().catch(cause => { if (active) setError(cause.message) })
    return () => { active = false }
  }, [followUpRoute, libraryLoading, savedTables])

  async function taskFollowUp(card) {
    const key = await practiceMissKey(card, promptLabel, session.answerLabels)
    return ['#/study/table-practice', savedTable._id, key, session.mode, [columns.prompt, ...columns.answers].join('-')].join('/')
  }

  async function load(event) {
    event.preventDefault()
    if (saveLock.current || libraryLoading) return
    try {
      const imported = parsePracticeTable(source)
      const defaults = { prompt: 0, answers: [1] }
      const nextLayout = savedTable ? layout : defaultLayout
      const name = title.trim() || imported.headers.slice(0, 3)
        .map(header => header.replace(/\s+\\{1,2}\([\s\S]*$/, ''))
        .join(' / ').slice(0, 120).trim() || 'Study table'
      setTable(imported)
      if (!savedTable) setSheetDraft(null)
      setTitle(name)
      setColumns(defaults)
      setLayout(nextLayout)
      setPracticeCount('')
      setEditRows(false)
      await persistTable({ ...imported, title: name, ...defaults, ...nextLayout, practiceCount: 0 }, savedTable)
    } catch (failure) { setError(failure.message) }
  }

  function paste(event) {
    const tableText = tableFromClipboard(event.clipboardData.getData('text/html'))
    if (!tableText) return
    event.preventDefault()
    if (tableText.length > 24000) {
      setError('Use a table of up to 24,000 characters.')
      return
    }
    setSource(tableText)
    setError('')
  }

  function changePrompt(prompt) {
    setColumns(previous => {
      const answers = previous.answers.filter(column => column !== prompt)
      return { prompt, answers: answers.length ? answers : [previous.prompt] }
    })
    setError('')
  }

  function toggleAnswer(column) {
    setColumns(previous => ({
      ...previous,
      answers: previous.answers.includes(column)
        ? previous.answers.filter(value => value !== column)
        : [...previous.answers, column],
    }))
    setError('')
  }

  function removeCell(rowIndex, column) {
    const rows = column === columns.prompt
      ? table.rows.filter((_, index) => index !== rowIndex)
      : table.rows.map((row, index) => index === rowIndex ? row.map((value, cell) => cell === column ? '' : value) : row)
    setTable({ ...table, rows })
    setSource(formatPracticeTable({ ...table, rows }))
    setError('')
    setNotice('')
  }

  function openSaved(item) {
    const next = { headers: item.headers, rows: item.rows }
    setSavedTable(item)
    setTitle(item.title)
    setTable(next)
    setSheetDraft(null)
    setSource(formatPracticeTable(next))
    setColumns({ prompt: item.prompt, answers: item.answers })
    setLayout({
      shufflePrompts: item.shufflePrompts ?? defaultLayout.shufflePrompts,
      shuffleAnswers: item.shuffleAnswers ?? defaultLayout.shuffleAnswers,
      promptsOnRight: item.promptsOnRight ?? defaultLayout.promptsOnRight,
    })
    setPracticeCount(item.practiceCount ? String(item.practiceCount) : '')
    setEditRows(false)
    setError('')
    setNotice('')
  }

  function backToLibrary() {
    setTable(null)
    setSavedTable(null)
    setTitle('')
    setSource('')
    setSheetDraft(null)
    setError('')
    setNotice('')
  }

  function saveTable(event) {
    event.preventDefault()
    if (!title.trim() || !table.rows.length) return
    return persistTable({ ...table, title, ...columns, ...layout, practiceCount: Number(selectedCount) }, savedTable)
  }

  async function persistTable(data, existing) {
    if (saveLock.current) return
    saveLock.current = true
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const item = await studyRequest(token, existing ? `/tables/${existing._id}` : '/tables', {
        method: existing ? 'PUT' : 'POST',
        body: JSON.stringify({ ...data, revision: existing?.revision }),
      })
      setSavedTables(previous => [item, ...previous.filter(entry => entry._id !== item._id)])
      setSavedTable(item)
      setTitle(item.title)
      setNotice('Table saved to your account.')
    } catch (failure) {
      setError(`The table is loaded but could not be saved. ${failure.message}`)
    } finally {
      saveLock.current = false
      setSaving(false)
    }
  }

  async function deleteSaved(item) {
    if (saveLock.current || !window.confirm(`Delete the saved table “${item.title}”?`)) return
    saveLock.current = true
    setSaving(true)
    setError('')
    try {
      await studyRequest(token, `/tables/${item._id}`, { method: 'DELETE' })
      setSavedTables(previous => previous.filter(entry => entry._id !== item._id))
      setNotice('Saved table deleted.')
    } catch (failure) {
      setError(failure.message)
    } finally {
      saveLock.current = false
      setSaving(false)
    }
  }

  function start(mode, fullPrep = false) {
    if (!cards.length) {
      setError('Choose columns with at least one row that has both a prompt and an answer.')
      return
    }
    if (columns.answers.some((_, index) => !cards.some(card => card.answers[index]))) {
      setError('Each selected answer column needs at least one answer on a row with a prompt.')
      return
    }
    setError('')
    const count = fullPrep || !selectedCount ? cards.length : Number(selectedCount)
    beginSession(makeSession(cards, mode, answerLabels, layout, { count }))
  }

  function beginSession(next) {
    setSession(next)
    setScore(emptyScore)
    setMatchingMisses({})
    setRatings({})
    setFinishedFlashcards(false)
    setHistoryError(null)
    setShuffleCount(count => count + 1)
  }

  function practiceMisses(ids, mode = session?.mode || 'matching') {
    const chosen = new Set(ids)
    const missedCards = cards.filter(card => chosen.has(card.id))
    if (!missedCards.length) return
    beginSession(makeSession(missedCards, mode, answerLabels, layout, { reviewIds: ids }))
    practiceHeading.current?.focus()
  }

  function randomize() {
    const pool = session.reviewIds ? cards.filter(card => session.reviewIds.includes(card.id)) : cards
    const next = makeSession(pool, session.mode, session.answerLabels, layout, {
      count: session.cards.length, previous: session.cards, reviewIds: session.reviewIds,
    })
    const order = new Map(session.groups.map((group, index) => [group.column, index]))
    const position = group => order.get(group.column) ?? order.size + group.column
    next.groups.sort((a, b) => position(a) - position(b))
    beginSession(next)
  }

  function changeLayout(field, value) {
    setLayout(previous => ({ ...previous, [field]: value }))
    if (!session) return
    if (field === 'shufflePrompts') {
      const ordered = value ? shuffle(session.cards) : [...session.cards].sort((a, b) => a.id - b.id)
      setSession({ ...session, cards: ordered })
    }
    if (field === 'shuffleAnswers') {
      const groups = session.groups.map(group => ({
        ...group, choices: value ? shuffle(group.choices) : [...group.choices].sort((a, b) => a.id - b.id),
      }))
      setSession({ ...session, groups })
    }
  }

  function moveBoardChoice(column, index, offset) {
    setSession(previous => column === null
      ? { ...previous, cards: moveChoice(previous.cards, index, offset) }
      : { ...previous, groups: previous.groups.map(group => group.column === column
        ? { ...group, choices: moveChoice(group.choices, index, offset) } : group) })
  }

  async function saveMissHistory(report) {
    const tableId = savedTable?._id
    const id = session.id
    if (!tableId || !report.length || historyRequests.current.has(id)) return
    historyRequests.current.add(id)
    setHistoryError(null)
    try {
      if (!globalThis.crypto?.subtle) throw new Error('Saved miss history requires a secure connection.')
      const keys = await Promise.all(report.map(({ card, column }) =>
        practiceMissKey(card, promptLabel, session.answerLabels, column)))
      const { history, revision } = await studyRequest(token, `/tables/${tableId}/practice-misses`, {
        method: 'POST', body: JSON.stringify({ sessionId: id, keys: [...new Set(keys)] }),
      })
      const update = item => item?._id === tableId && (item.practiceMissRevision || 0) <= revision
        ? { ...item, practiceMisses: history, practiceMissRevision: revision } : item
      setSavedTable(update)
      setSavedTables(previous => previous.map(update))
    } catch (failure) {
      setHistoryError({ id, message: failure.message || 'Could not save this session’s miss history.' })
    } finally {
      historyRequests.current.delete(id)
    }
  }

  function recordAttempt(correct, miss) {
    if (miss) setMatchingMisses(previous => ({ ...previous, [`${miss.card.id}-${miss.column}`]: miss }))
    if (correct && score.correct + 1 === matchGoal) void saveMissHistory(misses)
    setScore(previous => {
      const streak = correct ? previous.streak + 1 : 0
      return {
        correct: previous.correct + Number(correct), attempts: previous.attempts + 1,
        streak, best: Math.max(previous.best, streak),
      }
    })
  }

  function finishFlashcards() {
    setFinishedFlashcards(true)
    void saveMissHistory(misses)
  }

  function openFormulaSheet() {
    if (!sheetDraft) {
      const name = (title.trim() ? `${title.trim()} — Formula sheet` : 'Formula sheet').slice(0, 120)
      const sourceTable = savedTable || table
      setSheetDraft(savedTable?.formulaSheet || {
        title: name, text: formulaSheetMarkdown(name, sourceTable),
        formulas: formulaTableMarkdown(sourceTable), revision: 0,
      })
    }
    setSheetOpen(true)
  }

  async function saveFormulaSheet(draft) {
    const id = savedTable._id
    const formulaSheet = await studyRequest(token, `/tables/${id}/formula-sheet`, {
      method: 'PUT', body: JSON.stringify(draft),
    })
    setSavedTable(previous => ({ ...previous, formulaSheet }))
    setSavedTables(previous => previous.map(item => item._id === id ? { ...item, formulaSheet } : item))
    setSheetDraft(formulaSheet)
  }

  if (sheetOpen && sheetDraft) return <Suspense fallback={<p role="status">Opening formula sheet…</p>}>
    <FormulaSheetEditor draft={sheetDraft} onChange={setSheetDraft} onClose={() => setSheetOpen(false)}
      savedSheet={savedTable?.formulaSheet} sourceFormulas={formulaTableMarkdown(savedTable)}
      onSave={savedTable ? saveFormulaSheet : undefined} />
  </Suspense>

  return <section className="study-table-practice" aria-labelledby="study-table-title">
    <header className="study-review-header study-practice-hero">
      <div><h2 id="study-table-title" ref={practiceHeading} tabIndex={-1}>Practice from a table</h2><p>Turn a Markdown table into a matching board or flashcards.</p></div>
      <button type="button" disabled={saving} onClick={onClose}><ArrowLeft size={16} aria-hidden="true" /> Back to Study</button>
    </header>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {!table && <>
      {!savedTable && <section className="study-form study-saved-tables" aria-labelledby="study-saved-title">
        <h3 id="study-saved-title">Saved tables</h3>
        {libraryLoading ? <p role="status">Loading saved tables…</p> : savedTables.length ? <ul>
          {savedTables.map(item => <li key={item._id}>
            <div><strong>{item.title}</strong><p>{item.rows.length} {item.rows.length === 1 ? 'row' : 'rows'} · {item.headers.length} columns{item.formulaSheet ? ' · Formula sheet saved' : ''}</p></div>
            <div className="study-table-actions">
              <button type="button" disabled={saving} onClick={() => openSaved(item)} aria-label={`Open ${item.title}`}>Open</button>
              <button type="button" disabled={saving} onClick={() => deleteSaved(item)} aria-label={`Delete ${item.title}`}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </li>)}
        </ul> : <p>Imported tables are saved here automatically.</p>}
      </section>}
      <form className="study-form" onSubmit={load}>
        <label>Markdown or copied table<textarea autoFocus required disabled={saving} maxLength={24000} value={source} onPaste={paste} onChange={event => setSource(event.target.value)}
          placeholder={'| Function | Derivative | Antiderivative |\n| --- | --- | --- |\n| $\\sin x$ | $\\cos x$ | $-\\cos x+C$ |'} /></label>
        <button type="submit" disabled={saving || libraryLoading} className="study-practice-primary">Load table</button>
        {!savedTable && <button type="button" disabled={saving} onClick={openFormulaSheet}>
          {sheetDraft ? 'Open formula sheet' : 'Start a blank formula sheet'}
        </button>}
        {savedTable && <button type="button" onClick={backToLibrary}>Back to saved tables</button>}
      </form>
    </>}
    {table && !session && <div className="study-form">
      <form className="study-table-save" onSubmit={saveTable}>
        <label>Table name<input required maxLength={120} value={title} disabled={saving} onChange={event => { setTitle(event.target.value); setNotice('') }}
          placeholder="Example: Trig derivatives and integrals" /></label>
        <button type="submit" disabled={saving || libraryLoading || !title.trim() || !table.rows.length}>
          {saving ? 'Saving…' : savedTable ? 'Save changes' : 'Save table'}
        </button>
        <button type="button" disabled={saving} onClick={backToLibrary}>Back to saved tables</button>
        <button type="button" disabled={saving} onClick={openFormulaSheet}>
          {sheetDraft || savedTable?.formulaSheet ? 'Open formula sheet' : 'Create formula sheet'}
        </button>
      </form>
      <fieldset className="study-table-setup" disabled={saving}>
      <p>{table.rows.length} rows loaded. Choose which columns to practice.</p>
      <div className="study-table-preview">
        <table>
          <caption>First two rows</caption>
          <thead><tr>{table.headers.map((header, index) => <th scope="col" key={index}><Cell value={header} /></th>)}</tr></thead>
          <tbody>{table.rows.slice(0, 2).map((row, index) => <tr key={index}>
            {row.map((value, column) => <td key={column}><Cell value={value} /></td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <label>Prompt column
        <select value={columns.prompt} onChange={event => changePrompt(Number(event.target.value))}>
          {table.headers.map((header, index) => <option key={index} value={index}>
            {index + 1}. {header.replace(/\s+\\{1,2}\([\s\S]*$/, '')}
          </option>)}
        </select>
      </label>
      <fieldset className="study-table-answer-options">
        <legend>Answer columns</legend>
        <p>Select one or more columns. Empty answer cells are skipped.</p>
        {table.headers.map((header, index) => index !== columns.prompt && <label key={index}>
          <input type="checkbox" checked={columns.answers.includes(index)} onChange={() => toggleAnswer(index)} />
          <Cell value={header} />
        </label>)}
      </fieldset>
      <fieldset className="study-table-answer-options">
        <legend>Shuffle and layout</legend>
        <LayoutControls layout={layout} onChange={changeLayout} />
        {columns.answers.length > 1 && <div className="study-practice-column-order">
          <p>Answer column order</p>
          {columns.answers.map((column, index) => <div key={column}>
            <Cell value={table.headers[column]} />
            <OrderButtons index={index} count={columns.answers.length} label={`answer column ${index + 1}`}
              onMove={offset => setColumns(previous => ({ ...previous, answers: moveChoice(previous.answers, index, offset) }))} />
          </div>)}
        </div>}
      </fieldset>
      <details open={editRows} onToggle={event => setEditRows(event.currentTarget.open)} className="study-table-edit-rows">
        <summary>Delete questions or answers</summary>
        {editRows && <div className="study-table-preview">
          <table>
            <caption>Deleting a question removes its row. Deleting an answer clears just that cell.</caption>
            <thead><tr>{table.headers.map((header, index) => <th scope="col" key={index}><Cell value={header} /></th>)}</tr></thead>
            <tbody>{table.rows.map((row, index) => <tr key={index}>{row.map((value, column) => {
              const question = column === columns.prompt
              return <td key={column}>
                {value && <Cell value={value} />}
                {(value || question) && <button type="button"
                  aria-label={question ? `Delete question in row ${index + 1}` : `Delete answer in row ${index + 1}, column ${column + 1}`}
                  onClick={() => removeCell(index, column)}>
                  <Trash2 size={14} aria-hidden="true" />{question ? 'Delete question' : 'Delete answer'}
                </button>}
              </td>
            })}</tr>)}</tbody>
          </table>
          {!table.rows.length && <p>No rows remain. Use Edit table to add or paste more rows.</p>}
        </div>}
      </details>
      <label>Rows to practice
        <select value={selectedCount} disabled={!cards.length} onChange={event => setPracticeCount(event.target.value)}>
          <option value="">{cards.length ? `All available rows (${cards.length})` : 'No available rows'}</option>
          {Array.from({ length: Math.max(0, cards.length - 1) }, (_, index) => (
            <option key={index + 1} value={index + 1}>{index + 1}</option>
          ))}
        </select>
      </label>
      <p>Matching puts your selected rows on one board. Full prep always uses every available row.</p>
      {!!savedTable?.practiceMisses?.length && <TroubleSpots history={savedTable.practiceMisses}
        cards={cards} promptLabel={promptLabel} answerLabels={answerLabels} onPractice={practiceMisses} />}
      <div className="study-table-actions">
        <button type="button" className="study-practice-primary" disabled={!cards.length} onClick={() => start('matching')}>Start matching</button>
        <button type="button" disabled={!cards.length} onClick={() => start('matching', true)}><Target size={16} aria-hidden="true" /> Start full prep</button>
        <button type="button" disabled={!cards.length} onClick={() => start('flashcards')}><Layers size={16} aria-hidden="true" /> Start flashcards</button>
        <button type="button" onClick={() => { setTable(null); setError('') }}>Edit table</button>
      </div>
      </fieldset>
    </div>}
    {renderTaskFollowUp?.(complete ? { id: session.id, ...tableAttempt(session, score, ratings, misses.length) } : null)}
    {session && <>
      <div className="study-table-actions">
        <button type="button" onClick={() => setSession(null)}>Change rows or mode</button>
        <button type="button" onClick={randomize}><Shuffle size={16} aria-hidden="true" />
          {layout.shufflePrompts || (session.mode === 'matching' && layout.shuffleAnswers) ? 'Randomize and restart' : 'Restart practice'}
        </button>
      </div>
      <details className="study-table-answer-options study-practice-live-settings">
        <summary>Practice settings</summary>
        <LayoutControls layout={layout} onChange={changeLayout} matching={session.mode === 'matching'} />
        <label><input type="checkbox" checked={showTimer} onChange={event => setShowTimer(event.target.checked)} />Show countdown timer</label>
        <label><input type="checkbox" checked={showClock} onChange={event => setShowClock(event.target.checked)} />Show clock</label>
        {session.groups.length > 1 && <div className="study-practice-column-order">
          <p>Answer column order on this board</p>
          {session.groups.map((group, index) => <div key={group.column}>
            <Cell value={group.label} />
            <OrderButtons index={index} count={session.groups.length} label={`answer column ${index + 1}`}
              onMove={offset => setSession(previous => ({ ...previous, groups: moveChoice(previous.groups, index, offset) }))} />
          </div>)}
        </div>}
      </details>
      <StudyPracticeTime key={shuffleCount} showTimer={showTimer} showClock={showClock}
        minutes={timerMinutes} onMinutesChange={setTimerMinutes} />
      {session.mode === 'matching' ? <>
        <PracticeScore completed={score.correct} total={matchGoal}
          label="Matched" {...score} />
        <MatchingBoard key={shuffleCount} prompts={session.cards} groups={session.groups} promptsOnRight={layout.promptsOnRight}
          promptLabel={promptLabel} onAttempt={recordAttempt} onMove={moveBoardChoice} />
      </> :
        <Flashcards key={shuffleCount} cards={session.cards} promptLabel={promptLabel} answerLabels={session.answerLabels}
          ratings={ratings} onRate={(id, known) => setRatings(previous => ({ ...previous, [id]: known }))}
          finished={finishedFlashcards} onFinish={finishFlashcards} />}
      {complete && <MissReview key={session.id} misses={misses} answerLabels={session.answerLabels} onPractice={practiceMisses}
        saveError={historyError?.id === session.id ? historyError.message : ''}
        onRetry={() => saveMissHistory(misses)}
        createTask={!!savedTable && !!onTaskCreated}
        renderTask={({ card, column }, close) => <MissedStudyTask token={token} prompt={card.prompt}
          correction={column === undefined ? card.answers.filter(Boolean).join('\n\n') : card.answers[column]}
          documents={documents} followUp={() => taskFollowUp(card)} onCreated={onTaskCreated} onClose={close} />} />}
    </>}
  </section>
}
