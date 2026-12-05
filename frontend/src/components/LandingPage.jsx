import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, FileText, Layers } from 'lucide-react'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import LandingStory from './LandingStory'
import './LandingPage.css'
import './LandingStory.css'
import './LandingLabPreview.css'

function LabPreview({ workBlock, day, setDay, workOpen, setWorkOpen }) {
  const [packetOpen, setPacketOpen] = useState(false)

  function showWednesday() {
    setDay('Wednesday')
    setWorkOpen(false)
  }

  return <section className="lab-preview" aria-label="Interactive sample workspace">
    <div className="lab-preview-top"><Layers size={17} aria-hidden="true" /><strong>Biology 204</strong><span>Sample workspace</span></div>
    <div className="lab-preview-body">
      <div className="lab-schedule">
        <div className="lab-week" role="group" aria-label="Choose a day">
          <button type="button" aria-pressed={day === 'Wednesday'} onClick={showWednesday}>Wednesday</button>
          <button type="button" aria-pressed={day === 'Friday'} onClick={() => setDay('Friday')}>Friday</button>
        </div>
        <ol className="lab-agenda" aria-label={day + ' agenda'}>
          {day === 'Wednesday' ? <>
            <li><span>10:30 AM</span><strong>Biology lecture</strong></li>
            <li className="lab-work-row"><span>11:15 AM</span>
              <button ref={workBlock} type="button" aria-expanded={workOpen} aria-controls="lab-session-plan" onClick={() => setWorkOpen(open => !open)}>
                <strong>Start lab report</strong><small><Clock size={13} aria-hidden="true" /> 45 min</small>
              </button>
            </li>
            <li><span>12:00 PM</span><strong>Statistics class</strong></li>
          </> : <li><span>11:59 PM</span><strong>Lab report due</strong></li>}
        </ol>
        <div id="lab-session-plan" className="lab-session-plan" hidden={!workOpen || day !== 'Wednesday'}>
          <strong>Wednesday’s writing plan</strong>
          <p>Open the reference table, outline the results, then draft the first paragraph before statistics.</p>
        </div>
      </div>
      <aside className="lab-preview-files" aria-label="Related documents">
        <h3>Lab report files</h3>
        <button type="button" className="lab-packet-button" aria-expanded={packetOpen} aria-controls="lab-packet-preview" onClick={() => setPacketOpen(open => !open)}>
          <FileText size={18} aria-hidden="true" />
          <span><strong>Biology lab packet.pdf</strong><small>{packetOpen ? 'Close preview' : 'Open sample packet'}</small></span>
        </button>
        <div id="lab-packet-preview" className="lab-packet-preview" hidden={!packetOpen}>
          <p>Pages 3–4 of 8 · Sample excerpt</p>
          <table>
            <caption>Osmosis reference table</caption>
            <thead><tr><th scope="col">Solution</th><th scope="col">Water movement</th></tr></thead>
            <tbody>
              <tr><td>Hypotonic</td><td>Into the cell</td></tr>
              <tr><td>Hypertonic</td><td>Out of the cell</td></tr>
              <tr><td>Isotonic</td><td>No net movement</td></tr>
            </tbody>
          </table>
        </div>
      </aside>
    </div>
  </section>
}

export default function LandingPage() {
  useDocumentTabTitle('AssignmentTracker | From deadline to study plan')
  const features = useRef(null)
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

  return <div className="landing-page marketing-home">
    <header className="landing-nav landing-width">
      <a className="landing-brand" href="#/home"><span><Layers size={20} aria-hidden="true" /></span>AssignmentTracker</a>
      <nav aria-label="Landing page">
        <button type="button" onClick={() => reveal(features)}>How it works</button>
        <a href="#/brochure">Live demo</a>
        <a href="#/signin">Sign in</a>
        <a className="landing-button landing-button-small" href="#/signup">Get started <ArrowUpRight size={15} aria-hidden="true" /></a>
      </nav>
    </header>
    <main>
      <section className="landing-hero landing-width" aria-labelledby="landing-title">
        <div className="landing-hero-copy">
          <h1 id="landing-title">Your lab report is due Friday. <span>When are you writing it?</span></h1>
          <p>Bring in your Canvas deadlines, find time between classes, and keep the lab packet beside your draft.</p>
          <div className="landing-hero-actions">
            <button className="landing-button" type="button" onClick={trySampleWeek}>
              Try a sample week <CalendarDays size={17} aria-hidden="true" />
            </button>
            <a className="landing-secondary" href="#/signup">Create an account <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
        <div ref={preview} tabIndex={-1} className="landing-lab-preview-position">
          <LabPreview workBlock={workBlock} day={day} setDay={setDay} workOpen={workOpen} setWorkOpen={setWorkOpen} />
        </div>
      </section>

      <LandingStory features={features} />
      <section className="landing-cta landing-width" aria-labelledby="landing-cta">
        <div>
          <h2 id="landing-cta">Start with your next deadline.</h2>
          <p>Add an assignment, schedule time to work on it, and keep the files and notes you need close by.</p>
        </div>
        <a className="landing-button" href="#/signup">Create an account <ArrowRight size={17} aria-hidden="true" /></a>
      </section>
    </main>
    <footer className="landing-footer landing-width">
      <span>AssignmentTracker</span>
      <nav aria-label="Footer"><a href="#/brochure">Live demo</a><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></nav>
    </footer>
  </div>
}
