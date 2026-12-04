import { useState } from 'react'
import { Calendar, Check, FileText, GraduationCap, Briefcase, ArrowRight } from 'lucide-react'

const examples = [
  {
    id: 'plan', label: 'Plan your week', icon: Calendar, title: 'A deadline becomes a plan.',
    description: 'Your psychology essay is due Friday. Give yourself time to outline it before the week gets crowded.',
    action: 'Schedule outline for Wednesday',
  },
  {
    id: 'files', label: 'Work with PDFs', icon: FileText, title: 'Pull out the pages you actually need.',
    description: 'You have an eight-page lab packet. Save the reference tables on pages 3–4 as a PDF you can open on its own.',
    action: 'Save pages 3–4 as a new PDF',
  },
  {
    id: 'study', label: 'Study for exams', icon: GraduationCap, title: 'See what you still need to review.',
    description: 'Three topics are on the biology midterm. Cross them off as you finish reviewing each one.',
  },
  {
    id: 'career', label: 'Apply for jobs', icon: Briefcase, title: 'Keep track of the roles you want.',
    description: 'Save an internship posting and keep it handy while you work on your resume and prepare for the interview.',
    action: 'Save internship to Jobs',
  },
]

const topics = ['Cell structure', 'DNA replication', 'Gene expression']

export default function BrochureTour() {
  const [active, setActive] = useState('plan')
  const [completed, setCompleted] = useState({})
  const [studied, setStudied] = useState([])
  const example = examples.find(item => item.id === active)
  const done = Boolean(completed[active])

  function toggleTopic(topic) {
    setStudied(previous => previous.includes(topic)
      ? previous.filter(item => item !== topic)
      : [...previous, topic])
  }

  return <section className="brochure-tour" id="brochure-tour" aria-labelledby="tour-title">
    <div className="brochure-tour-toolbar">
      <h2 id="tour-title"><span aria-hidden="true" /> Interactive demo</h2>
      <div role="group" aria-label="Choose an example">
        {examples.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => setActive(id)}>
            <Icon size={16} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
    </div>
    <div className="brochure-demo" key={active}>
      <div className="brochure-demo-copy">
        <h3>{example.title}</h3>
        <p>{example.description}</p>
        {example.action && <button className="brochure-demo-action" type="button" disabled={done}
          onClick={() => setCompleted(previous => ({ ...previous, [active]: true }))}>
          {done ? <><Check size={16} aria-hidden="true" /> {active === 'plan' ? 'Outline scheduled' : 'Saved in demo'}</>
            : <>{example.action} <ArrowRight size={16} aria-hidden="true" /></>}
        </button>}
      </div>
      <div className="brochure-demo-screen">
        {active === 'plan' && <>
          <p className="brochure-preview-label">Psychology 201 <span>Mar 10–14</span></p>
          <ol className="brochure-week" aria-label="Example school week">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(day => <li key={day}><span>{day}</span>
              {day === 'Wed' && done && <strong>Essay outline</strong>}
              {day === 'Fri' && <strong>Essay due</strong>}
            </li>)}
          </ol>
          <p className="brochure-preview-status" role="status">{done ? 'Essay outline scheduled for Wednesday.' : 'Friday · Psychology essay due'}</p>
        </>}
        {active === 'files' && <>
          <p className="brochure-preview-label">Biology lab packet.pdf <span>8 pages</span></p>
          <div className="brochure-paper-stack" aria-label="Pages 3 and 4 selected">
            {[2, 3, 4, 5].map(page => <div key={page} data-selected={page === 3 || page === 4}>
              <FileText size={23} aria-hidden="true" /><span>Page {page}</span>
            </div>)}
          </div>
          <p className="brochure-preview-status" role="status">{done ? 'Reference tables.pdf · 2 pages · Original kept' : 'Pages 3–4 selected · Keep original pages'}</p>
        </>}
        {active === 'study' && <>
          <p className="brochure-preview-label">Biology midterm <span>{studied.length}/{topics.length} reviewed</span></p>
          <progress aria-label="Topics reviewed" max={topics.length} value={studied.length} />
          <div className="brochure-topic-list">
            {topics.map(topic => <label key={topic}>
              <input type="checkbox" checked={studied.includes(topic)} onChange={() => toggleTopic(topic)} />
              <span>{topic}</span>
            </label>)}
          </div>
        </>}
        {active === 'career' && <>
          <p className="brochure-preview-label">Job tracker <span>{done ? '1 saved' : '0 saved'}</span></p>
          <div className="brochure-job">
            <Briefcase size={24} aria-hidden="true" />
            <div><strong>Product Design Intern</strong><p>Example posting · Summer internship</p></div>
          </div>
          <p className="brochure-preview-status" role="status">{done ? 'Internship added to your demo job tracker.' : 'Ready to add to your tracker.'}</p>
        </>}
      </div>
    </div>
  </section>
}
