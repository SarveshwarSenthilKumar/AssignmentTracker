import { avoidContent, improveSlideLayout } from './slideLayout'
import { layeredBackdrop, patternArtwork } from './slideArtwork'

const MB = 1024 * 1024
export const maxDeckMegabytes = 32
const MAX_XML = 2 * MB
const MAX_SLIDES = 120
const drawing = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const presentation = 'http://schemas.openxmlformats.org/presentationml/2006/main'
const packageTypes = 'http://schemas.openxmlformats.org/package/2006/content-types'
const deckContentType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'

export const slideStyles = {
  expressive: { label: 'Expressive', description: 'Bold color for creative pitches and classroom presentations.', title: 'Trebuchet MS', body: 'Aptos', colors: ['9F3461', '266A85', '986445', '5D438F', 'A55D38', '4D7562'] },
  polished: { label: 'Polished', description: 'Balanced colors for reports, lectures, and team presentations.', title: 'Aptos Display', body: 'Aptos', colors: ['235B89', '256C68', '584B81', 'AC6438', '49728A', '856347'] },
  editorial: { label: 'Editorial', description: 'Ink, copper, and serif headings for a magazine-inspired look.', title: 'Georgia', body: 'Trebuchet MS', colors: ['253647', 'A44D31', '8C654E', '425F59', '766389', '53748D'] },
  retro: { label: 'Retro futurist', description: 'Electric teal and plum for concept decks and creative projects.', title: 'Trebuchet MS', body: 'Verdana', colors: ['4E3480', '087A72', 'BA4A76', '935E0E', '3A62A9', '5B7750'] },
  botanical: { label: 'Botanical', description: 'Leaf green and clay with soft, rounded accents.', title: 'Georgia', body: 'Aptos', colors: ['315F4C', '9B4E48', '69602D', '4A6C82', '6B5677', '8F5731'] },
  neon: { label: 'Neon Arcade', description: 'Sharp blocks of violet, cyan and citrus.', title: 'Verdana', body: 'Aptos', colors: ['6839C2', '008193', 'BA3763', '9A6600', '6652A3', '24795D'] },
  sunset: { label: 'Desert Sunset', description: 'Layered terracotta and apricot with cool dusk tones.', title: 'Georgia', body: 'Aptos', colors: ['AB4C48', 'AE622E', '7E557C', '916428', '476C81', '615185'] },
  bauhaus: { label: 'Bauhaus Studio', description: 'Graphic circles and blocks in primary colors.', title: 'Verdana', body: 'Arial', colors: ['AD382D', '2355A2', 'A16B08', '333E4C', '257069', '843C62'] },
  folio: { label: 'Gallery Folio', description: 'A dark ink frame, rose accents, and literary type.', title: 'Times New Roman', body: 'Arial', colors: ['323046', '9D4662', '6B566C', '78632F', '446858', '556B88'] },
  ocean: { label: 'Deep Sea', description: 'Overlapping turquoise and ocean-blue shapes.', title: 'Trebuchet MS', body: 'Verdana', colors: ['135683', '00796F', '5667A2', 'A05649', '346C72', '696095'] },
  citrus: { label: 'Citrus Pop', description: 'Citrus and tomato accents with a clean modern type pairing.', title: 'Aptos Display', body: 'Verdana', colors: ['967000', 'AE493A', '3D7862', '815181', '3B6794', '79562E'] },
  blueprint: { label: 'Blueprint', description: 'Fine lines and crisp blues for technical decks.', title: 'Verdana', body: 'Courier New', colors: ['274D86', '137889', '585EA0', '3D6D75', 'A05F39', '43536F'] },
  confetti: { label: 'Confetti', description: 'Playful dots, colorful accents, and bold typography.', title: 'Trebuchet MS', body: 'Arial', colors: ['A53E78', '2868A3', '9F6A12', '4E7542', '7345AA', 'AF523E'] },
  alpine: { label: 'Alpine', description: 'Faceted pine and glacier tones.', title: 'Aptos Display', body: 'Arial', colors: ['2D614E', '3C7192', '667D5D', '656F92', '96674A', '54736C'] },
  midnight: { label: 'Midnight Jazz', description: 'Plum, midnight blue, and warm brass accents.', title: 'Georgia', body: 'Trebuchet MS', colors: ['423E79', '92651E', '8D486A', '365F75', '5C4976', '346D62'] },
  executive: { label: 'Executive', description: 'A restrained palette and understated typography.', title: 'Georgia', body: 'Arial', colors: ['304B68', '3B655F', '586572', '716047', '485F76', '665A70'] },
}

