import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, CheckSquare, FileText, Folder, Layers, LayoutGrid, Sparkles } from 'lucide-react'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import './LandingPage.css'

const views = [
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'files', label: 'Documents', icon: Folder },
]

function WorkspacePreview() {
  const [active, setActive] = useState('tasks')
  const mockDays = Array.from({ length: 14 }, (_, index) => index + 1)
  const sampleTasks = [
    ['Draft research outline', 'History', 'Today'],
    ['Work through practice set', 'Calculus', 'Tomorrow'],
    ['Review lab notes', 'Biology', 'Friday'],
  ]
  const sampleFiles = [['Research notes', 'PDF'], ['Lecture outline', 'DOCX'], ['Practice questions', 'TXT']]

  return <section className="landing-preview" aria-label="Interactive workspace preview">
    <div className="landing-preview-top"><Layers size={16} aria-hidden="true"/><strong>Study workspace</strong><span>Sample workspace</span></div>
    <div className="landing-preview-body">
      <div className="landing-demo-nav" aria-label="Choose a preview">
        {views.map(({id,label,icon:Icon}) => <button key={id} type="button" aria-pressed={active===id} onClick={()=>setActive(id)}>
          <Icon size={17} aria-hidden="true"/><span>{label}</span>
        </button>)}
      </div>
      <div className="landing-demo-content" aria-live="polite">
        {active==='tasks' && <><h2>What’s next</h2>
          <ul>{sampleTasks.map(([name,course,due]) => <li key={name}><span className="landing-demo-check" aria-hidden="true"/><div><strong>{name}</strong><small>{course}</small></div><span className="landing-demo-date">{due}</span></li>)}</ul></>}
        {active==='calendar' && <><h2>Two weeks at a glance</h2><div className="landing-demo-calendar">
          {mockDays.map(day=><div key={day}><span>{day}</span>{day===3&&<small>Lab</small>}{day===6&&<small>Draft due</small>}{day===10&&<small>Review</small>}</div>)}
        </div></>}
        {active==='files' && <><h2>Course files</h2>
          <ul>{sampleFiles.map(([name,type]) => <li key={name}><FileText size={19} aria-hidden="true"/><strong>{name}</strong><span className="landing-demo-date">{type}</span></li>)}</ul></>}
      </div>
    </div>
  </section>
}

const capabilities = [
  { icon: CalendarDays, title: 'See what’s due', description: 'Put assignments, scheduled study time, and campus events on one calendar.' },
  { icon: FileText, title: 'Work right on the page', description: 'Keep course files together, annotate PDFs, and write notes alongside your reading.' },
  { icon: LayoutGrid, title: 'Set up your study space', description: 'Arrange tasks, documents, notes, and a focus timer in movable windows.' },
]

export default function LandingPage() {
  useDocumentTabTitle('AssignmentTracker | Your study workspace')
  const features = useRef(null)
  const preview = useRef(null)
  const reveal = target => {
    target.current?.scrollIntoView({ block:'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    target.current?.focus({ preventScroll:true })
  }

  return <div className="landing-page">
    <header className="landing-nav landing-width">
      <a className="landing-brand" href="#/home"><span><Layers size={20} aria-hidden="true"/></span>AssignmentTracker</a>
      <nav aria-label="Landing page">
        <button type="button" onClick={()=>reveal(features)}>Features</button>
        <a href="#/brochure">Feature brochure</a>
        <a href="#/signin">Sign in</a>
        <a className="landing-button landing-button-small" href="#/signup">Get started <ArrowUpRight size={15} aria-hidden="true"/></a>
      </nav>
    </header>
    <main>
      <section className="landing-hero landing-width" aria-labelledby="landing-title">
        <div className="landing-hero-copy">
          <p className="landing-kicker"><Sparkles size={15} aria-hidden="true"/> Your study workspace</p>
          <h1 id="landing-title">Get ahead of <span>what’s due.</span></h1>
          <p>Plan assignments, mark up PDFs, and turn your notes into a study routine. Keep the whole semester in one workspace.</p>
          <div className="landing-hero-actions">
            <a className="landing-button" href="#/signup">Create an account <ArrowRight size={18} aria-hidden="true"/></a>
            <button className="landing-secondary" type="button" onClick={()=>reveal(preview)}>Explore the workspace</button>
          </div>
        </div>
        <div ref={preview} tabIndex={-1} className="landing-preview-position">
          <WorkspacePreview/>
        </div>
      </section>

      <section ref={features} tabIndex={-1} className="landing-features landing-width" aria-labelledby="landing-features">
        <h2 id="landing-features">From due date to done</h2>
        <div>{capabilities.map(({icon:Icon,title,description}) => <article key={title}>
          <span><Icon size={20} aria-hidden="true"/></span><h3>{title}</h3><p>{description}</p>
        </article>)}</div>
      </section>
      <section className="landing-cta landing-width" aria-labelledby="landing-cta">
        <h2 id="landing-cta">What’s your next assignment?</h2>
        <a className="landing-button" href="#/signup">Get started <ArrowRight size={17} aria-hidden="true"/></a>
      </section>
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Legal"><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
