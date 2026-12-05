import CopyTextButton from './CopyTextButton'
import { useRef, useState } from 'react'
import BrochureTour, { brochureDemos } from './BrochureTour'
import { useAuth } from '../contexts/AuthContext'
import { ArrowRight, CalendarDays, Check, FileText, Layers, Moon, Printer, Search, Sun } from 'lucide-react'
import { brochureSections } from '../lib/brochureSections'
import './LandingPage.css'
import './BrochurePage.css'
import './LandingBlueprint.css'
import './BrochureExperience.css'

const themeKey = 'assignmenttracker:landing-theme'

function getTheme() {
  try { return window.localStorage.getItem(themeKey) === 'light' ? 'light' : 'dark' }
  catch { return 'dark' }
}

function HeroModel() {
  function aim(event) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const node = event.currentTarget
    const box = node.getBoundingClientRect()
    node.style.setProperty('--model-x', ((event.clientX - box.left) / box.width - .5) * 22 + 'deg')
    node.style.setProperty('--model-y', ((event.clientY - box.top) / box.height - .5) * -18 + 'deg')
  }
  return <div className="brochure-model" aria-hidden="true" onPointerMove={aim} onPointerLeave={event => {
    event.currentTarget.style.removeProperty('--model-x')
    event.currentTarget.style.removeProperty('--model-y')
  }}>
    <div className="brochure-model-camera">
      <div className="brochure-model-deck">
        <div className="brochure-model-layer"><CalendarDays size={20} />Wednesday · Outline essay</div>
        <div className="brochure-model-layer"><FileText size={20} />Source excerpts.pdf</div>
        <div className="brochure-model-layer"><Check size={20} />Review the evidence</div>
      </div>
    </div>
  </div>
}

export default function BrochurePage() {
  const { isAuthenticated, loading } = useAuth()
  const accountHref = isAuthenticated ? '#/home' : '#/signup'
  const accountLabel = isAuthenticated ? 'Open workspace' : 'Start my week'
  const [theme, setTheme] = useState(getTheme)
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const [active, setActive] = useState('plan')
  const tour = useRef(null)
  const catalogHeading = useRef(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const sections = brochureSections.map(section => {
    const matches = section.features.map(([title, description]) => {
      const text = [section.title, title, description].join(' ').toLowerCase()
      return (!category || category === section.id) && terms.every(term => text.includes(term))
    })
    return { ...section, matches }
  })
  const hasResults = sections.some(section => section.matches.some(Boolean))

  function openDemo(id) {
    setActive(id)
    tour.current?.focus()
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { window.localStorage.setItem(themeKey, next) } catch { /* This visit keeps the selection. */ }
  }

  function resetFilters() {
    setSearch('')
    setCategory('')
  }

  return <div className="landing-page brochure-page brochure-experience" data-brochure-theme={theme}>
    <header className="landing-nav landing-width">
      <a className="landing-brand" href="#/landing"><span><Layers size={20} aria-hidden="true" /></span>AssignmentTracker</a>
      <nav aria-label="Brochure navigation">
        <button type="button" className="brochure-text-link" onClick={() => catalogHeading.current?.focus()}>All features</button>
        <a href="#/landing">Landing page</a>
        {!loading && (isAuthenticated ? <a href="#/home">Workspace</a> : <a href="#/signin">Sign in</a>)}
        <button type="button" className="brochure-text-link brochure-theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><ThemeIcon size={17} aria-hidden="true" /></button>
      </nav>
    </header>
    <main className="landing-width">
      <section className="brochure-hero" aria-labelledby="brochure-title">
        <div>
          <h1 id="brochure-title">Friday’s deadline. <span>Wednesday’s plan.</span></h1>
          <p>The essay is due Friday, the evidence is in a long PDF, and you have 45 minutes between classes. See how AssignmentTracker puts that time to work.</p>
          <div className="brochure-actions">
            <button className="landing-button" type="button" onClick={() => openDemo('plan')}>Try a sample week <ArrowRight size={17} aria-hidden="true" /></button>
            {!loading && <a className="landing-secondary" href={accountHref}>{accountLabel}</a>}
          </div>
          <p className="brochure-hero-note">Try the demos without connecting an account.</p>
        </div>
        <HeroModel />
      </section>

      <BrochureTour active={active} onChange={setActive} theme={theme} sectionRef={tour} />

      <section className="brochure-outcomes" aria-label="What the example shows">
        <article><CalendarDays size={20} aria-hidden="true" /><h2>Find a place to start</h2><p>Give the work a slot between classes and keep the deadline visible.</p></article>
        <article><FileText size={20} aria-hidden="true" /><h2>Keep the evidence nearby</h2><p>Put the source, annotations, and draft within reach when it’s time to write.</p></article>
        <article><Check size={20} aria-hidden="true" /><h2>Know what’s left</h2><p>Check off what you’ve reviewed and give the hardest question another pass.</p></article>
      </section>

      <div className="brochure-catalog-header">
        <h2 tabIndex={-1} ref={catalogHeading}>Explore every feature</h2>
        <div className="brochure-actions">
          <CopyTextButton className="landing-secondary" label="Copy brochure link" getText={() => new URL('#/brochure', window.location.href).href} />
          <button className="landing-secondary" type="button" onClick={() => window.print()}><Printer size={17} aria-hidden="true" /> Print or save as PDF</button>
        </div>
      </div>
      <div className="brochure-filters">
        <label>
          Search features
          <span className="brochure-search"><Search size={18} aria-hidden="true" />
            <input type="search" placeholder="Try PDF, Canvas, or interview" value={search} onChange={event => setSearch(event.target.value)} />
          </span>
        </label>
        <label>
          Category
          <select value={category} onChange={event => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {brochureSections.map(section => <option key={section.id} value={section.id}>{section.title}</option>)}
          </select>
        </label>
      </div>
      {!hasResults && <div className="brochure-empty">
        <p role="status">No features match these filters.</p>
        <button className="landing-secondary" type="button" onClick={resetFilters}>Clear filters</button>
      </div>}

      <div className="brochure-catalog">
        {sections.map(({ id, title, features, matches }) => {
          const demo = brochureDemos.find(item => item.categories.includes(id))
          return (
            <section key={id} className="brochure-category" aria-labelledby={`brochure-${id}`} hidden={!matches.some(Boolean)}>
              <div className="brochure-category-title">
                <h2 id={`brochure-${id}`}>{title}</h2>
                {demo && <button className="brochure-demo-action" type="button" onClick={() => openDemo(demo.id)}>Try the example <ArrowRight size={14} aria-hidden="true" /></button>}
              </div>
              <ul>
                {features.map(([name, description], index) => (
                  <li key={name} hidden={!matches[index]}>
                    <h3>{name}</h3>
                    <p>{description}</p>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      <section className="brochure-join" aria-labelledby="brochure-join-title">
        <div><h2 id="brochure-join-title">Give your next deadline a plan.</h2><p>Start with one assignment, a time to work, and the file you’ll need.</p></div>
        {!loading && <a className="landing-button" href={accountHref}>{accountLabel} <ArrowRight size={17} aria-hidden="true" /></a>}
      </section>
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Legal"><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
