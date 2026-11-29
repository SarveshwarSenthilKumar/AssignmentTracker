import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function SlideImage({ blob }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return src && <img src={src} alt=""/>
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
      {slide.items.map(({ bounds, color, image, paragraphs, geometry }, itemIndex) => <div key={itemIndex} className="restyled-deck-item" style={{
        left: (bounds.x / slide.size.width) * 100 + '%', top: (bounds.y / slide.size.height) * 100 + '%',
        width: (bounds.width / slide.size.width) * 100 + '%', height: (bounds.height / slide.size.height) * 100 + '%',
        backgroundColor: color, borderRadius: geometry === 'ellipse' ? '50%' : undefined,
        clipPath: geometry === 'rtTriangle' ? 'polygon(0 0, 0 100%, 100% 100%)' : undefined, transform: 'rotate(' + bounds.rotation + 'deg)',
      }}>
        {image ? <SlideImage blob={image}/> : paragraphs.map(({ align, runs }, paragraphIndex) => <div key={paragraphIndex} style={{ textAlign: align }}>
          {runs.map((run, runIndex) => run.text === '\n' ? <br key={runIndex}/> : <span key={runIndex} style={{
            color: run.color, fontFamily: run.font, fontSize: (run.points * 12700 / slide.size.width * 100) + 'cqw',
            fontWeight: run.bold ? 700 : 400, fontStyle: run.italic ? 'italic' : 'normal',
          }}>{run.text}</span>)}
        </div>)}
      </div>)}
    </div>}
    <p>Preview rendering may differ from PowerPoint for charts, animations, and complex layouts.</p>
  </section>
}
