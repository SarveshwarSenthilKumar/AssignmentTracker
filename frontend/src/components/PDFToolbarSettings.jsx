import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import {
  compactToolOptions, defaultHiddenTools, readCompactMode, readCompactTools, readToolbarPosition,
  setToolVisible, toolbarPositions, writeCompactMode, writeCompactTools, writeToolbarPosition,
} from '../lib/pdfToolbarPreferences'

export default function PDFToolbarSettings() {
  const [compact, setCompact] = useState(readCompactMode)
  const [hidden, setHidden] = useState(readCompactTools)
  const [position, setPosition] = useState(readToolbarPosition)
  const [error, setError] = useState('')
  const save = (write, setter, value) => {
    try {
      write(value)
      setter(value)
      setError('')
    } catch {
      setError('This browser could not save your toolbar preference.')
    }
  }

  return <section className="personalization-pdf-toolbar" aria-labelledby="personalization-pdf-toolbar-title">
    <h2 id="personalization-pdf-toolbar-title"><SlidersHorizontal size={18} aria-hidden="true"/> PDF editor toolbar</h2>
    <p>Changes save in this browser. Tool choices apply when the toolbar is compact.</p>
    <div className="personalization-toolbar-placement">
      <label>Toolbar position <select value={position} onChange={event => save(writeToolbarPosition, setPosition, event.target.value)}>
        {toolbarPositions.map(([key, label]) => <option value={key} key={key}>{label}</option>)}
      </select></label>
      <label><input type="checkbox" checked={compact} onChange={event => save(writeCompactMode, setCompact, event.target.checked)}/> Open with the compact toolbar</label>
    </div>
    <fieldset>
      <legend>Tools shown in compact mode</legend>
      <div className="personalization-toolbar-choices">
        {compactToolOptions.map(([key, label]) => <label key={key}>
          <input type="checkbox" checked={!hidden.includes(key)} onChange={event =>
            save(writeCompactTools, setHidden, setToolVisible(hidden, key, event.target.checked))}/>
          {label}
        </label>)}
      </div>
      <p>Some tools only appear in fullscreen or when available for the open document.</p>
      <button type="button" className="personalization-back" onClick={() => save(writeCompactTools, setHidden, defaultHiddenTools)}>Restore default tool choices</button>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </section>
}
