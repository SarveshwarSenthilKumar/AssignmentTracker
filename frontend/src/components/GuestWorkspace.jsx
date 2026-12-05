import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Briefcase, CalendarDays, ChevronLeft, ChevronRight, Download, FileText, GraduationCap, Layers, ListChecks, Moon, Smartphone, Sun, X } from 'lucide-react'
import LoadingStatus from './LoadingStatus'
import { calendarDay, dayLabel, monthDays, shiftMonth } from '../lib/calendar'
import { blobBase64, downloadBlob } from '../lib/documentFormats'
import { deleteGuestFile, listGuestFiles, readGuestFile, readGuestWorkspace, saveGuestFile, saveGuestWorkspace } from '../lib/guestWorkspace'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import './DocumentLibrary.css'
import './GuestWorkspace.css'

const NoteStudio = lazy(() => import('./NoteStudio'))
const GuestPdfEditor = lazy(() => import('./GuestPdfEditor'))
const LandingDetectiveWall = lazy(() => import('./LandingDetectiveWall'))
const FileConverter = lazy(() => import('./FileConverter'))
const StudyPhone = lazy(() => import('./StudyPhone'))

const views = [
  ['tasks', 'Tasks', ListChecks], ['calendar', 'Calendar', CalendarDays], ['documents', 'Documents', FileText],
  ['notes', 'Notes', FileText], ['study', 'Study', GraduationCap], ['career', 'Job tracker', Briefcase],
]

const makeId = () => crypto.randomUUID()
const titleFrom = form => String(new FormData(form).get('title') || '').trim()
const summarize = ({ id, name }) => ({ id, name })

function GuestTasks({ tasks, add, patch, remove }) {
  const [editing, setEditing] = useState(null)
  return <>
    <h1>Tasks</h1>
    <p>Give each assignment a deadline and a day to work on it.</p>
    <form className="guest-entry" onSubmit={event => {
      event.preventDefault()
      const form = event.currentTarget
      const values = new FormData(form)
      const title = titleFrom(form)
      if (!title) return
      add({ title, dueDate:values.get('due') || '', scheduledDate:values.get('scheduled') || '', status:'todo' })
      form.reset()
    }}>
      <label>Task<input name="title" maxLength={160} required /></label>
      <label>Due date<input name="due" type="date" /></label>
      <label>Work date<input name="scheduled" type="date" /></label>
      <button type="submit">Add task</button>
    </form>
    {tasks.length ? <ul className="guest-list">{tasks.map(task => <li key={task.id}>
      <div className="guest-list-copy"><strong>{task.title}</strong>
        <span>{[task.dueDate && 'Due ' + dayLabel(task.dueDate), task.scheduledDate && 'Work on ' + dayLabel(task.scheduledDate)].filter(Boolean).join(' · ')}</span>
      </div>
      <select aria-label={'Status for ' + task.title} value={task.status} onChange={event => patch(task.id, { status:event.target.value })}>
        <option value="todo">To do</option><option value="in-progress">In progress</option><option value="completed">Done</option>
      </select>
      <button type="button" aria-expanded={editing === task.id} aria-label={'Edit ' + task.title}
        onClick={() => setEditing(previous => previous === task.id ? null : task.id)}>Edit</button>
      <button type="button" aria-label={'Remove ' + task.title} onClick={() => remove(task.id)}><X size={17} aria-hidden="true" /></button>
      {editing === task.id && <form className="guest-entry guest-edit-task" onSubmit={event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const title = titleFrom(event.currentTarget)
        if (!title) return
        patch(task.id, { title, dueDate:fields.get('due') || '', scheduledDate:fields.get('scheduled') || '' })
        setEditing(null)
      }}>
        <label>Task<input name="title" defaultValue={task.title} maxLength={160} required /></label>
        <label>Due date<input name="due" type="date" defaultValue={task.dueDate} /></label>
        <label>Work date<input name="scheduled" type="date" defaultValue={task.scheduledDate} /></label>
        <button type="submit">Save changes</button>
      </form>}
    </li>)}</ul> : <p>No tasks yet.</p>}
  </>
}

