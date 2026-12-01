import { useState, useSyncExternalStore } from 'react'
import { CalendarDays, Check, Circle, LayoutGrid, ListTodo } from 'lucide-react'
import { appearanceAttributes, wallpaperStyle } from '../lib/appearance'

const tasks = ['Organize lecture notes', 'Outline the research paper', 'Submit the lab worksheet']
const events = [['9:00 AM', 'Research methods', 'Lecture'], ['1:30 PM', 'Study group', 'Library'], ['4:00 PM', 'Lab worksheet due', 'Deadline']]
const darkModeQuery = '(prefers-color-scheme: dark)'
const prefersDark = () => window.matchMedia(darkModeQuery).matches
function subscribeToColorScheme(listener) {
  const media = window.matchMedia(darkModeQuery)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

export default function AppearancePreview({ draft, saved, changed, mode, savedMode, compare, setCompare }) {
  const [view, setView] = useState('tasks')
  const [done, setDone] = useState([tasks[2]])
  const showingSaved = changed && compare
  const appearance = showingSaved ? saved : draft
  const deviceIsDark = useSyncExternalStore(subscribeToColorScheme, prefersDark)
  const preference = showingSaved ? savedMode : mode
  const theme = preference === 'system' ? (deviceIsDark ? 'dark' : 'light') : preference
  const accent = appearance.accent === 'default' ? {
    '--accent': 'var(--app-default-accent)',
    '--accent-solid': 'var(--app-default-accent-solid)',
  } : { '--app-custom-accent': appearance.accent }

  function toggleTask(task) {
    setDone(previous => previous.includes(task) ? previous.filter(item => item !== task) : [...previous, task])
  }

  return <section className="appearance-preview-panel" aria-label="Live appearance preview">
    <div className="appearance-preview-toolbar">
      <div><h4>Live preview</h4><span>Sample workspace</span></div>
      {changed && <div className="appearance-preview-switch" role="group" aria-label="Compare appearance">
        <button type="button" aria-pressed={!showingSaved} onClick={() => setCompare(false)}>Draft</button>
        <button type="button" aria-pressed={showingSaved} onClick={() => setCompare(true)}>Saved</button>
      </div>}
    </div>
    <div className="appearance-preview" data-preview-theme={theme} {...appearanceAttributes(appearance)}
      style={{ ...accent, '--app-wallpaper-image': wallpaperStyle(appearance) }}>
      <div className="appearance-preview-nav">
        <div className="appearance-preview-brand"><LayoutGrid size={17} aria-hidden="true"/> Workspace</div>
        <div className="appearance-preview-switch" role="group" aria-label="Preview workspace view">
          <button type="button" aria-pressed={view === 'tasks'} onClick={() => setView('tasks')}><ListTodo size={15} aria-hidden="true"/>Tasks</button>
          <button type="button" aria-pressed={view === 'calendar'} onClick={() => setView('calendar')}><CalendarDays size={15} aria-hidden="true"/>Calendar</button>
        </div>
      </div>
      <div className="appearance-preview-content">
        <div className="appearance-preview-heading">
          <h5>{view === 'tasks' ? 'Today’s workspace' : 'Today’s schedule'}</h5>
          <p>{view === 'tasks' ? 'Keep track of your coursework.' : 'Your classes, plans, and deadlines.'}</p>
        </div>
        {view === 'tasks' ? <div className="appearance-preview-card">
          <div className="appearance-preview-card-heading"><strong>Today’s tasks</strong><span>{done.length} of {tasks.length} done</span></div>
          <div className="appearance-preview-progress" role="progressbar" aria-label="Sample tasks completed"
            aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={done.length}>
            <span style={{ width: done.length / tasks.length * 100 + '%' }}/>
          </div>
          <ul className="appearance-preview-list">{tasks.map(task => {
            const complete = done.includes(task)
            const Icon = complete ? Check : Circle
            return <li key={task}><button type="button" aria-pressed={complete} onClick={() => toggleTask(task)}>
              <Icon size={16} aria-hidden="true"/><span>{task}</span>
            </button></li>
          })}</ul>
        </div> : <div className="appearance-preview-card">
          <div className="appearance-preview-card-heading"><strong>Upcoming events</strong><span>{events.length} events</span></div>
          <ul className="appearance-preview-list">{events.map(([time, title, type]) => <li key={time} className="appearance-preview-event">
            <span>{time}</span><strong>{title}</strong><span>{type}</span>
          </li>)}</ul>
        </div>}
      </div>
    </div>
  </section>
}
