export function coverRectangle(start, end) {
  const clamp = value => Math.max(0, Math.min(1, value))
  const x = clamp(Math.min(start.x, end.x))
  const y = clamp(Math.min(start.y, end.y))
  const width = clamp(Math.max(start.x, end.x)) - x
  const height = clamp(Math.max(start.y, end.y)) - y
  return width >= .01 && height >= .01 ? { x, y, width, height } : null
}

export function missedCovers(covers, results) {
  return covers.filter(cover => results[cover.id] === false)
}
