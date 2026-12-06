import { useEffect, useRef, useState } from 'react'
import PDFEditor from './PDFEditor'
import LoadingStatus from './LoadingStatus'
import { createLocalPdfDemo } from '../lib/localPdfDemo'
import { saveGuestFile } from '../lib/guestWorkspace'

export default function GuestPdfEditor({ file, expiresAt, onClose, onSaved }) {
  const [editor, setEditor] = useState(null)
  const [error, setError] = useState('')
  const opener = useRef(file)
  useEffect(() => {
    let active = true
    const { current } = opener
    async function save(document) {
      const saved = { ...document, id:current.id, kind:'pdf' }
      try {
        await saveGuestFile(saved, expiresAt)
        if (active) onSaved(saved)
      } catch {
        if (active) setError('Browser storage is unavailable. Download a copy before closing the editor.')
        throw new Error('Could not save on this device. Download a copy before closing.')
      }
    }
    createLocalPdfDemo({ sourceDocument:current, onChange:save, maximum:80 }).then(result => {
      if (!active) return
      const initialDocument = result.getDocument()
      setEditor({ ...result, initialDocument })
      void save(initialDocument).catch(() => {})
    }).catch(failure => {
      if (active) setError(failure.message || 'Could not open the PDF.')
    })
    return () => { active = false }
  }, [expiresAt, onSaved])

  if (!editor) return <div className="guest-tool-loading">
    {error ? <p role="alert">{error}</p> : <LoadingStatus label="Opening the PDF editor…" />}
    <button type="button" onClick={onClose}>Back to guest workspace</button>
  </div>
  return <PDFEditor pdfId={file.id} initialDocument={editor.initialDocument} demoRequest={editor.request} onClose={onClose} />
}
