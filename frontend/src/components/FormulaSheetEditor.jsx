import { lazy, Suspense, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { applyFormulaTable, compareFormulaTables } from '../lib/studyTablePractice'
import AssistantMarkdown from './AssistantMarkdown'
import NoteStudio from './NoteStudio'

const MarkdownPDFCreator = lazy(() => import('./MarkdownPDFCreator'))

export default function FormulaSheetEditor({ draft, onChange, onClose, savedSheet, sourceFormulas, onSave }) {
  const [exportOpen, setExportOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const saveLock = useRef(false)
  const name = draft.title.trim() || 'Formula sheet'
  const changed = draft.title !== savedSheet?.title || draft.text !== savedSheet?.text || draft.formulas !== savedSheet?.formulas
  const hasUpdate = !!sourceFormulas && sourceFormulas !== draft.formulas
  const update = reviewOpen && hasUpdate ? applyFormulaTable(draft, sourceFormulas) : null
  const preview = update ? compareFormulaTables(draft.formulas, sourceFormulas) : null

  async function save() {
    if (saveLock.current || !changed) return
    saveLock.current = true
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await onSave({ ...draft, title: name })
      setNotice('Formula sheet saved to this study table.')
    } catch (failure) {
      setError(failure.message || 'Could not save the formula sheet.')
    } finally {
      saveLock.current = false
      setSaving(false)
    }
  }

  function applyUpdate() {
    const { appended, ...next } = update
    onChange(next)
    setReviewOpen(false)
    setNotice(appended ? 'Updated formulas added below your existing work. Save the sheet to keep this update.'
      : 'Formulas updated in the draft. Save the sheet to keep this update.')
  }

  return <section className="study-table-practice" aria-labelledby="formula-sheet-heading">
    <header className="study-review-header study-practice-hero">
      <div><h2 id="formula-sheet-heading">Formula sheet</h2><p>Edit formulas and add notes, examples, or sections.</p></div>
      <button type="button" disabled={saving} onClick={onClose}><ArrowLeft size={16} aria-hidden="true" /> Back to table practice</button>
    </header>
    <div hidden={exportOpen}>
      <label className="study-formula-name">Sheet name<input maxLength={120} value={draft.title} disabled={saving}
        onChange={event => onChange({ ...draft, title: event.target.value })} /></label>
      {hasUpdate && <section className="study-formula-update" aria-labelledby="formula-update-heading">
        <h3 id="formula-update-heading">Study table updates available</h3>
        <button type="button" aria-expanded={reviewOpen} onClick={() => setReviewOpen(value => !value)}>
          {reviewOpen ? 'Hide preview' : 'Preview formula updates'}
        </button>
        {preview && <>
          <p>{preview.summary} {update.appended
            ? 'The formula section was edited or moved out of its markers. The updated table will be added below your existing work.'
            : 'Only the imported formula table will change. Your notes and examples stay in place.'}</p>
          <div className="study-formula-diff">
            <article><h4>Previous formulas</h4>{preview.before ? <AssistantMarkdown content={preview.before} /> : <p>No rows removed.</p>}</article>
            <article><h4>Updated formulas</h4>{preview.after ? <AssistantMarkdown content={preview.after} /> : <p>No rows added.</p>}</article>
          </div>
          <button type="button" disabled={saving || update.text.length > 60000} onClick={applyUpdate}>Apply to draft</button>
          {update.text.length > 60000 && <p>Shorten the sheet to make room for the update.</p>}
        </>}
      </section>}
      {notice && <p role="status">{notice}</p>}
      <NoteStudio title={name} value={draft.text} maxLength={60000} rememberPreferences={false} disabled={saving}
        onChange={text => onChange({ ...draft, text })} onExportPDF={() => setExportOpen(true)}
        onSave={onSave ? save : undefined} saving={saving} dirty={changed} saveError={error} />
    </div>
    {exportOpen && <Suspense fallback={<p role="status">Opening PDF export…</p>}>
      <MarkdownPDFCreator initialTitle={name} initialMarkdown={draft.text} allowSave={false} onClose={() => setExportOpen(false)} />
    </Suspense>}
  </section>
}
