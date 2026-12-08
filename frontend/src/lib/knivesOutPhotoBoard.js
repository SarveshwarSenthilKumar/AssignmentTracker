const width = 3840
const height = 2220
const paper = '#e9ddbd'
const colors = ['#dbc890', '#e3bfa7', '#d8cba7', '#b9cfcb', '#dfbda8', '#d6c3d3', '#b8ceda', '#ddd2ba']
const thread = { fact: '#bc283b', doubt: '#306b91', motive: '#a87332' }

const leads = [
  ['Last confirmed contact', 'Private study', 'Belief mistaken for fact', 'Party to upstairs', 'A deliberate decision', 'Interview discrepancy', 'Find an independent time', 'Who saw the final minutes?'],
  ['Routine vs. interruption', 'Identify by handling', 'Read the result first', 'Route through the house', 'Witness under pressure', 'A label is a claim', 'Separate action from fear', 'Who benefits from her silence?'],
  ['Old will / new will', 'Access vs. motive', 'Map the inheritance', 'Compare family statements', 'Who heard first?', 'Financial stakes', 'A motive needs a mechanism', 'Who acted on the news?'],
  ['Compare vial labels', 'Inventory before arrival', 'Locate the missing item', 'Contents vs. packaging', 'Check who handled the bag', 'Chain of custody gap', 'Physical clue beats assumption', 'When was the bag unattended?'],
  ['Unexpected helper', 'Knowledge before disclosure', 'Follow the lab trail', 'Compare private and public stories', 'Track access windows', 'A reason to erase a record', 'Test the cover-up separately', 'Which action requires prior knowledge?'],
  ['Witness or target?', 'Why send the message?', 'What could she recognize?', 'Track the second meeting', 'Who knew what she saw?', 'Compare messenger and recipient', 'Follow the independent lead', 'Which evidence survives?'],
  ['Read the blood result', 'Retain a working copy', 'Record vs. inference', 'Compare with account 02', 'Separate fear from evidence', 'Check the original source', 'Lab trail and witness trail', 'What does this actually rule out?'],
  ['Attempt vs. outcome', 'Follow the second timeline', 'Which clue changes the case?', 'Reorder the evidence', 'Cross-check the testimony', 'Ask what was believed', 'Connect labels to motive', 'Which explanation needs fewer assumptions?'],
]

