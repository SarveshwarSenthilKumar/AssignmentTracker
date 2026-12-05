import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Calculator, FileText, Globe, ListChecks, Lock, Smartphone, Timer } from 'lucide-react'
import LoadingStatus from './LoadingStatus'
import { useAuth } from '../contexts/AuthContext'
import { brochureSections } from '../lib/brochureSections'
import './LandingProductDemos.css'

const LandingPdfDemo = lazy(() => import('./LandingPdfDemo'))

const phoneApps = [
  ['Browser', Globe], ['Scratchpad', FileText], ['Calculator', Calculator],
  ['Focus timer', Timer], ['Checklist', ListChecks], ['Flashcards', FileText],
]

function StudyPhonePreview() {
  const { isAuthenticated } = useAuth()
  return <aside className="product-demo-phone" aria-label="Study Phone preview">
    <div className="product-demo-bar"><Smartphone size={17} aria-hidden="true" /><strong>Study Phone</strong></div>
    <div className="product-demo-apps">
      {phoneApps.map(([label, Icon]) => <div key={label}><Icon size={18} aria-hidden="true" />{label}</div>)}
    </div>
    <a className="product-demo-phone-access" href={isAuthenticated ? '#/home' : '#/signin'}>
      <Lock size={14} aria-hidden="true" />{isAuthenticated ? 'Use Study Phone in your workspace' : 'Sign in to use Study Phone'}
    </a>
  </aside>
}

export function FeatureExplorer() {
  const [category, setCategory] = useState('workspace')
  const section = brochureSections.find(item => item.id === category)
  return <section className="landing-width product-demos product-demo-explorer" aria-labelledby="landing-explorer-title">
    <div className="product-demo-explorer-head">
      <h3 id="landing-explorer-title">Explore the full toolkit</h3>
      <label>Category <select value={category} onChange={event => setCategory(event.target.value)}>
        {brochureSections.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
    </div>
    <ul>{section.features.map(([title, description]) => <li key={title}><strong>{title}</strong><p>{description}</p></li>)}</ul>
    <a className="landing-story-link" href="#/brochure">Try more workflows <ArrowRight size={17} aria-hidden="true" /></a>
  </section>
}

export default function LandingProductDemos({ sectionRef, theme, compact = false, demoSession }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef(null)
  const ownSession = useRef(null)
  const session = demoSession ?? ownSession

  useLayoutEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [open])

  const launch = <button className="landing-button" type="button" aria-haspopup="dialog" data-landing-interaction="open_pdf_editor" onClick={() => setOpen(true)}>
    Open the PDF editor <ArrowRight size={17} aria-hidden="true" />
  </button>
  const editorDialog = open && <dialog ref={dialog} className="landing-pdf-demo-dialog" aria-label="Try the PDF editor" onClose={() => setOpen(false)}>
    <Suspense fallback={<LoadingStatus className="landing-pdf-demo-loading" label="Opening the PDF editor…" />}>
      <LandingPdfDemo session={session} theme={theme} onClose={() => dialog.current?.close()} companion={<StudyPhonePreview />} />
    </Suspense>
  </dialog>
  if (compact) return <>{launch}{editorDialog}</>

  return <section ref={sectionRef} tabIndex={-1} className="landing-width product-demos" aria-labelledby="landing-demos-title">
    <header>
      <h2 id="landing-demos-title">Try the PDF editor</h2>
      <p>Highlight a line, add a sticky note, or rearrange pages in the same editor you’ll use in your workspace.</p>
    </header>
    <div className="product-demo-editor">
      <div className="product-demo-bar"><FileText size={19} aria-hidden="true" /><strong>Blank page.pdf</strong></div>
      <div className="product-demo-pdf-layout">
        <div className="product-demo-sheet product-demo-launch">
          {launch}
        </div>
        <StudyPhonePreview />
      </div>
    </div>
    {editorDialog}
  </section>
}
