import { memo, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { parsePracticeTable, shuffle, tableFromClipboard } from '../lib/studyTablePractice'
import './StudyTablePractice.css'

const Cell = memo(function Cell({ value }) {
  const parts = value.split(/\\{1,2}\((.*?)\\{1,2}\)|\\{1,2}\[(.*?)\\{1,2}\]|\$\$(.*?)\$\$|\$([^$]+)\$/g)
  const content = []
  for (let index = 0; index < parts.length; index += 5) {
    if (parts[index]) content.push(<span key={index}>{parts[index]}</span>)
    const formula = parts[index + 1] ?? parts[index + 2] ?? parts[index + 3] ?? parts[index + 4]
    if (formula !== undefined) {
      const latex = /\\{2}[(\[]/.test(value) ? formula.replace(/\\{2}(?=[a-zA-Z!])/g, '\\') : formula
      const html = katex.renderToString(latex, {
        trust: false, throwOnError: false, strict: 'ignore', maxExpand: 1000, maxSize: 20,
      })
      content.push(<span key={index + 1} dangerouslySetInnerHTML={{ __html: html }} />)
    }
  }
  return <span className="study-table-cell">{content}</span>
})

function makeSession(cards, mode, answerLabels, { count = cards.length, fullPrep = false, previous = [] } = {}) {
  const shuffled = shuffle(cards)
  if (shuffled.length > 1 && previous.length === count &&
      shuffled.slice(0, count).every((card, index) => card.id === previous[index].id)) {
    shuffled.push(shuffled.shift())
  }
  const selected = shuffled.slice(0, count)
  const rounds = []
  if (mode === 'matching') {
    const roundSize = fullPrep ? count : 6
    for (let index = 0; index < selected.length; index += roundSize) {
      const prompts = selected.slice(index, index + roundSize)
      const groups = answerLabels.map((label, column) => ({
        label, column,
        choices: shuffle(prompts.filter(item => item.answers[column])
          .map(item => ({ id: item.id, value: item.answers[column] }))),
      })).filter(group => group.choices.length)
      rounds.push({ prompts, groups })
    }
  }
  return { mode, cards: selected, rounds, answerLabels, fullPrep }
}

function MatchingRound({ round, promptLabel, number, total, fullPrep, onNext }) {
  const [selected, setSelected] = useState(null)
  const [matches, setMatches] = useState({})
  const [message, setMessage] = useState('')
  const goal = round.groups.reduce((count, group) => count + group.choices.length, 0)
  const matched = Object.values(matches).reduce((count, group) => count + Object.keys(group).length, 0)
  const complete = matched === goal
  const finishedPrompt = (item, progress) => item.answers.every((answer, column) =>
    !answer || Object.hasOwn(progress[column] || {}, item.id))

  function match(column, choice) {
    if (!selected) {
      setMessage('Select a prompt first.')
      return
    }
    const group = matches[column] || {}
    // Equal-looking prompts can be matched in either order.
    const candidates = [selected, ...round.prompts.filter(item => item.id !== selected.id && item.prompt === selected.prompt)]
    const prompt = candidates.find(item => !Object.hasOwn(group, item.id) && item.answers[column] === choice.value)
    if (!prompt) {
      setMessage('Try another answer or select a different prompt.')
      return
    }
    const next = { ...matches, [column]: { ...group, [prompt.id]: choice.id } }
    setMatches(next)
    if (finishedPrompt(selected, next)) setSelected(null)
    setMessage('Correct match.')
  }

  return <>
    <p>{fullPrep ? `Full prep · ${round.prompts.length} prompts.` : `Round ${number} of ${total}.`} Select a prompt, then find its match in each answer column.</p>
    <div className={fullPrep ? 'study-table-match study-table-full-prep' : 'study-table-match'}>
      <section aria-label="Prompts"><h3><Cell value={promptLabel} /></h3>
        {round.prompts.map(item => {
          const done = finishedPrompt(item, matches)
          const required = item.answers.filter(Boolean).length
          const found = item.answers.filter((answer, column) => answer && Object.hasOwn(matches[column] || {}, item.id)).length
          return <button key={item.id} type="button" aria-pressed={selected?.id === item.id}
            disabled={done} onClick={() => { setSelected(item); setMessage('') }}>
            <Cell value={item.prompt} /><span>{done ? 'Matched' : `${found}/${required}`}</span>
          </button>
        })}
      </section>
      <div className="study-table-answer-groups">
        {round.groups.map(({ column, choices, label }) => {
          const used = Object.values(matches[column] || {})
          return <section key={column} aria-labelledby={`study-table-answer-${column}`}>
            <h3 id={`study-table-answer-${column}`}><Cell value={label} /></h3>
            {choices.map(choice => <button key={choice.id} type="button" disabled={used.includes(choice.id)}
              onClick={() => match(column, choice)}>
              <Cell value={choice.value} />{used.includes(choice.id) && <span>Matched</span>}
            </button>)}
          </section>
        })}
      </div>
    </div>
    <p role="status">{matched} of {goal} answers matched. {message}</p>
    {complete && <div className="study-table-actions">{number === total ? <strong>{fullPrep ? 'Full prep complete.' : 'All rounds complete.'}</strong> :
      <button type="button" onClick={onNext}>Next round</button>}</div>}
  </>
}

function Flashcards({ cards, promptLabel, answerLabels }) {
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  function goTo(next) {
    setIndex(next)
    setRevealed(false)
  }
  return <>
    <p role="status">Card {index + 1} of {cards.length}</p>
    <div className="study-table-card">
      <h3><Cell value={promptLabel} /></h3>
      <p><Cell value={cards[index].prompt} /></p>
      {revealed && cards[index].answers.map((answer, column) => answer && <div key={column}>
        <h3><Cell value={answerLabels[column]} /></h3><p><Cell value={answer} /></p>
      </div>)}
    </div>
    <div className="study-table-actions">
      <button type="button" disabled={index === 0} onClick={() => goTo(index - 1)}>Previous</button>
      <button type="button" aria-expanded={revealed} onClick={() => setRevealed(value => !value)}>{revealed ? 'Hide answer' : 'Reveal answer'}</button>
      <button type="button" disabled={index === cards.length - 1} onClick={() => goTo(index + 1)}>Next</button>
    </div>
  </>
}

export default function StudyTablePractice({ onClose }) {
  const [source, setSource] = useState('')
  const [table, setTable] = useState(null)
  const [columns, setColumns] = useState({ prompt: 0, answers: [1] })
  const [practiceCount, setPracticeCount] = useState('')
  const [session, setSession] = useState(null)
  const [shuffleCount, setShuffleCount] = useState(0)
  const [round, setRound] = useState(0)
  const [error, setError] = useState('')
  const cards = (table?.rows || []).map((row, id) => ({
    id, prompt: row[columns.prompt], answers: columns.answers.map(column => row[column]),
  })).filter(card => card.prompt && card.answers.some(Boolean))
  const selectedCount = Number(practiceCount) < cards.length ? practiceCount : ''

  function load(event) {
    event.preventDefault()
    try {
      setTable(parsePracticeTable(source))
      setColumns({ prompt: 0, answers: [1] })
      setPracticeCount('')
      setError('')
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
        : [...previous.answers, column].sort((a, b) => a - b),
    }))
    setError('')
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
    setRound(0)
    const count = fullPrep || !selectedCount ? cards.length : Number(selectedCount)
    setSession(makeSession(cards, mode, columns.answers.map(column => table.headers[column]), { count, fullPrep }))
  }

  function randomize() {
    setSession(makeSession(cards, session.mode, session.answerLabels, {
      count: session.cards.length, fullPrep: session.fullPrep, previous: session.cards,
    }))
    setRound(0)
    setShuffleCount(count => count + 1)
  }

  const promptLabel = table?.headers[columns.prompt]

  return <section className="study-table-practice" aria-labelledby="study-table-title">
    <header className="study-review-header">
      <div><h2 id="study-table-title">Practice from a table</h2><p>Turn a Markdown table into matching rounds or flashcards.</p></div>
      <button type="button" onClick={onClose}>Back to Study</button>
    </header>
    {!table && <form className="study-form" onSubmit={load}>
      <label>Markdown or copied table<textarea autoFocus required maxLength={24000} value={source} onPaste={paste} onChange={event => setSource(event.target.value)}
        placeholder={'| Function | Derivative | Antiderivative |\n| --- | --- | --- |\n| $\\sin x$ | $\\cos x$ | $-\\cos x+C$ |'} /></label>
      <button type="submit">Load table</button>
    </form>}
    {table && !session && <div className="study-form">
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
      <label>Rows to practice
        <select value={selectedCount} disabled={!cards.length} onChange={event => setPracticeCount(event.target.value)}>
          <option value="">{cards.length ? `All available rows (${cards.length})` : 'No available rows'}</option>
          {Array.from({ length: Math.max(0, cards.length - 1) }, (_, index) => (
            <option key={index + 1} value={index + 1}>{index + 1}</option>
          ))}
        </select>
      </label>
      <p>Matching uses up to six prompts per round. Full prep uses every available row on one board.</p>
      <div className="study-table-actions">
        <button type="button" disabled={!columns.answers.length} onClick={() => start('matching')}>Start matching</button>
        <button type="button" disabled={!columns.answers.length} onClick={() => start('matching', true)}>Start full prep</button>
        <button type="button" disabled={!columns.answers.length} onClick={() => start('flashcards')}>Start flashcards</button>
        <button type="button" onClick={() => { setTable(null); setError('') }}>Edit table</button>
      </div>
    </div>}
    {session && <>
      <div className="study-table-actions">
        <button type="button" onClick={() => setSession(null)}>Change practice settings</button>
        <button type="button" onClick={randomize}>Randomize and restart</button>
      </div>
      {session.mode === 'matching' ? <MatchingRound key={`${shuffleCount}-${round}`} round={session.rounds[round]} number={round + 1}
        total={session.rounds.length} fullPrep={session.fullPrep} onNext={() => setRound(value => value + 1)} promptLabel={promptLabel} /> :
        <Flashcards key={shuffleCount} cards={session.cards} promptLabel={promptLabel} answerLabels={session.answerLabels} />}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>
}