export const decorationLevels = {
  none: 'None',
  subtle: 'Subtle',
  accented: 'Accented',
  bold: 'Bold',
}

export const decorationPatterns = {
  bands: 'Color bands',
  frame: 'Inset frame',
  orbit: 'Orbit',
  mosaic: 'Mosaic',
  diagonal: 'Diagonal sweeps',
  confetti: 'Confetti',
  grid: 'Blueprint grid',
  ribbons: 'Layered ribbons',
}

const signaturePatterns = {
  expressive: 'confetti', polished: 'bands', executive: 'frame', editorial: 'frame',
  retro: 'orbit', botanical: 'orbit', neon: 'diagonal', sunset: 'ribbons', bauhaus: 'mosaic',
  folio: 'frame', ocean: 'orbit', citrus: 'ribbons', blueprint: 'grid', confetti: 'confetti',
  alpine: 'diagonal', midnight: 'ribbons',
}

export function quickMakeover(preset) {
  return { pattern: signaturePatterns[preset] || 'bands', wash: true, replaceFonts: true, vary: true }
}

export function layoutForSlide(pattern, index, vary) {
  if (!vary || !index) return pattern
  const companion = {
    bands: ['bands', 'ribbons', 'frame'], frame: ['frame', 'bands', 'grid'],
    orbit: ['orbit', 'confetti', 'ribbons'], mosaic: ['mosaic', 'diagonal', 'bands'],
    diagonal: ['diagonal', 'mosaic', 'ribbons'], confetti: ['confetti', 'orbit', 'mosaic'],
    grid: ['grid', 'frame', 'bands'], ribbons: ['ribbons', 'bands', 'diagonal'],
  }
  return (companion[pattern] || companion.bands)[(index - 1) % 3]
}

export const slideFonts = ['Aptos', 'Aptos Display', 'Arial', 'Georgia', 'Trebuchet MS', 'Verdana', 'Times New Roman', 'Courier New']

export function resolveSlideStyle(styleName, custom = {}) {
  const preset = slideStyles[styleName] || slideStyles.polished
  return {
    ...preset,
    title: slideFonts.includes(custom.title) ? custom.title : preset.title,
    body: slideFonts.includes(custom.body) ? custom.body : preset.body,
    colors: preset.colors.map((color, index) => /^[a-f\d]{6}$/i.test(custom.colors?.[index] || '') ? custom.colors[index] : color),
  }
}

export function slideAccents(level, pattern, wash, cover = false) {
  const shapes = []
  const push = (color, x, y, w, h, opacity = 1, geometry = 'rect') => shapes.push({ color, x, y, w, h, opacity, geometry })
  if (wash) push(0, 0, 0, 1, 1, .09)
  if (level === 'none') return shapes
  const bold = level === 'bold'
  const subtle = level === 'subtle'
  const thickness = subtle ? .008 : bold ? .037 : .018
  if (pattern === 'frame') {
    push(0, .025, .025, .95, thickness)
    push(0, .025, .975 - thickness, .95, thickness)
    push(0, .025, .025, thickness * .56, .95)
    push(0, .975 - thickness * .56, .025, thickness * .56, .95)
    if (!subtle) push(1, .77, .025, .205, thickness)
  } else if (pattern === 'orbit') {
    const scale = cover && bold ? 1.3 : 1
    push(0, .85, -.08, (.16 + thickness) * scale, .33 * scale, subtle ? .24 : .62, 'ellipse')
    push(1, -.075, .80, .135 * scale, .27 * scale, subtle ? .24 : .47, 'ellipse')
    if (!subtle) push(2, .83, .06, .065, .116, .55, 'ellipse')
  } else if (pattern === 'mosaic') {
    const tile = subtle ? .035 : bold ? .10 : .068
    for (let index = 0; index < (subtle ? 3 : bold ? 6 : 4); index++) {
      push(index, 1 - tile * (index + 1), 1 - tile * 1.45, tile + .0005, tile * 1.45, index % 2 ? .64 : .9)
    }
    if (!subtle) push(1, 0, 0, cover ? .27 : .14, thickness)
  } else if (pattern === 'diagonal') {
    push(0, .75, -.035, .26, cover ? .36 : .24, subtle ? .18 : .54, 'rtTriangle')
    push(1, .88, .82, .12, .18, subtle ? .28 : .72, 'rtTriangle')
    if (!subtle) push(2, 0, .89, bold ? .23 : .13, .11, .56, 'rtTriangle')
  } else if (pattern === 'confetti') {
    const dots = [[.91,.06], [.96,.17], [.86,.16], [.94,.28], [.03,.83], [.08,.91], [.15,.94], [.04,.96], [.98,.36], [.18,.87]]
    dots.slice(0, subtle ? 5 : bold ? 10 : 8).forEach(([x,y], i) => {
      const diameter = (bold ? .04 : .027) * (i % 3 === 0 ? 1.45 : 1)
      push(i % 6, x, y, diameter, diameter * 1.55, i % 2 ? .56 : .84, 'ellipse')
    })
  } else if (pattern === 'grid') {
    const count = subtle ? 4 : bold ? 10 : 7
    for (let i = 0; i < count; i++) {
      push(0, .74 + i * .025, .78, .002, .22, .28)
      push(1, .74, .78 + i * .022, .26, .002, .28)
    }
    push(0, 0, .988 - thickness / 3, 1, thickness / 3)
    if (bold) push(2, 0, 0, .009, 1, .75)
  } else if (pattern === 'ribbons') {
    const height = subtle ? .01 : bold ? .044 : .026
    push(0, 0, 1 - height, 1, height)
    push(1, .49, 1 - height * 1.8, .51, height * .8, .8)
    if (!subtle) push(2, .76, 1 - height * 2.3, .24, height * .5, .66)
    if (cover && bold) push(1, 0, 0, .37, .025, .8)
  } else {
    push(0, 0, 1 - thickness, 1, thickness)
    if (!subtle) push(1, 0, 0, cover ? .44 : bold ? .32 : .22, thickness)
    if (bold) {
      push(2, .71, 1 - thickness * 2, .29, thickness)
      if (cover) push(0, 0, 0, .17, 1, .14)
    }
  }
  return shapes
}

