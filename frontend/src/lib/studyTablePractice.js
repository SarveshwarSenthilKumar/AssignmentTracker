const maxTableLength = 24000

export function practiceMathParts(value) {
  const parts = value.split(/\\{1,2}\((.*?)\\{1,2}\)|\\{1,2}\[(.*?)\\{1,2}\]|\$\$(.*?)\$\$|\$([^$]+)\$/g)
  const escaped = /\\{2}[(\[]/.test(value)
  const result = []
  for (let index = 0; index < parts.length; index += 5) {
    if (parts[index]) result.push({ text: parts[index] })
    const formula = parts[index + 1] ?? parts[index + 2] ?? parts[index + 3] ?? parts[index + 4]
    if (formula !== undefined) result.push({
      latex: escaped ? formula.replace(/\\{2}(?=[a-zA-Z!])/g, '\\') : formula,
    })
  }
  return result
}

export function formatPracticeTable({ headers, rows }) {
  return [headers, headers.map(() => '---'), ...rows]
    .map(row => '| ' + row.map(cell => cell.replaceAll('|', '\\|')).join(' | ') + ' |').join('\n')
}

export function formulaSheetMarkdown(title, table) {
  const heading = '# ' + title.replace(/\s+/g, ' ').trim() + '\n\n'
  if (!table) return heading
  function formatCell(value) {
    return practiceMathParts(value).map(part => part.text ??
      ('$' + part.latex.replaceAll('|', '\\vert ') + '$')).join('')
  }
  return heading + formatPracticeTable({
    headers: table.headers.map(formatCell),
    rows: table.rows.map(row => row.map(formatCell)),
  }) + '\n'
}

function cells(line) {
  return line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, '|'))
}

const separatorCell = /^:?-{3,}:?$/

export function tableFromClipboard(html) {
  if (!html || html.length > 2_000_000) return ''
  const template = document.createElement('template')
  template.innerHTML = html
  const table = template.content.querySelector('table')
  if (!table || table.rows.length > 49) return ''

  return Array.from(table.rows, row => Array.from(row.cells, cell => {
    for (const math of cell.querySelectorAll('.katex, mjx-container, math')) {
      if (!cell.contains(math)) continue
      const formula = math.querySelector('annotation[encoding="application/x-tex"], annotation[encoding="application/x-latex"]')?.textContent ||
        math.getAttribute('alttext') || math.querySelector('math[alttext]')?.getAttribute('alttext')
      if (formula) math.replaceWith(document.createTextNode('$' + formula.trim() + '$'))
    }
    return cell.textContent.replace(/\s+/g, ' ').trim()
  }).join('\t')).join('\n')
}

export function parsePracticeTable(input) {
  if (input.length > maxTableLength) throw new Error('Use a table of up to 24,000 characters.')
  const lines = input.replace(/\r\n?/g, '\n').replace(/&(nbsp|#x20|#32|#160);/gi, ' ')
    .split('\n').filter(line => line.trim())
  const markdownStart = lines.findIndex((line, index) => {
    const next = lines[index + 1]
    return line.includes('|') && next?.includes('|') && cells(next).every(cell => separatorCell.test(cell))
  })
  let headers, rows
  if (markdownStart >= 0) {
    headers = cells(lines[markdownStart])
    rows = []
    for (const line of lines.slice(markdownStart + 2)) {
      if (!line.includes('|')) break
      rows.push(cells(line))
    }
  } else {
    [headers = [], ...rows] = lines.map(line => line.split('\t').map(cell => cell.trim()))
  }
  if (headers.length < 2 || headers.length > 8 || headers.some(header => !header)) {
    throw new Error('Paste a Markdown table or tab-separated cells with 2–8 named columns.')
  }
  if (!rows.length || rows.length > 48) throw new Error('Use a table with 1–48 practice rows.')
  if (rows.some(row => row.length !== headers.length)) {
    throw new Error('Every row needs one cell per column. Escape a pipe inside a cell with a backslash.')
  }
  return { headers, rows }
}

export function shuffle(items) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}
