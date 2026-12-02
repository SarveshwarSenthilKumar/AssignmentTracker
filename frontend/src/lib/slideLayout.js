import { slideTextStyle } from './slidePreview'

const P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const EMU_PER_POINT = 12700
const children = node => [...(node?.children || [])]
const child = (node, name) => children(node).find(item => item.localName === name)
const descendant = (node, ns, name) => node?.getElementsByTagNameNS(ns, name)[0]
const attr = (node, name) => node?.getAttribute(name)
const number = (node, name) => Number(attr(node, name)) || 0
const tree = xml => child(child(xml?.documentElement, 'cSld'), 'spTree')

function bounds(node) {
  const transform = child(child(node, 'spPr'), 'xfrm') ||
    child(child(node, 'grpSpPr'), 'xfrm') || child(node, 'xfrm')
  const offset = child(transform, 'off'), extent = child(transform, 'ext')
  if (!offset || !extent || number(extent, 'cx') <= 0 || number(extent, 'cy') <= 0) return null
  return { x: number(offset, 'x'), y: number(offset, 'y'), w: number(extent, 'cx'), h: number(extent, 'cy') }
}

function inheritedBounds(node, layouts) {
  const marker = descendant(node, P, 'ph')
  if (!marker) return null
  const match = (document, reference) => {
    const index = attr(reference, 'idx')
    const kind = attr(reference, 'type') || 'body'
    const shapes = children(tree(document)).filter(item => descendant(item, P, 'ph'))
    const matchingType = item => (attr(descendant(item, P, 'ph'), 'type') || 'body') === kind
    return (index != null && shapes.find(item => attr(descendant(item, P, 'ph'), 'idx') === index)) ||
      shapes.find(matchingType)
  }
  const layout = match(layouts[0], marker)
  return bounds(layout) || bounds(match(layouts[1], descendant(layout, P, 'ph') || marker))
}

function measure(text, width, scale, canvas) {
  let height = 0
  for (const paragraph of text.paragraphs) {
    const [before, after] = [paragraph.before, paragraph.after].map(spacing => !spacing ? 0 :
      spacing.points ? spacing.value / 100 * scale : paragraph.points * scale * spacing.value / 100000)
    const hanging = paragraph.bullet ? Math.max(0, -paragraph.indent) / EMU_PER_POINT : 0
    const bulletExtra = paragraph.bullet ? Math.max(0, paragraph.bullet.points * scale - hanging) : 0
    const lineWidth = Math.max(1, width - (paragraph.margin + paragraph.right) / EMU_PER_POINT - bulletExtra)
    let available = Math.max(1, lineWidth - (paragraph.bullet ? 0 : paragraph.indent / EMU_PER_POINT))
    let used = 0
    let largest = 0
    height += before + after
    const finish = () => {
      const points = largest || paragraph.points * scale
      const line = paragraph.line
      height += line?.points ? line.value / 100 * scale :
        points * 1.17 * Math.max(.5, (line ? line.value / 100000 : 1) - text.autoLineReduction)
      available = lineWidth
      used = 0
      largest = 0
    }
    for (const run of paragraph.runs) {
      const points = run.points * scale
      canvas.font = `${run.italic ? 'italic ' : ''}${run.bold ? 'bold ' : ''}${points}px ${JSON.stringify(run.font)}`
      for (const token of run.text.split(/(\n|[^\S\n]+)/).filter(Boolean)) {
        if (token === '\n') { finish(); continue }
        if (!used && !token.trim()) continue
        const length = Math.max(0, canvas.measureText(token).width + run.letterSpacing * scale * (token.length - 1))
        if (text.wrap === 'none' && used + length > available) return Infinity
        if (used && used + length > available) finish()
        if (!used && !token.trim()) continue
        let remaining = length
        if (remaining > available) {
          const extra = remaining - available
          const wrapped = Math.ceil(extra / lineWidth)
          largest = Math.max(largest, points)
          finish()
          if (wrapped > 1) {
            largest = points
            const initialHeight = height
            finish()
            height += (height - initialHeight) * (wrapped - 2)
          }
          remaining = ((extra - 1e-7) % lineWidth) + 1e-7
        }
        used += remaining
        largest = Math.max(largest, points)
      }
    }
    finish()
  }
  return height
}

