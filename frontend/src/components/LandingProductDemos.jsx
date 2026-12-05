import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Calculator, FileText, Globe, Highlighter, ListChecks, Pen, Smartphone, Timer, Undo2 } from 'lucide-react'
import { brochureSections } from '../lib/brochureSections'
import './LandingProductDemos.css'

const phoneApps = [
  ['Browser', Globe], ['Scratchpad', FileText], ['Calculator', Calculator],
  ['Focus timer', Timer], ['Checklist', ListChecks], ['Flashcards', FileText],
]

function StudyPhonePreview() {
  return <aside className="product-demo-phone" aria-label="Study Phone preview">
    <div className="product-demo-bar"><Smartphone size={17} aria-hidden="true" /><strong>Study Phone</strong></div>
    <div className="product-demo-apps">
      {phoneApps.map(([label, Icon]) => <div key={label}><Icon size={18} aria-hidden="true" />{label}</div>)}
    </div>
  </aside>
}

const ink = { pen: '#233c70', highlight: '#ffdb5b85' }
const lineWidth = { pen: 4, highlight: 25 }

function paintStroke(context, stroke) {
  const [first, ...rest] = stroke.points
  context.strokeStyle = ink[stroke.tool]
  context.fillStyle = ink[stroke.tool]
  context.lineWidth = lineWidth[stroke.tool]
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.beginPath()
  if (!rest.length) {
    context.arc(first.x, first.y, lineWidth[stroke.tool] / 2, 0, Math.PI * 2)
    context.fill()
    return
  }
  context.moveTo(first.x, first.y)
  rest.forEach(point => context.lineTo(point.x, point.y))
  context.stroke()
}

function BlankPdfDemo() {
  const canvas = useRef(null)
  const activeStroke = useRef(null)
  const strokes = useRef([])
  const frame = useRef(null)
  const [tool, setTool] = useState('pen')
  const [strokeCount, setStrokeCount] = useState(0)
  const [annotation, setAnnotation] = useState('')

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])

  function pointFrom(event) {
    const surface = event.currentTarget
    const rect = surface.getBoundingClientRect()
    return { x: (event.clientX - rect.left) * surface.width / rect.width, y: (event.clientY - rect.top) * surface.height / rect.height }
  }

  function repaint() {
    const surface = canvas.current
    const context = surface?.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, surface.width, surface.height)
    strokes.current.forEach(stroke => paintStroke(context, stroke))
    if (activeStroke.current) paintStroke(context, activeStroke.current)
  }

  function begin(event) {
    if (event.button !== 0 || activeStroke.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    activeStroke.current = { id: event.pointerId, tool, points: [pointFrom(event)] }
    repaint()
  }

  function draw(event) {
    if (activeStroke.current?.id !== event.pointerId) return
    activeStroke.current.points.push(pointFrom(event))
    if (frame.current === null) {
      frame.current = requestAnimationFrame(() => {
        frame.current = null
        repaint()
      })
    }
  }

  function finish(event) {
    if (activeStroke.current?.id !== event.pointerId) return
    strokes.current.push(activeStroke.current)
    activeStroke.current = null
    setStrokeCount(strokes.current.length)
  }

  function undoInk() {
    strokes.current.pop()
    setStrokeCount(strokes.current.length)
    repaint()
  }

  function clearPage() {
    activeStroke.current = null
    strokes.current = []
    setStrokeCount(0)
    setAnnotation('')
    repaint()
  }

  return <div className="product-demo-editor">
    <div className="product-demo-bar"><FileText size={19} aria-hidden="true" /><strong>Blank page.pdf</strong></div>
    <div className="product-demo-tools" role="group" aria-label="PDF tools">
      <button type="button" aria-pressed={tool === 'pen'} onClick={() => setTool('pen')}><Pen size={16} aria-hidden="true" /> Pen</button>
      <button type="button" aria-pressed={tool === 'highlight'} onClick={() => setTool('highlight')}><Highlighter size={16} aria-hidden="true" /> Highlighter</button>
      <button type="button" disabled={!strokeCount} onClick={undoInk}><Undo2 size={16} aria-hidden="true" /> Undo stroke</button>
      <button type="button" disabled={!strokeCount && !annotation} onClick={clearPage}>Clear page</button>
    </div>
    <div className="product-demo-pdf-layout">
      <div className="product-demo-sheet">
        <canvas ref={canvas} width={768} height={540} aria-label="Blank PDF drawing area"
          onPointerDown={begin} onPointerMove={draw} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} />
        <textarea aria-label="Page annotation" maxLength={200} value={annotation}
          onChange={event => setAnnotation(event.target.value)} rows={2} />
      </div>
      <StudyPhonePreview />
    </div>
    <p className="product-demo-instruction">Draw on the page with a mouse, finger, or stylus. Use the text field below the drawing area to type a note.</p>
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

export default function LandingProductDemos({ sectionRef }) {
  return <section ref={sectionRef} tabIndex={-1} className="landing-width product-demos" aria-labelledby="landing-demos-title">
    <header>
      <h2 id="landing-demos-title">Try the PDF editor</h2>
      <p>Start with a blank page. Draw, highlight, or add a note with the Study Phone shown beside your work.</p>
    </header>
    <BlankPdfDemo />
  </section>
}
