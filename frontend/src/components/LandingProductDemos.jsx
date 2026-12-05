import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Calculator, Check, ChevronLeft, ChevronRight, Copy, FileText, Globe, Highlighter, Layers, ListChecks, Scissors, Smartphone, Timer, Undo2 } from 'lucide-react'
import { brochureSections } from '../lib/brochureSections'
import { calculate } from '../lib/calculator'
import './LandingProductDemos.css'

const packetPages = [2, 3, 4, 5]

function PdfEditorDemo({ scenario }) {
  const [page, setPage] = useState(3)
  const [highlights, setHighlights] = useState([])
  const [marking, setMarking] = useState(false)
  const [notes, setNotes] = useState({})
  const [extractOpen, setExtractOpen] = useState(false)
  const [keep, setKeep] = useState(true)
  const [extracted, setExtracted] = useState(null)
  const pages = extracted?.keep === false ? [2, 5] : packetPages
  const index = pages.indexOf(page)
  const reference = page === 3 || page === 4

  function toggleHighlight(id) {
    setHighlights(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id])
  }

  function extract() {
    setExtracted({ keep })
    setExtractOpen(false)
    if (!keep && reference) setPage(5)
  }

  return <div className="product-demo-editor">
    <div className="product-demo-bar"><FileText size={19} aria-hidden="true" /><strong>{scenario.source}</strong></div>
    <div className="product-demo-tools" role="group" aria-label="PDF tools">
      <button type="button" aria-pressed={marking} onClick={() => setMarking(active => !active)}><Highlighter size={16} aria-hidden="true" /> Highlight</button>
      <button type="button" disabled={!highlights.length} onClick={() => setHighlights(previous => previous.slice(0, -1))}><Undo2 size={16} aria-hidden="true" /> Undo highlight</button>
      <button type="button" disabled={!!extracted} aria-expanded={extractOpen} aria-controls="sample-extract" onClick={() => setExtractOpen(active => !active)}><Scissors size={16} aria-hidden="true" /> Extract pages</button>
    </div>
    <div className="product-demo-pdf-nav" role="group" aria-label="Sample PDF pages">
      <button type="button" disabled={index <= 0} onClick={() => setPage(pages[index - 1])}><ChevronLeft size={16} aria-hidden="true" /><span className="sr-only">Previous page</span></button>
      <span>Source page {page}</span>
      <button type="button" disabled={index >= pages.length - 1} onClick={() => setPage(pages[index + 1])}><ChevronRight size={16} aria-hidden="true" /><span className="sr-only">Next page</span></button>
    </div>
    <div className="product-demo-paper">
      <h3>{reference ? scenario.excerpt : scenario.assignment}</h3>
      {marking && <p className="product-demo-instruction">Select a line to toggle its highlight.</p>}
      <ul>{(reference ? scenario.rows : [['Assignment', 'Use the reference pages to support your work.']]).map(([name, detail], row) => {
        const id = page + '-' + row
        const marked = highlights.includes(id)
        const text = <><strong>{name}</strong><span>{detail}</span></>
        return <li key={id} data-marked={marked}>{marking
          ? <button type="button" aria-pressed={marked} onClick={() => toggleHighlight(id)}>{text}</button>
          : <div>{text}</div>}</li>
      })}</ul>
      <label>Page annotation<input maxLength={160} value={notes[page] || ''} placeholder="Add a note to this page" onChange={event => setNotes(previous => ({ ...previous, [page]: event.target.value }))} /></label>
    </div>
    <div id="sample-extract" className="product-demo-extract" hidden={!extractOpen}>
      <strong>Save source pages 3–4 as a new PDF</strong>
      <label><input type="checkbox" checked={keep} onChange={event => setKeep(event.target.checked)} /> Keep pages in the original</label>
      <button type="button" onClick={extract}>Extract in demo</button>
    </div>
    {extracted && <div className="product-demo-extract">
      <p role="status"><Check size={16} aria-hidden="true" /> {scenario.extracted} · 2 pages · {extracted.keep ? 'Original kept' : 'Pages moved from original'}</p>
      <button type="button" onClick={() => { setExtracted(null); setPage(3) }}>Undo extraction</button>
    </div>}
  </div>
}

