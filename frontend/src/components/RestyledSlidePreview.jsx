import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function SlideImage({ blob, crop }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [blob])
  const width = 1 - crop.l - crop.r
  const height = 1 - crop.t - crop.b
  return src && <img src={src} alt="" style={{
    position: 'absolute', width: 100 / width + '%', height: 100 / height + '%',
    left: -crop.l * 100 / width + '%', top: -crop.t * 100 / height + '%',
  }}/>
}

function SlideText({ item, size }) {
  const viewport = useRef(null)
  const content = useRef(null)
  const { bounds, paragraphs, insets, fontScale, autoLineReduction, anchor, wrap } = item
  const emu = length => `${100 * length / size.width}cqw`
  const points = value => `calc(${emu(value * 12700 * fontScale)} * var(--slide-text-fit, 1))`
  const gap = (spacing, paragraph) => !spacing ? undefined :
    points(spacing.points ? spacing.value / 100 : paragraph.points * spacing.value / 100000)

  useLayoutEffect(() => {
    const frame = viewport.current
    const text = content.current
    if (!frame || !text) return
    let active = true
    const fit = () => {
      if (!active || !frame.clientHeight || !frame.clientWidth) return
      const fits = scale => {
        text.style.setProperty('--slide-text-fit', scale)
        return text.scrollHeight <= frame.clientHeight && text.scrollWidth <= frame.clientWidth
      }
      if (fits(1)) return
      let lower = .01, upper = 1
      for (let iteration = 0; iteration < 12; iteration++) {
        const middle = (lower + upper) / 2
        if (fits(middle)) lower = middle
        else upper = middle
      }
      fits(lower)
    }
    fit()
    const sizeObserver = new ResizeObserver(fit)
    sizeObserver.observe(frame)
    document.fonts?.ready.then(fit)
    return () => { active = false; sizeObserver.disconnect() }
  }, [item, size])

  const [top, right, bottom, left] = insets
  const visibleWidth = Math.min(bounds.width, size.width - bounds.x)
  const visibleHeight = Math.min(bounds.height, size.height - bounds.y)
  const runStyle = run => ({
    color: run.color, fontFamily: run.font, fontSize: points(run.points),
    fontWeight: run.bold ? 700 : undefined, fontStyle: run.italic ? 'italic' : undefined,
    textDecorationLine: [run.underline && 'underline', run.strike && 'line-through'].filter(Boolean).join(' ') || undefined,
    letterSpacing: run.letterSpacing ? points(run.letterSpacing) : undefined,
    verticalAlign: run.baseline ? `${run.baseline}%` : undefined,
  })

  return <div ref={viewport} className="restyled-slide-text-viewport" style={{
    left: emu(left), top: emu(top), width: emu(Math.max(0, visibleWidth - left - right)),
    height: emu(Math.max(0, visibleHeight - top - bottom)),
    justifyContent: { ctr: 'center', b: 'flex-end' }[anchor],
  }}>
    <div ref={content} className="restyled-slide-text-content" style={{ whiteSpace: wrap === 'none' ? 'pre' : 'pre-wrap' }}>
      {paragraphs.map((paragraph, index) => {
        const { align, runs, bullet, margin, right, indent, before, after, line } = paragraph
        const hanging = bullet ? Math.max(-indent, 0) : 0
        const markerWidth = bullet ? `max(${emu(hanging)}, ${points(bullet.points * .75)})` : undefined
        const textStyle = {
          textAlign: align, fontSize: points(paragraph.points),
          lineHeight: line?.points ? points(line.value / 100) : 1.17 * Math.max(.5, (line ? line.value / 100000 : 1) - autoLineReduction),
          paddingTop: gap(before, paragraph), paddingBottom: gap(after, paragraph),
          paddingLeft: emu(bullet ? Math.max(0, margin + Math.min(0, indent)) : Math.max(0, margin)),
          paddingRight: emu(Math.max(0, right)),
        }
        return <div key={index} className="restyled-slide-paragraph" style={textStyle}>
          {bullet && <span className="restyled-slide-bullet" style={{ ...runStyle(bullet), minWidth: markerWidth }}>{bullet.text}</span>}
          <div className="restyled-slide-runs" style={{ textIndent: bullet ? undefined : emu(indent) }}>
            {runs.length ? runs.map((run, runIndex) => run.text === '\n' ? <br key={runIndex}/> :
              <span key={runIndex} style={runStyle(run)}>{run.text}</span>) : <br/>}
          </div>
        </div>
      })}
    </div>
  </div>
}

export default function RestyledSlidePreview({ deck }) {
  const [index, setIndex] = useState(0)
  const [slide, setSlide] = useState(null)
  const [error, setError] = useState('')
  const jump = delta => setIndex(current => Math.min(deck.slideCount - 1, Math.max(0, current + delta)))

  useEffect(() => {
    let canceled = false
    setSlide(null)
    setError('')
    deck.preview.load(index).then(value => {
      if (!canceled) setSlide({ ...value, index })
    }).catch(() => {
      if (!canceled) setError('This slide could not be previewed. You can still download the presentation.')
    })
    return () => { canceled = true }
  }, [deck, index])

  return <section className="restyled-deck-preview" aria-label="Edited slide preview">
    <div className="restyled-deck-toolbar">
      <h2>Edited slides</h2>
      <div role="group" aria-label="Slide navigation">
        <button type="button" disabled={!index} onClick={() => jump(-1)} aria-label="Previous slide"><ChevronLeft size={17}/></button>
        <label>Slide <select value={index} onChange={event => setIndex(Number(event.target.value))}>
          {Array.from({ length: deck.slideCount }, (_, number) => <option key={number} value={number}>{number + 1} of {deck.slideCount}</option>)}
        </select></label>
        <button type="button" disabled={index + 1 === deck.slideCount} onClick={() => jump(1)} aria-label="Next slide"><ChevronRight size={17}/></button>
      </div>
    </div>
    {error && <p role="alert">{error}</p>}
    {!error && slide?.index !== index && <p role="status">Loading slide {index + 1}…</p>}
    {slide?.index === index && <div className="restyled-deck-canvas"
      aria-label={'Preview of slide ' + (index + 1)}
      style={{ aspectRatio: slide.size.width + ' / ' + slide.size.height, backgroundColor: slide.background }}>
      {slide.items.map((item, itemIndex) => {
        const { bounds, color, image, crop, paragraphs, geometry } = item
        return <div key={itemIndex} className="restyled-deck-item" style={{
        left: (bounds.x / slide.size.width) * 100 + '%', top: (bounds.y / slide.size.height) * 100 + '%',
        width: (bounds.width / slide.size.width) * 100 + '%', height: (bounds.height / slide.size.height) * 100 + '%',
        background: color, borderRadius: geometry === 'ellipse' ? '50%' : undefined,
        clipPath: geometry === 'rtTriangle' ? 'polygon(0 0, 0 100%, 100% 100%)' : undefined, transform: 'rotate(' + bounds.rotation + 'deg)',
      }}>
        {image ? <SlideImage blob={image} crop={crop}/> :
          paragraphs?.length ? <SlideText item={item} size={slide.size}/> : null}
      </div>})}
    </div>}
    <p>Preview rendering may differ from PowerPoint for charts, animations, and complex layouts.</p>
  </section>
}
