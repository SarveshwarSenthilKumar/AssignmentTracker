import { lazy, Suspense, useRef, useState } from 'react'
import { ArrowRight, Briefcase, CalendarDays, Check, FileText, GraduationCap, Layers, Share2, Sparkles } from 'lucide-react'
import LandingWeekCube from './LandingWeekCube'
import LandingProductDemos from './LandingProductDemos'
import LandingDetectiveDemo from './LandingDetectiveDemo'
import LoadingStatus from './LoadingStatus'
import { landingScenarios } from '../lib/landingScenarios'
import './DocumentLibrary.css'

const FileConverter = lazy(() => import('./FileConverter'))

export const brochureDemos = [
  { id:'plan', label:'Plan the week', icon:CalendarDays, categories:['tasks','calendar'], title:'Give Friday’s deadline a Wednesday slot.', description:'Select the deadline or drag it onto Wednesday. Then move the work session to another day without changing the due date.' },
  { id:'documents', label:'Work with files', icon:FileText, categories:['library','pdf','notes'], title:'Keep the pages you’ll actually use.', description:'Pick where to split the packet and decide what happens to the original. Then try the real PDF editor or convert a sample table.' },
  { id:'study', label:'Review for an exam', icon:GraduationCap, categories:['study'], title:'Find the topic you still need to practice.', description:'Check off your review topics, then try a question before revealing the answer.' },
  { id:'workspace', label:'Build a workspace', icon:Layers, categories:['workspace'], title:'Set up for a writing session or an exam.', description:'Change the layout to put the tools you need first, or open the real Detective Wall to pin evidence and connect it.' },
  { id:'sharing', label:'Hand off a project', icon:Share2, categories:['sharing'], title:'Tell your teammate where to pick up.', description:'Choose an access level and leave a handoff note. The preview shows what a recipient would see.' },
  { id:'assistant', label:'Choose AI access', icon:Sparkles, categories:['assistant','settings'], title:'Decide what goes into a request.', description:'Change the sample context and see what would be included. This preview sends no AI request.' },
  { id:'career', label:'Track an internship', icon:Briefcase, categories:['career'], title:'Keep the job requirements beside your next step.', description:'Save a sample internship, move it through your tracker, and try an interview prompt.' },
]

const scenario = landingScenarios.find(course => course.id === 'history')
const pages = [1, 2, 3, 4, 5, 6]
const topics = ['Compare two sources', 'Explain author bias', 'Support a claim with a quote']

function Toggle({ checked, onChange, children }) {
  return <label className="brochure-lab-check"><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />{children}</label>
}

function DemoButton({ children, ...props }) {
  return <button type="button" className="brochure-demo-action" {...props}>{children}</button>
}

function Documents({ theme, state, update, pdfSession }) {
  const [converter, setConverter] = useState(false)
  const [source] = useState(() => new File(['Source,Focus\nFactory rules,Working conditions\nWorker testimony,Daily routines\n'], 'Source notes.csv', { type:'text/csv' }))
  const current = state.extracted && !state.extracted.keep ? pages.filter(page => !state.extracted.pages.includes(page)) : pages
  return <>
    <p className="brochure-preview-label">Sample source packet <span>{current.length} pages in original</span></p>
    <div className="brochure-lab-pages" role="group" aria-label="Choose the first page of the new PDF">
      {current.map(page => <DemoButton key={page} disabled={!!state.extracted || page === 1} aria-label={'Split starting at page ' + page} aria-pressed={page >= state.splitFrom} onClick={() => update({
        splitFrom:page,
      })}><FileText size={16} aria-hidden="true" />{page}</DemoButton>)}
    </div>
    <Toggle checked={state.keep} onChange={keep => update({ keep })}>Keep pages in the original</Toggle>
    <div className="brochure-lab-actions">
      <DemoButton disabled={!!state.extracted} onClick={() => update({ extracted:{ pages:pages.filter(page => page >= state.splitFrom), keep:state.keep } })}>Extract selected pages</DemoButton>
      {state.extracted && <DemoButton onClick={() => update({ extracted:null })}>Undo extraction</DemoButton>}
    </div>
    <p role="status" className="brochure-preview-status">{state.extracted && `Source excerpts.pdf · ${state.extracted.pages.length} pages · ${state.extracted.keep ? 'Original kept' : 'Selected pages moved'}`}</p>
    <div className="brochure-lab-actions">
      <LandingProductDemos theme={theme} demoSession={pdfSession} compact />
      <DemoButton onClick={() => setConverter(value => !value)} aria-expanded={converter}>{converter ? 'Hide file converter' : 'Try the file converter'}</DemoButton>
    </div>
    <p className="brochure-preview-status">The PDF editor is open to guests. Sign in to use Study Phone.</p>
    {converter && <Suspense fallback={<LoadingStatus label="Opening file converter…" />}>
      <FileConverter source={source} allowSave={false} onClose={() => setConverter(false)} />
    </Suspense>}
  </>
}

const initial = {
  day:'', splitFrom:4, keep:true, extracted:null, studied:[], answer:false,
  layout:'Writing', first:'Calendar', permission:'View only', note:'Check the highlighted source before revising the introduction.',
  handoff:null, includeNotes:true, includeCalendar:false, savedJob:false, jobStage:'Saved', interview:false,
}