const fail = message => { throw new Error(message) }

function validateArchive(bytes) {
  const view = new DataView(bytes)
  const read32 = position => view.getUint32(position, true)
  const read16 = position => view.getUint16(position, true)
  let end = view.byteLength - 22
  while (end >= Math.max(0, view.byteLength - 65557)) {
    if (read32(end) === 0x06054b50 && end + 22 + read16(end + 20) === view.byteLength) break
    end--
  }
  if (end < Math.max(0, view.byteLength - 65557) || read16(end + 4) || read16(end + 6)) fail('Choose a standard PowerPoint .pptx file.')
  const entries = read16(end + 10)
  const size = read32(end + 12)
  let offset = read32(end + 16)
  if (!entries || entries > 2500 || read16(end + 8) !== entries || offset + size !== end) fail('This presentation archive is unsupported or too large.')
  const names = new Map()
  const seen = new Set()
  const decoder = new TextDecoder()
  let expanded = 0
  for (let index = 0; index < entries; index++) {
    if (offset + 46 > end || read32(offset) !== 0x02014b50) fail('This presentation archive is incomplete.')
    const nameLength = read16(offset + 28)
    const next = offset + 46 + nameLength + read16(offset + 30) + read16(offset + 32)
    const unpacked = read32(offset + 24)
    const compression = read16(offset + 10)
    if (next > end || !nameLength || ![0, 8].includes(compression) || read16(offset + 8) & 1) fail('This presentation uses unsupported archive settings.')
    const name = decoder.decode(new Uint8Array(bytes, offset + 46, nameLength))
    const folded = name.toLowerCase()
    if (name.startsWith('/') || /[\\:\u0000-\u001f]/.test(name) || name.split('/').some(part => part === '.' || part === '..') || seen.has(folded)) {
      fail('This presentation contains invalid or duplicate file paths.')
    }
    if (/\/(?:activex\/|vbaproject(?:signature)?\.bin$)/i.test(name)) fail('Use a PPTX with macros and ActiveX controls removed.')
    if (folded.startsWith('_xmlsignatures/')) fail('Save an unsigned copy of this presentation before restyling it.')
    seen.add(folded)
    names.set(name, unpacked)
    expanded += unpacked
    if (expanded > 96 * MB || unpacked > maxDeckMegabytes * MB) fail('This presentation is too large when expanded.')
    offset = next
  }
  if (offset !== end) fail('This presentation archive is incomplete.')
  return names
}

async function readEntry(zip, sizes, path, limit) {
  const file = zip.file(path)
  const size = sizes.get(path)
  if (!file || !size || size > limit) fail('A slide or theme is missing or exceeds the size limit.')
  return new Promise((resolve, reject) => {
    const chunks = []
    const stream = file.internalStream('uint8array')
    let total = 0
    stream.on('data', chunk => {
      total += chunk.length
      if (total > size) {
        stream.pause()
        reject(new Error('A slide or theme exceeds its declared size.'))
      } else chunks.push(chunk)
    }).on('error', reject).on('end', () => {
      if (total !== size) return reject(new Error('A slide or theme is incomplete.'))
      const result = new Uint8Array(total)
      let offset = 0
      for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length }
      resolve(result)
    }).resume()
  })
}

