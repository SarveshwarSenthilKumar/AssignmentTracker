const drawing = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const presentation = 'http://schemas.openxmlformats.org/presentationml/2006/main'
const relationships = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const archive = 'https://presentation.invalid'
const child = (node, name) => [...(node?.children || [])].find(item => item.localName === name)
const all = (node, namespace, name) => [...(node?.getElementsByTagNameNS(namespace, name) || [])]
const attr = (node, key) => node?.getAttribute(key)
const numeric = (node, key) => Number(attr(node, key))
const hex = value => /^[a-f\d]{6}$/i.test(value || '') ? '#' + value : undefined

function colorValue(node, palette) {
  if (!node) return undefined
  const color = hex(attr(node, 'val')) || hex(attr(node, 'lastClr')) || palette[attr(node, 'val')]
  const alpha = attr(child(node, 'alpha'), 'val')
  if (color && alpha != null && Number.isFinite(Number(alpha))) {
    return color + Math.round(Math.max(0, Math.min(100000, Number(alpha))) * 255 / 100000).toString(16).padStart(2, '0')
  }
  return color
}

function fill(node, palette) {
  return colorValue(child(node, 'solidFill')?.firstElementChild, palette)
}

function shapeFill(node, palette) {
  const gradient = child(node, 'gradFill')
  const stops = [...(child(gradient, 'gsLst')?.children || [])].slice(0, 12).flatMap(stop => {
    const color = colorValue(stop.firstElementChild, palette)
    const position = numeric(stop, 'pos')
    return color && Number.isFinite(position) ? [color + ' ' + Math.max(0, Math.min(100, position / 1000)) + '%'] : []
  })
  const angle = numeric(child(gradient, 'lin'), 'ang') / 60000
  return stops.length >= 2 && Number.isFinite(angle)
    ? 'linear-gradient(' + (angle + 90) + 'deg, ' + stops.join(', ') + ')' : fill(node, palette)
}

function rectangle(node) {
  const transform = child(child(node, 'spPr'), 'xfrm')
  const offset = child(transform, 'off')
  const extent = child(transform, 'ext')
  const width = numeric(extent, 'cx'), height = numeric(extent, 'cy')
  if (!offset || !extent || width < 1 || height < 1) return null
  return { x: numeric(offset, 'x'), y: numeric(offset, 'y'), width, height, rotation: numeric(transform, 'rot') / 60000 }
}

function placeholder(node) {
  const marker = all(node, presentation, 'ph')[0]
  return marker ? { type: attr(marker, 'type') || 'body', index: attr(marker, 'idx') } : null
}

function matchingPlaceholder(tree, marker) {
  if (!marker) return null
  const shapes = [...(tree?.children || [])].filter(node => node.localName === 'sp')
  return shapes.find(node => {
    const candidate = placeholder(node)
    return candidate && (marker.index !== null ? marker.index === candidate.index : marker.type === candidate.type)
  })
}

const treeFor = xml => child(child(xml?.documentElement, 'cSld'), 'spTree')

export function createPresentationParts({ readXml, has, deck }) {
  const ids = all(deck, presentation, 'sldId').map(node => node.getAttributeNS(relationships, 'id'))
  const cache = new Map()

  async function links(path) {
    const slash = path.lastIndexOf('/')
    const rels = path.slice(0, slash + 1) + '_rels/' + path.slice(slash + 1) + '.rels'
    if (!has(rels)) return []
    if (!cache.has(rels)) cache.set(rels, readXml(rels).then(xml => [...xml.documentElement.children].flatMap(node => {
      const target = attr(node, 'Target')
      if (node.localName !== 'Relationship' || attr(node, 'TargetMode') === 'External' || !target) return []
      try {
        const url = new URL(target, archive + '/' + path)
        const part = decodeURIComponent(url.pathname.slice(1))
        return url.origin === archive && !url.search && !url.hash && has(part)
          ? [{ id: attr(node, 'Id'), type: attr(node, 'Type')?.split('/').at(-1), part }] : []
      } catch { return [] }
    })))
    return cache.get(rels)
  }

  async function related(path, type) {
    const part = path && (await links(path)).find(link => link.type === type)?.part
    if (!part) return {}
    if (!cache.has(part)) cache.set(part, readXml(part))
    return { part, xml: await cache.get(part) }
  }

  async function slidePartAt(index) {
    const slidePart = (await links('ppt/presentation.xml')).find(link => link.type === 'slide' && link.id === ids[index])?.part
    if (!slidePart) throw new Error('Could not locate this slide in the presentation.')
    return slidePart
  }
  return { links, related, slidePartAt }
}

