import { useRef, useState } from 'react'
import { Download, Presentation, Upload } from 'lucide-react'
import { downloadBlob } from '../lib/documentFormats'
import { decorationLevels, maxDeckMegabytes, restylePresentation, slideStyles } from '../lib/presentationRestyler'
import RestyledSlidePreview from './RestyledSlidePreview'
import './PresentationRestyler.css'

export default function PresentationRestyler() {
  const [file, setFile] = useState(null)
  const [style, setStyle] = useState('polished')
  const [decoration, setDecoration] = useState('subtle')
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const design = slideStyles[style]
  const busy = progress !== null

  function chooseFile(value) {
    if (lock.current || !value) return
    setError('')
    setResult(null)
    if (!/\.pptx$/i.test(value.name) || !value.size || value.size > maxDeckMegabytes * 1024 * 1024) {
      setFile(null)
      setError('Choose a non-empty .pptx file up to ' + maxDeckMegabytes + ' MB.')
      return
    }
    setFile(value)
  }

  async function generate(event) {
    event.preventDefault()
    if (!file || lock.current) return
    lock.current = true
    setError('')
    setResult(null)
    setProgress(0)
    try {
      setResult(await restylePresentation(file, style, decoration, setProgress))
    } catch (failure) {
      setError(failure.message || 'Could not restyle this presentation.')
    } finally {
      lock.current = false
      setProgress(null)
    }
  }

  async function download() {
    try { await downloadBlob(result.blob, result.name) }
    catch { setError('Could not download the presentation. Try downloading again.') }
  }

  return <section className="slide-restyler" aria-label="Slide Restyler" aria-busy={busy}>
    <form className="slide-restyler-controls" onSubmit={generate}>
      <label className="slide-restyler-upload"
        onDragOver={event => event.preventDefault()}
        onDrop={event => { event.preventDefault(); chooseFile(event.dataTransfer.files[0]) }}>
        <Upload size={22} aria-hidden="true"/>
        <strong>{file ? file.name : 'Choose or drop a PowerPoint file'}</strong>
        <span>.pptx up to {maxDeckMegabytes} MB</span>
        <input type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          disabled={busy} onChange={event => { chooseFile(event.target.files[0]); event.target.value = '' }}/>
      </label>
      <fieldset disabled={busy}>
        <legend>Professionalism</legend>
        <div className="slide-restyler-options">{Object.entries(slideStyles).map(([value, option]) =>
          <label key={value}><input type="radio" name="slide-professionalism" value={value} checked={style === value}
            onChange={() => { setStyle(value); setResult(null); setError('') }}/>{option.label}</label>
        )}</div>
        <p>{design.description}</p>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Decoration</legend>
        <div className="slide-restyler-options">{Object.entries(decorationLevels).map(([value, label]) =>
          <label key={value}><input type="radio" name="slide-decoration" value={value} checked={decoration === value}
            onChange={() => { setDecoration(value); setResult(null); setError('') }}/>{label}</label>
        )}</div>
      </fieldset>
      <p>This runs in your browser. Your slide content and layout are carried into a new PowerPoint file.</p>
      <button className="slide-restyler-primary" type="submit" disabled={!file || busy}>
        <Presentation aria-hidden="true" size={18}/>{busy ? 'Restyling…' : 'Restyle slides'}
      </button>
      {busy && <div role="status">{progress > 0 ? 'Packaging PowerPoint · ' + progress + '%' : 'Reading slides and applying the style…'}</div>}
      {result && <div className="slide-restyler-result" role="status">
        <span>{result.slideCount} {result.slideCount === 1 ? 'slide' : 'slides'} ready</span>
        <button type="button" onClick={download}><Download size={18} aria-hidden="true"/>Download PPTX</button>
      </div>}
      {error && <p role="alert">{error}</p>}
    </form>
    <div className="slide-restyler-preview">
      {result ? <RestyledSlidePreview deck={result}/> : <>
      <h2>Style preview</h2>
      <div className={'slide-restyler-sample slide-restyler-sample-' + decoration}
        style={{ '--slide-color': '#' + design.colors[0], '--slide-accent': '#' + design.colors[1] }}>
        <div style={{ fontFamily: design.title + ', sans-serif' }}>Presentation title</div>
        <p style={{ fontFamily: design.body + ', sans-serif' }}>A sample of the theme’s typography and accents.</p>
      </div>
      <div className="slide-restyler-swatches" aria-hidden="true">{design.colors.map(color =>
        <span key={color} style={{ backgroundColor: '#' + color }}/>
      )}</div>
      <p>Theme colors and fonts apply to slide elements that use the deck’s theme.</p>
      </>}
    </div>
  </section>
}
