import { ArrowRight, ArrowUpRight, BookOpen, Briefcase, CalendarDays, Check, FileText, LayoutGrid, Share2, Sparkles } from 'lucide-react'

const tools = [
  { icon: LayoutGrid, title: 'A desk you can rearrange', description: 'Put your agenda, files, scratchpad, and focus timer side by side. Save a layout for writing and switch to another when it’s time to study.' },
  { icon: Share2, title: 'Share the work in context', description: 'Share documents and task folders, follow file activity, and use comments and handoffs to show where someone should pick up.' },
  { icon: Sparkles, title: 'AI where the work happens', description: 'When AI is configured, bring a document into chat, ask for a simpler explanation, or approve a supported edit right in the editor.' },
  { icon: FileText, title: 'Get more out of the files you already have', description: 'Convert supported files, turn Markdown into a PDF, or give a PowerPoint deck a new look with Slide Restyler.' },
  { icon: LayoutGrid, title: 'See how the work connects', description: 'Map prerequisites and follow-ups in the task graph. Use a whiteboard or the Detective Wall to lay out ideas and connect evidence for a project.' },
  { icon: Briefcase, title: 'Carry the momentum into your job search', description: 'Save internship postings, tailor a resume, draft cover letters and outreach, and practice interview questions alongside your coursework.' },
]

const questions = [
  ['Can I bring my classes and deadlines with me?', 'Yes. Connect Canvas for supported course assignments and events. You can also import iCalendar events or subscribe to supported public university calendars.'],
  ['Can I keep the original PDF when I split it?', 'Yes. Save selected pages as a separate PDF and choose whether those pages stay in the original.'],
  ['What if I need to work with another file format?', 'The file converter handles supported image, PDF, and tabular formats. You can also make a PDF from Markdown, import supported OneNote exports, or restyle a PowerPoint deck.'],
  ['Does studying depend on AI?', 'You can write notes, check off topics, use the question bank, and revisit due reviews on your own. AI practice and assistant tools are available when configured.'],
]

export default function LandingStory({ features }) {
  return <>
    <section className="landing-feature-strip landing-width" aria-label="What you can do">
      {[[CalendarDays, 'Plan the week'], [FileText, 'Edit the source'], [BookOpen, 'Practice what matters'], [Briefcase, 'Prepare for what’s next']].map(([Icon, label]) => (
        <div key={label}><Icon size={18} aria-hidden="true" />{label}</div>
      ))}
    </section>

    <section ref={features} tabIndex={-1} className="landing-story landing-width" aria-labelledby="landing-story-title">
      <header>
        <h2 id="landing-story-title">From assigned to understood.</h2>
        <p>Follow a biology lab from the first deadline to exam day. Every step has a place to go.</p>
      </header>
      <div className="landing-workflow">
        <article className="landing-workflow-card landing-workflow-plan">
          <div><CalendarDays size={23} aria-hidden="true" /><h3>Make time before it’s due.</h3>
            <p>Bring course deadlines into your calendar with Canvas. Schedule a work session, then see it alongside classes, personal plans, and campus events. Open the calendar grid in its own tab when you need the big picture.</p>
          </div>
          <div className="landing-example">
            <p>Example week <span>Biology 204</span></p>
            <ul>
              <li><span className="landing-example-day">MON</span><strong>Read the lab packet</strong></li>
              <li><span className="landing-example-day">WED</span><strong>Block time for the draft</strong></li>
              <li><span className="landing-example-day">FRI</span><strong>Lab report due</strong></li>
            </ul>
          </div>
        </article>
        <article className="landing-workflow-card landing-workflow-pdf">
          <div><FileText size={23} aria-hidden="true" /><h3>Make course files work for you.</h3>
            <p>Mark up the packet, then pull out the reference tables into their own PDF. Choose whether to keep the original pages. Organize everything in your library and open the notes and source file in separate tabs.</p>
          </div>
          <div className="landing-example">
            <p>Biology lab packet.pdf <span>Extract pages</span></p>
            <div className="landing-pages-preview" aria-label="Pages 3 and 4 selected">
              {[2, 3, 4, 5].map(page => <div key={page} data-selected={page === 3 || page === 4}><FileText size={22} aria-hidden="true" />Page {page}</div>)}
            </div>
            <div className="landing-example-result"><Check size={16} aria-hidden="true" /> Reference tables.pdf · Original kept</div>
          </div>
        </article>
        <article className="landing-workflow-card landing-workflow-study">
          <div><BookOpen size={23} aria-hidden="true" /><h3>Know what still needs practice.</h3>
            <p>Keep a study checklist alongside your notes. Cross off what you’ve covered, save difficult questions to your question bank, and come back to material that’s due for review.</p>
          </div>
          <div className="landing-example">
            <p>Midterm study list <span>Example</span></p>
            <ul>
              <li><Check size={17} aria-hidden="true" /><s>Read the reference tables</s><span className="sr-only">Completed</span></li>
              <li><Check size={17} aria-hidden="true" /><s>Review cell structure</s><span className="sr-only">Completed</span></li>
              <li><BookOpen size={17} aria-hidden="true" /><strong>Practice DNA replication</strong></li>
            </ul>
          </div>
        </article>
      </div>
      <a className="landing-story-link" href="#/brochure">Try these workflows in the interactive brochure <ArrowUpRight size={17} aria-hidden="true" /></a>
    </section>

    <section className="landing-toolkit landing-width" aria-labelledby="landing-toolkit-title">
      <header>
        <h2 id="landing-toolkit-title">Build a workspace around the way you work.</h2>
        <p>Set up for deep work, group projects, or your next application without losing track of class.</p>
      </header>
      <div className="landing-toolkit-grid">
        {tools.map(({ icon: Icon, title, description }) => <article key={title}>
          <Icon size={23} aria-hidden="true" /><h3>{title}</h3><p>{description}</p>
        </article>)}
      </div>
      <a className="landing-story-link" href="#/brochure">See the full feature catalog <ArrowRight size={17} aria-hidden="true" /></a>
    </section>

    <section className="landing-faq landing-width" aria-labelledby="landing-faq-title">
      <h2 id="landing-faq-title">Before you get started</h2>
      <div>{questions.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}</div>
    </section>
  </>
}
