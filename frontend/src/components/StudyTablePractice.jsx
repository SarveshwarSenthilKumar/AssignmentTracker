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

function makeSession(pairs, mode) {
  const cards = shuffle(pairs)
  const rounds = []
  if (mode === 'matching') {
    for (let index = 0; index < cards.length; index += 6) {
      const prompts = cards.slice(index, index + 6)
      rounds.push({ prompts, answers: shuffle(prompts) })
    }
  }
  return { mode, cards, rounds }
}

function MatchingRound({ round, promptLabel, answerLabel, number, total, onNext }) {
  const [selected, setSelected] = useState(null)
  const [matches, setMatches] = useState({})
  const [message, setMessage] = useState('')
  const matchedAnswers = Object.values(matches)
  const complete = matchedAnswers.length === round.prompts.length

  function match(answer) {
    if (!selected) {
      setMessage('Select a prompt first.')
      return
    }
    const samePair = answer.answer === selected.answer
    // Repeated prompts can be paired in either order when their labels match.
    const equivalent = round.prompts.find(prompt => !Object.hasOwn(matches, prompt.id) &&
      prompt.prompt === selected.prompt && prompt.answer === answer.answer)
    const correctPrompt = samePair ? selected : equivalent
    if (!correctPrompt) {
      setMessage('Try a different answer for the selected prompt.')
      return
    }
    setMatches(previous => ({ ...previous, [correctPrompt.id]: answer.id }))
    setSelected(null)
    setMessage('Correct match.')
  }

  return <>
    <p>Round {number} of {total}. Select a prompt, then choose its match.</p>
    <div className="study-table-match">
      <section aria-label="Prompts"><h3><Cell value={promptLabel} /></h3>
        {round.prompts.map(item => <button key={item.id} type="button" aria-pressed={selected?.id === item.id}
          disabled={Object.hasOwn(matches, item.id)} onClick={() => { setSelected(item); setMessage('') }}>
          <Cell value={item.prompt} />{Object.hasOwn(matches, item.id) && <span>Matched</span>}
        </button>)}
      </section>
      <section aria-label="Answers"><h3><Cell value={answerLabel} /></h3>
        {round.answers.map(item => <button key={item.id} type="button" disabled={matchedAnswers.includes(item.id)}
          onClick={() => match(item)}><Cell value={item.answer} />{matchedAnswers.includes(item.id) && <span>Matched</span>}</button>)}
      </section>
    </div>
    <p role="status">{matchedAnswers.length} of {round.prompts.length} matched. {message}</p>
    {complete && <div className="study-table-actions">{number === total ? <strong>All rounds complete.</strong> :
      <button type="button" onClick={onNext}>Next round</button>}</div>}
  </>
}

function Flashcards({ cards, promptLabel, answerLabel }) {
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
      {revealed && <><h3><Cell value={answerLabel} /></h3><p><Cell value={cards[index].answer} /></p></>}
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
  const [columns, setColumns] = useState({ prompt: 0, answer: 1 })
  const [session, setSession] = useState(null)
  const [round, setRound] = useState(0)
  const [error, setError] = useState('')

  function load(event) {
    event.preventDefault()
    try {
      setTable(parsePracticeTable(source))
      setColumns({ prompt: 0, answer: 1 })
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

  function start(mode) {
    const pairs = table.rows.map((row, id) => ({ id, prompt: row[columns.prompt], answer: row[columns.answer] }))
      .filter(pair => pair.prompt && pair.answer)
    if (pairs.length < 2) {
      setError('Choose columns with at least two rows that have both a prompt and an answer.')
      return
    }
    setError('')
    setRound(0)
    setSession(makeSession(pairs, mode))
  }

  const labels = table && { promptLabel: table.headers[columns.prompt], answerLabel: table.headers[columns.answer] }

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
      <div className="study-table-actions">
        {Object.entries(columns).map(([side, value]) => <label key={side}>{side === 'prompt' ? 'Prompt column' : 'Answer column'}
          <select value={value} onChange={event => setColumns(previous => ({ ...previous, [side]: Number(event.target.value) }))}>
            {table.headers.map((header, index) => <option key={index} value={index}>
              {index + 1}. {header.replace(/\s+\\{1,2}\([\s\S]*$/, '')}
            </option>)}
          </select>
        </label>)}
      </div>
      {columns.prompt === columns.answer && <p>Choose two different columns.</p>}
      <div className="study-table-actions">
        <button type="button" disabled={columns.prompt === columns.answer} onClick={() => start('matching')}>Start matching</button>
        <button type="button" disabled={columns.prompt === columns.answer} onClick={() => start('flashcards')}>Start flashcards</button>
        <button type="button" onClick={() => { setTable(null); setError('') }}>Edit table</button>
      </div>
    </div>}
    {session && <>
      <div className="study-table-actions"><button type="button" onClick={() => setSession(null)}>Change columns or mode</button></div>
      {session.mode === 'matching' ? <MatchingRound key={round} round={session.rounds[round]} number={round + 1}
        total={session.rounds.length} onNext={() => setRound(value => value + 1)} {...labels} /> :
        <Flashcards cards={session.cards} {...labels} />}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>
}