const phoneApps = [
  ['Browser', Globe], ['Scratchpad', FileText], ['Calculator', Calculator], ['Focus timer', Timer],
  ['My tasks', ListChecks], ['Checklist', ListChecks], ['Flashcards', Copy], ['Converter', Calculator],
  ['Stopwatch', Timer], ['App library', Layers],
]

function SampleClock({ countdown }) {
  const duration = countdown ? 5 * 60 : 0
  const [base, setBase] = useState(duration)
  const [started, setStarted] = useState(null)
  const [seconds, setSeconds] = useState(duration)
  useEffect(() => {
    if (started === null) return
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000)
      const next = countdown ? Math.max(0, base - elapsed) : base + elapsed
      setSeconds(next)
      if (countdown && next === 0) { setBase(0); setStarted(null) }
    }, 1000)
    return () => clearInterval(timer)
  }, [base, countdown, started])

  function toggle() {
    if (started !== null) {
      setBase(seconds)
      setStarted(null)
    } else {
      if (countdown && !base) { setBase(duration); setSeconds(duration) }
      setStarted(Date.now())
    }
  }

  return <>
    <output className="product-demo-clock" role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</output>
    <div className="product-demo-tools">
      <button type="button" onClick={toggle}>{started === null ? 'Start' : 'Pause'}</button>
      <button type="button" onClick={() => { setBase(duration); setSeconds(duration); setStarted(null) }}>Reset</button>
    </div>
  </>
}