export default function BrochureTour({ active, onChange, theme, sectionRef }) {
  const [state, setState] = useState(initial)
  const pdfSession = useRef(null)
  const detectiveSession = useRef(null)
  const update = patch => setState(previous => ({ ...previous, ...patch }))
  const example = brochureDemos.find(demo => demo.id === active)

  return <section ref={sectionRef} tabIndex={-1} className="brochure-tour" aria-labelledby="tour-title">
    <div className="brochure-tour-toolbar">
      <h2 id="tour-title"><span aria-hidden="true" /> Try a workflow</h2>
      <div role="group" aria-label="Choose a workflow">
        {brochureDemos.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => onChange(id)}>
            <Icon size={16} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
    </div>
    <div className="brochure-demo" key={active}>
      <div className="brochure-demo-copy"><h3>{example.title}</h3><p>{example.description}</p></div>
      <div className="brochure-demo-screen">
        {active === 'plan' && <>
          <LandingWeekCube scenario={scenario} planned={state.day === 'Wednesday'} onPlan={() => update({ day:'Wednesday' })} />
          <label className="brochure-lab-field">Work session
            <select value={state.day} onChange={event => update({ day:event.target.value })}>
              <option value="">Unscheduled</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option>
            </select>
          </label>
          <p role="status" className="brochure-preview-status">{state.day ? `${state.day} · 45 minutes to outline the essay. Due Friday at 11:59 PM.` : 'Friday at 11:59 PM · Essay due'}</p>
        </>}
        {active === 'documents' && <Documents theme={theme} state={state} update={update} pdfSession={pdfSession} />}
        {active === 'study' && <>
          <p className="brochure-preview-label">Essay review <span>{state.studied.length}/{topics.length} reviewed</span></p>
          <progress aria-label="Topics reviewed" max={topics.length} value={state.studied.length} />
          <div className="brochure-topic-list">{topics.map(topic => <Toggle key={topic} checked={state.studied.includes(topic)} onChange={checked => update({
            studied: checked ? [...state.studied, topic] : state.studied.filter(item => item !== topic),
          })}>{topic}</Toggle>)}</div>
          <p className="brochure-preview-status"><strong>Practice question.</strong> What clues help identify a source’s point of view?</p>
          <DemoButton aria-expanded={state.answer} aria-controls="brochure-study-answer" onClick={() => update({ answer:!state.answer })}>{state.answer ? 'Hide answer' : 'Reveal answer'}</DemoButton>
          <p id="brochure-study-answer" hidden={!state.answer}>Look at who wrote it, who was meant to read it, and what the author wanted them to do or believe.</p>
        </>}
        {active === 'workspace' && <>
          <label className="brochure-lab-field">Saved layout
            <select value={state.layout} onChange={event => update({ layout:event.target.value, first:event.target.value === 'Writing' ? 'Calendar' : 'Checklist' })}><option>Writing</option><option>Exam review</option></select>
          </label>
          <div className="brochure-lab-widgets">
            {[state.first, state.first === 'Calendar' ? 'Source PDF' : state.first === 'Source PDF' ? 'Calendar' : state.first === 'Checklist' ? 'Question bank' : 'Checklist'].map((tool, index) => <div key={tool}>
              <strong>{tool}</strong>{index === 1 && <DemoButton onClick={() => update({ first:tool })}>Move first</DemoButton>}
            </div>)}
          </div>
          <LandingDetectiveDemo theme={theme} demoSession={detectiveSession} compact />
        </>}
        {active === 'sharing' && <>
          <label className="brochure-lab-field">Recipient access
            <select value={state.permission} onChange={event => update({ permission:event.target.value })}><option>View only</option><option>Can edit</option></select>
          </label>
          <label className="brochure-lab-field">Handoff note<textarea value={state.note} maxLength={300} rows={2} onChange={event => update({ note:event.target.value })} /></label>
          <DemoButton disabled={!state.note.trim()} onClick={() => update({ handoff:{ note:state.note, permission:state.permission } })}>Preview handoff</DemoButton>
          {state.handoff && <div className="brochure-lab-result"><strong>Essay draft.pdf · {state.handoff.permission}</strong><p>{state.handoff.note}</p><small>Sample preview. Nothing was shared.</small></div>}
        </>}
        {active === 'assistant' && <>
          <Toggle checked={state.includeNotes} onChange={includeNotes => update({ includeNotes })}>Include sample notes</Toggle>
          <Toggle checked={state.includeCalendar} onChange={includeCalendar => update({ includeCalendar })}>Include sample Calendar context</Toggle>
          <div className="brochure-lab-result"><strong>Request preview</strong>
            <p>“Help me plan the outline.”</p>
            <ul><li>Prompt text</li>{state.includeNotes && <li>Notes · Essay outline</li>}{state.includeCalendar && <li>Calendar · Friday essay deadline</li>}</ul>
          </div>
        </>}
        {active === 'career' && <>
          <div className="brochure-job"><Briefcase size={22} aria-hidden="true" /><div><strong>Product Design Intern</strong><p>Sample posting · Portfolio and collaboration</p></div></div>
          {!state.savedJob ? <DemoButton onClick={() => update({ savedJob:true })}>Save sample internship</DemoButton> :
            <label className="brochure-lab-field">Application stage<select value={state.jobStage} onChange={event => update({ jobStage:event.target.value })}><option>Saved</option><option>Applied</option><option>Interview</option></select></label>}
          <DemoButton aria-expanded={state.interview} onClick={() => update({ interview:!state.interview })}>{state.interview ? 'Hide practice question' : 'Show a practice question'}</DemoButton>
          {state.interview && <p className="brochure-preview-status">Tell me about a time you changed a design after getting feedback. What did you do next?</p>}
        </>}
      </div>
    </div>
  </section>
}
