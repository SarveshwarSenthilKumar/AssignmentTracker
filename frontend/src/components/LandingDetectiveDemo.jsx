import { useRef, useState } from 'react'

const notes = [
  { id: 'claim', x: 50, y: 23, text: 'Working claim' },
  { id: 'source', x: 22, y: 72, text: 'Primary source' },
  { id: 'counter', x: 78, y: 68, text: 'Counterexample' },
]

const limit = (value, min, max) => Math.min(max, Math.max(min, value))

export default function LandingDetectiveDemo() {
  const [cards, setCards] = useState(notes)
  const field = useRef(null)
  const drag = useRef(null)

  function move(id, x, y) {
    setCards(previous => previous.map(card => card.id === id
      ? { ...card, x: limit(x, 17, 83), y: limit(y, 17, 83) }
      : card))
  }

  return <section className="landing-width landing-detective" aria-labelledby="landing-detective-title">
    <div>
      <h2 id="landing-detective-title">See how the work connects.</h2>
      <p>Pin a claim, a source, and a counterexample. Move a card and the Detective Wall keeps its connections in view.</p>
      <button type="button" className="landing-secondary" onClick={() => setCards(notes)}>Reset sample wall</button>
    </div>
    <div ref={field} className="landing-detective-board" aria-label="Sample Detective Wall">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {cards.slice(1).map(card => {
          const claim = cards[0]
          return <path key={card.id} d={`M ${claim.x} ${claim.y} Q ${(claim.x + card.x) / 2} ${Math.max(claim.y, card.y) - 6} ${card.x} ${card.y}`} />
        })}
      </svg>
      {cards.map(card => <button key={card.id} type="button" className="landing-detective-note"
        style={{ left: card.x + '%', top: card.y + '%' }}
        aria-label={card.text + '. Drag or use arrow keys to move.'}
        onPointerDown={event => {
          if (event.button !== 0 || drag.current || !field.current) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { id: card.id, pointer: event.pointerId, x: card.x, y: card.y, startX: event.clientX, startY: event.clientY, bounds: field.current.getBoundingClientRect() }
        }}
        onPointerMove={event => {
          const active = drag.current
          if (!active || active.pointer !== event.pointerId || active.id !== card.id) return
          move(card.id, active.x + (event.clientX - active.startX) * 100 / active.bounds.width, active.y + (event.clientY - active.startY) * 100 / active.bounds.height)
        }}
        onLostPointerCapture={event => { if (drag.current?.pointer === event.pointerId) drag.current = null }}
        onKeyDown={event => {
          const adjustment = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[event.key]
          if (!adjustment) return
          event.preventDefault()
          move(card.id, card.x + adjustment[0], card.y + adjustment[1])
        }}>{card.text}</button>)}
    </div>
  </section>
}
