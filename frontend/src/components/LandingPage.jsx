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
import './LandingExperience.css'
import LandingUseCases from './LandingUseCases'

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
        <ol className="lab-agenda" aria-label={day + ' agenda'}>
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

function OrbitArtwork() {
  function trackPointer(event) {
    if (event.pointerType !== 'mouse') return
    const layer = event.currentTarget
    const bounds = layer.getBoundingClientRect()
    layer.style.setProperty('--orbit-x', ((event.clientX - bounds.left) / bounds.width - .5) * 28 + 'deg')
    layer.style.setProperty('--orbit-y', ((event.clientY - bounds.top) / bounds.height - .5) * -22 + 'deg')
  }

  function resetPointer(event) {
    event.currentTarget.style.removeProperty('--orbit-x')
    event.currentTarget.style.removeProperty('--orbit-y')
  }

  return <div aria-hidden="true" className="landing-orbit-scene" onPointerMove={trackPointer} onPointerLeave={resetPointer}>
    <div className="landing-orbit-camera"><div className="landing-orbit-object">
      <i className="landing-orbit-ring" /><i className="landing-orbit-ring" /><i className="landing-orbit-ring" />
      <i className="landing-orbit-ring" /><i className="landing-orbit-ring" /><i className="landing-orbit-core" />
    </div></div>
  </div>
}

export default function LandingPage() {
  useDocumentTabTitle('AssignmentTracker | From deadline to study plan')
  const { isAuthenticated, loading } = useAuth()
  const accountHref = isAuthenticated ? '#/home' : '#/signup'
  const accountLabel = isAuthenticated ? 'Open workspace' : 'Create an account'
  const [scenario] = useState(chooseLandingScenario)
  const [theme, setTheme] = useState(readLandingTheme)
  useEffect(() => { rememberLandingScenario(scenario.id) }, [scenario])
  const features = useRef(null)
  const demos = useRef(null)
  const catalog = useRef(null)
  const [catalogCategory, setCatalogCategory] = useState('workspace')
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

  function exploreWorkflow(target, workflow) {
    if (target === 'week') trySampleWeek()
    else if (target === 'pdf') reveal(demos)
    else {
      setCatalogCategory(workflow === 'group' ? 'sharing' : 'career')
      reveal(catalog)
    }
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { window.localStorage.setItem(themeStorageKey, next) } catch { /* The theme still applies for this visit. */ }
  }

  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const themeAction = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return <div className="landing-page marketing-home" data-landing-theme={theme}>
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
        <OrbitArtwork />
        <div className="landing-hero-copy">
          <p className="home-product-label">Assignment planning &amp; study tools</p>
          <h1 id="landing-title">Your {scenario.assignment} is due Friday. <span>When will you work on it?</span></h1>
          <p>See what’s due from Canvas, put a work block between classes, and keep the source PDF where you’ll actually use it.</p>
          <div className="landing-hero-actions">
            <button className="landing-button" type="button" onClick={trySampleWeek}>
              Try a sample week <CalendarDays size={17} aria-hidden="true" />
            </button>
            {!loading && <a className="landing-secondary" href={accountHref}>{accountLabel} <ArrowRight size={16} aria-hidden="true" /></a>}

          </div>
        </div>
        <div ref={preview} tabIndex={-1} className="landing-lab-preview-position">
          <SampleWeekPreview scenario={scenario} workBlock={workBlock} day={day} setDay={setDay} workOpen={workOpen} setWorkOpen={setWorkOpen} />
        </div>
      </section>

      <div className="home-quick-links landing-width" aria-label="Try a product feature">
        <button type="button" onClick={trySampleWeek}>Plan a work session <ArrowRight size={16} aria-hidden="true" /></button>
        <button type="button" onClick={() => reveal(demos)}>Open the PDF editor <ArrowRight size={16} aria-hidden="true" /></button>
        <button type="button" onClick={() => { setCatalogCategory('study'); reveal(catalog) }}>Explore study tools <ArrowRight size={16} aria-hidden="true" /></button>
      </div>
      <LandingUseCases onExplore={exploreWorkflow} />
      <LandingProductDemos sectionRef={demos} theme={theme} />
      <LandingStory features={features} scenario={scenario} />
      <FeatureExplorer sectionRef={catalog} category={catalogCategory} onCategoryChange={setCatalogCategory} />
      <section className="landing-cta landing-width" aria-labelledby="landing-cta">
        <div>
          <h2 id="landing-cta">What’s due next?</h2>
          <p>Add one assignment, pick a time to start, and drop in the file you’ll need. That’s enough to get your first week going.</p>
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
