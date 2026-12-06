const tableLimit = 20

module.exports = function registerStudyTables(app, authenticateToken, mongoose) {
  const tableSchema = new mongoose.Schema({
    title: String,
    headers: [String],
    rows: [[String]],
    prompt: Number,
    answers: [Number],
    practiceCount: Number,
    shufflePrompts: Boolean,
    shuffleAnswers: Boolean,
    promptsOnRight: Boolean,
    revision: Number,
  })
  const librarySchema = new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId,
    tables: [tableSchema],
  })
  const Library = mongoose.models.StudyTableLibrary || mongoose.model('StudyTableLibrary', librarySchema)
  const path = '/api/study/tables'
  const validId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value)
  const validColumn = (value, width) => Number.isInteger(value) && value >= 0 && value < width

  function readTable(body) {
    const { title, headers, rows, prompt, answers, practiceCount,
      shufflePrompts = true, shuffleAnswers = true, promptsOnRight = false } = body || {}
    if (typeof title !== 'string' || !title.trim() || title.length > 120 ||
        !Array.isArray(headers) || headers.length < 2 || headers.length > 8 ||
        headers.some(value => typeof value !== 'string' || !value.trim()) ||
        !Array.isArray(rows) || rows.length < 1 || rows.length > 48 ||
        rows.some(row => !Array.isArray(row) || row.length !== headers.length ||
          row.some(value => typeof value !== 'string')) ||
        !validColumn(prompt, headers.length) || !Array.isArray(answers) ||
        answers.length > headers.length - 1 || new Set(answers).size !== answers.length ||
        answers.some(column => column === prompt || !validColumn(column, headers.length)) ||
        !Number.isInteger(practiceCount) || practiceCount < 0 || practiceCount > rows.length ||
        [shufflePrompts, shuffleAnswers, promptsOnRight].some(value => typeof value !== 'boolean')) return null
    const size = [headers, ...rows].flat().reduce((total, cell) => total + cell.length, 0)
    if (size > 24000) return null
    return { title: title.trim(), headers, rows, prompt, answers, practiceCount, shufflePrompts, shuffleAnswers, promptsOnRight }
  }

  const route = handler => async (req, res) => {
    res.set('Cache-Control', 'no-store')
    try { await handler(req, res) }
    catch { res.status(500).json({ message: 'Could not access your saved study tables. Try again.' }) }
  }

  app.get(path, authenticateToken, route(async (req, res) => {
    const library = await Library.findById(req.user.userId).lean()
    res.json(library?.tables || [])
  }))

  app.post(path, authenticateToken, route(async (req, res) => {
    const data = readTable(req.body)
    if (!data) return res.status(400).json({ message: 'Enter a table name and include at least one valid row.' })
    const owner = { _id: req.user.userId }
    try {
      await Library.updateOne(owner, { $setOnInsert: { tables: [] } }, { upsert: true })
    } catch (error) {
      if (error.code !== 11000) throw error
    }
    const table = { ...data, _id: new mongoose.Types.ObjectId(), revision: 1 }
    const saved = await Library.updateOne({ ...owner, [`tables.${tableLimit - 1}`]: { $exists: false } }, {
      $push: { tables: { $each: [table], $position: 0 } },
    })
    if (!saved.matchedCount) return res.status(409).json({ message: `You can save up to ${tableLimit} study tables. Delete one to make room.` })
    res.status(201).json(table)
  }))

  app.put(path + '/:id', authenticateToken, route(async (req, res) => {
    const data = readTable(req.body)
    const { revision } = req.body || {}
    if (!validId(req.params.id) || !data || !Number.isSafeInteger(revision) || revision < 1) {
      return res.status(400).json({ message: 'Choose a saved table and include at least one valid row.' })
    }
    const table = { ...data, _id: new mongoose.Types.ObjectId(req.params.id), revision: revision + 1 }
    const saved = await Library.updateOne({
      _id: req.user.userId, tables: { $elemMatch: { _id: table._id, revision } },
    }, { $set: { 'tables.$': table } })
    if (!saved.matchedCount) return res.status(409).json({ message: 'This table has changed or been deleted. Reopen it before saving.' })
    res.json(table)
  }))

  app.delete(path + '/:id', authenticateToken, route(async (req, res) => {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Choose a saved table.' })
    await Library.updateOne({ _id: req.user.userId }, { $pull: { tables: { _id: req.params.id } } })
    res.json({ deleted: true })
  }))

  return Library
}
