import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, Check, CheckSquare, FileText, Folder, Layers } from 'lucide-react'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import LandingStory from './LandingStory'
import './LandingPage.css'
import './LandingStory.css'

const views = [
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'files', label: 'Documents', icon: Folder },
]

function WorkspacePreview() {
  const [active, setActive] = useState('tasks')
  const [done, setDone] = useState([])

  function toggleTask(name) {
    setDone(previous => previous.includes(name) ? previous.filter(task => task !== name) : [...previous, name])
  }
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
          <ul>{sampleTasks.map(([name,course,due]) => <li key={name}>
            <button className="landing-sample-task" type="button" aria-label={name} aria-pressed={done.includes(name)} onClick={() => toggleTask(name)}>
              <span className="landing-demo-check" aria-hidden="true">{done.includes(name) && <Check size={11} />}</span>
              <span><strong>{name}</strong><small>{course}</small></span><span className="landing-demo-date">{due}</span>
            </button>
          </li>)}</ul></>}
        {active==='calendar' && <><h2>Two weeks at a glance</h2><div className="landing-demo-calendar">
          {mockDays.map(day=><div key={day}><span>{day}</span>{day===3&&<small>Lab</small>}{day===6&&<small>Draft due</small>}{day===10&&<small>Review</small>}</div>)}
        </div></>}
        {active==='files' && <><h2>Course files</h2>
          <ul>{sampleFiles.map(([name,type]) => <li key={name}><FileText size={19} aria-hidden="true"/><strong>{name}</strong><span className="landing-demo-date">{type}</span></li>)}</ul></>}
      </div>
    </div>
  </section>
}

export default function LandingPage() {
  useDocumentTabTitle('AssignmentTracker | Your study workspace')
  const features = useRef(null)
  const preview = useRef(null)
  const reveal = target => {
    target.current?.scrollIntoView({ block:'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    target.current?.focus({ preventScroll:true })
  }

  return <div className="landing-page marketing-home">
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
          <p className="landing-kicker">The workspace for your semester</p>
          <h1 id="landing-title">Run your <span>semester.</span></h1>
          <p>Bring your deadlines, course files, and study plans together. Know what to work on next, open what you need, and make progress without rebuilding your setup every week.</p>
          <div className="landing-hero-actions">
            <a className="landing-button" href="#/signup">Create an account <ArrowRight size={18} aria-hidden="true"/></a>
            <button className="landing-secondary" type="button" onClick={()=>reveal(preview)}>Try the workspace preview</button>
          </div>
        </div>
        <div ref={preview} tabIndex={-1} className="landing-preview-position">
          <WorkspacePreview/>
        </div>
      </section>

      <LandingStory features={features} />
      <section className="landing-cta landing-width" aria-labelledby="landing-cta">
        <div>
          <h2 id="landing-cta">Start with your next deadline.</h2>
          <p>Add an assignment, schedule time to work on it, and keep the files and notes you need close by.</p>
        </div>
        <a className="landing-button" href="#/signup">Create an account <ArrowRight size={17} aria-hidden="true"/></a>
      </section>
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Footer"><a href="#/brochure">Feature brochure</a><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