export function generateKnivesOutPhotoBoard(theme, evidenceImage) {
  const nodes = []
  const strings = []
  const id = () => crypto.randomUUID()
  const keys = new Set()

  function note(text, x, y, w, h, color = paper, options = {}) {
    const item = { id: id(), type: 'note', text, x, y, width: w, height: h, color,
      rotation: 0, fontSize: 21, paperStyle: 'paper', ...options }
    nodes.push(item)
    return item
  }

  function photo(entry, index, variant, x, y) {
    return note(`EXHIBIT ${entry.code} · ${variant ? 'SECONDARY RECORD' : entry.name}`, x, y, 270, 249, '#ece0c3', {
      type: 'photo', paperStyle: 'photo', fontSize: 16, imageHeight: 144, rotation: variant ? 2 : -2,
      image: evidenceImage(variant ? ['letter', 'report', 'diagram', 'receipt'][index % 4] : entry.kind,
        index + variant * 8, variant ? `FILE ${entry.code}` : entry.name, theme, entry),
    })
  }

  function connect(from, to, color = thread.fact, text = '', strong = false) {
    const key = [from.id, to.id].sort().join(':')
    if (keys.has(key)) return
    keys.add(key)
    strings.push({ id: id(), from: from.id, to: to.id, color, text, width: strong ? 6 : 3.8,
      slack: strong ? 48 : 23, fontSize: 18 })
  }

  const lens = note('INVESTIGATION NOTES\n01  Compare accounts\n02  Follow physical evidence\n03  Rebuild the sequence',
    65, 64, 840, 173, '#d1b784', { fontSize: 19, paperStyle: 'index', rotation: -1 })
  const title = note('KNIVES OUT  /  THE THROMBEY ESTATE\nCASE BOARD  •  INHERITANCE  /  MEDICATION  /  AFTERMATH',
    965, 53, 1910, 190, '#f3dfa9', { fontSize: 43, paperStyle: 'index' })
  const legend = note('THREAD KEY\nRED  Evidence   /   BLUE  Contradiction\nGOLD  Motive & access\nUnofficial fan-made reconstruction',
    2940, 64, 830, 173, '#dacca9', { fontSize: 19, paperStyle: 'index', rotation: 1 })

  const clusters = theme.clusters.map((entry, index) => {
    const x = 65 + (index % 4) * 945
    const y = 258 + Math.floor(index / 4) * 792
    const color = colors[index]
    const heading = note(`${entry.code}  /  ${entry.name}`, x, y, 870, 101, color, { fontSize: 27, paperStyle: 'index' })
    const primary = photo(entry, index, 0, x + 5, y + 110)
    const secondary = photo(entry, index, 1, x + 590, y + 110)
    const focus = note(`CASE LEAD\n${leads[index][0]}\n\n${leads[index][7]}`, x + 298, y + 112, 267, 224, '#e9c779',
      { fontSize: 25, rotation: 1, paperStyle: 'sticky' })
    const records = entry.notes.map((text, i) => note(`${['ACCOUNT', 'CHECK', 'OPEN QUESTION'][i]}\n${text}`,
      x + 295 * i, y + 370, 270, 174, i ? paper : color, { fontSize: 19, rotation: [-2, 1, 2][i] }))
    const slips = leads[index].slice(1, 7).map((text, i) => note(`${String(i + 1).padStart(2, '0')}  ${text}`,
      x + i % 3 * 295, y + 570 + Math.floor(i / 3) * 100, 260, 78, i % 3 === 1 ? '#e9ca83' : color,
      { fontSize: 15, paperStyle: i % 3 === 0 ? 'receipt' : 'index', rotation: (i % 3 - 1) * 2 }))
    connect(heading, focus, thread.fact, '', true)
    connect(primary, records[0])
    connect(secondary, records[2], thread.doubt)
    connect(focus, records[0])
    connect(focus, records[1], thread.motive)
    connect(focus, records[2], thread.doubt)
    records.forEach((record, i) => {
      connect(record, slips[i], thread.fact)
      connect(record, slips[i + 3], thread.doubt)
      connect(slips[i], slips[i + 3], thread.motive)
    })
    return { heading, focus, primary, secondary, records, slips }
  })

  const pairings = [
    [0, 1, 'COMPARE ACCOUNTS'], [0, 3, 'WHAT HE BELIEVED'], [0, 7, 'FATAL DECISION'],
    [1, 3, 'LABELS VS. CONTENTS'], [1, 6, 'CHECK THE BLOOD TEST'], [1, 7, 'REBUILD THE NIGHT'],
    [2, 4, 'PRIOR KNOWLEDGE'], [2, 7, 'MOTIVE IS NOT PROOF'], [3, 4, 'ACCESS TO THE BAG'],
    [3, 6, 'PHYSICAL EVIDENCE'], [4, 5, 'SECOND TRAIL'], [4, 6, 'WHY ERASE THE RECORD?'],
    [5, 6, 'INDEPENDENT EVIDENCE'], [5, 7, 'THE LATER COVER-UP'], [6, 7, 'THE CONTRADICTION'],
  ]
  pairings.forEach(([a, b, label], i) => {
    connect(clusters[a].focus, clusters[b].heading, i % 3 === 0 ? thread.doubt : thread.fact, label, true)
    connect(clusters[a].secondary, clusters[b].records[i % 3], thread.motive)
    connect(clusters[a].slips[i % 6], clusters[b].primary, thread.doubt)
  })
  connect(lens, clusters[0].heading, thread.doubt, '', true)
  connect(title, clusters[1].heading, thread.fact, '', true)
  connect(title, clusters[2].heading, thread.fact, '', true)
  connect(legend, clusters[3].heading, thread.motive, '', true)

  const timeline = theme.timeline.map((event, index) => {
    const item = note(`${String(index + 1).padStart(2, '0')}  ${event}\n\n${theme.timelineNotes[index]}`,
      67 + index * 532, 1856, 483, 145, index === 5 ? '#d6b6a0' : paper, { fontSize: 22, paperStyle: 'index' })
    connect(clusters[[0, 3, 0, 2, 5, 6, 7][index]].slips[index % 6], item, thread.doubt)
    return item
  })
  timeline.slice(1).forEach((item, i) => connect(timeline[i], item, thread.fact, '', true))
  note('CASE THEORY   /   SEPARATE THE FIRST ASSUMPTION, THE FAILED PLAN, AND THE LATER COVER-UP',
    66, 2028, 3688, 92, '#d7b77f', { fontSize: 22, paperStyle: 'index' })

  const presentationStops = [
    { title: 'Whole Thrombey estate board', x: width / 2, y: height / 2, zoom: .34 },
    ...theme.clusters.map((entry, index) => ({
      title: entry.name, x: 495 + index % 4 * 945, y: 628 + Math.floor(index / 4) * 792, zoom: .75,
    })),
    { title: 'Reconstructed timeline', x: width / 2, y: 1930, zoom: .42 },
  ].map(stop => ({ ...stop, id: id().replaceAll('-', '') }))
  return {
    name: 'Knives Out — Thrombey Estate Photo Board',
    state: { nodes, strings, boardWidth: width, boardHeight: height, presentationStops,
      backgroundColor: '#78543c', surroundColor: '#231912', frameColor: '#5a3526', frameWidth: 64 },
  }
}
