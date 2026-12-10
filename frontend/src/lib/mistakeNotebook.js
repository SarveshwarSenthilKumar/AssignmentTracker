export const mistakeCategories = ['Concept', 'Sign error', 'Mixed up formulas', 'Calculation', 'Misread question', 'Other']

export function groupMistakes(entries) {
  const groups = new Map()
  for (const entry of entries) {
    if (!groups.has(entry.category)) groups.set(entry.category, [])
    groups.get(entry.category).push(entry)
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b))
}

export function readMistakes(storage, account) {
  const entries = JSON.parse(storage.getItem('assignmenttracker:mistakes:' + account) || '[]')
  return Array.isArray(entries) ? entries : []
}

export function changeMistakes(storage, account, update) {
  const entries = update(readMistakes(storage, account))
  storage.setItem('assignmenttracker:mistakes:' + account, JSON.stringify(entries))
  return entries
}
