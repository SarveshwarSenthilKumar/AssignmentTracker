const P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const EMU_PER_POINT = 12700
const children = node => [...(node?.children || [])]
const child = (node, name) => children(node).find(item => item.localName === name)
const descendants = (node, ns, name) => [...(node?.getElementsByTagNameNS(ns, name) || [])]
const value = (node, name) => node?.getAttribute(name)
const number = (node, name) => Number(value(node, name)) || 0
const tree = xml => child(child(xml?.documentElement, 'cSld'), 'spTree')
const titleTypes = new Set(['title', 'ctrTitle', 'subTitle'])

function element(parent, ns, tag, attributes = {}) {
  const item = parent.ownerDocument.createElementNS(ns, tag)
  for (const [key, val] of Object.entries(attributes)) item.setAttribute(key, String(val))
  return item
}

function bounds(node) {
  const transform = child(child(node, 'spPr'), 'xfrm') ||
    child(child(node, 'grpSpPr'), 'xfrm') || child(node, 'xfrm')
  const offset = child(transform, 'off'), extent = child(transform, 'ext')
  if (!offset || !extent || number(extent, 'cx') <= 0 || number(extent, 'cy') <= 0) return null
  return { x: number(offset, 'x'), y: number(offset, 'y'), w: number(extent, 'cx'), h: number(extent, 'cy') }
}

function inheritedBounds(node, layouts) {
  const placeholder = descendants(node, P, 'ph')[0]
  if (!placeholder) return null
  const match = (document, reference) => {
    const index = value(reference, 'idx')
    const kind = value(reference, 'type') || 'body'
    return children(tree(document)).find(item => {
      const marker = descendants(item, P, 'ph')[0]
      return marker && (index != null ? value(marker, 'idx') === index : (value(marker, 'type') || 'body') === kind)
    })
  }
  const layout = match(layouts[0], placeholder)
  return bounds(layout) || bounds(match(layouts[1], descendants(layout, P, 'ph')[0] || placeholder))
}

function setBounds(node, box) {
  const props = child(node, 'spPr')
  if (!props) return
  let transform = child(props, 'xfrm')
  if (!transform) {
    transform = element(props, A, 'a:xfrm')
    props.prepend(transform)
  }
  let offset = child(transform, 'off')
  let extent = child(transform, 'ext')
  if (!offset) { offset = element(transform, A, 'a:off'); transform.prepend(offset) }
  if (!extent) { extent = element(transform, A, 'a:ext'); transform.append(extent) }
  for (const [key, val] of Object.entries({ x: box.x, y: box.y })) offset.setAttribute(key, String(Math.round(val)))
  for (const [key, val] of Object.entries({ cx: box.w, cy: box.h })) extent.setAttribute(key, String(Math.max(1, Math.round(val))))
}

function textInfo(node, box, style) {
  const body = child(node, 'txBody')
  const paragraphs = children(body).filter(item => item.localName === 'p')
  const marker = descendants(node, P, 'ph')[0]
  const kind = value(marker, 'type')
  if (!body || !paragraphs.some(paragraph => descendants(paragraph, A, 't').some(item => item.textContent.trim()))) return null
  if (['dt', 'sldNum', 'ftr', 'hdr'].includes(kind)) return null
  const title = titleTypes.has(kind)
  const defaultFont = title ? style.title : style.body
  return {
    node, body, box, title,
    paragraphs: paragraphs.map(paragraph => {
      const props = child(paragraph, 'pPr')
      const defaults = child(props, 'defRPr')
      const size = number(defaults, 'sz') / 100 || (title ? 30 : 18)
      const runs = children(paragraph).filter(item => ['r', 'fld', 'br'].includes(item.localName)).map(run => {
        const props = child(run, 'rPr')
        const font = value(child(props || defaults, 'latin'), 'typeface')
        return { run, props, points: number(props, 'sz') / 100 || size,
          text: run.localName === 'br' ? '\n' : child(run, 't')?.textContent || '',
          font: font && !font.startsWith('+') ? font : defaultFont,
          bold: title || value(props || defaults, 'b') === '1' }
      })
      return { paragraph, props, defaults, size, runs }
    }),
  }
}

