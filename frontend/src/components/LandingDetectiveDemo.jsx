import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ImagePlus, Link2, Pin, StickyNote } from 'lucide-react'
import LoadingStatus from './LoadingStatus'

const LandingDetectiveWall = lazy(() => import('./LandingDetectiveWall'))

export default function LandingDetectiveDemo({ theme, compact = false, demoSession }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef(null)
  const ownSession = useRef(null)
  const session = demoSession ?? ownSession

  useLayoutEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [open])

  const launch = <button type="button" className="landing-secondary" aria-haspopup="dialog" data-landing-interaction="open_detective_wall" onClick={() => setOpen(true)}>
    Try the Detective Wall <ArrowRight size={17} aria-hidden="true" />
  </button>
  const detectiveDialog = open && <dialog ref={dialog} className="landing-pdf-demo-dialog landing-detective-dialog"
    aria-label="Detective Wall demo" onClose={() => setOpen(false)}>
    <Suspense fallback={<LoadingStatus className="landing-pdf-demo-loading" label="Opening the Detective Wall…" />}>
      <LandingDetectiveWall theme={theme} session={session} portalHost={dialog} onClose={() => dialog.current?.close()} />
    </Suspense>
  </dialog>
  if (compact) return <>{launch}{detectiveDialog}</>

  return <section className="landing-width landing-detective" aria-labelledby="landing-detective-title">
    <div>
      <h2 id="landing-detective-title">See how the work connects.</h2>
      <p>Pin sticky notes, photos, and thumbtacks. Connect them with labeled strings, rearrange the evidence, then save stops to walk through the board.</p>
      {launch}
      <p className="landing-detective-note-caption">Demo edits stay in this visit. Export a backup to keep a copy.</p>
    </div>
    <div className="landing-detective-board" aria-hidden="true">
      <div className="landing-detective-preview-tools"><StickyNote size={16} /><ImagePlus size={16} /><Pin size={16} /><Link2 size={16} /></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M 50 35 Q 36 58 23 72" /><path d="M 50 35 Q 64 56 77 72" />
      </svg>
      <span className="landing-detective-note" style={{ left:'50%', top:'35%' }}>Working claim</span>
      <span className="landing-detective-note" style={{ left:'23%', top:'72%' }}>Primary source</span>
      <span className="landing-detective-note" style={{ left:'77%', top:'72%' }}>Counterexample</span>
    </div>
    {detectiveDialog}
  </section>
}
