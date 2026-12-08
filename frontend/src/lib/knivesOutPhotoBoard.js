const width = 3840
const height = 2220
const paper = '#e9ddbd'
const colors = ['#dbc890', '#e3bfa7', '#d8cba7', '#b9cfcb', '#dfbda8', '#d6c3d3', '#b8ceda', '#ddd2ba']
const thread = { fact: '#bc283b', doubt: '#306b91', motive: '#a87332' }

const piles = [
  { x: 65, y: 105, mirror: false, tilt: -7 },
  { x: 900, y: 170, mirror: true, tilt: 5 },
  { x: 1880, y: 74, mirror: false, tilt: 4 },
  { x: 2860, y: 155, mirror: true, tilt: -5 },
  { x: 110, y: 945, mirror: true, tilt: 6 },
  { x: 925, y: 1100, mirror: false, tilt: -4 },
  { x: 1840, y: 1030, mirror: true, tilt: -6 },
  { x: 2820, y: 980, mirror: false, tilt: 7 },
]
const timelinePlacements = [
  [65, 1840, 350, -8], [385, 1970, 370, 5], [815, 1835, 410, -4],
  [1375, 1945, 375, 8], [1930, 1840, 365, -6], [2430, 1955, 400, 4], [3060, 1845, 425, -7],
]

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
  const random = (min, max) => min + Math.random() * (max - min)

  function note(text, x, y, w, h, color = paper, options = {}) {
    const item = { id: id(), type: 'note', text, x, y, width: w, height: h, color,
      rotation: 0, fontSize: 21, paperStyle: 'paper', ...options }
    const angle = item.rotation * Math.PI / 180
    const bleedX = Math.max(0, (Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle)) - w) / 2)
    const bleedY = Math.max(0, (Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle)) - h) / 2)
    item.x = Math.max(28 + bleedX, Math.min(x, width - w - bleedX - 84))
    item.y = Math.max(30 + bleedY, Math.min(y, height - h - bleedY - 86))
    nodes.push(item)
    return item
  }

  function photo(entry, index, variant, x, y, w) {
    const imageHeight = Math.round(w * (variant ? .48 : .58))
    return note(`EXHIBIT ${entry.code} · ${variant ? 'SECONDARY RECORD' : entry.name}`, x, y, w, imageHeight + 94, '#ece0c3', {
      type: 'photo', paperStyle: 'photo', fontSize: 16, imageHeight, rotation: variant ? random(6, 14) : random(-13, -5),
      image: evidenceImage(variant ? ['letter', 'report', 'diagram', 'receipt'][index % 4] : entry.kind,
        index + variant * 8, variant ? `FILE ${entry.code}` : entry.name, theme, entry),
    })
  }

  function connect(from, to, color = thread.fact, text = '', strong = false) {
    const key = [from.id, to.id].sort().join(':')
    if (keys.has(key)) return
    keys.add(key)
    const slack = strong ? random(35, 145) : random(-80, 95)
    strings.push({ id: id(), from: from.id, to: to.id, color, text, width: strong ? random(4.5, 6.5) : random(2.5, 4),
      slack, fontSize: 18 })
  }

  const lens = note('Look at the bag again.\nRun both versions of the night.',
    300, 835, 385, 130, '#d8bb82', { fontSize: 23, paperStyle: 'torn', rotation: -11 })
  const title = note('THE THROMBEY ESTATE\nWho moved the story before we arrived?\nKNIVES OUT · Working file',
    1260, 800, 1120, 218, '#efe0a8', { fontSize: 35, paperStyle: 'torn', rotation: -4 })
  const legend = note('Red: physical trail\nBlue: accounts to check\nGold: motive / access\nFan-made reconstruction',
    3340, 875, 335, 169, '#dacca9', { fontSize: 18, paperStyle: 'receipt', rotation: 9 })

  const clusters = theme.clusters.map((entry, index) => {
    const pile = piles[index]
    const position = (x, y, w) => [
      pile.x + (pile.mirror ? 875 - x - w : x) + random(-31, 31),
      pile.y + y + random(-31, 31),
    ]
    const slipStyle = i => ['receipt', 'torn', 'sticky', 'index'][i % 4]
    const color = colors[index]
    const heading = note(`${entry.name}\n${entry.code}`, ...position(65 + index % 3 * 65, -22, 390), 390, 131, color,
      { fontSize: 26, paperStyle: 'torn', rotation: pile.tilt })
    const imageWidth = 265 + index % 3 * 18
    const primary = photo(entry, index, 0, ...position(0, 124, imageWidth), imageWidth)
    const secondary = photo(entry, index, 1, ...position(594, 171 - index % 3 * 30, 236), 236)
    const focus = note(`${leads[index][0]}\n\n${leads[index][7]}`, ...position(340, 104 + index % 2 * 64, 238), 238, 210, '#e9c779',
      { fontSize: 24, rotation: -pile.tilt * 1.45, paperStyle: 'sticky' })
    const recordSlots = [[21, 373, 292], [315, 319, 280], [577, 389, 266]]
    const records = entry.notes.map((text, i) => {
      const [x, y, w] = recordSlots[i]
      return note(text, ...position(x, y + ((index + i) % 3 - 1) * 28, w), w, 175, i ? paper : color, {
        fontSize: 20, rotation: random(-9, 9), paperStyle: i === 1 ? 'index' : 'paper',
      })
    })
    const slipSlots = [[185, 552, 212], [395, 531, 198], [664, 562, 185],
      [17, 630, 215], [286, 652, 229], [567, 646, 227]]
    const slips = leads[index].slice(1, 7).map((text, i) => {
      const [x, y, w] = slipSlots[i]
      return note(text, ...position(x, y, w), w, 93, i % 3 === 1 ? '#e9ca83' : color,
        { fontSize: 17, paperStyle: slipStyle(i + index), rotation: random(-15, 15) })
    })
    const junction = note('', ...position(272, 290, 54), 54, 55, thread.fact, { type: 'pin', paperStyle: undefined })
    connect(heading, focus, thread.fact, '', true)
    connect(primary, records[0])
    connect(secondary, records[2], thread.doubt)
    connect(focus, records[0])
    connect(focus, records[1], thread.motive)
    connect(focus, records[2], thread.doubt)
    connect(primary, junction, thread.doubt)
    connect(junction, secondary, thread.fact)
    connect(junction, slips[0], thread.motive)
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
    const [x, y, w, rotation] = timelinePlacements[index]
    const item = note(`${String(index + 1).padStart(2, '0')}  ${event}\n\n${theme.timelineNotes[index]}`,
      x, y, w, 152, index === 5 ? '#d6b6a0' : paper,
      { fontSize: 19, paperStyle: index % 2 ? 'receipt' : 'torn', rotation })
    connect(clusters[[0, 3, 0, 2, 5, 6, 7][index]].slips[index % 6], item, thread.doubt)
    return item
  })
  timeline.slice(1).forEach((item, i) => connect(timeline[i], item, thread.fact, '', true))
  const lateNotes = [
    [663, 788, 200], [1120, 911, 195], [2200, 940, 200], [2595, 790, 215],
    [2770, 917, 205], [3510, 1005, 200], [605, 1710, 205], [1235, 1740, 225],
    [1745, 1684, 210], [2260, 1780, 210], [2725, 1740, 215], [3475, 1940, 230],
    [825, 2018, 235], [1810, 2020, 240], [2915, 2015, 200],
  ]
  theme.scribbles.forEach((text, i) => {
    const [x, y, w] = lateNotes[i]
    const scrap = note(text, x, y, w, 100, ['#d9a77d', '#ebcb7e', '#cfbfbe', '#e1d1a4'][i % 4],
      { fontSize: 18, paperStyle: i % 3 ? 'sticky' : 'torn', rotation: random(-17, 17) })
    const cluster = clusters[[3, 6, 3, 2, 6, 5, 4, 7, 3, 0, 2, 7, 1, 5, 7][i]]
    connect(cluster.slips[i % 6], scrap, i % 2 ? thread.fact : thread.doubt)
  })

  const presentationStops = [
    { title: 'Whole Thrombey estate board', x: width / 2, y: height / 2, zoom: .34 },
    ...theme.clusters.map((entry, index) => ({
      title: entry.name, x: piles[index].x + 435, y: piles[index].y + 390, zoom: .75,
    })),
    { title: 'Reconstructed timeline', x: width / 2, y: 1930, zoom: .42 },
  ].map(stop => ({ ...stop, id: id().replaceAll('-', '') }))
  return {
    name: 'Knives Out — Thrombey Estate Photo Board',
    state: { nodes, strings, boardWidth: width, boardHeight: height, presentationStops,
      backgroundColor: '#765137', surroundColor: '#221810', frameColor: '#573626', frameWidth: 64 },
  }
}
