import { useState } from 'react'
import { ArrowRight, BookOpen, Briefcase, CalendarDays, Check, FileText, Users } from 'lucide-react'

const paths = [
  {
    id: 'coursework', label: 'Coursework', icon: CalendarDays,
    title: 'Turn a due date into a time to start.',
    detail: 'Connect Canvas to bring in supported assignments, then choose a day to work on each one. Keep the deadline on Friday and put the writing session on Wednesday.',
    steps: ['Pull in the course deadline', 'Set aside 45 minutes on Wednesday', 'Open the assignment PDF when you sit down'],
    action: 'Try the sample week', target: 'week',
  },
  {
    id: 'exams', label: 'Exam prep', icon: BookOpen,
    title: 'Give the next study session a starting point.',
    detail: 'Pull a few reference pages out of a long PDF. Keep a checklist beside your notes and save the questions you missed for another pass.',
    steps: ['Keep a short reference PDF', 'Check off what you can explain', 'Review the questions you still miss'],
    action: 'Try the real PDF editor', target: 'pdf',
  },
  {
    id: 'group', label: 'Group projects', icon: Users,
    title: 'Hand off the files and the next step.',
    detail: 'Sketch the project on a whiteboard, link tasks that depend on each other, and share the relevant files with enough context for a teammate to pick up the work.',
    steps: ['Map dependencies and record next steps', 'Put the source material in a shared folder', 'Include a note when you hand off the draft'],
    action: 'Explore collaboration', target: 'catalog',
  },
  {
    id: 'career', label: 'Internships', icon: Briefcase,
    title: 'Find the posting again when it’s time to apply.',
    detail: 'Save the listing with its requirements and closing date. Keep your resume and cover-letter drafts nearby, then practice the interview before you need it.',
    steps: ['Save the posting and closing date', 'Tailor your resume and review the draft', 'Practice questions for the role'],
    action: 'Explore career tools', target: 'catalog',
  },
]

export default function LandingUseCases({ onExplore }) {
  const [active, setActive] = useState(paths[0].id)
  const path = paths.find(item => item.id === active)
  return <section className="landing-width home-use-cases" aria-labelledby="home-use-cases-title">
    <header>
      <h2 id="home-use-cases-title">What are you working on?</h2>
      <p>See how you’d set up AssignmentTracker for a deadline, an exam, a group project, or an application.</p>
    </header>
    <div className="home-use-case-layout">
      <div className="home-use-case-options" role="group" aria-label="Choose a workflow">
        {paths.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={id === active} onClick={() => setActive(id)}>
          <Icon size={20} aria-hidden="true" />{label}<ArrowRight size={15} aria-hidden="true" />
        </button>)}
      </div>
      <div className="home-use-case-panel" key={active}>
        <div>
          <h3>{path.title}</h3>
          <p>{path.detail}</p>
          <button className="landing-secondary" type="button" onClick={() => onExplore(path.target, path.id)}>{path.action} <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
        <ol aria-label={path.label + ' example'}>
          {path.steps.map(step => <li key={step}><Check size={16} aria-hidden="true" />{step}</li>)}
        </ol>
      </div>
    </div>
    <div className="home-start-note"><FileText size={17} aria-hidden="true" /> Try the sample week and PDF editor without an account.</div>
  </section>
}
