export const landingScenarios = [
  {
    id: 'biology', course: 'Biology 204', lecture: 'Biology lecture',
    assignment: 'lab report', work: 'Start lab report',
    source: 'Biology lab packet.pdf', excerpt: 'Osmosis reference table', extracted: 'Osmosis reference.pdf',
    columns: ['Solution', 'Water movement'],
    rows: [['Hypotonic', 'Into the cell'], ['Hypertonic', 'Out of the cell'], ['Isotonic', 'No net movement']],
    plan: 'Check the osmosis table, outline the results, then draft the first paragraph before statistics.',
    study: ['Review cell structure', 'Explain osmosis in your own words'],
  },
  {
    id: 'history', course: 'History 210', lecture: 'History seminar',
    assignment: 'primary-source essay', work: 'Outline the essay',
    source: 'Industrial Revolution sources.pdf', excerpt: 'Primary-source notes', extracted: 'Essay sources.pdf',
    columns: ['Source', 'What to look for'],
    rows: [['Factory rules', 'Working conditions'], ['Worker testimony', 'Daily routines'], ['Census table', 'Population shifts']],
    plan: 'Pick two sources, write a working thesis, and outline one paragraph before statistics.',
    study: ['Compare two primary sources', 'Practice explaining author bias'],
  },
  {
    id: 'economics', course: 'Economics 101', lecture: 'Economics lecture',
    assignment: 'market analysis', work: 'Start market analysis',
    source: 'Market analysis brief.pdf', excerpt: 'Supply and demand review', extracted: 'Market reference.pdf',
    columns: ['Change', 'Curve shift'],
    rows: [['Higher input costs', 'Supply shifts left'], ['More buyers', 'Demand shifts right'], ['Better technology', 'Supply shifts right']],
    plan: 'Review the curve shifts, sketch a graph, and write a short explanation before statistics.',
    study: ['Review supply and demand shifts', 'Practice finding the new equilibrium'],
  },
  {
    id: 'literature', course: 'Literature 220', lecture: 'Literature seminar',
    assignment: 'close reading', work: 'Draft a close reading',
    source: 'Close reading packet.pdf', excerpt: 'Reading prompts', extracted: 'Close reading prompts.pdf',
    columns: ['Technique', 'What to look for'],
    rows: [['Imagery', 'Repeated sensory details'], ['Point of view', 'What the reader can know'], ['Diction', 'Shifts in tone']],
    plan: 'Choose a passage, mark two details, and draft a claim about how they shape the tone.',
    study: ['Annotate a passage', 'Practice connecting diction to tone'],
  },
  {
    id: 'physics', course: 'Physics 150', lecture: 'Physics lecture',
    assignment: 'motion problem set', work: 'Start the problem set',
    source: 'Motion problem set.pdf', excerpt: 'Motion reference table', extracted: 'Motion formulas.pdf',
    columns: ['Quantity', 'SI unit'],
    rows: [['Displacement', 'm'], ['Velocity', 'm/s'], ['Acceleration', 'm/s²']],
    plan: 'Check the units, sketch a motion diagram, and solve the first problem before statistics.',
    study: ['Review velocity and acceleration', 'Practice reading a motion graph'],
  },
]

const storageKey = 'assignmenttracker:last-landing-scenario'

export function chooseLandingScenario() {
  let previous
  try { previous = window.sessionStorage.getItem(storageKey) } catch { /* Pick from all subjects. */ }
  const available = landingScenarios.filter(scenario => scenario.id !== previous)
  return available[Math.floor(Math.random() * available.length)]
}

export function rememberLandingScenario(id) {
  try { window.sessionStorage.setItem(storageKey, id) } catch { /* The demo works without browser storage. */ }
}

export function readSamplePlan(courseId) {
  try { return window.localStorage.getItem('assignmenttracker:sample-plan:' + courseId) === 'scheduled' }
  catch { return false }
}

export function rememberSamplePlan(courseId) {
  try { window.localStorage.setItem('assignmenttracker:sample-plan:' + courseId, 'scheduled') }
  catch { /* The sample plan still works for this visit. */ }
}
