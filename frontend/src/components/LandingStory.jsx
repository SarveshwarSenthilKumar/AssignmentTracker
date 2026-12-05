import { useState } from 'react'
import { ArrowRight, ArrowUpRight, BookOpen, Briefcase, CalendarDays, Check, FileText, LayoutGrid, Share2 } from 'lucide-react'

const scope = [
  ['Deep work', LayoutGrid, 'Pick up where you stopped.', 'Keep the PDF, notes, calendar, and focus timer in one layout. Switch to a saved study layout when you’re done writing.', 'Try the PDF editor'],
  ['Group work', Share2, 'Tell your teammate what to do next.', 'Share the files and task folder, leave comments on the document, and use a handoff to point to the latest draft. A task graph shows what’s waiting on what.', 'Explore sharing tools'],
  ['The next chapter', Briefcase, 'Save the internship before you lose the tab.', 'Keep the posting, resume draft, and cover letter together. Then use the interview tools to practice for that specific role.', 'Explore career tools'],
]

const questions = [
  ['Does it work with my Canvas?', 'Connect a supported Canvas account to import course assignments and events. You can also add deadlines manually and import iCalendar events.'],
  ['Do I need an account to try it?', 'You can plan the sample week and open the PDF editor without signing in. An account lets you connect Canvas and save work to your library.'],
  ['Where does my sample work go?', 'A sample work block is remembered in this browser when storage is available. Reopen the PDF during this visit, download it, or choose Keep a copy for my workspace in the editor’s Document menu. Sign in in the same tab to save that copy to your library.'],
  ['Can I export my files?', 'Download your documents from the library or export an edited PDF with or without annotations. You can also save selected PDF pages as a separate file.'],
  ['Does studying depend on AI?', 'Use notes, checklists, the question bank, and review on your own. AI practice and the assistant are available when configured.'],
]

export default function LandingStory({ features, scenario, accountHref, accountLabel, showAccountAction, onOpenEditor }) {
  const [tab, setTab] = useState(0)
  const [checked, setChecked] = useState({})
  const [, ScopeIcon, scopeTitle, scopeCopy, scopeAction] = scope[tab]
  return <>
    <section ref={features} tabIndex={-1} className="landing-story landing-width" aria-labelledby="landing-story-title">
      <header>
        <h2 id="landing-story-title">Watch a week come together</h2>
        <p>Give the {scenario.assignment} a slot on Wednesday. Keep two useful pages open while you work, then mark what you want to review again.</p>
      </header>
      <div className="landing-workflow">
        <article className="landing-workflow-card landing-workflow-plan">
          <div><CalendarDays size={23} aria-hidden="true" /><h3>Pick the time before the deadline.</h3>
            <p>Import your Canvas due dates, then choose when to start. Wednesday at 11:15 gives you 45 minutes before statistics, while the deadline stays on Friday.</p>
          </div>
          <div className="landing-example">
            <p>Example week <span>{scenario.course}</span></p>
            <ul>
              <li><span className="landing-example-day">MON</span><strong>Review the assignment PDF</strong></li>
              <li><span className="landing-example-day">WED</span><strong>11:15 AM · {scenario.work}</strong></li>
              <li><span className="landing-example-day">FRI</span><strong>{scenario.assignment} due</strong></li>
            </ul>
          </div>
        </article>
        <article className="landing-workflow-card landing-workflow-pdf">
          <div><FileText size={23} aria-hidden="true" /><h3>Keep the two pages you’ll actually use.</h3>
            <p>Mark up the assignment PDF and save the pages you need as a separate file. Choose whether to keep the original pages. Organize everything in your library and open the notes and source file in separate tabs.</p>
          </div>
          <div className="landing-example">
            <p>{scenario.source} <span>Extract pages</span></p>
            <div className="landing-pages-preview" aria-label="Pages 3 and 4 selected">
              {[2, 3, 4, 5].map(page => <div key={page} data-selected={page === 3 || page === 4}><FileText size={22} aria-hidden="true" />Page {page}</div>)}
            </div>
            <div className="landing-example-result"><Check size={16} aria-hidden="true" /> {scenario.extracted} · Original kept</div>
          </div>
        </article>
        <article className="landing-workflow-card landing-workflow-study">
          <div><BookOpen size={23} aria-hidden="true" /><h3>Know what to practice next.</h3>
            <p>Keep a study checklist alongside your notes. Cross off what you’ve covered, save difficult questions to your question bank, and come back to material that’s due for review.</p>
          </div>
          <div className="landing-example">
            <p>Midterm study list <span>Example</span></p>
            <ul>
              {['Read the extracted pages', ...scenario.study].map(topic => {
                const key = scenario.id + ':' + topic
                return <li key={key}><label><input type="checkbox" checked={!!checked[key]}
                  onChange={event => { const value = event.target.checked; setChecked(previous => ({ ...previous, [key]: value })) }} />
                  <span>{topic}</span></label></li>
              })}
            </ul>
          </div>
        </article>
      </div>
      {showAccountAction && <div className="landing-story-action">
        <a className="landing-button" href={accountHref} data-landing-cta="sample-week">{accountLabel} <ArrowRight size={17} aria-hidden="true" /></a>
        <p>See the same week with your own deadlines.</p>
      </div>}
    </section>

    <section className="landing-proof landing-width" aria-labelledby="landing-proof-title">
      <h2 id="landing-proof-title">What the sample week shows</h2>
      <div>
        <article><strong>45 min</strong><p>A work block between classes, with the Friday deadline still in place.</p></article>
        <article><strong>2 pages</strong><p>A short reference PDF you can save separately while keeping the original.</p></article>
        <article><strong>1 checklist</strong><p>A place to keep the topics you covered and see what’s left to practice.</p></article>
      </div>
    </section>

    <section className="landing-toolkit landing-width" aria-labelledby="landing-toolkit-title">
      <header>
        <h2 id="landing-toolkit-title">One place for the whole semester.</h2>
        <p>Start with one assignment. Stay for the group project and the internship application.</p>
      </header>
      <div className="landing-scope-options" role="group" aria-label="Choose a way to work">
        {scope.map(([label], index) => <button type="button" key={label} aria-pressed={tab === index} onClick={() => setTab(index)}>{label}</button>)}
      </div>
      <article className="landing-scope-card" key={tab}><ScopeIcon size={24} aria-hidden="true" />
        <h3>{scopeTitle}</h3><p>{scopeCopy}</p>
        {tab === 0
          ? <button type="button" className="landing-story-link" onClick={onOpenEditor}>{scopeAction} <ArrowUpRight size={17} aria-hidden="true" /></button>
          : <a className="landing-story-link" href="#/brochure">{scopeAction} <ArrowRight size={17} aria-hidden="true" /></a>}
      </article>
    </section>

    <section className="landing-faq landing-width" aria-labelledby="landing-faq-title">
      <h2 id="landing-faq-title">Before you get started</h2>
      <div>{questions.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}</div>
    </section>
  </>
}
