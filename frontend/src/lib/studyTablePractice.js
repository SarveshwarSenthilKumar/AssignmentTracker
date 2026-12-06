const maxTableLength = 24000

function cells(line) {
  return line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, '|'))
}

export function parsePracticeTable(input) {
  if (input.length > maxTableLength) throw new Error('Use a table of up to 24,000 characters.')
  const lines = input.trim().replace(/^\x60{3}(?:markdown|md)?\s*\r?\n/i, '').replace(/\r?\n\x60{3}$/, '')
    .split(/\r?\n/).filter(line => line.trim())
  const [headers = [], separator = [], ...rows] = lines.map(cells)
  if (headers.length < 2 || headers.length > 8 || headers.some(header => !header) ||
      separator.length !== headers.length || !separator.every(cell => /^:?-{3,}:?$/.test(cell))) {
    throw new Error('Paste a Markdown table with 2–8 named columns and a separator row such as | --- | --- |.')
  }
  if (rows.length < 2 || rows.length > 48) throw new Error('Use a table with 2–48 practice rows.')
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
