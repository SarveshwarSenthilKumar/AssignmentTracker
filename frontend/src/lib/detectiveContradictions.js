const prefix = 'Contradiction\n'

export function contradictionText(statements, note) {
  const [left, right] = statements.map(value => value.trim().slice(0, 500))
  if (!left || !right || !note.trim()) return null
  return prefix + '\nEvidence A: ' + left + '\n\nEvidence B: ' + right + '\n\n' + note.trim().slice(0, 1200)
}

export function pairedContradictions(state, pair) {
  const [first, second] = pair
  if (!first || !second || first === second) return []
  return state.nodes.filter(node => node.type === 'note' && node.text.startsWith(prefix) &&
    [first, second].every(id => state.strings.some(edge =>
      (edge.from === node.id && edge.to === id) || (edge.to === node.id && edge.from === id))))
}
