import CopyTextButton from './CopyTextButton'
import { useRef, useState } from 'react'
import BrochureTour from './BrochureTour'
import { ArrowRight, Layers, Printer, Search } from 'lucide-react'
import { brochureSections } from '../lib/brochureSections'
import './LandingPage.css'
import './BrochurePage.css'

export default function BrochurePage() {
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

  function resetFilters() {
    setSearch('')
    setCategory('')
  }

  return <div className="landing-page brochure-page">
    <header className="landing-nav landing-width">
      <a className="landing-brand" href="#/home"><span><Layers size={20} aria-hidden="true" /></span>AssignmentTracker</a>
      <nav aria-label="Brochure navigation">
        <button type="button" className="brochure-text-link" onClick={() => catalogHeading.current?.focus()}>All features</button>
        <a href="#/signin">Sign in</a>
      </nav>
    </header>
    <main className="landing-width">
      <section className="brochure-hero" aria-labelledby="brochure-title">
        <h1 id="brochure-title">Your semester. <span>In sync.</span></h1>
        <p>Turn deadlines into plans, PDFs into study material, and a shortlist of internships into applications. Try a real workflow below.</p>
        <div className="brochure-actions">
          <a className="landing-button" href="#/signup">Create an account <ArrowRight size={17} aria-hidden="true" /></a>
          <button className="landing-secondary" type="button" onClick={() => catalogHeading.current?.focus()}>Explore all features <ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </section>

      <BrochureTour />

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
        {sections.map(({ id, title, features, matches }) => (
          <section key={id} className="brochure-category" aria-labelledby={`brochure-${id}`} hidden={!matches.some(Boolean)}>
            <h2 id={`brochure-${id}`}>{title}</h2>
            <ul>
              {features.map(([name, description], index) => (
                <li key={name} hidden={!matches[index]}>
                  <h3>{name}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="brochure-join" aria-labelledby="brochure-join-title">
        <h2 id="brochure-join-title">Make it your workspace.</h2>
        <a className="landing-button" href="#/signup">Create an account <ArrowRight size={17} aria-hidden="true" /></a>
      </section>
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Legal"><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
