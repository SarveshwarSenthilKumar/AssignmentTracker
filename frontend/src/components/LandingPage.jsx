import GuestPreviewCallout from './GuestPreviewCallout'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, FileText, Layers, Moon, Sun } from 'lucide-react'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import { transitionTheme } from '../lib/transitionTheme'
import { warmBrochurePage } from '../lib/loadBrochurePage'
import { useAuth } from '../contexts/AuthContext'
import LandingStory from './LandingStory'
import LandingWeekCube from './LandingWeekCube'
import LandingDetectiveDemo from './LandingDetectiveDemo'
import { emitLandingEvent, readLandingVariant, useLandingMeasurement } from './landingMeasurement'
import LandingProductDemos, { FeatureExplorer } from './LandingProductDemos'
import { chooseLandingScenario, landingScenarios, readSamplePlan, rememberLandingScenario, rememberSamplePlan } from '../lib/landingScenarios'
import './LandingPage.css'
import './LandingStory.css'
import './LandingLabPreview.css'
import './LandingTheme.css'
import LandingMotionBackdrop, { movePreviewLight, resetPreviewLight, useLandingMotion } from './LandingMotion'
import './LandingBlueprint.css'

const themeStorageKey = 'assignmenttracker:landing-theme'

function readLandingTheme() {
  try {
    return window.localStorage.getItem(themeStorageKey) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function SampleWeekPreview({ scenario, onCourse, planned, onPlan, workBlock, day, setDay, workOpen, setWorkOpen }) {
  const [packetCourse, setPacketCourse] = useState(null)
  const packetOpen = packetCourse === scenario.id

  function showWednesday() {
    setDay('Wednesday')
    setWorkOpen(false)
  }

  return <section className="lab-preview" aria-label="Interactive sample workspace">
    <div className="lab-preview-top"><Layers size={17} aria-hidden="true" />
      <label><span className="sr-only">Sample course</span><select value={scenario.id} onChange={event => onCourse(event.target.value)}>
        {landingScenarios.map(course => <option key={course.id} value={course.id}>{course.course}</option>)}
      </select></label><span>Sample workspace</span></div>
    <LandingWeekCube scenario={scenario} planned={planned} onPlan={onPlan} />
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
              <button ref={workBlock} type="button" aria-expanded={workOpen} aria-controls="lab-session-plan" onClick={() => planned ? setWorkOpen(open => !open) : onPlan()}>
                <strong>{planned ? scenario.work : 'Schedule work'}</strong><small><Clock size={13} aria-hidden="true" /> 45 min</small>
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
        <button type="button" className="lab-packet-button" aria-expanded={packetOpen} aria-controls="lab-packet-preview" data-landing-interaction="open_packet" onClick={() => setPacketCourse(packetOpen ? null : scenario.id)}>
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
  const accountLabel = isAuthenticated ? 'Open workspace' : 'Start my week'
  const [scenario, setScenario] = useState(chooseLandingScenario)
  const [plans, setPlans] = useState(() => Object.fromEntries(landingScenarios.map(course => [course.id, readSamplePlan(course.id)])))
  const planned = !!plans[scenario.id]
  const [theme, setTheme] = useState(readLandingTheme)
  const requestedTheme = useRef(theme)
  useEffect(() => { rememberLandingScenario(scenario.id) }, [scenario])
  const landing = useRef(null)
  const [variant] = useState(readLandingVariant)
  useLandingMotion(landing)
  useLandingMeasurement(landing, variant)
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

  function scheduleSample() {
    if (!planned) emitLandingEvent('demo_interaction', variant, { action:'schedule_sample' })
    setPlans(previous => ({ ...previous, [scenario.id]: true }))
    rememberSamplePlan(scenario.id)
    setDay('Wednesday')
    setWorkOpen(true)
  }

  function changeCourse(id) {
    const selected = landingScenarios.find(course => course.id === id)
    if (!selected) return
    setScenario(selected)
    setDay('Wednesday')
    setWorkOpen(false)
  }

  function trySampleWeek() {
    scheduleSample()
    reveal(preview, workBlock)
  }

  function toggleTheme() {
    const next = requestedTheme.current === 'dark' ? 'light' : 'dark'
    requestedTheme.current = next
    transitionTheme(() => setTheme(next))
    try { window.localStorage.setItem(themeStorageKey, next) } catch { /* The theme still applies for this visit. */ }
  }

  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const themeAction = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return <div ref={landing} className="landing-page marketing-home" data-landing-theme={theme} onClickCapture={event => {
    const control = event.target.closest?.('[data-landing-interaction], [data-landing-cta]')
    if (!control) return
    const interaction = control.dataset.landingInteraction
    if (interaction) emitLandingEvent('demo_interaction', variant, { action:interaction })
    else emitLandingEvent('cta_click', variant, { position:control.dataset.landingCta })
  }}>
    <header className="landing-nav landing-width">
      <a className="landing-brand" href="#/landing"><span><Layers size={20} aria-hidden="true" /></span>AssignmentTracker</a>
      <nav aria-label="Landing page">
        <button type="button" onClick={() => reveal(features)}>How it works</button>
        <button type="button" onClick={() => reveal(demos)}>Try the tools</button>
        <a href="#/brochure" onPointerEnter={warmBrochurePage} onFocus={warmBrochurePage}>Full brochure</a>
        {!isAuthenticated && !loading && <a href="#/signin">Sign in</a>}
        <button className="landing-theme-toggle" type="button" aria-label={themeAction} title={themeAction} onClick={toggleTheme}>
          <ThemeIcon size={17} aria-hidden="true" />
        </button>
        {!loading && <a className="landing-button landing-button-small" href={accountHref} data-landing-cta="navigation">{accountLabel} <ArrowUpRight size={15} aria-hidden="true" /></a>}
      </nav>
    </header>
    <main>
      <section className="landing-hero landing-width" aria-labelledby="landing-title">
        <div className="landing-hero-copy">
          <h1 id="landing-title">{variant === 'deadline'
            ? <>Friday’s deadline. <span>Wednesday’s plan.</span></>
            : <>Know what’s due. <span>Know when to start.</span></>}</h1>
          <p>Bring in your Canvas deadlines, find time between classes, and open the source PDF when you sit down to work.</p>
          <div className="landing-hero-actions">
            {!loading && <a className="landing-button" href={accountHref} data-landing-cta="hero">{accountLabel} <ArrowRight size={16} aria-hidden="true" /></a>}
            <button className="landing-secondary" type="button" onClick={trySampleWeek}>Try a sample week <CalendarDays size={17} aria-hidden="true" /></button>
            <a className="landing-secondary" href="#/guest">Continue as guest</a>
          </div>
          <p className="landing-cta-note">Try a sample assignment before connecting Canvas.</p>
        </div>
        <div ref={preview} tabIndex={-1} className="landing-lab-preview-position"
          onPointerMove={movePreviewLight} onPointerLeave={resetPreviewLight}>
          <LandingMotionBackdrop />
          <SampleWeekPreview scenario={scenario} planned={planned} onPlan={scheduleSample} onCourse={changeCourse} workBlock={workBlock} day={day} setDay={setDay} workOpen={workOpen} setWorkOpen={setWorkOpen} />
        </div>
      </section>

      <section className="landing-width landing-recognition" aria-labelledby="landing-recognition-title">
        <div className="landing-recognition-scene" aria-hidden="true"><span>11:47 PM</span><FileText size={32} /></div>
        <div><h2 id="landing-recognition-title">You remembered the deadline. Where did you put the source?</h2>
          <p>The due date’s in Canvas, the PDF is in Downloads, and the plan is still in your head. Give the assignment a time and put the source where you’ll use it.</p>
        </div>
      </section>
      <LandingStory features={features} scenario={scenario} accountHref={accountHref} accountLabel={accountLabel} showAccountAction={!loading} onOpenEditor={() => reveal(demos)} />
      <LandingProductDemos sectionRef={demos} theme={theme} />
      <LandingDetectiveDemo theme={theme} />
      <FeatureExplorer />
      <GuestPreviewCallout className="landing-cta landing-width" accountHref={loading ? undefined : accountHref} accountLabel={accountLabel} />
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Footer"><a href="#/brochure">Full brochure</a><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
