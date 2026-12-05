import { useEffect, useLayoutEffect, useState } from 'react'
import PDFEditor from './PDFEditor'
import LoadingStatus from './LoadingStatus'
import { createLocalPdfDemo } from '../lib/localPdfDemo'

export default function LandingPdfDemo({ theme, onClose, companion }) {
  const [demo, setDemo] = useState(null)
  const [error, setError] = useState('')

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
    createLocalPdfDemo().then(result => {
      if (active) setDemo(result)
    }).catch(() => {
      if (active) setError('Could not open the blank PDF. Close the demo and try again.')
    })
    return () => { active = false }
  }, [])

  if (error) return <div className="landing-pdf-demo-loading"><p role="alert">{error}</p><button type="button" onClick={onClose}>Close demo</button></div>
  if (!demo) return <LoadingStatus className="landing-pdf-demo-loading" label="Opening the PDF editor…" />

  return <PDFEditor pdfId="landing-blank-pdf" initialDocument={demo.initialDocument} onClose={onClose}
    demoTheme={theme} demoRequest={demo.request} demoCompanion={companion} />
}
