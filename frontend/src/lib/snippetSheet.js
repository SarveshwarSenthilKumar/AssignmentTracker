import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

export const sheetOptions = item => ({ page: 1, width: 100, note: '', ...item.sheet })
const printable = (font, text) => Array.from(text, character => {
  try { font.encodeText(character); return character }
  catch { return '?' }
}).join('')

function lines(font, text) {
  return printable(font, text).split(/\r?\n/).flatMap(paragraph => {
    const result = []
    let line = ''
    for (const letter of paragraph) {
      if (font.widthOfTextAtSize(line + letter, 10) > 540) {
        result.push(line.trimEnd())
        line = ''
      }
      line += letter
    }
    return [...result, line]
  })
}

export async function buildSnippetSheet(items, worksheet = false) {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const images = await Promise.all(items.map(item => pdf.embedPng(item.dataUrl)))
  const ordered = items.map((item, index) => ({ item, image: images[index], ...sheetOptions(item) }))
    .sort((a, b) => a.page - b.page)
  for (const variant of worksheet ? ['Worksheet', 'Answer key'] : ['Reference sheet']) {
    let page, top, group
    const addPage = () => {
      page = pdf.addPage([612, 792])
      page.drawText(variant, { x: 36, y: 750, size: 18, font })
      top = 720
    }
    for (const [index, entry] of ordered.entries()) {
      const { item, image, width, note } = entry
      const scale = Math.min(540 * width / 100 / image.width, 400 / image.height)
      const height = image.height * scale
      const notes = lines(font, note.trim())
      if (group !== entry.page || top < height + 66 + notes.length * 14) {
        addPage()
        group = entry.page
      }
      const label = printable(font, item.name).slice(0, 74)
      page.drawText((index + 1) + '. ' + label + ' | Page ' + item.page, { x: 36, y: top, size: 10, font })
      const y = top - 16 - height
      const imageWidth = image.width * scale
      page.drawImage(image, { x: 36, y, width: imageWidth, height })
      if (variant === 'Worksheet') {
        for (const area of item.covers || []) {
          page.drawRectangle({
            x: 36 + area.x * imageWidth, y: y + (1 - area.y - area.height) * height,
            width: area.width * imageWidth, height: area.height * height,
            color: rgb(1, 1, 1), borderColor: rgb(.15, .2, .25), borderWidth: .7,
          })
        }
      }
      top = y - 16
      for (const line of notes) {
        if (top < 42) addPage()
        if (line) page.drawText(line, { x: 36, y: top, size: 10, font })
        top -= 14
      }
      top -= 12
    }
  }
  return pdf.save()
}