function fitText(node, box, layouts, deck, style, size, canvas) {
  const body = child(child(node, 'txBody'), 'bodyPr')
  if (!body || number(child(child(node, 'spPr'), 'xfrm'), 'rot') ||
      !['', 'horz'].includes(attr(body, 'vert') || '') ||
      !['', '1'].includes(attr(body, 'numCol') || '') ||
      (attr(body, 'prstTxWarp') || child(body, 'prstTxWarp'))) return
  const text = slideTextStyle(node, layouts, deck, style)
  if (!text.paragraphs.some(paragraph => paragraph.runs.some(run => run.text.trim()))) return
  const [top, right, bottom, left] = text.insets
  const width = (Math.min(box.w, size.width - box.x) - left - right) / EMU_PER_POINT
  const height = (Math.min(box.h, size.height - box.y) - top - bottom) / EMU_PER_POINT
  if (width < 2 || height < 2) return
  const existing = Math.min(1, Math.max(.01, text.fontScale || 1))
  if (measure(text, width, existing, canvas) <= height) return
  let lower = .01, upper = existing
  for (let iteration = 0; iteration < 12; iteration++) {
    const middle = (lower + upper) / 2
    if (measure(text, width, middle, canvas) <= height * .98) lower = middle
    else upper = middle
  }
  const current = children(body).find(node => ['noAutofit', 'spAutoFit', 'normAutofit'].includes(node.localName))
  const normal = current?.localName === 'normAutofit' ? current : body.ownerDocument.createElementNS(A, 'a:normAutofit')
  normal.setAttribute('fontScale', String(Math.max(1000, Math.floor(lower * 100000))))
  if (text.autoLineReduction) normal.setAttribute('lnSpcReduction', String(Math.round(text.autoLineReduction * 100000)))
  if (normal !== current) {
    if (current) current.replaceWith(normal)
    else body.insertBefore(normal, children(body).find(node => ['scene3d', 'sp3d', 'flatTx', 'extLst'].includes(node.localName)) || null)
  }
}

export function preserveSlideLayout(xml, layouts, deck, size, style, canvas) {
  const nodes = children(tree(xml)).filter(node => !['nvGrpSpPr', 'grpSpPr', 'extLst'].includes(node.localName))
  const occupied = []
  let backdrop = null
  for (const [index, node] of nodes.entries()) {
    const text = [...(child(node, 'txBody')?.getElementsByTagNameNS(A, 't') || [])].some(run => run.textContent.trim())
    const placeholder = descendant(node, P, 'ph')
    const paint = children(child(node, 'spPr')).some(property =>
      ['solidFill', 'gradFill', 'blipFill', 'pattFill', 'ln'].includes(property.localName))
    if (placeholder && !text && !paint) continue
    const box = bounds(node) || inheritedBounds(node, layouts)
    if (!box) {
      occupied.push({ x: 0, y: 0, w: size.width, h: size.height })
      continue
    }
    const coversCanvas = box.x <= size.width * .025 && box.y <= size.height * .025 &&
      box.x + box.w >= size.width * .975 && box.y + box.h >= size.height * .975
    if (index === 0 && !text && coversCanvas && ['sp', 'pic'].includes(node.localName)) {
      backdrop = node
      continue
    }
    if (canvas && text && node.localName === 'sp') fitText(node, box, layouts, deck, style, size, canvas)
    occupied.push(box)
  }
  return { occupied, backdrop }
}

export function avoidContent(accent, boxes, size) {
  if (accent.underlay || (accent.w === 1 && accent.h === 1)) return true
  const x = accent.x * size.width, y = accent.y * size.height
  const w = accent.w * size.width, h = accent.h * size.height
  return !boxes.some(box => box.x < x + w && x < box.x + box.w && box.y < y + h && y < box.y + box.h)
}
