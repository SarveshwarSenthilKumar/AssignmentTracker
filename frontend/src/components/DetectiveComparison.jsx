import { ArrowLeftRight, LocateFixed, X } from 'lucide-react'
import StickyNoteInk from './StickyNoteInk'

const cardType = card => card.type === 'photo' ? 'Photo' : 'Sticky note'

export default function DetectiveComparison({ evidence, pair, onPair, onLocate, onClose }) {
  const cards = new Map(evidence.map(card => [card.id, card]))
  return <aside className="detective-comparison" aria-label="Evidence comparison">
    <header>
      <h2>Compare evidence</h2>
      <button type="button" disabled={!cards.has(pair[0]) || !cards.has(pair[1])}
        onClick={() => onPair([pair[1], pair[0]])} aria-label="Swap evidence cards" title="Swap evidence cards"><ArrowLeftRight size={16}/></button>
      <button type="button" onClick={onClose} aria-label="Close evidence comparison" title="Close comparison"><X size={16}/></button>
    </header>
    {evidence.length < 2 && <p>Add two notes or photos to compare them.</p>}
    <div className="detective-comparison-columns">
      {pair.map((id, index) => {
        const card = cards.get(id)
        const slot = index === 0 ? 'Left card' : 'Right card'
        return <section key={slot} className="detective-comparison-slot">
          <label>{slot}<select value={card ? id : ''} onChange={event => onPair(pair.map((value, i) => i === index ? event.target.value : value))}>
            <option value="">Choose evidence</option>
            {evidence.map((item, position) => <option key={item.id} value={item.id} disabled={pair[1 - index] === item.id}>
              {position + 1}. {item.text.trim().replace(/\s+/g, ' ').slice(0, 65) || cardType(item)}
            </option>)}
          </select></label>
          {card && <>
            <article>
              <h3>{cardType(card)}</h3>
              {card.type === 'photo' && <img src={card.image} alt="Pinned evidence"/>}
              {card.text && <p>{card.text}</p>}
              {!!card.ink?.length && <div className="detective-comparison-ink"
                style={{ aspectRatio: card.width + '/' + card.height, background: card.color }}>
                <StickyNoteInk strokes={card.ink}/>
              </div>}
              {!card.text && card.type === 'note' && !card.ink?.length && <p>Empty note</p>}
            </article>
            <button type="button" onClick={() => onLocate(card)}><LocateFixed size={15}/>Locate on board</button>
          </>}
        </section>
      })}
    </div>
  </aside>
}
