const primary = [
  ['sin', 'Sine', 'sin'], ['cos', 'Cosine', 'cos'], ['tan', 'Tangent', 'tan'],
  ['√', 'Square root', 'sqrt'], ['π', 'Pi', 'pi'], ['e', 'Euler’s number', 'e'],
]
const extra = [
  ['sin⁻¹', 'Inverse sine', 'asin'], ['cos⁻¹', 'Inverse cosine', 'acos'], ['tan⁻¹', 'Inverse tangent', 'atan'],
  ['|x|', 'Absolute value', 'abs'], ['ln', 'Natural logarithm', 'ln'], ['log', 'Base 10 logarithm', 'log'],
  ['exp', 'Exponential', 'exp'], ['floor', 'Round down', 'floor'], ['ceil', 'Round up', 'ceil'],
]
const operators = [['(', 'Open parenthesis'], [')', 'Close parenthesis'], ['^', 'Power'],
  ['×', 'Multiply'], ['÷', 'Divide'], ['+', 'Add'], ['−', 'Subtract'], ['%', 'Percent']]
const constants = new Set(['pi', 'e', 'x'])

export function insertMathKey(field, expression, value, change, wrap = false) {
  const start = field?.selectionStart ?? expression.length
  const end = field?.selectionEnd ?? start
  const prefix = expression.slice(0, start)
  const suffix = expression.slice(end)
  const selected = expression.slice(start, end)
  const needsSeparator = /^[a-z]/i.test(value) && (/[a-zπ]$/i.test(prefix) || (value === 'e' && /\d$/.test(prefix)))
  const left = prefix + (needsSeparator ? ' ' : '')
  const right = constants.has(value) && /^[a-zπ\d]/i.test(suffix) ? ' ' + suffix : suffix
  const inserted = wrap ? value + '(' + selected + ')' : value
  const next = left + inserted + right
  if (next.length > 500) return
  const caret = left.length + (wrap && !selected ? value.length + 1 : inserted.length)
  change(next)
  requestAnimationFrame(() => {
    if (!field?.isConnected || field.closest('[hidden]')) return
    field.focus({ preventScroll: true })
    field.setSelectionRange(caret, caret)
  })
}

export default function PDFMathKeys({ onInsert, showVariable = false, showOperators = false, disabled = false }) {
  const key = ([label, name, value = label]) => <button key={value} type="button" title={name} aria-label={name}
    disabled={disabled} onClick={() => onInsert(value, /^[a-z]/i.test(value) && !constants.has(value))}>{label}</button>

  return <div className="pdf-scientific-keys" role="group" aria-label="Scientific keypad">
    <div>{primary.map(key)}{showVariable && key(['x', 'Variable x'])}</div>
    <details>
      <summary>More math symbols</summary>
      <div>{extra.map(key)}</div>
    </details>
    {showOperators && <div>{operators.map(key)}</div>}
  </div>
}
