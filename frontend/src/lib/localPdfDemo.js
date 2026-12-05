import { PDFDocument } from 'pdf-lib'

const pageLimit = 20

function indicesFor(range, count, maximum) {
  if (!range.trim()) return Array.from({ length: count }, (_, index) => index)
  const indices = []
  for (const part of range.split(',')) {
    const match = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part)
    const first = Number(match?.[1])
    const last = Number(match?.[2] ?? match?.[1])
    if (!match || first < 1 || last < first || last > count || indices.length + last - first + 1 > maximum) {
      throw new Error(`Choose valid page ranges within the ${maximum}-page limit.`)
    }
    for (let page = first; page <= last; page++) indices.push(page - 1)
  }
  return indices
}

export async function createLocalPdfDemo({ sourceDocument, onChange, maximum = pageLimit } = {}) {
  let pdf
  let initialDocument = sourceDocument
  if (!initialDocument?.pdfData) {
    pdf = await PDFDocument.create()
    pdf.addPage([612, 792])
    initialDocument = { ...sourceDocument, name: sourceDocument?.name || 'Blank page.pdf',
      originalName: sourceDocument?.name || 'Blank page.pdf', pdfData: await pdf.saveAsBase64(), annotations: [] }
  } else {
    pdf = await PDFDocument.load(initialDocument.pdfData)
    if (pdf.getPageCount() > maximum) throw new Error(`Choose a PDF with up to ${maximum} pages.`)
  }
  let pdfData = initialDocument.pdfData
  let savedAnnotations = initialDocument.annotations || []
  const getDocument = () => ({ ...initialDocument, pdfData, annotations: savedAnnotations })

  async function request(path, { method, body, snapshot } = {}) {
    if (method === 'PUT' && path.endsWith('/annotations')) {
      await onChange?.({ ...getDocument(), annotations:snapshot })
      savedAnnotations = snapshot
      return Response.json({})
    }
    try {
      const payload = JSON.parse(body || '{}')
      const source = await PDFDocument.load(pdfData)
      const count = source.getPageCount()
      let annotations = payload.annotations || []
      let firstInsertedPage
      if (method === 'DELETE' && /\/pages\/\d+$/.test(path)) {
        const page = Number(path.split('/').at(-1))
        if (count <= 1 || page < 1 || page > count) throw new Error('Keep at least one page in the demo.')
        source.removePage(page - 1)
        annotations = annotations.filter(item => (item.page ?? 1) !== page)
          .map(item => ({ ...item, page: (item.page ?? 1) > page ? item.page - 1 : (item.page ?? 1) }))
        pdf = source
      } else if (method === 'POST' && path.endsWith('/pages')) {
        const { position, currentPage, mode, range = '', sources = [] } = payload
        if (!Number.isInteger(position) || position < 0 || position > count) throw new Error('Choose a valid position.')
        firstInsertedPage = position + 1
        if (mode === 'reorder') {
          const order = source.getPageIndices()
          order.splice(position, 0, order.splice(currentPage - 1, 1)[0])
          pdf = await PDFDocument.create()
          for (const page of await pdf.copyPages(source, order)) pdf.addPage(page)
          annotations = annotations.map(item => ({ ...item, page: order.indexOf((item.page ?? 1) - 1) + 1 }))
        } else {
          let added = []
          const original = source.getPage(currentPage - 1)
          if (mode === 'blank') {
            const box = original.getCropBox()
            const turned = original.getRotation().angle % 180 !== 0
            source.insertPage(position, turned ? [box.height, box.width] : [box.width, box.height])
            added = [true]
          } else if (mode === 'duplicate') {
            added = await source.copyPages(source, [currentPage - 1])
          } else if (mode === 'files') {
            for (const bytes of sources) {
              const incoming = await PDFDocument.load(bytes)
              const indices = indicesFor(range, incoming.getPageCount(), maximum)
              if (count + added.length + indices.length > maximum) throw new Error(`This editor supports up to ${maximum} pages.`)
              added.push(...await source.copyPages(incoming, indices))
            }
          }
          if (!added.length || count + added.length > maximum) throw new Error(`Choose an operation within the ${maximum}-page limit.`)
          if (mode !== 'blank') added.forEach((page, index) => source.insertPage(position + index, page))
          const adjusted = annotations.map(item => ({ ...item, page: (item.page ?? 1) > position ? (item.page ?? 1) + added.length : (item.page ?? 1) }))
          if (mode === 'duplicate') {
            annotations.filter(item => (item.page ?? 1) === currentPage).forEach(item => {
              adjusted.push({ ...item, id: crypto.randomUUID(), page: firstInsertedPage })
            })
          }
          annotations = adjusted
          pdf = source
        }
      } else {
        throw new Error('This action requires a signed-in workspace.')
      }
      const nextData = await pdf.saveAsBase64()
      await onChange?.({ ...getDocument(), pdfData:nextData, annotations })
      pdfData = nextData
      savedAnnotations = annotations
      return Response.json({ pdfData, annotations, numPages: pdf.getPageCount(), firstInsertedPage })
    } catch (error) {
      return Response.json({ message: error.message || 'Could not edit the sample PDF.' }, { status: 400 })
    }
  }

  return { getDocument, request }
}