export function createSlidePreview({ readXml, readImage, has, deck, size, style }) {
  const { links, related, slidePartAt } = createPresentationParts({ readXml, has, deck })

  async function load(index) {
    const slidePart = await slidePartAt(index)
    const slide = await readXml(slidePart)
    const layout = await related(slidePart, 'slideLayout')
    const master = await related(layout.part, 'slideMaster')
    const theme = await related(master.part, 'theme')
    const palette = { dk1: '#171d25', lt1: '#ffffff' }
    for (const slot of all(theme.xml, drawing, 'clrScheme')[0]?.children || []) {
      const color = slot.firstElementChild
      palette[slot.localName] = hex(attr(color, 'val')) || hex(attr(color, 'lastClr'))
    }
    style.colors.forEach((color, index) => { palette['accent' + (index + 1)] ||= '#' + color })
    const mapping = all(master.xml, presentation, 'clrMap')[0]
    for (const [key, fallback] of [['bg1', 'lt1'], ['bg2', 'lt2'], ['tx1', 'dk1'], ['tx2', 'dk2']]) {
      palette[key] = palette[attr(mapping, key) || fallback]
    }
    const background = [slide, layout.xml, master.xml].map(xml => child(child(xml?.documentElement, 'cSld'), 'bg'))
      .map(bg => fill(child(bg, 'bgPr'), palette) || palette[attr(child(child(bg, 'bgRef'), 'schemeClr'), 'val')])
      .find(Boolean) || palette.bg1 || '#ffffff'
    const slideLinks = await links(slidePart)
    const items = []
    let imageBytes = 0
    for (const node of [...(treeFor(slide)?.children || [])].slice(0, 200)) {
      const marker = placeholder(node)
      const layoutShape = matchingPlaceholder(treeFor(layout.xml), marker)
      const masterShape = matchingPlaceholder(treeFor(master.xml), placeholder(layoutShape) || marker)
      const bounds = rectangle(node) || rectangle(layoutShape) || rectangle(masterShape)
      if (!bounds || !Object.values(bounds).every(Number.isFinite)) continue
      if (node.localName === 'pic') {
        const blip = all(node, drawing, 'blip')[0]
        const path = slideLinks.find(link => link.type === 'image' && link.id === blip?.getAttributeNS(relationships, 'embed'))?.part
        const extension = path?.split('.').at(-1)?.toLowerCase()
        const type = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }[extension]
        if (type && imageBytes < 12 * 1024 * 1024) {
          try {
            const bytes = await readImage(path)
            imageBytes += bytes.byteLength
            if (imageBytes <= 12 * 1024 * 1024) {
              const source = all(node, drawing, 'srcRect')[0]
              const crop = Object.fromEntries(['l', 't', 'r', 'b'].map(key => [key, Math.max(0, Math.min(.95, Number(attr(source, key)) / 100000 || 0))]))
              if (crop.l + crop.r >= .97 || crop.t + crop.b >= .97) crop.l = crop.r = crop.t = crop.b = 0
              items.push({ bounds, image: new Blob([bytes], { type }), crop })
            }
          } catch { /* The downloadable deck still includes the original picture. */ }
        }
        continue
      }
      if (node.localName !== 'sp') continue
      const title = ['title', 'ctrTitle'].includes(marker?.type)
      const paragraphs = all(child(node, 'txBody'), drawing, 'p').slice(0, 150).map(paragraph => {
        const properties = child(paragraph, 'pPr')
        const defaultRun = child(properties, 'defRPr')
        const align = { ctr: 'center', r: 'right', just: 'justify' }[attr(properties, 'algn')] || 'left'
        const runs = [...paragraph.children].slice(0, 200).flatMap(run => {
          if (run.localName === 'br') return [{ text: '\n' }]
          const text = child(run, 't')?.textContent?.slice(0, 8000)
          if (!text) return []
          const formatting = child(run, 'rPr') || defaultRun
          const font = attr(child(formatting, 'latin'), 'typeface')
          const points = Math.max(6, Math.min(150, (numeric(formatting, 'sz') || numeric(defaultRun, 'sz')) / 100 || (title ? 30 : 18)))
          return [{ text, points, font: font && !font.startsWith('+') ? font : (title ? style.title : style.body),
            color: fill(formatting, palette) || palette.tx1, bold: title || attr(formatting, 'b') === '1', italic: attr(formatting, 'i') === '1' }]
        })
        return { align, runs }
      })
      const body = child(child(node, 'txBody'), 'bodyPr')
      const insets = ['tIns', 'rIns', 'bIns', 'lIns'].map((key, index) =>
        body?.hasAttribute(key) ? numeric(body, key) : index % 2 ? 91440 : 45720)
      const color = shapeFill(child(node, 'spPr'), palette)
      if (color || paragraphs.some(paragraph => paragraph.runs.length)) items.push({ bounds, color, paragraphs, insets, geometry: attr(child(child(node, 'spPr'), 'prstGeom'), 'prst') })
    }
    return { size, background, items }
  }
  async function layoutsFor(slidePart) {
    const layout = await related(slidePart, 'slideLayout')
    const master = await related(layout.part, 'slideMaster')
    return [layout.xml, master.xml]
  }

  return { load, layoutsFor }
}
