import { useEffect, useLayoutEffect, useState } from 'react'
import PDFEditor from './PDFEditor'
import LoadingStatus from './LoadingStatus'
import { stageLandingDemoCopy } from '../lib/landingDemoCopy'
import { createLocalPdfDemo } from '../lib/localPdfDemo'

export default function LandingPdfDemo({ theme, onClose, companion, session }) {
  const [demo, setDemo] = useState(null)
  const [error, setError] = useState('')
  const [copyReady, setCopyReady] = useState(false)

  useLayoutEffect(() => {
    const root = document.documentElement
    const previousTheme = root.getAttribute('data-app-theme')
    root.setAttribute('data-app-theme', theme)
    return () => {
      if (previousTheme === null) root.removeAttribute('data-app-theme')
      else root.setAttribute('data-app-theme', previousTheme)
    }
  }, [theme])

  useEffect(() => {
    let active = true
    session.current ||= createLocalPdfDemo()
    session.current.then(result => {
      if (active) setDemo({ initialDocument: result.getDocument(), request: result.request })
    }).catch(() => {
      session.current = null
      if (active) setError('Could not open the blank PDF. Close the demo and try again.')
    })
    return () => { active = false }
  }, [session])

  if (error) return <div className="landing-pdf-demo-loading"><p role="alert">{error}</p><button type="button" onClick={onClose}>Close demo</button></div>
  if (!demo) return <LoadingStatus className="landing-pdf-demo-loading" label="Opening the PDF editor…" />

  async function keepCopy(blob) {
    await stageLandingDemoCopy(blob)
    setCopyReady(true)
  }

  const sidebar = <div className="landing-pdf-demo-sidebar">
    {copyReady && <div className="landing-pdf-demo-copy-ready">
      <p role="status">PDF ready to bring into your workspace.</p>
      <button type="button" onClick={onClose}>Back to landing page</button>
    </div>}
    {companion}
  </div>
  return <PDFEditor pdfId="landing-blank-pdf" initialDocument={demo.initialDocument} onClose={onClose}
    demoTheme={theme} demoRequest={demo.request} demoCompanion={sidebar} demoCarryover={keepCopy} />
}
