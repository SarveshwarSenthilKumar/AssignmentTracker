export function followUpTask(tasks, hash) {
  const [route, query] = hash.split('?')
  const id = new URLSearchParams(query).get('task')
  const matching = tasks.filter(task => (!id || task._id === id) && task.links?.some(link => {
    try {
      const url = new URL(link)
      return url.hash === hash || (!id && url.hash === route)
    } catch { return false }
  }))
  return matching.length === 1 ? matching[0] : null
}

export function tableAttempt(session, score, ratings, misses) {
  return session.mode === 'matching'
    ? { correct: score.correct, total: score.attempts, misses }
    : { correct: Object.values(ratings).filter(Boolean).length, total: session.cards.length, misses }
}
