const BORDER = .065
const GRID = 24

function openPanel(boxes, size) {
  const step = (1 - BORDER * 2) / GRID
  const occupied = boxes.map(box => ({
    left: box.x / size.width - .025, top: box.y / size.height - .025,
    right: (box.x + box.w) / size.width + .025, bottom: (box.y + box.h) / size.height + .025,
  }))
  const used = Array.from({ length: GRID }, (_, y) => Array.from({ length: GRID }, (_, x) => {
    const left = BORDER + step * x, top = BORDER + step * y
    return occupied.some(box => left < box.right && left + step > box.left && top < box.bottom && top + step > box.top)
  }))
  let best
  for (let top = 0; top < GRID; top++) {
    const blocked = Array(GRID).fill(false)
    for (let bottom = top; bottom < GRID; bottom++) {
      for (let col = 0; col < GRID; col++) blocked[col] ||= used[bottom][col]
      const rows = bottom - top + 1
      if (rows < 4) continue
      for (let left = 0; left < GRID;) {
        if (blocked[left]) { left++; continue }
        let right = left
        while (right < GRID && !blocked[right]) right++
        const columns = right - left
        const score = rows * columns
        if (columns >= 4 && score >= 32 && score > (best?.score || 0)) best = { top, left, rows, columns, score }
        left = right + 1
      }
    }
  }
  if (!best) return null
  return { x: BORDER + best.left * step, y: BORDER + best.top * step, w: best.columns * step, h: best.rows * step }
}

export function slideArtwork({ level, pattern, wash, vary, index = 0, boxes, size, panel }) {
  const art = []
  const push = (color, x, y, w, h, opacity, geometry = 'rect', blend) => {
    art.push({ color, x, y, w, h, opacity, geometry, blend })
  }

  const alternate = vary && index % 2 !== 0
  const strength = level === 'bold' ? 1 : .72
  if (wash) push(0, 0, 0, 1, 1, level === 'bold' ? .14 : .09, 'rect', 1)
  if (level === 'none') return art
  if (level === 'subtle') {
    push(0, .07, .977, .86, .008, .8)
    return art
  }

  const overlap = (x, y, w, h) => boxes.reduce((area, box) => {
    const width = Math.max(0, Math.min((box.x + box.w) / size.width, x + w) - Math.max(box.x / size.width, x))
    const height = Math.max(0, Math.min((box.y + box.h) / size.height, y + h) - Math.max(box.y / size.height, y))
    return area + width * height
  }, 0)
  function background(color, x, y, w, h, opacity, geometry = 'rect', blend) {
    const inContent = overlap(x, y, w, h) > 0
    push(color, x, y, w, h, (inContent ? Math.min(opacity, .16) : opacity) * strength, geometry, blend)
    art[art.length - 1].underlay = true
  }

  const railWidth = level === 'bold' ? .018 : .011
  background(0, alternate ? 1 - railWidth : 0, 0, railWidth, 1, .98, 'rect', 1)
  background(1, alternate ? .58 : 0, .976, .42, .024, .92, 'rect', 2)
  background(2, alternate ? .88 : 0, 0, .12, .012, .98)

  const open = panel || openPanel(boxes, size)
  const left = { x: .025, y: .14, w: .26, h: .71 }
  const right = { ...left, x: .715 }
  const crowdedPanel = overlap(left.x, left.y, left.w, left.h) < overlap(right.x, right.y, right.w, right.h) ? left : right
  const { x, y, w, h } = open || crowdedPanel
  const paint = (color, left, top, width, height, opacity, geometry = 'rect', blend) => {
    const start = alternate ? 1 - left - width : left
    const area = [x + start * w, y + top * h, width * w, height * h]
    if (open) push(color, ...area, opacity * strength, geometry, blend)
    else background(color, ...area, opacity, geometry, blend)
  }
  const circle = (color, centerX, centerY, scale, opacity, blend) => {
    const diameter = Math.min(w * size.width, h * size.height) * scale
    const width = diameter / (w * size.width), height = diameter / (h * size.height)
    paint(color, centerX - width / 2, centerY - height / 2, width, height, opacity, 'ellipse', blend)
  }

  // Keep the motif visible on crowded slides without competing with text.
  paint(0, 0, 0, 1, 1, open ? .25 : .08, 'rect', 1)
  if (pattern === 'orbit') {
    circle(0, .56, .50, .83, .86, 1)
    circle(1, .36, .65, .39, .93)
    circle(2, .68, .31, .18, .92)
  } else if (pattern === 'confetti') {
    const wide = w * size.width >= h * size.height
    const columns = wide ? 5 : 3, rows = wide ? 2 : 4
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) {
        circle((row + column) % 3, (column + .5) / columns, (row + .5) / rows, .12, .86)
      }
    }
  } else if (pattern === 'mosaic') {
    paint(0, 0, 0, .51, .57, .89)
    paint(1, .54, 0, .46, .38, .81)
    paint(2, 0, .61, .32, .39, .81)
    paint(0, .35, .61, .16, .39, .52)
    paint(1, .54, .42, .46, .58, .62, 'rect', 2)
  } else if (pattern === 'diagonal') {
    paint(0, 0, 0, .86, 1, .92, 'rtTriangle', 1)
    paint(2, .50, .30, .50, .70, .79, 'rtTriangle')
  } else if (pattern === 'grid') {
    for (let i = 1; i < 6; i++) {
      paint(0, i / 6, 0, .006, 1, .55)
      paint(0, 0, i / 6, 1, .008, .55)
    }
    paint(1, .5, .50, .33, .335, .92, 'rect', 0)
  } else if (pattern === 'frame') {
    paint(0, .08, .12, .84, .018, .85)
    paint(0, .08, .86, .84, .018, .85)
    paint(1, .13, .20, .74, .60, .62, 'rect', 0)
  } else {
    const widths = pattern === 'ribbons' ? [.9, .72, .56] : [.88, .88, .88]
    widths.forEach((width, i) => paint(i, .07, .17 + i * .22, width, .15, .9, 'rect', pattern === 'ribbons' ? (i + 1) % 3 : undefined))
  }
  return art
}