function heightFor(info, width, scale, context) {
  let height = 0
  for (const paragraph of info.paragraphs) {
    let line = 0, lineHeight = 0
    const finish = () => { height += Math.max(lineHeight, paragraph.size * scale) * 1.17; line = 0; lineHeight = 0 }
    for (const run of paragraph.runs) {
      const points = run.points * scale
      context.font = (run.bold ? 'bold ' : '') + points + 'px ' + JSON.stringify(run.font)
      for (const word of run.text.split(/(\n|[^\S\n]+)/).filter(Boolean)) {
        if (word === '\n') { finish(); continue }
        if (!line && !word.trim()) continue
        const length = context.measureText(word).width
        if (line && line + length > width) finish()
        if (length > width) {
          height += (Math.ceil(length / width) - 1) * points * 1.17
          line = length % width
        } else line += length
        lineHeight = Math.max(lineHeight, points)
      }
    }
    finish()
    const after = child(child(paragraph.props, 'spcAft'), 'spcPts')
    height += Math.min(24, number(after, 'val') / 100) * scale
  }
  return height * EMU_PER_POINT
}

function fit(info, box, context, moved = false) {
  if (box.w < EMU_PER_POINT * 10 || box.h < EMU_PER_POINT * 8) return box
  const body = child(info.body, 'bodyPr')
  if (!body) return box
  const inset = (key, fallback) => body.hasAttribute(key) ? number(body, key) : fallback
  const paddingX = moved ? 0 : inset('lIns', 91440) + inset('rIns', 91440)
  const paddingY = moved ? 0 : inset('tIns', 45720) + inset('bIns', 45720)
  const width = Math.max(8, (box.w - paddingX) / EMU_PER_POINT * .95)
  const usable = (box.h - paddingY) * .93
  let scale = 1
  if (heightFor(info, width, scale, context) > usable) {
    let lower = .35, upper = 1
    for (let attempt = 0; attempt < 8; attempt++) {
      const middle = (lower + upper) / 2
      if (heightFor(info, width, middle, context) <= usable) lower = middle
      else upper = middle
    }
    scale = lower
  }
  const properties = child(info.node, 'spPr')
  const fill = children(properties).some(node => ['solidFill', 'gradFill', 'blipFill', 'pattFill'].includes(node.localName))
  const placeholder = descendants(info.node, P, 'ph')[0]
  const textBox = value(descendants(info.node, P, 'cNvSpPr')[0], 'txBox') === '1'
  const topAligned = moved || !['ctr', 'b', 'just', 'dist'].includes(value(body, 'anchor'))
  const cleanText = !number(child(properties, 'xfrm'), 'rot') &&
    !children(body).some(node => ['scene3d', 'sp3d'].includes(node.localName))
  const occupied = !fill && topAligned && cleanText && (placeholder || textBox || child(properties, 'noFill'))
    ? { ...box, h: Math.min(box.h, heightFor(info, width, scale, context) * 1.24 + paddingY) }
    : box
  if (!moved && scale === 1) return occupied
  body.setAttribute('wrap', 'square')
  if (moved) {
    setBounds(info.node, box)
    for (const key of ['lIns', 'rIns', 'tIns', 'bIns']) body.setAttribute(key, '0')
    body.setAttribute('anchor', 't')
  }
  const auto = children(body).find(node => ['noAutofit', 'spAutoFit', 'normAutofit'].includes(node.localName))
  const normal = element(body, A, 'a:normAutofit')
  if (auto) auto.replaceWith(normal)
  else {
    const next = children(body).find(node => ['scene3d', 'sp3d', 'flatTx', 'extLst'].includes(node.localName))
    body.insertBefore(normal, next || null)
  }
  for (const paragraph of info.paragraphs) {
    for (const run of paragraph.runs) {
      let props = run.props
      if (!props) { props = element(run.run, A, 'a:rPr'); run.run.prepend(props) }
      props.setAttribute('sz', String(Math.max(500, Math.round(run.points * scale * 100))))
    }
  }
  return occupied
}

const intersects = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
function pictureFit(picture, cell) {
  const scale = Math.min(cell.w / picture.box.w, cell.h / picture.box.h)
  const w = picture.box.w * scale, h = picture.box.h * scale
  const box = { x: cell.x + (cell.w - w) / 2, y: cell.y + (cell.h - h) / 2, w, h }
  setBounds(picture.node, box)
  return box
}

