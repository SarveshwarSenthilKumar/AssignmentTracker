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
  const exact = shapes.find(node => {
    const candidate = placeholder(node)
    return candidate && (marker.index !== null ? marker.index === candidate.index : marker.type === candidate.type)
  })
  return exact || shapes.find(node => placeholder(node)?.type === marker.type)
}

const treeFor = xml => child(child(xml?.documentElement, 'cSld'), 'spTree')

export function slideTextStyle(node, layouts, deck, style, palette = {}) {
  const [layout, master, theme] = layouts
  const marker = placeholder(node)
  const inherited = matchingPlaceholder(treeFor(layout), marker)
  const layoutMarker = placeholder(inherited)
  const inheritedType = layoutMarker?.type || marker?.type
  const title = ['title', 'ctrTitle', 'subTitle'].includes(inheritedType)
  const masterMarker = layoutMarker || marker
  const masterShape = matchingPlaceholder(treeFor(master), masterMarker) ||
    (masterMarker && matchingPlaceholder(treeFor(master), { index: null, type: title ? 'title' : 'body' }))
  const bodies = [node, inherited, masterShape].map(shape => child(shape, 'txBody'))
  const masterStyle = child(child(master?.documentElement, 'txStyles'),
    title ? 'titleStyle' : marker ? 'bodyStyle' : 'otherStyle')
  const lists = [...bodies.map(body => child(body, 'lstStyle')), masterStyle, child(deck?.documentElement, 'defaultTextStyle')]
  const fontScheme = all(theme, drawing, 'fontScheme')[0]
  const themeFont = (major, script = 'latin') => attr(child(child(fontScheme, major ? 'majorFont' : 'minorFont'), script), 'typeface')
  const roleFont = title ? style.title : style.body
  const bodyOptions = bodies.map(body => child(body, 'bodyPr')).filter(Boolean)
  const bodyValue = key => bodyOptions.map(body => attr(body, key)).find(value => value != null)
  const autofit = bodyOptions.flatMap(body => [...body.children]).find(node => ['normAutofit', 'noAutofit', 'spAutoFit'].includes(node.localName))
  const fontScale = Math.min(1, Math.max(.01, Number(attr(autofit, 'fontScale') ?? 100000) / 100000 || 1))
  const autoLineReduction = Number(attr(autofit, 'lnSpcReduction') ?? 0) / 100000
  const insets = ['tIns', 'rIns', 'bIns', 'lIns'].map((key, index) => Number(bodyValue(key) ?? (index % 2 ? 91440 : 45720)))
  const counters = []

  const paragraphs = [...(bodies[0]?.children || [])].filter(item => item.localName === 'p').map(paragraph => {
    const properties = child(paragraph, 'pPr')
    const level = Math.max(0, Math.min(8, Number(attr(properties, 'lvl')) || 0))
    const inheritedParagraphs = bodies.slice(1).map(body => [...(body?.children || [])]
      .filter(item => item.localName === 'p').map(item => child(item, 'pPr')).find(item => item && (Number(attr(item, 'lvl')) || 0) === level))
    const cascade = [properties, child(lists[0], 'lvl' + (level + 1) + 'pPr'), child(lists[0], 'defPPr')]
    for (let index = 1; index < lists.length; index++) {
      cascade.push(inheritedParagraphs[index - 1], child(lists[index], 'lvl' + (level + 1) + 'pPr'), child(lists[index], 'defPPr'))
    }
    const numberOf = (items, key, fallback = 0) => {
      const found = items.map(item => attr(item, key)).find(value => value != null)
      return found == null || !Number.isFinite(Number(found)) ? fallback : Number(found)
    }
    const valueOf = (items, key) => items.map(item => attr(item, key)).find(value => value != null)
    const elementOf = (items, key) => items.map(item => child(item, key)).find(Boolean)
    const defaults = cascade.map(item => child(item, 'defRPr'))
    const format = run => {
      const styles = [child(run, 'rPr'), ...defaults, child(paragraph, 'endParaRPr')]
      const font = attr(elementOf(styles, 'latin'), 'typeface')
      const reference = attr(child(child(node, 'style'), 'fontRef'), 'idx')
      const baseFont = themeFont(reference === 'major' || (reference !== 'minor' && title))
      const family = font?.startsWith('+') ? themeFont(font.startsWith('+mj'), { ea: 'ea', cs: 'cs' }[font.slice(-2)] || 'latin') : font
      return {
        points: Math.max(1, numberOf(styles, 'sz', title ? 3000 : 1800) / 100),
        font: family || baseFont || roleFont,
        color: styles.map(item => fill(item, palette)).find(Boolean) || palette.tx1,
        bold: ['1', 'true'].includes(valueOf(styles, 'b')),
        italic: ['1', 'true'].includes(valueOf(styles, 'i')),
        underline: ![undefined, 'none'].includes(valueOf(styles, 'u')),
        strike: ![undefined, 'noStrike'].includes(valueOf(styles, 'strike')),
        letterSpacing: numberOf(styles, 'spc') / 100,
        baseline: numberOf(styles, 'baseline') / 1000,
      }
    }

    const runs = [...paragraph.children].filter(run => ['r', 'fld', 'br'].includes(run.localName))
      .map(run => ({ ...format(run), text: run.localName === 'br' ? '\n' : child(run, 't')?.textContent || '' }))
    const bulletTypes = ['buNone', 'buChar', 'buAutoNum', 'buBlip']
    const bulletNode = cascade.flatMap(item => [...(item?.children || [])]).find(item => bulletTypes.includes(item.localName))
    const bulletType = bulletNode?.localName
    const bulletFormat = runs.find(run => run.text.trim()) || format(null)
    let bullet
    counters.length = level + 1
    if (bulletType === 'buAutoNum') {
      const type = attr(bulletNode, 'type') || 'arabicPeriod'
      const previous = counters[level]
      const start = Math.max(1, Math.min(32767, parseInt(attr(bulletNode, 'startAt'), 10) || 1))
      const ordinal = previous?.type === type && (bulletNode !== child(properties, 'buAutoNum') || !bulletNode.hasAttribute('startAt'))
        ? previous.ordinal + 1 : start
      counters[level] = { type, ordinal }
      bullet = numberLabel(type, ordinal)
    } else {
      counters[level] = undefined
      if (bulletType === 'buChar') bullet = attr(bulletNode, 'char')
      else if (bulletType === 'buBlip') bullet = '•'
    }
    const spacing = name => {
      const node = elementOf(cascade, name)?.firstElementChild
      return node ? { points: node.localName === 'spcPts', value: Number(attr(node, 'val')) || 0 } : null
    }
    const sizePercent = attr(elementOf(cascade, 'buSzPct'), 'val')
    const sizePoints = attr(elementOf(cascade, 'buSzPts'), 'val')
    const bulletPoints = sizePercent != null ? bulletFormat.points * Number(sizePercent) / 100000
      : sizePoints != null ? Number(sizePoints) / 100 : bulletFormat.points
    const margin = numberOf(cascade, 'marL')
    return {
      align: { ctr: 'center', r: 'right', just: 'justify', dist: 'justify' }[valueOf(cascade, 'algn')] || 'left',
      runs, points: format(null).points, margin, right: numberOf(cascade, 'marR'), indent: numberOf(cascade, 'indent'),
      before: spacing('spcBef'), after: spacing('spcAft'), line: spacing('lnSpc'),
      ...(bullet != null && { bullet: { ...bulletFormat, text: bullet, points: bulletPoints,
        font: attr(elementOf(cascade, 'buFont'), 'typeface') || bulletFormat.font,
        color: colorValue(elementOf(cascade, 'buClr')?.firstElementChild, palette) || bulletFormat.color } }),
    }
  })
  return { paragraphs, insets, fontScale, autoLineReduction, anchor: bodyValue('anchor'), wrap: bodyValue('wrap') }
}

