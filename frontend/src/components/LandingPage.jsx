import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, FileText, Layers, Moon, Sun } from 'lucide-react'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import { useAuth } from '../contexts/AuthContext'
import LandingStory from './LandingStory'
import LandingProductDemos, { FeatureExplorer } from './LandingProductDemos'
import { chooseLandingScenario, rememberLandingScenario } from '../lib/landingScenarios'
import './LandingPage.css'
import './LandingStory.css'
import './LandingLabPreview.css'
import './LandingTheme.css'
import LandingMotionBackdrop, { movePreviewLight, resetPreviewLight, useLandingMotion } from './LandingMotion'

const themeStorageKey = 'assignmenttracker:landing-theme'

function readLandingTheme() {
  try {
    return window.localStorage.getItem(themeStorageKey) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function SampleWeekPreview({ scenario, workBlock, day, setDay, workOpen, setWorkOpen }) {
  const [packetOpen, setPacketOpen] = useState(false)

  function showWednesday() {
    setDay('Wednesday')
    setWorkOpen(false)
  }

  return <section className="lab-preview" aria-label="Interactive sample workspace">
    <div className="lab-preview-top"><Layers size={17} aria-hidden="true" /><strong>{scenario.course}</strong><span>Sample workspace</span></div>
    <div className="lab-preview-body">
      <div className="lab-schedule">
        <div className="lab-week" role="group" aria-label="Choose a day">
          <button type="button" aria-pressed={day === 'Wednesday'} onClick={showWednesday}>Wednesday</button>
          <button type="button" aria-pressed={day === 'Friday'} onClick={() => setDay('Friday')}>Friday</button>
        </div>
        <ol key={day} className="lab-agenda" aria-label={day + ' agenda'}>
          {day === 'Wednesday' ? <>
            <li><span>10:30 AM</span><strong>{scenario.lecture}</strong></li>
            <li className="lab-work-row"><span>11:15 AM</span>
              <button ref={workBlock} type="button" aria-expanded={workOpen} aria-controls="lab-session-plan" onClick={() => setWorkOpen(open => !open)}>
                <strong>{scenario.work}</strong><small><Clock size={13} aria-hidden="true" /> 45 min</small>
              </button>
            </li>
            <li><span>12:00 PM</span><strong>Statistics class</strong></li>
          </> : <li><span>11:59 PM</span><strong>{scenario.assignment} due</strong></li>}
        </ol>
        <div id="lab-session-plan" className="lab-session-plan" hidden={!workOpen || day !== 'Wednesday'}>
          <strong>Wednesday’s work plan</strong>
          <p>{scenario.plan}</p>
        </div>
      </div>
      <aside className="lab-preview-files" aria-label="Related documents">
        <h3>Assignment files</h3>
        <button type="button" className="lab-packet-button" aria-expanded={packetOpen} aria-controls="lab-packet-preview" onClick={() => setPacketOpen(open => !open)}>
          <FileText size={18} aria-hidden="true" />
          <span><strong>{scenario.source}</strong><small>{packetOpen ? 'Close preview' : 'Open sample packet'}</small></span>
        </button>
        <div id="lab-packet-preview" className="lab-packet-preview" hidden={!packetOpen}>
          <p>Pages 3–4 of 8 · Sample excerpt</p>
          <table>
            <caption>{scenario.excerpt}</caption>
            <thead><tr>{scenario.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>{scenario.rows.map(([topic, detail]) => <tr key={topic}><td>{topic}</td><td>{detail}</td></tr>)}</tbody>
          </table>
        </div>
      </aside>
    </div>
  </section>
}

export default function LandingPage() {
  useDocumentTabTitle('AssignmentTracker | From deadline to study plan')
  const { isAuthenticated, loading } = useAuth()
  const accountHref = isAuthenticated ? '#/home' : '#/signup'
  const accountLabel = isAuthenticated ? 'Open workspace' : 'Create an account'
  const [scenario] = useState(chooseLandingScenario)
  const [theme, setTheme] = useState(readLandingTheme)
  useEffect(() => { rememberLandingScenario(scenario.id) }, [scenario])
  const landing = useRef(null)
  useLandingMotion(landing)
  const features = useRef(null)
  const demos = useRef(null)
  const preview = useRef(null)
  const workBlock = useRef(null)
  const [day, setDay] = useState('Wednesday')
  const [workOpen, setWorkOpen] = useState(false)

  function reveal(target, focus = target) {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    target.current?.scrollIntoView({ block:'nearest', behavior })
    const focusTarget = focus.current || target.current
    focusTarget?.focus({ preventScroll:true })
  }

  function trySampleWeek() {
    setDay('Wednesday')
    setWorkOpen(true)
    reveal(preview, workBlock)
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { window.localStorage.setItem(themeStorageKey, next) } catch { /* The theme still applies for this visit. */ }
  }

  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const themeAction = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return <div ref={landing} className="landing-page marketing-home" data-landing-theme={theme}>
    <header className="landing-nav landing-width">
      <a className="landing-brand" href="#/landing"><span><Layers size={20} aria-hidden="true" /></span>AssignmentTracker</a>
      <nav aria-label="Landing page">
        <button type="button" onClick={() => reveal(features)}>How it works</button>
        <button type="button" onClick={() => reveal(demos)}>Try the tools</button>
        <a href="#/brochure">Live demo</a>
        {!isAuthenticated && !loading && <a href="#/signin">Sign in</a>}
        <button className="landing-theme-toggle" type="button" aria-label={themeAction} title={themeAction} onClick={toggleTheme}>
          <ThemeIcon size={17} aria-hidden="true" />
        </button>
        {!loading && <a className="landing-button landing-button-small" href={accountHref}>{isAuthenticated ? accountLabel : 'Get started'} <ArrowUpRight size={15} aria-hidden="true" /></a>}
      </nav>
    </header>
    <main>
      <section className="landing-hero landing-width" aria-labelledby="landing-title">
        <div className="landing-hero-copy">
          <h1 id="landing-title">Your {scenario.assignment} is due Friday. <span>When will you work on it?</span></h1>
          <p>Bring in your Canvas deadlines, find time between classes, and keep the PDF beside your work.</p>
          <div className="landing-hero-actions">
            <button className="landing-button" type="button" onClick={trySampleWeek}>
              Try a sample week <CalendarDays size={17} aria-hidden="true" />
            </button>
            {!loading && <a className="landing-secondary" href={accountHref}>{accountLabel} <ArrowRight size={16} aria-hidden="true" /></a>}
            <button className="landing-secondary" type="button" onClick={() => reveal(demos)}>Try the PDF editor</button>
          </div>
        </div>
        <div ref={preview} tabIndex={-1} className="landing-lab-preview-position"
          onPointerMove={movePreviewLight} onPointerLeave={resetPreviewLight}>
          <LandingMotionBackdrop />
          <SampleWeekPreview scenario={scenario} workBlock={workBlock} day={day} setDay={setDay} workOpen={workOpen} setWorkOpen={setWorkOpen} />
        </div>
      </section>

      <LandingProductDemos sectionRef={demos} theme={theme} />
      <LandingStory features={features} scenario={scenario} />
      <FeatureExplorer />
      <section className="landing-cta landing-width" aria-labelledby="landing-cta">
        <div>
          <h2 id="landing-cta">Start with your next deadline.</h2>
          <p>Add an assignment, schedule time to work on it, and keep the files and notes you need close by.</p>
        </div>
        {!loading && <a className="landing-button" href={accountHref}>{accountLabel} <ArrowRight size={17} aria-hidden="true" /></a>}
      </section>
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Footer"><a href="#/brochure">Live demo</a><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
