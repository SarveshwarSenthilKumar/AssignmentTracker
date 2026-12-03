import { extensionOf, parseDelimited, serializeDelimited } from './documentFormats'

export const converterMaxBytes = 10 * 1024 * 1024
export const converterFormats = {
  png: { label: 'PNG image', mime: 'image/png' },
  jpg: { label: 'JPEG image', mime: 'image/jpeg' },
  webp: { label: 'WebP image', mime: 'image/webp' },
  pdf: { label: 'PDF document', mime: 'application/pdf' },
  txt: { label: 'Plain text', mime: 'text/plain' },
  csv: { label: 'CSV table', mime: 'text/csv' },
  tsv: { label: 'TSV table', mime: 'text/tab-separated-values' },
  json: { label: 'JSON table', mime: 'application/json' },
}
const images = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'avif']
const tables = ['csv', 'tsv', 'json']
export const converterAccept = [...images, ...tables, 'pdf'].map(ext => '.' + ext).join(',')

function extension(file) { return extensionOf(file.originalName || file.name) }

export function conversionTargets(file) {
  if (!file) return []
  const ext = extension(file)
  if (images.includes(ext)) return ['png', 'jpg', 'webp', 'pdf'].filter(type => type !== (ext === 'jpeg' ? 'jpg' : ext))
  if (ext === 'pdf') return ['png', 'jpg', 'webp', 'txt']
  if (tables.includes(ext)) return tables.filter(type => type !== ext)
  return []
}

function makeCanvas(width, height) {
  if (!width || !height || width > 8192 || height > 8192 || width * height > 24000000) {
    throw new Error('The image exceeds 8,192 pixels on one side or 24 megapixels total.')
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function encodeImage(canvas, type) {
  const mime = converterFormats[type].mime
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob?.size || blob.type !== mime) reject(new Error('This browser could not encode the selected image format.'))
    else resolve(blob)
  }, mime, .92))
}

async function convertImage(file, target) {
  const image = await createImageBitmap(file).catch(() => { throw new Error('Could not read this image. Check the file or try a PNG or JPEG.') })
  let canvas
  try {
    canvas = makeCanvas(image.width, image.height)
    const context = canvas.getContext('2d')
    if (target === 'jpg') {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(image, 0, 0)
    if (target !== 'pdf') return await encodeImage(canvas, target)
    const { PDFDocument } = await import('pdf-lib')
    const pdf = await PDFDocument.create()
    const png = await encodeImage(canvas, 'png')
    const picture = await pdf.embedPng(await png.arrayBuffer())
    const scale = Math.min(.75, 1200 / Math.max(picture.width, picture.height))
    const width = picture.width * scale, height = picture.height * scale
    pdf.addPage([width, height]).drawImage(picture, { x: 0, y: 0, width, height })
    return new Blob([await pdf.save()], { type: converterFormats.pdf.mime })
  } finally {
    image.close()
    if (canvas) canvas.width = canvas.height = 0
  }
}

async function convertPdf(file, target, pageNumber) {
  const { loadPdf } = await import('./pdfRuntime')
  const task = loadPdf({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    const pdf = await task.promise
    if (target === 'txt') {
      if (pdf.numPages > 100) throw new Error('Text extraction supports PDFs up to 100 pages.')
      const pages = []
      for (let index = 1; index <= pdf.numPages; index++) {
        const page = await pdf.getPage(index)
        try {
          const { items } = await page.getTextContent()
          pages.push(items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim())
        } finally { page.cleanup() }
      }
      if (!pages.some(Boolean)) throw new Error('This PDF has no selectable text. Image-only scans require OCR.')
      return new Blob([pages.join('\n\n')], { type: converterFormats.txt.mime })
    }
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > pdf.numPages) {
      throw new Error(`Choose a page from 1 to ${pdf.numPages}.`)
    }
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 1.5 })
    const canvas = makeCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
    try {
      await page.render({ canvasContext: canvas.getContext('2d'), viewport, background: '#fff' }).promise
      return await encodeImage(canvas, target)
    } finally {
      page.cleanup()
      canvas.width = canvas.height = 0
    }
  } finally {
    await task.destroy()
  }
}

async function convertTable(file, target) {
  const source = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  const ext = extension(file)
  let rows
  if (ext === 'json') {
    rows = JSON.parse(source)
    if (!Array.isArray(rows) || !rows.length || rows.some(row => !Array.isArray(row) || !row.length ||
      row.some(cell => cell !== null && !['string', 'number', 'boolean'].includes(typeof cell)))) {
      throw new Error('Use a JSON array of rows. Each row must contain text, numbers, booleans, or null.')
    }
  } else {
    rows = parseDelimited(source, ext === 'tsv' ? '\t' : ',')
  }
  const output = target === 'json' ? JSON.stringify(rows, null, 2) :
    serializeDelimited(rows, target === 'tsv' ? '\t' : ',', { escapeFormulas: true })
  return new Blob([output || '\r\n'], { type: converterFormats[target].mime })
}

export async function convertFile(file, target, { pageNumber = 1 } = {}) {
  if (!conversionTargets(file).includes(target)) throw new Error('Choose a supported input and output format.')
  if (!file.size || file.size > converterMaxBytes) throw new Error('Choose a non-empty file up to 10 MB.')
  const ext = extension(file)
  if (images.includes(ext)) return convertImage(file, target)
  if (ext === 'pdf') return convertPdf(file, target, pageNumber)
  return convertTable(file, target)
}