async function readXml(zip, sizes, path) {
  const bytes = await readEntry(zip, sizes, path, MAX_XML)
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) fail('This presentation contains unsupported XML declarations.')
  const xml = new DOMParser().parseFromString(text, 'application/xml')
  if (xml.getElementsByTagName('parsererror').length) fail('A slide or theme could not be read.')
  return xml
}

const nodes = (element, namespace, name) => [...element.getElementsByTagNameNS(namespace, name)]
const add = (parent, namespace, tag, attributes = {}) => {
  const node = parent.ownerDocument.createElementNS(namespace, tag)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value))
  parent.append(node)
  return node
}

function restyleTheme(xml, style) {
  const colors = nodes(xml, drawing, 'clrScheme')[0]
  if (colors) style.colors.forEach((color, index) => {
    const slot = nodes(colors, drawing, 'accent' + (index + 1))[0]
    if (slot) {
      slot.replaceChildren()
      add(slot, drawing, 'a:srgbClr', { val: color })
    }
  })
  for (const [section, typeface] of [['majorFont', style.title], ['minorFont', style.body]]) {
    const group = nodes(xml, drawing, section)[0]
    const latin = group && nodes(group, drawing, 'latin')[0]
    if (latin) latin.setAttribute('typeface', typeface)
  }
}

function addAccent(tree, id, colors, accent, size, anchor) {
  const x = Math.round(accent.x * size.width), y = Math.round(accent.y * size.height)
  const width = Math.max(1, Math.round(accent.w * size.width)), height = Math.max(1, Math.round(accent.h * size.height))
  const shape = add(tree, presentation, 'p:sp')
  const nonvisual = add(shape, presentation, 'p:nvSpPr')
  add(nonvisual, presentation, 'p:cNvPr', { id, name: 'Restyler accent' })
  add(nonvisual, presentation, 'p:cNvSpPr')
  add(nonvisual, presentation, 'p:nvPr')
  const properties = add(shape, presentation, 'p:spPr')
  const transform = add(properties, drawing, 'a:xfrm')
  add(transform, drawing, 'a:off', { x, y })
  add(transform, drawing, 'a:ext', { cx: width, cy: height })
  const geometry = add(properties, drawing, 'a:prstGeom', { prst: accent.geometry })
  add(geometry, drawing, 'a:avLst')
  const paint = (parent, index) => {
    const pigment = add(parent, drawing, 'a:srgbClr', { val: colors[index] })
    if (accent.opacity < 1) add(pigment, drawing, 'a:alpha', { val: Math.round(accent.opacity * 100000) })
  }
  if (accent.blend === undefined) paint(add(properties, drawing, 'a:solidFill'), accent.color)
  else {
    const gradient = add(properties, drawing, 'a:gradFill', { rotWithShape: '1' })
    const stops = add(gradient, drawing, 'a:gsLst')
    paint(add(stops, drawing, 'a:gs', { pos: 0 }), accent.color)
    paint(add(stops, drawing, 'a:gs', { pos: 100000 }), accent.blend)
    add(gradient, drawing, 'a:lin', { ang: 2700000, scaled: '1' })
  }
  add(add(properties, drawing, 'a:ln'), drawing, 'a:noFill')
  anchor.after(shape)
  return shape
}

function restyleSlide(xml, style, accents, size, replaceFonts, layouts, context, level, pattern) {
  const tree = nodes(xml, presentation, 'spTree')[0]
  if (!tree) return
  if (replaceFonts) {
    for (const body of nodes(tree, presentation, 'txBody')) {
      const marker = nodes(body.parentNode, presentation, 'ph')[0]
      const title = ['title', 'ctrTitle', 'subTitle'].includes(marker?.getAttribute('type'))
      for (const font of nodes(body, drawing, 'latin')) {
        if (!/symbol|wingdings|webdings|math/i.test(font.getAttribute('typeface') || '')) font.setAttribute('typeface', title ? style.title : style.body)
      }
    }
  }
  const { occupied, backdrop, panel } = improveSlideLayout(xml, layouts, size, style, context, level)
  accents = [
    ...layeredBackdrop(level, pattern),
    ...accents.filter(accent => avoidContent(accent, occupied, size)),
    ...patternArtwork(level, pattern, occupied, size, panel),
  ]
  let anchor = backdrop || [...tree.children].find(node => node.localName === 'grpSpPr')
  let id = nodes(xml, presentation, 'cNvPr').reduce((max, node) => Math.max(max, Number(node.getAttribute('id')) || 0), 0)
  if (!anchor || id + accents.length >= 4294967295) return
  for (const accent of accents) anchor = addAccent(tree, ++id, style.colors, accent, size, anchor)
}