function GuestCalendar({ tasks, events, add, remove }) {
  const [day, setDay] = useState(() => calendarDay(new Date()))
  const [month, setMonth] = useState(day)
  const days = monthDays(month)
  const matchingEvents = events.filter(event => event.day === day)
  const matchingTasks = tasks.filter(task => task.dueDate === day || task.scheduledDate === day)

  return <>
    <h1>Calendar</h1><p>See deadlines, work dates, and your own events together.</p>
    <div className="guest-month-header">
      <button type="button" aria-label="Previous month" onClick={() => setMonth(previous => shiftMonth(previous,-1))}><ChevronLeft size={19} aria-hidden="true" /></button>
      <strong>{dayLabel(month, { month:'long', year:'numeric' })}</strong>
      <button type="button" aria-label="Next month" onClick={() => setMonth(previous => shiftMonth(previous,1))}><ChevronRight size={19} aria-hidden="true" /></button>
    </div>
    <div className="guest-calendar" role="group" aria-label="Choose a calendar day">
      {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(label => <span key={label} className="guest-weekday" aria-hidden="true">{label}</span>)}
      {days.map(date => {
        const count = events.filter(event => event.day === date).length + tasks.filter(task => task.dueDate === date || task.scheduledDate === date).length
        return <button key={date} type="button" aria-pressed={day === date} data-adjacent={date.slice(0,7) !== month.slice(0,7)}
          aria-label={dayLabel(date) + (count ? ', ' + count + ' entries' : '')} onClick={() => { setDay(date); setMonth(date) }}>
          {Number(date.slice(-2))}{count > 0 && <small aria-hidden="true">{count}</small>}
        </button>
      })}
    </div>
    <h2>{dayLabel(day, { weekday:'long', month:'short', day:'numeric' })}</h2>
    <form className="guest-entry" onSubmit={event => {
      event.preventDefault()
      const title = titleFrom(event.currentTarget)
      if (!title) return
      add({ title, day })
      event.currentTarget.reset()
    }}><label>Event title<input name="title" maxLength={160} required /></label><button type="submit">Add event</button></form>
    <ul className="guest-list">
      {matchingTasks.map(task => <li key={task.id}><div className="guest-list-copy"><strong>{task.title}</strong>
        <span>{[task.dueDate === day && 'Due', task.scheduledDate === day && 'Work session'].filter(Boolean).join(' · ')}</span></div></li>)}
      {matchingEvents.map(event => <li key={event.id}><strong>{event.title}</strong><button type="button" aria-label={'Remove ' + event.title} onClick={() => remove(event.id)}><X size={17} aria-hidden="true" /></button></li>)}
    </ul>
    {!matchingTasks.length && !matchingEvents.length && <p>No items on this day.</p>}
  </>
}

function GuestList({ kind, items, add, patch, remove }) {
  const study = kind === 'study'
  return <>
    <h1>{study ? 'Study checklist' : 'Job tracker'}</h1>
    <p>{study ? 'Cross off topics as you study. Open Study Phone for flashcards and a focus timer.' : 'Keep track of applications and where each one stands.'}</p>
    <form className="guest-entry" onSubmit={event => {
      event.preventDefault()
      const title = titleFrom(event.currentTarget)
      if (!title) return
      add(study ? { title, studied:false } : { title, stage:'Saved' })
      event.currentTarget.reset()
    }}><label>{study ? 'Topic' : 'Role or employer'}<input name="title" maxLength={160} required /></label><button type="submit">{study ? 'Add topic' : 'Save posting'}</button></form>
    <ul className="guest-list">{items.map(item => <li key={item.id}>
      {study ? <label className="guest-check"><input type="checkbox" checked={item.studied} onChange={event => patch(item.id,{ studied:event.target.checked })} /><span>{item.title}</span></label> :
        <><strong>{item.title}</strong><select aria-label={'Stage for ' + item.title} value={item.stage} onChange={event => patch(item.id,{ stage:event.target.value })}><option>Saved</option><option>Applied</option><option>Interview</option><option>Closed</option></select></>}
      <button type="button" aria-label={'Remove ' + item.title} onClick={() => remove(item.id)}><X size={17} aria-hidden="true" /></button>
    </li>)}</ul>
    {!items.length && <p>{study ? 'No topics yet.' : 'No postings yet.'}</p>}
  </>
}

