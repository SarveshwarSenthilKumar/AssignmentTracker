import { lazy, Suspense, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import NoteStudio from './NoteStudio'

const MarkdownPDFCreator = lazy(() => import('./MarkdownPDFCreator'))

export default function FormulaSheetEditor({ draft, onChange, onClose }) {
  const [exportOpen, setExportOpen] = useState(false)
  const name = draft.title.trim() || 'Formula sheet'

  return <section className="study-table-practice" aria-labelledby="formula-sheet-heading">
    <header className="study-review-header study-practice-hero">
      <div><h2 id="formula-sheet-heading">Formula sheet</h2><p>Edit formulas and add notes, examples, or sections.</p></div>
      <button type="button" onClick={onClose}><ArrowLeft size={16} aria-hidden="true" /> Back to table practice</button>
    </header>
    <div hidden={exportOpen}>
      <label className="study-formula-name">Sheet name<input maxLength={120} value={draft.title}
        onChange={event => onChange({ ...draft, title: event.target.value })} /></label>
      <NoteStudio title={name} value={draft.text} maxLength={60000} rememberPreferences={false}
        onChange={text => onChange({ ...draft, text })} onExportPDF={() => setExportOpen(true)} />
    </div>
    {exportOpen && <Suspense fallback={<p role="status">Opening PDF export…</p>}>
      <MarkdownPDFCreator initialTitle={name} initialMarkdown={draft.text} allowSave={false} onClose={() => setExportOpen(false)} />
    </Suspense>}
  </section>
}
