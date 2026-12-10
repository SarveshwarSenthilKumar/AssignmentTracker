export function evidenceTimeline(cards) {
  return cards.filter(card => card.eventDate).sort((a, b) =>
    a.eventDate.localeCompare(b.eventDate) ||
    (a.eventTime || '24:00').localeCompare(b.eventTime || '24:00'))
}