export default function GuestWorkspace() {
  useDocumentTabTitle('AssignmentTracker | Guest workspace')
  const [workspace, setWorkspace] = useState(readGuestWorkspace)
  const [view, setView] = useState('tasks')
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [storageError, setStorageError] = useState('')
  const [modal, setModal] = useState(null)
  const [converter, setConverter] = useState(false)
  const [phoneMounted, setPhoneMounted] = useState(false)
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('assignmenttracker:guest-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  const upload = useRef(null)
  const dialog = useRef(null)
  const wallSession = useRef(null)
  const opening = useRef(false)
  const closeModal = () => dialog.current?.close()
  const ThemeIcon = theme === 'dark' ? Sun : Moon

  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = root.getAttribute('data-app-theme')
    root.setAttribute('data-app-theme',theme)
    return () => {
      if (previous === null) root.removeAttribute('data-app-theme')
      else root.setAttribute('data-app-theme',previous)
    }
  }, [theme])

  useLayoutEffect(() => {
    if (modal && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [modal])

  useEffect(() => {
    try { saveGuestWorkspace(workspace); setStorageError('') }
    catch { setStorageError('Browser storage is full or unavailable. Export your guest data before leaving.') }
  }, [workspace])

  useEffect(() => {
    let active = true
    listGuestFiles().then(records => {
      if (active) setFiles(records.filter(record => record.kind === 'pdf').map(summarize))
    }).catch(() => { if (active) setError('Browser file storage is unavailable. You can still open and download PDFs.') })
    return () => { active = false }
  }, [])

  const listActions = key => ({
    add: item => {
      const id = makeId()
      setWorkspace(previous => ({ ...previous, [key]:[...previous[key], { ...item, id }] }))
    },
    patch: (id, fields) => setWorkspace(previous => ({ ...previous, [key]:previous[key].map(item => item.id === id ? { ...item, ...fields } : item) })),
    remove: id => setWorkspace(previous => ({ ...previous, [key]:previous[key].filter(item => item.id !== id) })),
  })

  const rememberPdf = useCallback(file => {
    setFiles(previous => previous.some(item => item.id === file.id) ? previous.map(item => item.id === file.id ? summarize(file) : item) : [...previous,summarize(file)])
  }, [])

  async function openPdf(id) {
    if (opening.current) return
    opening.current = true
    try {
      const file = await readGuestFile(id)
      if (!file) throw new Error('This PDF could not be found on this device.')
      setModal({ kind:'pdf', file })
    } catch (failure) { setError(failure.message) }
    finally { opening.current = false }
  }

  async function openUpload(file) {
    if (!file || opening.current) return
    if (!/\.pdf$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
      setError('Choose a PDF up to 10 MB.')
      return
    }
    opening.current = true
    try {
      const pdfData = await blobBase64(file)
      setError('')
      setModal({ kind:'pdf', file:{ id:makeId(), kind:'pdf', name:file.name, originalName:file.name, pdfData, annotations:[] } })
    } catch { setError('Could not read this PDF.') }
    finally { opening.current = false }
  }

  async function removePdf(file) {
    if (!window.confirm('Remove ' + file.name + ' from this device?')) return
    try {
      await deleteGuestFile(file.id)
      setFiles(previous => previous.filter(item => item.id !== file.id))
    } catch { setError('Could not remove the PDF.') }
  }

  async function openWall() {
    if (opening.current) return
    opening.current = true
    try {
      if (!wallSession.current) {
        const saved = await readGuestFile('guest-wall')
        if (saved) wallSession.current = { current:saved.board }
      }
    } catch { setError('The wall can be used in this visit. Export a backup to keep a copy.') }
    finally {
      opening.current = false
      setModal({ kind:'wall' })
    }
  }

  async function exportWorkspace() {
    try {
      const records = await listGuestFiles().catch(() => [])
      await downloadBlob(new Blob([JSON.stringify({ version:1, ...workspace, files:records })],{ type:'application/json' }), 'assignmenttracker-guest-backup.json')
    } catch { setError('Could not export the guest workspace.') }
  }

  function openPhone() {
    if (!phoneMounted) setPhoneMounted(true)
    else window.dispatchEvent(new Event('study-phone-toggle'))
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { localStorage.setItem('assignmenttracker:guest-theme',next) } catch { /* This visit keeps the theme. */ }
  }

  return <main className="guest-workspace">
    <header className="guest-top">
      <a href="#/landing"><Layers size={21} aria-hidden="true" /><strong>AssignmentTracker</strong></a>
      <div><button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><ThemeIcon size={18} aria-hidden="true" /></button>
        <a href="#/signin">Sign in</a><a className="guest-primary" href="#/signup">Create account <ArrowRight size={15} aria-hidden="true" /></a></div>
    </header>
    <div className="guest-shell">
      <aside className="guest-sidebar">
        <h2>Guest workspace</h2>
        <nav aria-label="Guest workspace sections">{views.map(([id,label,Icon]) => <button type="button" key={id} aria-pressed={view === id} onClick={() => setView(id)}><Icon size={17} aria-hidden="true" />{label}</button>)}</nav>
        <div className="guest-side-tools">
          <button type="button" onClick={openWall}><Layers size={17} aria-hidden="true" />Detective Wall</button>
          <button type="button" onClick={openPhone}><Smartphone size={17} aria-hidden="true" />Study Phone</button>
          <button type="button" onClick={exportWorkspace}><Download size={17} aria-hidden="true" />Export backup</button>
        </div>
      </aside>
      <section className="guest-content">
        <p className="guest-local-note">Guest work stays in this browser. Sign in for Canvas sync, cloud storage, sharing, and AI.</p>
        {(error || storageError) && <div role="alert" className="guest-error">{storageError || error}{error && <button type="button" onClick={() => setError('')}>Dismiss</button>}</div>}
        {view === 'tasks' && <GuestTasks tasks={workspace.tasks} {...listActions('tasks')} />}
        {view === 'calendar' && <GuestCalendar tasks={workspace.tasks} events={workspace.events} {...listActions('events')} />}
        {view === 'study' && <GuestList kind="study" items={workspace.topics} {...listActions('topics')} />}
        {view === 'career' && <GuestList kind="career" items={workspace.jobs} {...listActions('jobs')} />}
        {view === 'notes' && <>
          <h1>Notes</h1><p>Write in Markdown and download a copy whenever you need it.</p>
          <Suspense fallback={<LoadingStatus label="Opening notes…" />}><NoteStudio title="Guest notes" value={workspace.notes}
            onChange={notes => setWorkspace(previous => ({ ...previous, notes }))} maxLength={60000} /></Suspense>
        </>}
        {view === 'documents' && <>
          <h1>Documents</h1><p>Make a blank PDF, edit a file from your device, or convert a file and download the result.</p>
          <div className="guest-tools">
            <button type="button" onClick={() => setModal({ kind:'pdf', file:{ id:makeId(), name:'Blank page.pdf' } })}>New blank PDF</button>
            <button type="button" onClick={() => upload.current?.click()}>Open PDF</button>
            <button type="button" onClick={() => setConverter(previous => !previous)} aria-expanded={converter}>File Converter</button>
            <input type="file" accept=".pdf,application/pdf" ref={upload} hidden onChange={event => { openUpload(event.target.files?.[0]); event.target.value = '' }} />
          </div>
          {converter && <Suspense fallback={<LoadingStatus label="Opening file converter…" />}><FileConverter allowSave={false} onClose={() => setConverter(false)} /></Suspense>}
          <ul className="guest-list">{files.map(file => <li key={file.id}><button type="button" onClick={() => openPdf(file.id)}>{file.name}</button>
            <button type="button" aria-label={'Remove ' + file.name} onClick={() => removePdf(file)}><X size={17} aria-hidden="true" /></button></li>)}</ul>
        </>}
      </section>
    </div>

    {phoneMounted && <Suspense fallback={<LoadingStatus label="Opening Study Phone…" />}><StudyPhone userId="local-guest-workspace" localOnly startOpen tasks={workspace.tasks.map(task => ({ _id:task.id, text:task.title, status:task.status, calendarDate:task.dueDate, calendarAllDay:!!task.dueDate }))} /></Suspense>}
    {modal && <dialog className="landing-pdf-demo-dialog guest-tool-dialog" aria-label={modal.kind === 'pdf' ? 'Guest PDF editor' : 'Guest Detective Wall'} ref={dialog} onClose={() => setModal(null)}>
      <Suspense fallback={<LoadingStatus className="guest-tool-loading" label="Opening tool…" />}>
        {modal.kind === 'pdf' ? <GuestPdfEditor key={modal.file.id} file={modal.file} onClose={closeModal} onSaved={rememberPdf} /> :
          <LandingDetectiveWall theme={theme} onClose={closeModal} session={wallSession} portalHost={dialog}
            onPersist={board => saveGuestFile({ id:'guest-wall', kind:'wall', board })} />}
      </Suspense>
    </dialog>}
  </main>
}
