import { useRef, useState } from 'react'
import { Download, Shuffle, Sparkles, Upload } from 'lucide-react'
import { downloadBlob } from '../lib/documentFormats'
import { decorationLevels, decorationPatterns, maxDeckMegabytes, quickMakeover, resolveSlideStyle, restylePresentation, slideAccents, slideFonts, slideStyles } from '../lib/presentationRestyler'
import RestyledSlidePreview from './RestyledSlidePreview'
import './PresentationRestyler.css'

export default function PresentationRestyler() {
  const [file, setFile] = useState(null)
  const [style, setStyle] = useState('neon')
  const [decoration, setDecoration] = useState('bold')
  const [custom, setCustom] = useState(() => quickMakeover('neon'))
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const design = resolveSlideStyle(style, custom)
  const sampleAccents = slideAccents(decoration, custom.pattern, custom.wash, true)
  const busy = progress !== null

  function customize(changes) {
    setCustom(previous => ({ ...previous, ...changes }))
    setResult(null)
    setError('')
  }

  function choosePreset(value) {
    setStyle(value)
    setDecoration('bold')
    setCustom(quickMakeover(value))
    setResult(null)
    setError('')
  }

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

  async function generate(nextStyle = style, nextDecoration = decoration, options = custom) {
    if (!file || lock.current) return
    lock.current = true
    setError('')
    setResult(null)
    setProgress(0)
    try {
      setResult(await restylePresentation(file, nextStyle, nextDecoration, setProgress, options))
    } catch (failure) {
      setError(failure.message || 'Could not restyle this presentation.')
    } finally {
      lock.current = false
      setProgress(null)
    }
  }

  function surprise() {
    if (lock.current) return
    const choices = Object.keys(slideStyles).filter(value => value !== style)
    const nextStyle = choices[Math.floor(Math.random() * choices.length)]
    choosePreset(nextStyle)
    if (file) void generate(nextStyle, 'bold', quickMakeover(nextStyle))
  }

  async function download() {
    try { await downloadBlob(result.blob, result.name) }
    catch { setError('Could not download the presentation. Try downloading again.') }
  }

  return <section className="slide-restyler" aria-label="Slide Restyler" aria-busy={busy}>
    <form className="slide-restyler-controls" onSubmit={event => { event.preventDefault(); void generate() }}>
      <label className="slide-restyler-upload"
        onDragOver={event => event.preventDefault()}
        onDrop={event => { event.preventDefault(); chooseFile(event.dataTransfer.files[0]) }}>
        <Upload size={22} aria-hidden="true"/>
        <strong>{file ? file.name : 'Choose or drop a PowerPoint file'}</strong>
        <span>.pptx up to {maxDeckMegabytes} MB</span>
        <input type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          disabled={busy} onChange={event => { chooseFile(event.target.files[0]); event.target.value = '' }}/>
      </label>
      <div className="slide-restyler-quick">
        <label>Ready-made design <select value={style} disabled={busy} onChange={event => choosePreset(event.target.value)}>
          {Object.entries(slideStyles).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
        </select></label>
        <p>{design.description}</p>
        <div className="slide-restyler-quick-actions">
          <button className="slide-restyler-primary" type="submit" disabled={!file || busy}>
            <Sparkles aria-hidden="true" size={18}/>{busy ? 'Restyling…' : 'Make it creative'}
          </button>
          <button type="button" disabled={busy} onClick={surprise}><Shuffle size={17} aria-hidden="true"/>Surprise me</button>
        </div>
      </div>
      <details className="slide-restyler-advanced">
        <summary>Customize further</summary>
        <fieldset disabled={busy}>
          <legend>Decoration intensity</legend>
          <div className="slide-restyler-options">{Object.entries(decorationLevels).map(([value, label]) =>
            <label key={value}><input type="radio" name="slide-decoration" value={value} checked={decoration === value}
              onChange={() => { setDecoration(value); setResult(null); setError('') }}/>{label}</label>
          )}</div>
        </fieldset>
      <fieldset className="slide-restyler-custom" disabled={busy}>
        <legend>Customize</legend>
        <label>Accent layout <select value={custom.pattern} disabled={decoration === 'none'}
          onChange={event => customize({ pattern: event.target.value })}>
          {Object.entries(decorationPatterns).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <div className="slide-restyler-fonts">
          <label>Heading font <select value={design.title} onChange={event => customize({ title: event.target.value })}>
            {slideFonts.map(font => <option key={font}>{font}</option>)}
          </select></label>
          <label>Body font <select value={design.body} onChange={event => customize({ body: event.target.value })}>
            {slideFonts.map(font => <option key={font}>{font}</option>)}
          </select></label>
        </div>
        <div className="slide-restyler-palette" role="group" aria-label="Custom accent colors">
          {design.colors.map((color, index) => <label key={index}>Accent {index + 1}
            <input type="color" value={'#' + color} onChange={event => {
              const colors = [...design.colors]
              colors[index] = event.target.value.slice(1)
              customize({ colors })
            }}/>
          </label>)}
        </div>
        <label className="slide-restyler-check"><input type="checkbox" checked={custom.wash}
          onChange={event => customize({ wash: event.target.checked })}/> Add a soft background tint</label>
        <label className="slide-restyler-check"><input type="checkbox" checked={custom.replaceFonts}
          onChange={event => customize({ replaceFonts: event.target.checked })}/> Replace fonts set directly on slides</label>
        <label className="slide-restyler-check"><input type="checkbox" checked={custom.vary}
          onChange={event => customize({ vary: event.target.checked })}/> Rotate coordinated accents across slides</label>
        <button type="button" onClick={() => choosePreset(style)}>Reset to design defaults</button>
      </fieldset>
      <p>This runs in your browser. Replacing fonts set directly on slides may change line breaks.</p>
      </details>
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
      <div className="slide-restyler-sample" style={{ '--slide-color': '#' + design.colors[0] }}>
        {sampleAccents.map((accent, index) => <span key={index} className="slide-restyler-sample-accent" aria-hidden="true" style={{
          left: accent.x * 100 + '%', top: accent.y * 100 + '%', width: accent.w * 100 + '%', height: accent.h * 100 + '%',
          opacity: accent.opacity, clipPath: accent.geometry === 'rtTriangle' ? 'polygon(0 0, 0 100%, 100% 100%)' : undefined, backgroundColor: '#' + design.colors[accent.color], borderRadius: accent.geometry === 'ellipse' ? '50%' : undefined,
        }}/>)}
        <div style={{ fontFamily: design.title + ', sans-serif' }}>Presentation title</div>
        <p style={{ fontFamily: design.body + ', sans-serif' }}>A sample of the theme’s typography and accents.</p>
      </div>
      <div className="slide-restyler-swatches" aria-hidden="true">{design.colors.map(color =>
        <span key={color} style={{ backgroundColor: '#' + color }}/>
      )}</div>
      <p>Theme colors follow the original slide’s styling. Replacing custom fonts may change line breaks.</p>
      </>}
    </div>
  </section>
}
