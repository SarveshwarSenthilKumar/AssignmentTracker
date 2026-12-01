import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Download, Shuffle, Sparkles, Upload } from 'lucide-react'
import { downloadBlob } from '../lib/documentFormats'
import { readApiJson } from '../lib/apiResponse'
import { decorationLevels, decorationPatterns, extractPresentationTranscript, formatPresentationTranscript, maxDeckMegabytes, quickMakeover, resolveSlideStyle, restylePresentation, slideFonts, slideStyles } from '../lib/presentationRestyler'
import { slideArtwork } from '../lib/slideArtwork'
import RestyledSlidePreview from './RestyledSlidePreview'
import './PresentationRestyler.css'

const recipeFor = style => ({ style, decoration: 'bold', custom: quickMakeover(style) })

function foregroundFor(color) {
  const [red, green, blue] = color.match(/../g).map(pair => {
    const channel = Number.parseInt(pair, 16) / 255
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4
  })
  return .2126 * red + .7152 * green + .0722 * blue > .179 ? '#000' : '#fff'
}

export default function PresentationRestyler({ token, aiEnabled }) {
  const [file, setFile] = useState(null)
  const [recipe, setRecipe] = useState(() => recipeFor('neon'))
  const { style, decoration, custom } = recipe
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [transcript, setTranscript] = useState(null)
  const [includeHeadings, setIncludeHeadings] = useState(true)
  const formattedTranscript = useMemo(() => transcript
    ? formatPresentationTranscript(transcript.sections, includeHeadings) : '', [transcript, includeHeadings])
  const [extracting, setExtracting] = useState(false)
  const [transcriptError, setTranscriptError] = useState('')
  const [transcriptStatus, setTranscriptStatus] = useState('')
  const transcriptText = useRef(null)
  const [brief, setBrief] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState('')
  const aiRequest = useRef(null)
  useEffect(() => () => aiRequest.current?.abort(), [token, aiEnabled])
  const lock = useRef(false)
  const design = resolveSlideStyle(style, custom)
  const sampleSize = { width: 16, height: 9 }
  const sampleText = { x: 1.12, y: 1.26, w: 8.5, h: 6.4 }
  const sampleAccents = slideArtwork({
    ...custom, level: decoration, boxes: [sampleText], size: sampleSize,
    panel: { x: .66, y: .10, w: .28, h: .80 },
  })
  const busy = progress !== null || aiBusy || extracting
  const designName = recipe.ai ? 'AI-customized design' : design.label

  function changeRecipe(update) {
    setRecipe(update)
    setResult(null)
    setError('')
  }

  function customize(changes) {
    changeRecipe(previous => ({ ...previous, custom: { ...previous.custom, ...changes } }))
  }

  function chooseFile(value) {
    if (lock.current || !value) return
    setError('')
    setResult(null)
    setTranscript(null)
    setTranscriptError('')
    setTranscriptStatus('')
    if (!/\.pptx$/i.test(value.name) || !value.size || value.size > maxDeckMegabytes * 1024 * 1024) {
      setFile(null)
      setError('Choose a non-empty .pptx file up to ' + maxDeckMegabytes + ' MB.')
      return
    }
    setFile(value)
  }

  async function extractTranscript() {
    if (!file || lock.current) return
    lock.current = true
    setExtracting(true)
    setTranscriptError('')
    setTranscriptStatus('')
    try {
      const extracted = await extractPresentationTranscript(file)
      setTranscript(extracted)
      setTranscriptStatus(`Transcript ready · ${extracted.slideCount} ${extracted.slideCount === 1 ? 'slide' : 'slides'}`)
    } catch (failure) {
      setTranscriptError(failure.message || 'Could not extract the transcript.')
    } finally {
      lock.current = false
      setExtracting(false)
    }
  }

  async function copyTranscript() {
    setTranscriptStatus('')
    setTranscriptError('')
    try {
      await navigator.clipboard.writeText(formattedTranscript)
      setTranscriptStatus('Transcript copied.')
    } catch {
      transcriptText.current?.focus()
      transcriptText.current?.select()
      setTranscriptStatus('Transcript selected. Press Ctrl+C or Command+C to copy.')
    }
  }

  async function downloadTranscript() {
    setTranscriptError('')
    try { await downloadBlob(new Blob([formattedTranscript], { type: 'text/plain' }), transcript.name) }
    catch { setTranscriptError('Could not download the transcript. Try again.') }
  }

  async function generate(selected = recipe) {
    if (!file || lock.current) return
    lock.current = true
    setError('')
    setResult(null)
    setProgress(0)
    try {
      const deck = await restylePresentation(file, selected.style, selected.decoration, setProgress, selected.custom)
      setResult({ ...deck, designName: selected.ai ? 'AI-customized design' : slideStyles[selected.style].label })
    } catch (failure) {
      setError(failure.message || 'Could not restyle this presentation.')
    } finally {
      lock.current = false
      setProgress(null)
    }
  }

  async function generateDesign() {
    if (!token || !aiEnabled || !brief.trim() || lock.current) return
    const controller = new AbortController()
    aiRequest.current = controller
    lock.current = true
    setAiBusy(true)
    setAiError('')
    try {
      const response = await fetch('/api/presentations/design', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief: brief.trim() }),
        signal: controller.signal,
      })
      const suggestion = await readApiJson(response)
      if (!response.ok) throw new Error(suggestion.message || 'Could not generate a slide design.')
      const { decoration: intensity, pattern, title, body, colors, wash, vary } = suggestion
      if (!Object.hasOwn(decorationLevels, intensity) || !Object.hasOwn(decorationPatterns, pattern) ||
        !slideFonts.includes(title) || !slideFonts.includes(body) || !Array.isArray(colors) || colors.length !== 6 ||
        !colors.every(color => typeof color === 'string' && /^[a-f\d]{6}$/i.test(color)) ||
        typeof wash !== 'boolean' || typeof vary !== 'boolean') throw new Error('The AI design was incomplete. Try again.')
      if (!controller.signal.aborted) changeRecipe(previous => ({
        ...previous, ai: true, decoration: intensity,
        custom: { ...previous.custom, pattern, title, body, colors, wash, vary },
      }))
    } catch (failure) {
      if (!controller.signal.aborted) setAiError(failure.message || 'Could not generate a slide design.')
    } finally {
      aiRequest.current = null
      lock.current = false
      setAiBusy(false)
    }
  }

  function surprise() {
    if (lock.current) return
    const choices = Object.keys(slideStyles).filter(value => value !== style)
    const nextStyle = choices[Math.floor(Math.random() * choices.length)]
    const next = recipeFor(nextStyle)
    changeRecipe(next)
    if (file) void generate(next)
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
      <details className="slide-restyler-advanced slide-restyler-transcript">
        <summary>Slide transcript</summary>
        <p>Extract slide text and speaker notes in presentation order. Embedded audio, video, and images are excluded.</p>
        <label className="slide-restyler-check"><input type="checkbox" checked={includeHeadings}
          onChange={event => { setIncludeHeadings(event.target.checked); setTranscriptStatus(''); setTranscriptError('') }}/>
          Include slide numbers and speaker-note labels
        </label>
        {!transcript && <button type="button" disabled={!file || busy} onClick={extractTranscript}>
          {extracting ? 'Extracting transcript…' : 'Extract transcript'}
        </button>}
        {transcript && <>
          <label>Transcript preview<textarea ref={transcriptText} readOnly rows={9} value={formattedTranscript}/></label>
          {!formattedTranscript && <p>No slide text or speaker notes were found.</p>}
          <div className="slide-restyler-quick-actions">
            <button type="button" disabled={!formattedTranscript} onClick={copyTranscript}><Copy size={16} aria-hidden="true"/>Copy transcript</button>
            <button type="button" disabled={!formattedTranscript} onClick={downloadTranscript}><Download size={16} aria-hidden="true"/>Download TXT</button>
          </div>
        </>}
        <p role="status">{extracting ? 'Reading slide text and speaker notes…' : transcriptStatus}</p>
        {transcriptError && <p role="alert">{transcriptError}</p>}
      </details>
      <div className="slide-restyler-quick">
        <label>Design <select value={recipe.ai ? 'ai-custom' : style} disabled={busy} onChange={event => changeRecipe(recipeFor(event.target.value))}>
          {recipe.ai && <option value="ai-custom" disabled>AI-customized design</option>}
          {Object.entries(slideStyles).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
        </select></label>
        <p>{recipe.ai ? 'Generated from your design brief. You can fine-tune it below.' : design.description}</p>
        <div className="slide-restyler-quick-actions">
          <button className="slide-restyler-primary" type="submit" disabled={!file || busy}
            style={{ '--restyle-button-bg': '#' + design.colors[0], '--restyle-button-text': foregroundFor(design.colors[0]) }}>
            <Sparkles aria-hidden="true" size={18}/>{progress !== null ? 'Applying ' + designName + '…' : 'Apply ' + designName}
          </button>
          <button type="button" disabled={busy} onClick={surprise}><Shuffle size={17} aria-hidden="true"/>Surprise me</button>
        </div>
      </div>
      {aiEnabled && token && <details className="slide-restyler-advanced slide-restyler-ai">
        <summary>Customize with AI</summary>
        <fieldset disabled={progress !== null}>
          <label>Design brief
            <textarea value={brief} maxLength={1500} rows={3} disabled={aiBusy}
              placeholder="A college presentation with an editorial look, restrained forest greens, and subtle accents."
              onChange={event => setBrief(event.target.value)}/>
          </label>
          <p>Gemini receives only this brief. Your PowerPoint and its contents stay in your browser.</p>
          <div className="slide-restyler-quick-actions">
            <button type="button" onClick={generateDesign} disabled={busy || !brief.trim()}>
              <Sparkles size={17} aria-hidden="true"/>{aiBusy ? 'Generating design…' : 'Generate design'}
            </button>
            {aiBusy && <button type="button" onClick={() => aiRequest.current?.abort()}>Cancel</button>}
          </div>
          {recipe.ai && !aiBusy && <p role="status">AI design ready. Review the preview, adjust any settings, then apply it to your slides.</p>}
          {aiError && <p role="alert">{aiError}</p>}
        </fieldset>
      </details>}
      <details className="slide-restyler-advanced">
        <summary>Customize further</summary>
        <fieldset disabled={busy}>
          <legend>Decoration intensity</legend>
          <div className="slide-restyler-options">{Object.entries(decorationLevels).map(([value, label]) =>
            <label key={value}><input type="radio" name="slide-decoration" value={value} checked={decoration === value}
              onChange={() => changeRecipe(previous => ({ ...previous, decoration: value }))}/>{label}</label>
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
          onChange={event => customize({ vary: event.target.checked })}/> Mirror the same artwork on alternating slides</label>
        <button type="button" onClick={() => changeRecipe(recipeFor(style))}>Reset to design defaults</button>
      </fieldset>
      <p>This runs in your browser. Replacing fonts set directly on slides may change line breaks.</p>
      </details>
      {progress !== null && <div role="status">{progress > 0 ? 'Packaging PowerPoint · ' + progress + '%' : 'Reading slides and applying the style…'}</div>}
      {result && <div className="slide-restyler-result" role="status">
        <span>{result.designName} · {result.slideCount} {result.slideCount === 1 ? 'slide' : 'slides'} ready</span>
        <button type="button" onClick={download}><Download size={18} aria-hidden="true"/>Download PPTX</button>
      </div>}
      {error && <p role="alert">{error}</p>}
    </form>
    <div className="slide-restyler-preview">
      {result ? <RestyledSlidePreview deck={result}/> : <>
      <h2>{designName} preview</h2>
      <div className="slide-restyler-sample" style={{ '--slide-color': '#' + design.colors[0] }}>
        {sampleAccents.map((accent, index) => <span key={index} className="slide-restyler-sample-accent" aria-hidden="true" style={{
          left: accent.x * 100 + '%', top: accent.y * 100 + '%', width: accent.w * 100 + '%', height: accent.h * 100 + '%',
          opacity: accent.opacity, clipPath: accent.geometry === 'rtTriangle' ? 'polygon(0 0, 0 100%, 100% 100%)' : undefined, background: accent.blend === undefined ? '#' + design.colors[accent.color]
            : 'linear-gradient(135deg, #' + design.colors[accent.color] + ', #' + design.colors[accent.blend] + ')',
          borderRadius: accent.geometry === 'ellipse' ? '50%' : undefined,
        }}/>)}
        <div className="slide-restyler-sample-copy">
          <div style={{ fontFamily: design.title + ', sans-serif' }}>Presentation title</div>
          <p style={{ fontFamily: design.body + ', sans-serif' }}>A sample of the theme’s typography and accents.</p>
        </div>
      </div>
      <div className="slide-restyler-swatches" aria-hidden="true">{design.colors.map(color =>
        <span key={color} style={{ backgroundColor: '#' + color }}/>
      )}</div>
      <p>This sample shows the selected design. Apply it to preview your slides. Artwork placement follows each slide’s content.</p>
      </>}
    </div>
  </section>
}
