import { useEffect, useRef } from 'react'
import { CalendarDays, Clock } from 'lucide-react'

const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const bands = Array.from({ length: 5 }, (_, index) => index)

export default function LandingWeekCube({ scenario, planned, onPlan }) {
  const field = useRef(null)
  const cube = useRef(null)

  useEffect(() => {
    const surface = field.current
    if (!surface || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      surface.dataset.weekVisible = String(entry.isIntersecting)
    })
    observer.observe(surface)
    return () => observer.disconnect()
  }, [])

  function aim(event) {
    if (event.pointerType !== 'mouse' || !cube.current) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = Math.max(-.5, Math.min(.5, (event.clientX - bounds.left) / bounds.width - .5))
    const y = Math.max(-.5, Math.min(.5, (event.clientY - bounds.top) / bounds.height - .5))
    cube.current.style.setProperty('--week-tilt-x', y * -12 + 'deg')
    cube.current.style.setProperty('--week-tilt-y', x * 16 + 'deg')
  }

  function resetAim() {
    cube.current?.style.removeProperty('--week-tilt-x')
    cube.current?.style.removeProperty('--week-tilt-y')
  }

  return <section className="week-cube" ref={field} aria-label="Plan your sample assignment" onPointerMove={aim} onPointerLeave={resetAim}>
    <div className="week-cube-camera" aria-hidden="true">
      <div className="week-cube-structure" ref={cube}>
        {bands.map(band => <div className="week-cube-slice" key={band} style={{ '--week-band': band }}>
          {days.map((_, index) => <i key={index} />)}
        </div>)}
      </div>
    </div>
    <div className="week-cube-labels" aria-hidden="true">{days.map((day, index) => <span key={index}>{day}</span>)}</div>
    <div className="week-cube-actions">
      <button key={scenario.id} type="button" className="week-deadline" draggable onDragStart={event => {
        event.dataTransfer.setData('application/x-assignmenttracker-demo', scenario.id)
        event.dataTransfer.effectAllowed = 'copy'
      }} onClick={onPlan} aria-label={'Plan the Friday ' + scenario.assignment}>
        <CalendarDays size={16} aria-hidden="true" /><span><small>Friday · 11:59 PM</small><strong>{scenario.assignment} due</strong></span>
      </button>
      <span className="week-beam" aria-hidden="true" data-planned={planned} />
      <button type="button" className="week-session" data-planned={planned}
        onDragOver={event => {
          if (!event.dataTransfer.types.includes('application/x-assignmenttracker-demo')) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
        }}
        onDrop={event => {
          if (event.dataTransfer.getData('application/x-assignmenttracker-demo') !== scenario.id) return
          event.preventDefault()
          onPlan()
        }}
        onClick={onPlan}>
        <Clock size={16} aria-hidden="true" /><span><small>Wednesday · 11:15 AM</small><strong>{planned ? '45 minutes scheduled' : 'Add a 45-minute block'}</strong></span>
      </button>
    </div>
  </section>
}