function numberLabel(type, ordinal) {
  let label = String(ordinal)
  if (type.startsWith('alpha')) {
    label = ''
    for (let index = ordinal; index > 0; index = Math.floor((index - 1) / 26)) label = String.fromCharCode(65 + (index - 1) % 26) + label
  } else if (type.startsWith('roman') && ordinal < 4000) {
    label = ''
    for (const [amount, numeral] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]) {
      label += numeral.repeat(Math.floor(ordinal / amount)); ordinal %= amount
    }
  }
  if (type.startsWith('alphaLc') || type.startsWith('romanLc')) label = label.toLowerCase()
  if (type.endsWith('ParenBoth')) return '(' + label + ')'
  if (type.endsWith('ParenR')) return label + ')'
  return type.endsWith('Plain') ? label : label + '.'
}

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
      const text = slideTextStyle(node, [layout.xml, master.xml, theme.xml], deck, style, palette)
      const color = shapeFill(child(node, 'spPr'), palette)
      if (color || text.paragraphs.some(paragraph => paragraph.runs.length)) items.push({
        bounds, color, ...text, geometry: attr(child(child(node, 'spPr'), 'prstGeom'), 'prst')
      })
    }
    return { size, background, items }
  }
  async function layoutsFor(slidePart) {
    const layout = await related(slidePart, 'slideLayout')
    const master = await related(layout.part, 'slideMaster')
    const theme = await related(master.part, 'theme')
    return [layout.xml, master.xml, theme.xml]
  }

  return { load, layoutsFor }
}