export function improveSlideLayout(xml, layouts, size, style, context, level) {
  const original = children(tree(xml)).filter(node => !['nvGrpSpPr', 'grpSpPr', 'extLst'].includes(node.localName))
  const texts = [], pictures = [], otherBoxes = []
  let complex = false, backdrop = null
  for (const node of original) {
    const box = bounds(node) || inheritedBounds(node, layouts)
    const text = node.localName === 'sp' && textInfo(node, box, style)
    const placeholder = descendants(node, P, 'ph')[0]
    const hasText = descendants(child(node, 'txBody'), A, 't').some(run => run.textContent.trim())
    const hasPaint = children(child(node, 'spPr')).some(item => ['solidFill', 'gradFill', 'pattFill', 'blipFill'].includes(item.localName))
    if (placeholder && !hasText && !hasPaint) continue
    const coversCanvas = box && box.x <= size.width * .025 && box.y <= size.height * .025 &&
      box.x + box.w >= size.width * .975 && box.y + box.h >= size.height * .975
    if (!text && node === original[0] && coversCanvas && ['sp', 'pic'].includes(node.localName)) {
      backdrop = node
    } else if (text) texts.push(text)
    else if (node.localName === 'pic' && box) pictures.push({ node, box })
    else {
      complex = true
      if (box) otherBoxes.push(box)
    }
    if (number(child(child(node, 'spPr'), 'xfrm'), 'rot')) complex = true
  }
  const originalBoxes = [...texts, ...pictures].map(item => item.box).filter(Boolean).concat(otherBoxes)
  if (!context || !texts.length) return { occupied: originalBoxes, backdrop }
  const title = texts.find(item => item.title) || texts[0]
  const crowded = pictures.some((item, index) => pictures.slice(index + 1).some(other => intersects(item.box, other.box))) || texts.some((item, index) => !item.box ||
    heightFor(item, Math.max(8, item.box.w / EMU_PER_POINT * .9), 1, context) > item.box.h * .89 ||
    [...texts.slice(index + 1), ...pictures].some(other => other.box && intersects(item.box, other.box)))
  const simple = !complex && texts.length <= 5 && pictures.length <= 6 && (texts.length > 1 || pictures.length)
  const editorial = !complex && !pictures.length && texts.length <= 5 &&
    (level === 'bold' || level === 'accented')
  if ((!crowded || !simple) && !editorial) {
    if (texts.some(text => !text.box)) return { occupied: [{ x: 0, y: 0, w: size.width, h: size.height }], backdrop }
    return { occupied: texts.map(text => fit(text, text.box, context)).concat(pictures.map(item => item.box), otherBoxes), backdrop }
  }

  const { width, height } = size
  const margin = width * .072, top = height * .075, gap = height * .035
  const usable = width - margin * 2
  const body = texts.filter(item => item !== title)
  const sideWidth = usable * .64
  const sideDemand = texts.reduce((sum, item) => sum + heightFor(item, sideWidth / EMU_PER_POINT * .95, 1, context), 0)
  const sidePanel = editorial && sideDemand + gap * texts.length < height * .7
  const panel = sidePanel ? { x: .67, y: .115, w: .28, h: .77 }
    : editorial ? { x: .072, y: .768, w: .856, h: .182 } : undefined
  const bottom = height * (editorial && !sidePanel ? .738 : .91)
  const headingWidth = sidePanel ? sideWidth : usable
  const headingHeight = Math.min(height * .24, Math.max(height * .105, heightFor(title, headingWidth / EMU_PER_POINT * .95, 1, context) * 1.18))
  const titleBox = { x: margin, y: top, w: headingWidth, h: headingHeight }
  const headingInk = fit(title, titleBox, context, true)
  const contentTop = top + headingHeight + gap
  const contentHeight = bottom - contentTop
  const bodyWidth = sidePanel ? sideWidth : pictures.length && body.length ? usable * .55 : usable
  const weights = body.map(item => Math.max(height * .09, heightFor(item, bodyWidth / EMU_PER_POINT * .95, 1, context)))
  const totalWeight = weights.reduce((sum, value) => sum + value, 0)
  const occupied = [headingInk]
  let y = contentTop
  body.forEach((item, index) => {
    const available = contentHeight - gap * (body.length - 1)
    const box = { x: margin, y, w: bodyWidth, h: available * weights[index] / totalWeight }
    occupied.push(fit(item, box, context, true))
    y += box.h + gap
  })
  if (pictures.length) {
    const x = margin + (body.length ? bodyWidth + width * .04 : 0)
    const panelWidth = width - margin - x
    const columns = pictures.length > 3 || (!body.length && pictures.length > 1) ? 2 : 1
    const rows = Math.ceil(pictures.length / columns)
    const gutter = Math.min(width, height) * .025
    const cellWidth = (panelWidth - gutter * (columns - 1)) / columns
    const cellHeight = (contentHeight - gutter * (rows - 1)) / rows
    pictures.forEach((picture, index) => occupied.push(pictureFit(picture, {
      x: x + (cellWidth + gutter) * (index % columns), y: contentTop + (cellHeight + gutter) * Math.floor(index / columns),
      w: cellWidth, h: cellHeight,
    })))
  }
  return { occupied, backdrop, panel }
}

export function avoidContent(accent, boxes, size) {
  if (accent.w === 1 && accent.h === 1) return true
  return !boxes.some(box => intersects(box, {
    x: accent.x * size.width, y: accent.y * size.height, w: accent.w * size.width, h: accent.h * size.height,
  }))
}
