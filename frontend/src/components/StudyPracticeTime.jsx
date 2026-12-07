import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { activeTimeZone } from '../lib/timeZone'

export default function StudyPracticeTime({ showTimer, showClock, minutes, onMinutesChange }) {
  const [deadline, setDeadline] = useState(null)
  const [pausedMs, setPausedMs] = useState(null)
  const [now, setNow] = useState(Date.now)
  const validMinutes = Number.isInteger(Number(minutes)) && Number(minutes) >= 1 && Number(minutes) <= 180
  const duration = validMinutes ? Number(minutes) * 60000 : 0
  const remaining = deadline === null ? pausedMs ?? duration : Math.max(0, deadline - now)
  const seconds = Math.ceil(remaining / 1000)
  const countdown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  const expired = deadline === null && pausedMs === 0

  useEffect(() => {
    if (!showClock && deadline === null) return
    function update() {
      const current = Date.now()
      setNow(current)
      if (deadline !== null && current >= deadline) {
        setDeadline(null)
        setPausedMs(0)
      }
    }
    update()
    const interval = window.setInterval(update, deadline === null ? 1000 : 250)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [deadline, showClock])

  function toggleTimer() {
    const current = Date.now()
    setNow(current)
    if (deadline !== null) {
      setPausedMs(Math.max(0, deadline - current))
      setDeadline(null)
    } else {
      const next = pausedMs || duration
      if (next) setDeadline(current + next)
    }
  }

  if (!showTimer && !showClock) return null
  const time = new Date(now)
  const zone = activeTimeZone()
  const clock = showClock && time.toLocaleTimeString(undefined, { timeZone: zone, hour: 'numeric', minute: '2-digit' })

  return <div className="study-practice-time" aria-label="Practice time tools">
    {showClock && <div className="study-practice-clock">
      <Clock size={18} aria-hidden="true" />
      <time dateTime={time.toISOString()} title={zone} aria-label={`Current time: ${clock}`}>{clock}</time>
    </div>}
    {showTimer && <div className="study-practice-countdown">
      <span className="study-practice-countdown-value" role="timer" aria-label="Time remaining">{countdown}</span>
      <label>Minutes<input type="number" min="1" max="180" step="1" inputMode="numeric" value={minutes}
        disabled={deadline !== null} onChange={event => { onMinutesChange(event.target.value); setPausedMs(null) }} /></label>
      <button type="button" disabled={!validMinutes} onClick={toggleTimer}>
        {deadline !== null ? 'Pause' : pausedMs > 0 ? 'Resume' : expired ? 'Restart timer' : 'Start timer'}
      </button>
      <button type="button" onClick={() => { setDeadline(null); setPausedMs(null) }}>Reset timer</button>
      {expired && <strong role="status">Time’s up!</strong>}
    </div>}
  </div>
}
