import { useState } from 'react'
import { sheetOptions } from '../lib/snippetSheet'

export default function SnippetSheetLayout({ items, pending, onChange, onExport, onClose }) {
  const [draft, setDraft] = useState(() => items.map(item => ({ ...item, sheet: sheetOptions(item) })))
  const sorted = [...draft].sort((a, b) => a.sheet.page - b.sheet.page)
  const change = (id, field, value) => setDraft(previous => previous.map(item => item.id === id
    ? { ...item, sheet: { ...item.sheet, [field]: value } } : item))
  function move(id, offset) {
    setDraft(previous => {
      const next = [...previous].sort((a, b) => a.sheet.page - b.sheet.page)
      const index = next.findIndex(item => item.id === id)
      const target = next[index + offset]
      if (!target || target.sheet.page !== next[index].sheet.page) return previous
      ;[next[index], next[index + offset]] = [next[index + offset], next[index]]
      return next
    })
  }
  return <section aria-label="Study sheet layout">
    <h3>Study sheet layout</h3>
    <p>Assign snippets to page groups, resize them, and add notes. A group can continue onto another page if needed. Worksheet export uses quiz covers and appends an answer key.</p>
    {sorted.map((item, index) => <article key={item.id} className="snippet-sheet-block">
      <strong>Page group {item.sheet.page} · {item.name} · source page {item.page}</strong>
      <img src={item.dataUrl} alt={'Preview for ' + item.name} style={{ width: item.sheet.width + '%' }}/>
      <div className="snippet-sheet-fields">
        <label>Page group <select value={item.sheet.page} onChange={event => change(item.id, 'page', Number(event.target.value))}>
          {Array.from({ length: items.length }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select></label>
        <label>Width {item.sheet.width}% <input type="range" min="25" max="100" value={item.sheet.width}
          onChange={event => change(item.id, 'width', Number(event.target.value))}/></label>
        <button type="button" disabled={sorted[index - 1]?.sheet.page !== item.sheet.page} onClick={() => move(item.id, -1)}>Move up</button>
        <button type="button" disabled={sorted[index + 1]?.sheet.page !== item.sheet.page} onClick={() => move(item.id, 1)}>Move down</button>
      </div>
      <label>Notes after snippet<textarea maxLength={600} value={item.sheet.note} onChange={event => change(item.id, 'note', event.target.value)}/></label>
    </article>)}
    <div className="pdf-snippet-actions">
      <button type="button" disabled={pending} onClick={() => onChange(sorted)}>Save layout</button>
      <button type="button" disabled={pending} onClick={() => onExport(sorted, false)}>Export reference</button>
      <button type="button" disabled={pending} onClick={() => onExport(sorted, true)}>Export worksheet and key</button>
      <button type="button" disabled={pending} onClick={onClose}>Back to tray</button>
    </div>
  </section>
}
