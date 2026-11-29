const GRID = 30
const BORDER = .045
const GUTTER = .025

function openPanels(boxes, size, count) {
  const area = 1 - 2 * BORDER
  const step = area / GRID
  const occupied = boxes.map(box => ({
    left: box.x / size.width - GUTTER, right: (box.x + box.w) / size.width + GUTTER,
    top: box.y / size.height - GUTTER, bottom: (box.y + box.h) / size.height + GUTTER,
  }))
  const used = Array.from({ length: GRID }, (_, y) => Array.from({ length: GRID }, (_, x) => {
    const left = BORDER + step * x, top = BORDER + step * y
    return occupied.some(box => left < box.right && left + step > box.left && top < box.bottom && top + step > box.top)
  }))
  const panels = []
  for (let index = 0; index < count; index++) {
    let best
    for (let top = 0; top < GRID; top++) {
      const blocked = Array(GRID).fill(false)
      for (let bottom = top; bottom < GRID; bottom++) {
        const rows = bottom - top + 1
        for (let col = 0; col < GRID; col++) blocked[col] ||= used[bottom][col]
        if (rows < 4) continue
        for (let left = 0; left < GRID;) {
          if (blocked[left]) { left++; continue }
          let right = left
          while (right < GRID && !blocked[right]) right++
          const columns = right - left
          const score = rows * columns
          if (columns >= 4 && score >= 36 && score > (best?.score || 0)) best = { top, bottom, left, right, score }
          left = right + 1
        }
      }
    }
    if (!best) break
    panels.push({
      x: BORDER + best.left * step, y: BORDER + best.top * step,
      w: (best.right - best.left) * step, h: (best.bottom - best.top + 1) * step,
    })
    for (let row = Math.max(0, best.top - 1); row <= Math.min(GRID - 1, best.bottom + 1); row++) {
      for (let col = Math.max(0, best.left - 1); col <= Math.min(GRID - 1, best.right); col++) used[row][col] = true
    }
  }
  return panels
}

export function patternArtwork(level, pattern, boxes, size, panel) {
  if (level !== 'bold' && level !== 'accented') return []
  const artwork = []
  const bold = level === 'bold'
  const reserved = panel ? { x: panel.x * size.width, y: panel.y * size.height,
    w: panel.w * size.width, h: panel.h * size.height } : null
  const panels = panel ? [panel, ...openPanels([...boxes, reserved], size, 1)] : openPanels(boxes, size, bold ? 3 : 2)
  panels.forEach((panel, index) => {
    const strength = bold ? 1 : .66
    const shape = (color, x, y, w, h, opacity, geometry = 'rect', blend) => artwork.push({
      color: (color + index) % 6, x: panel.x + x * panel.w, y: panel.y + y * panel.h,
      w: w * panel.w, h: h * panel.h, opacity: opacity * strength, geometry,
      blend: blend === undefined ? undefined : (blend + index) % 6,
    })
    if (pattern === 'grid') {
      shape(0, 0, 0, 1, 1, .28, 'rect', 1)
      for (let i = 1; i < 9; i++) {
        shape(i % 2, i / 9, 0, .007, 1, .45)
        shape(i % 2, 0, i / 9, 1, .008, .45)
      }
      shape(2, .64, .57, .36, .43, .48, 'rect', 0)
    } else if (pattern === 'orbit' || pattern === 'confetti') {
      shape(1, 0, 0, 1, 1, .29, 'rect', 0)
      shape(0, .03, .05, .66, .9, .75, 'ellipse', 2)
      shape(1, .44, .12, .51, .63, .53, 'ellipse', 3)
      shape(3, .58, .53, .34, .4, .82, 'ellipse', 4)
      if (pattern === 'confetti' || bold) {
        for (let i = 0; i < 7; i++) {
          shape(i % 6, .076 + i * .12, .8 - (i % 3) * .27, .052, .09, .92, 'ellipse')
        }
      }
    } else if (pattern === 'mosaic') {
      shape(0, 0, 0, .5, .57, .93, 'rect', 2)
      shape(1, .515, 0, .485, .33, .84, 'rect', 3)
      shape(3, .515, .355, .485, .645, .79, 'ellipse', 4)
      shape(4, 0, .595, .29, .405, .68, 'rtTriangle')
      shape(2, .31, .595, .19, .405, .59, 'rect', 1)
    } else if (pattern === 'diagonal') {
      shape(0, 0, 0, 1, 1, .38, 'rect', 1)
      shape(0, 0, 0, .74, 1, .88, 'rtTriangle', 2)
      shape(1, .24, 0, .76, 1, .63, 'rtTriangle', 3)
      shape(4, .54, .12, .34, .62, .65, 'rtTriangle')
    } else if (pattern === 'frame') {
      shape(0, 0, 0, 1, 1, .42, 'rect', 1)
      shape(1, .05, .08, .61, .67, .69, 'rect', 3)
      shape(3, .53, .31, .42, .58, .69, 'ellipse', 0)
      shape(2, .07, .81, .64, .07, .78)
    } else {
      shape(0, 0, 0, 1, 1, .39, 'rect', 1)
      for (let i = 0; i < 5; i++) {
        shape(i % 4, i * .09, .095 + i * .17, 1 - i * .09, .135, .7 + (i % 2) * .1, 'rect', (i + 2) % 6)
      }
    }
  })
  return artwork
}

export function layeredBackdrop(level, pattern) {
  if (!['bold', 'accented'].includes(level)) return []
  const opacity = level === 'bold' ? .15 : .09
  const shapes = [{ color: 0, blend: 1, x: 0, y: 0, w: 1, h: 1, opacity, geometry: 'rect' }]
  if (['orbit', 'confetti', 'mosaic'].includes(pattern)) {
    shapes.push({ color: 2, blend: 4, x: .51, y: .25, w: .62, h: 1.02, opacity, geometry: 'ellipse' })
  } else {
    shapes.push({ color: 2, blend: 4, x: .35, y: .05, w: .65, h: .95, opacity, geometry: 'rtTriangle' })
  }
  return shapes
}
