import { useState } from 'react'
import { dayLabel, validDay } from '../lib/calendar'
import { evidenceTimeline } from '../lib/evidenceTimeline'

const title = card => card.text.trim().split(/\r?\n/, 1)[0].slice(0, 90) || (card.type === 'photo' ? 'Untitled photo' : 'Untitled note')

function EventFields({ card, onSave }) {
  const [date, setDate] = useState(card.eventDate || '')
  const [time, setTime] = useState(card.eventTime || '')
  return <form className="detective-timeline-fields" onSubmit={event => {
    event.preventDefault()
    if (validDay(date)) onSave(card.id, { eventDate: date, eventTime: time || undefined })
  }}>
    <label>Event date<input type="date" required min="0001-01-01" max="9999-12-31" value={date} onChange={event => setDate(event.target.value)}/></label>
    <label>Time (optional)<input type="time" value={time} onChange={event => setTime(event.target.value)}/></label>
    <button type="submit" disabled={!validDay(date) || (date === card.eventDate && time === (card.eventTime || ''))}>Save event</button>
    {card.eventDate && <button type="button" onClick={() => {
      onSave(card.id, { eventDate: undefined, eventTime: undefined })
      setDate('')
      setTime('')
    }}>Remove event date</button>}
  </form>
}

export default function DetectiveTimeline({ cards, selectedId, onSave, onLocate, onClose }) {
  const [chosen, setChosen] = useState(selectedId || '')
  const card = cards.find(item => item.id === chosen)
  const events = evidenceTimeline(cards)
  return <aside className="detective-comparison detective-timeline" aria-label="Evidence timeline">
    <header><h2>Evidence timeline</h2><button type="button" onClick={onClose}>Close</button></header>
    <label>Edit evidence date<select value={card?.id || ''} onChange={event => setChosen(event.target.value)}>
      <option value="">Choose a card</option>
      {cards.map((item, index) => <option value={item.id} key={item.id}>{index + 1}. {title(item)}</option>)}
    </select></label>
    {card && <EventFields key={card.id + ':' + card.eventDate + ':' + card.eventTime} card={card} onSave={onSave}/>}
    {!events.length && <p>Set an event date on a note or photo to see it here.</p>}
    <ol>
      {events.map((event, index) => <li key={event.id}>
        {(index === 0 || events[index - 1].eventDate !== event.eventDate) &&
          <h3>{dayLabel(event.eventDate, { year: 'numeric', month: 'short', day: 'numeric' })}</h3>}
        <button type="button" onClick={() => { setChosen(event.id); onLocate(event) }}>
          <time dateTime={event.eventDate + (event.eventTime ? 'T' + event.eventTime : '')}>{event.eventTime || 'Time unknown'}</time>
          <span>{title(event)}</span>
        </button>
      </li>)}
    </ol>
  </aside>
}
