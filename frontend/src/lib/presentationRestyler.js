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
  executive: { label: 'Executive', description: 'A restrained palette and understated typography.', title: 'Georgia', body: 'Arial', colors: ['304B68', '3B655F', '586572', '716047', '485F76', '665A70'] },
}

export const decorationLevels = {
  none: 'None',
  subtle: 'Subtle',
  accented: 'Accented',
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

function addEdge(tree, id, color, x, y, width, height) {
  const shape = add(tree, presentation, 'p:sp')
  const nonvisual = add(shape, presentation, 'p:nvSpPr')
  add(nonvisual, presentation, 'p:cNvPr', { id, name: 'Restyler accent' })
  add(nonvisual, presentation, 'p:cNvSpPr')
  add(nonvisual, presentation, 'p:nvPr')
  const properties = add(shape, presentation, 'p:spPr')
  const transform = add(properties, drawing, 'a:xfrm')
  add(transform, drawing, 'a:off', { x, y })
  add(transform, drawing, 'a:ext', { cx: width, cy: height })
  const geometry = add(properties, drawing, 'a:prstGeom', { prst: 'rect' })
  add(geometry, drawing, 'a:avLst')
  const fill = add(properties, drawing, 'a:solidFill')
  add(fill, drawing, 'a:srgbClr', { val: color })
  add(add(properties, drawing, 'a:ln'), drawing, 'a:noFill')
  const anchor = [...tree.children].find(node => node.localName === 'grpSpPr')
  anchor?.after(shape)
}

function restyleSlide(xml, style, decoration, size) {
  const tree = nodes(xml, presentation, 'spTree')[0]
  if (!tree || decoration === 'none') return
  let id = nodes(xml, presentation, 'cNvPr').reduce((max, node) => Math.max(max, Number(node.getAttribute('id')) || 0), 0)
  if (id >= 4294967293) return
  const thickness = Math.max(1, Math.round(size.height * (decoration === 'subtle' ? .006 : .012)))
  addEdge(tree, ++id, style.colors[0], 0, size.height - thickness, size.width, thickness)
  if (decoration === 'accented') {
    addEdge(tree, ++id, style.colors[1], 0, 0, Math.round(size.width * .22), thickness)
  }
}

export async function restylePresentation(file, styleName, decoration, onProgress = () => {}) {
  const style = Object.hasOwn(slideStyles, styleName) && slideStyles[styleName]
  if (!style || !Object.hasOwn(decorationLevels, decoration)) fail('Choose a slide style and decoration level.')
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
  const writer = new XMLSerializer()
  const update = async (path, apply) => {
    const xml = await readXml(zip, sizes, path)
    apply(xml)
    const updated = writer.serializeToString(xml)
    sizes.set(path, new TextEncoder().encode(updated).length)
    zip.file(path, updated)
  }
  for (const path of themePaths) await update(path, xml => restyleTheme(xml, style))
  if (decoration !== 'none') {
    for (const path of slidePaths) await update(path, xml => restyleSlide(xml, style, decoration, size))
  }
  const blob = await zip.generateAsync({
    type: 'blob', compression: 'DEFLATE',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  }, ({ percent }) => onProgress(Math.round(percent)))
  const { createSlidePreview } = await import('./slidePreview')
  const preview = createSlidePreview({
    readXml: path => readXml(zip, sizes, path),
    readImage: path => readEntry(zip, sizes, path, 8 * MB),
    has: path => sizes.has(path), deck, size, style,
  })
  return { blob, slideCount, preview, name: file.name.replace(/\.pptx$/i, '') + ' - restyled.pptx' }
}