export async function restylePresentation(file, styleName, decoration, onProgress = () => {}, options = {}) {
  if (!Object.hasOwn(slideStyles, styleName) || !Object.hasOwn(decorationLevels, decoration)) fail('Choose a slide style and decoration level.')
  const style = resolveSlideStyle(styleName, options)
  const pattern = Object.hasOwn(decorationPatterns, options.pattern) ? options.pattern : 'bands'
  if (!file || !/\.pptx$/i.test(file.name) || !file.size || file.size > maxDeckMegabytes * MB) {
    fail('Choose a PowerPoint .pptx file up to ' + maxDeckMegabytes + ' MB.')
  }
  const bytes = await file.arrayBuffer()
  const sizes = validateArchive(bytes)
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(bytes)
  const types = await readXml(zip, sizes, '[Content_Types].xml')
  if (!nodes(types, packageTypes, 'Override').some(node => node.getAttribute('PartName') === '/ppt/presentation.xml' && node.getAttribute('ContentType') === deckContentType)) {
    fail('Choose a standard, macro-free .pptx presentation.')
  }
  const deck = await readXml(zip, sizes, 'ppt/presentation.xml')
  const slidePaths = [...sizes.keys()].filter(name => /^ppt\/slides\/[^/]+\.xml$/.test(name))
  const themePaths = [...sizes.keys()].filter(name => /^ppt\/theme\/[^/]+\.xml$/.test(name))
  const slideCount = nodes(deck, presentation, 'sldId').length
  if (!slideCount || slideCount > MAX_SLIDES || slidePaths.length < slideCount ||
      slidePaths.length > MAX_SLIDES || !themePaths.length || themePaths.length > 40) {
    fail('Choose a presentation with 1–' + MAX_SLIDES + ' slides and a supported PowerPoint theme.')
  }
  const dimensions = nodes(deck, presentation, 'sldSz')[0]
  const size = { width: Number(dimensions?.getAttribute('cx')), height: Number(dimensions?.getAttribute('cy')) }
  if (![size.width, size.height].every(value => Number.isSafeInteger(value) && value > 0 && value <= 100000000)) fail('This presentation has unsupported slide dimensions.')
  const { createSlidePreview } = await import('./slidePreview')
  const preview = createSlidePreview({
    readXml: path => readXml(zip, sizes, path),
    readImage: path => readEntry(zip, sizes, path, 8 * MB),
    has: path => sizes.has(path), deck, size, style,
  })
  const context = document.createElement('canvas').getContext('2d')
  const writer = new XMLSerializer()
  const update = async (path, apply) => {
    const xml = await readXml(zip, sizes, path)
    apply(xml)
    const updated = writer.serializeToString(xml)
    sizes.set(path, new TextEncoder().encode(updated).length)
    zip.file(path, updated)
  }
  for (const path of themePaths) await update(path, xml => restyleTheme(xml, style))
  const slidePositions = new Map(slidePaths.map((path, index) => [path, index]))
  try {
    const links = await readXml(zip, sizes, 'ppt/_rels/presentation.xml.rels')
    const targets = new Map([...links.documentElement.children].map(node => [node.getAttribute('Id'), node.getAttribute('Target')]))
    nodes(deck, presentation, 'sldId').forEach((node, index) => {
      const id = node.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
      const target = targets.get(id)
      if (!target) return
      const url = new URL(target, 'https://presentation.invalid/ppt/presentation.xml')
      const path = decodeURIComponent(url.pathname.slice(1))
      if (url.origin === 'https://presentation.invalid' && slidePositions.has(path)) slidePositions.set(path, index)
    })
  } catch { /* Fall back to the archive order if slide relationships cannot be read. */ }
  for (const path of slidePaths) {
    const index = slidePositions.get(path)
    const slidePattern = layoutForSlide(pattern, index, options.vary)
    const accents = slideAccents(decoration, slidePattern, options.wash, index === 0)
    const layouts = await preview.layoutsFor(path).catch(() => [])
    await update(path, xml => restyleSlide(xml, style, accents, size, options.replaceFonts, layouts, context, decoration, slidePattern))
  }
  const blob = await zip.generateAsync({
    type: 'blob', compression: 'DEFLATE',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  }, ({ percent }) => onProgress(Math.round(percent)))
  return { blob, slideCount, preview, name: file.name.replace(/\.pptx$/i, '') + ' - restyled.pptx' }
}