function PhoneDemo({ scenario }) {
  const [app, setApp] = useState(null)
  const [note, setNote] = useState('')
  const [expression, setExpression] = useState('(12 + 8) / 4')
  const [answer, setAnswer] = useState('')
  const [checked, setChecked] = useState([])
  const [flipped, setFlipped] = useState(false)
  const [length, setLength] = useState('1')
  const [shortcut, setShortcut] = useState(false)
  const [shortcutStatus, setShortcutStatus] = useState('')
  const phoneHeading = useRef(null)
  const appLauncher = useRef(null)
  const moveFocus = useRef(false)

  useLayoutEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    const target = app ? phoneHeading.current : appLauncher.current
    target?.focus({ preventScroll: true })
  }, [app])

  function open(next) {
    moveFocus.current = true
    setApp(next)
    setShortcutStatus('')
  }

  return <div className="product-demo-phone">
    <div className="product-demo-bar">
      {app && <button type="button" aria-label="Phone home" onClick={() => open(null)}><ArrowLeft size={17} aria-hidden="true" /></button>}
      {!app && <Smartphone size={18} aria-hidden="true" />}
      <strong ref={phoneHeading} tabIndex={-1}>{app || 'Study Phone'}</strong>
    </div>
    <div className="product-demo-phone-screen">
      {!app && <div className="product-demo-apps">
        {phoneApps.map(([name, Icon]) => <button key={name} ref={name === 'Browser' ? appLauncher : undefined} type="button" onClick={() => open(name)}><Icon size={19} aria-hidden="true" />{name}</button>)}
        {shortcut && <button type="button" onClick={() => open('Browser')}><Globe size={19} aria-hidden="true" />Course reference</button>}
      </div>}
      {app === 'Browser' && <div className="product-demo-phone-stack">
        <strong>{scenario.course} reference</strong>
        <p>{scenario.excerpt} · Sample browser page</p>
        <ul>{scenario.rows.map(([name, detail]) => <li key={name}>{name} · {detail}</li>)}</ul>
        <button type="button" onClick={() => { setNote(previous => previous ? previous + '\n' + scenario.excerpt : scenario.excerpt); open('Scratchpad') }}>Save reference to scratchpad</button>
      </div>}
      {app === 'Scratchpad' && <label>Quick notes<textarea rows={5} maxLength={400} value={note} onChange={event => setNote(event.target.value)} placeholder="Jot down a reminder" /></label>}
      {app === 'Calculator' && <form className="product-demo-phone-stack" onSubmit={event => {
        event.preventDefault()
        try { setAnswer(String(calculate(expression))) } catch { setAnswer('Enter a valid expression.') }
      }}>
        <label>Expression<input maxLength={80} value={expression} onChange={event => setExpression(event.target.value)} /></label>
        <button type="submit">Calculate</button><output aria-live="polite">{answer}</output>
      </form>}
      {app === 'Focus timer' && <SampleClock key="timer" countdown />}
      {app === 'Stopwatch' && <SampleClock key="stopwatch" countdown={false} />}
      {app === 'My tasks' && <div className="product-demo-phone-stack"><strong>{scenario.assignment}</strong><p>Due Friday · Writing block Wednesday</p><button type="button" onClick={() => open('Checklist')}>Open study checklist</button></div>}
      {app === 'Checklist' && <div className="product-demo-phone-stack">
        {scenario.study.map(topic => <label key={topic} className="product-demo-check"><input type="checkbox" checked={checked.includes(topic)}
          onChange={() => setChecked(previous => previous.includes(topic) ? previous.filter(item => item !== topic) : [...previous, topic])} />{topic}</label>)}
      </div>}
      {app === 'Flashcards' && <div className="product-demo-phone-stack"><strong>{scenario.rows[0][0]}</strong>
        <p id="demo-flashcard-answer" hidden={!flipped}>{scenario.rows[0][1]}</p>
        <button type="button" aria-expanded={flipped} aria-controls="demo-flashcard-answer" onClick={() => setFlipped(value => !value)}>{flipped ? 'Hide answer' : 'Flip card'}</button>
      </div>}
      {app === 'Converter' && <div className="product-demo-phone-stack"><label>Meters<input type="number" step="any" value={length} onChange={event => setLength(event.target.value)} /></label>
        <output aria-live="polite">{length && Number.isFinite(Number(length) * 100) ? (Number(length) * 100).toLocaleString() + ' cm' : 'Enter a length'}</output></div>}
      {app === 'App library' && <div className="product-demo-phone-stack"><p>Add a course-reference shortcut to the phone home screen.</p>
        <button type="button" aria-pressed={shortcut} onClick={() => {
          setShortcut(!shortcut)
          setShortcutStatus(shortcut ? 'Shortcut removed.' : 'Shortcut added to phone home.')
        }}>{shortcut ? 'Remove shortcut' : 'Add shortcut'}</button><p role="status">{shortcutStatus}</p>
      </div>}
    </div>
  </div>
}

export function FeatureExplorer() {
  const [category, setCategory] = useState('workspace')
  const section = brochureSections.find(item => item.id === category)
  return <section className="landing-width product-demos product-demo-explorer" aria-labelledby="landing-explorer-title">
    <div className="product-demo-explorer-head">
      <h3 id="landing-explorer-title">Explore the full toolkit</h3>
      <label>Category <select value={category} onChange={event => setCategory(event.target.value)}>
        {brochureSections.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
    </div>
    <ul>{section.features.map(([title, description]) => <li key={title}><strong>{title}</strong><p>{description}</p></li>)}</ul>
    <a className="landing-story-link" href="#/brochure">Try more workflows <ArrowRight size={17} aria-hidden="true" /></a>
  </section>
}

export default function LandingProductDemos({ scenario, sectionRef }) {
  return <section ref={sectionRef} tabIndex={-1} className="landing-width product-demos" aria-labelledby="landing-demos-title">
    <header>
      <h2 id="landing-demos-title">Try the tools you’ll use between classes.</h2>
      <p>Mark up an assignment PDF and open the Study Phone right beside it. These demos use sample content.</p>
    </header>
    <div className="product-demo-grid">
      <article><h3>PDF editor</h3><p>Highlight a line, add a page note, or split out the reference pages.</p><PdfEditorDemo scenario={scenario} /></article>
      <article><h3>Study Phone</h3><p>Open a reference, flip a flashcard, or start a focus timer.</p><PhoneDemo scenario={scenario} /></article>
    </div>
  </section>
}
