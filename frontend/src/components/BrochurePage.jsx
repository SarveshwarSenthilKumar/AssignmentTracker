import GuestPreviewCallout from './GuestPreviewCallout'
import CopyTextButton from './CopyTextButton'
import { useRef, useState } from 'react'
import BrochureTour, { brochureDemos } from './BrochureTour'
import { useAuth } from '../contexts/AuthContext'
import { ArrowRight, CalendarDays, Check, FileText, Layers, Moon, Printer, Search, Sun } from 'lucide-react'
import { brochureSections } from '../lib/brochureSections'
import { brochureFeatureDetails } from '../lib/brochureFeatureDetails'
import { transitionTheme } from '../lib/transitionTheme'
import './LandingPage.css'
import './BrochurePage.css'
import './LandingBlueprint.css'
import './BrochureExperience.css'

const themeKey = 'assignmenttracker:landing-theme'

function getTheme() {
  try { return window.localStorage.getItem(themeKey) === 'light' ? 'light' : 'dark' }
  catch { return 'dark' }
}

export default function BrochurePage() {
  const { isAuthenticated, loading } = useAuth()
  const accountHref = isAuthenticated ? '#/home' : '#/signup'
  const accountLabel = isAuthenticated ? 'Open workspace' : 'Start my week'
  const [theme, setTheme] = useState(getTheme)
  const requestedTheme = useRef(theme)
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const [active, setActive] = useState('plan')
  const tour = useRef(null)
  const catalogHeading = useRef(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [featureView, setFeatureView] = useState('overview')
  const [detailCategory, setDetailCategory] = useState('')
  const detailed = featureView === 'details'
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const source = detailed ? brochureFeatureDetails : brochureSections
  const selectedCategory = detailed ? detailCategory : category
  const sections = source.map(section => {
    const matches = section.features.map(([title, description]) => {
      const text = [section.title, title, description].join(' ').toLowerCase()
      return (!selectedCategory || selectedCategory === section.id) && terms.every(term => text.includes(term))
    })
    return { ...section, matches }
  })
  const hasResults = sections.some(section => section.matches.some(Boolean))

  function openDemo(id) {
    setActive(id)
    tour.current?.focus()
  }

  function toggleTheme() {
    const next = requestedTheme.current === 'dark' ? 'light' : 'dark'
    requestedTheme.current = next
    transitionTheme(() => setTheme(next))
    try { window.localStorage.setItem(themeKey, next) } catch { /* This visit keeps the selection. */ }
  }

  function resetFilters() {
    setSearch('')
    if (detailed) setDetailCategory('')
    else setCategory('')
  }

  return <div className="landing-page brochure-page brochure-experience" data-brochure-theme={theme}>
    <header className="landing-nav landing-width">
      <a className="landing-brand" href="#/landing"><span><Layers size={20} aria-hidden="true" /></span>AssignmentTracker</a>
      <nav aria-label="Brochure navigation">
        <button type="button" className="brochure-text-link" onClick={() => catalogHeading.current?.focus()}>All features</button>
        <a href="#/landing">Landing page</a>
        <a href="#/guest">Guest workspace</a>
        {!loading && (isAuthenticated ? <a href="#/home">Workspace</a> : <a href="#/signin">Sign in</a>)}
        <button type="button" className="brochure-text-link brochure-theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><ThemeIcon size={17} aria-hidden="true" /></button>
      </nav>
    </header>
    <main className="landing-width">
      <header className="brochure-intro">
        <h1>All AssignmentTracker features</h1>
        <p>Try the interactive demos, browse the overview, or open Feature details for workflows, supported formats, and limits.</p>
      </header>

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
      <div className="brochure-feature-tabs" role="tablist" aria-label="Feature catalog view" onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        const next = event.key === 'Home' ? 'overview' : event.key === 'End' ? 'details' : detailed ? 'overview' : 'details'
        setFeatureView(next)
        event.currentTarget.querySelector(`#brochure-tab-${next}`)?.focus()
      }}>
        {[['overview', 'Overview'], ['details', 'Feature details']].map(([id, label]) => (
          <button key={id} id={`brochure-tab-${id}`} type="button" role="tab"
            aria-selected={featureView === id} aria-controls="brochure-feature-panel"
            tabIndex={featureView === id ? 0 : -1} onClick={() => setFeatureView(id)}>{label}</button>
        ))}
      </div>
      <section id="brochure-feature-panel" role="tabpanel" aria-labelledby={`brochure-tab-${featureView}`}>
        <div className={`brochure-filters${detailed ? ' brochure-filters-detailed' : ''}`}>
          <label>
            Search features
            <span className="brochure-search"><Search size={18} aria-hidden="true" />
              <input type="search" placeholder="Try PDF, Canvas, or interview" value={search} onChange={event => setSearch(event.target.value)} />
            </span>
          </label>
          {!detailed && <label>
            Category
            <select value={category} onChange={event => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {brochureSections.map(section => <option key={section.id} value={section.id}>{section.title}</option>)}
            </select>
          </label>}
        </div>
        {detailed && <div className="brochure-detail-categories" role="group" aria-label="Filter feature details by category">
          <button type="button" aria-pressed={!detailCategory} onClick={() => setDetailCategory('')}>All categories</button>
          {brochureFeatureDetails.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={detailCategory === id} onClick={() => setDetailCategory(id)}>{label}</button>
          ))}
        </div>}
        {!hasResults && <div className="brochure-empty">
          <p role="status">No features match these filters.</p>
          <button className="landing-secondary" type="button" onClick={resetFilters}>Clear filters</button>
        </div>}

        <div className={`brochure-catalog${detailed ? ' brochure-catalog-detailed' : ''}`}>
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
      </section>
      <GuestPreviewCallout className="brochure-join" accountHref={loading ? undefined : accountHref} accountLabel={accountLabel} />
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Legal"><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
