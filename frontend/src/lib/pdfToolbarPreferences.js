const compactToolsKey = 'pdf-toolbar-compact-tools'
const compactKey = 'pdf-toolbar-compact'
const positionKey = 'pdf-editor-toolbar-position'

export const toolbarPositions = [
  ['auto', 'Automatic'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right'],
]

export const compactToolOptions = [
  ['read', 'Select text'], ['pen', 'Pen'], ['highlighter', 'Highlight'], ['text', 'Text'],
  ['select', 'Move'], ['eraser', 'Erase'], ['color', 'Annotation color'], ['size', 'Brush and text settings'],
  ['kits', 'Annotation kits'], ['insert', 'Insert'], ['sticky', 'Sticky note'],
  ['stops', 'Reading checkpoints / presentation stops'], ['pages', 'Pages'], ['view', 'View'],
  ['tools', 'More tools'], ['find', 'Find'], ['quick', 'Quick actions'], ['tutorial', 'Tutorial'],
  ['lock', 'Page lock'], ['finger', 'Finger drawing / scrolling'], ['scroll', 'Scroll & glide'],
  ['clock', 'Clock'], ['stopwatch', 'Stopwatch'], ['countdown', 'Countdown timer'],
  ['document', 'Document menu'], ['history-controls', 'Undo and redo'], ['side', 'Side page'],
  ['phone', 'Study Phone'], ['assistant', 'AI assistant'], ['history', 'Edit history'],
  ['share', 'Share'], ['save', 'Save'],
]

const previousDefaults = ['insert', 'pages', 'view', 'tools', 'side']
export const defaultHiddenTools = [
  ...previousDefaults, 'kits', 'sticky', 'stops', 'find', 'quick', 'tutorial',
  'lock', 'finger', 'scroll', 'clock', 'stopwatch', 'countdown',
  'document', 'phone', 'assistant', 'history', 'share', 'save',
]

export function readCompactTools() {
  try {
    const saved = JSON.parse(localStorage.getItem(compactToolsKey))
    const keys = (Array.isArray(saved) ? saved : saved?.hidden)?.filter?.(key => typeof key === 'string')
    if (keys && (!Array.isArray(saved) || keys.length !== previousDefaults.length ||
      !previousDefaults.every(key => keys.includes(key)))) return keys
  } catch { /* Use defaults if storage is unavailable. */ }
  return defaultHiddenTools
}

export function readCompactMode() {
  try { return localStorage.getItem(compactKey) === 'true' }
  catch { return false }
}

export function readToolbarPosition() {
  try {
    const value = localStorage.getItem(positionKey)
    if (toolbarPositions.some(([position]) => position === value)) return value
  } catch { /* Use automatic placement. */ }
  return 'auto'
}

export const writeCompactTools = hidden => localStorage.setItem(compactToolsKey, JSON.stringify({ hidden }))
export const writeCompactMode = compact => localStorage.setItem(compactKey, String(compact))
export const writeToolbarPosition = position => localStorage.setItem(positionKey, position)
export const setToolVisible = (hidden, key, visible) => visible
  ? hidden.filter(item => item !== key)
  : hidden.includes(key) ? hidden : [...hidden, key]
