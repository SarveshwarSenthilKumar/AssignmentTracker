import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Download, Lock, Moon, Sun, X } from 'lucide-react'
import LoadingStatus from './LoadingStatus'
import AppNavigation, { defaultNavigationPins, navigationPages } from './AppNavigation'
import HomePage from './HomePage'
import CalendarMonth from './CalendarMonth'
import { defaultWorkspace } from '../lib/workspace'
import './CalendarPage.css'
import { calendarDay, calendarItems, dayLabel, shiftMonth } from '../lib/calendar'
import { blobBase64, downloadBlob } from '../lib/documentFormats'
import { guestExpiry, guestExpiryKey, guestFileSummary, guestLibraryRequest, guestLimits, listGuestFiles, readGuestFile, readGuestWorkspace, saveGuestFile, saveGuestWorkspace, serializeGuestWorkspace, startGuestWorkspace } from '../lib/guestWorkspace'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import './DocumentLibrary.css'
import './GuestWorkspace.css'

const NoteStudio = lazy(() => import('./NoteStudio'))
const GuestPdfEditor = lazy(() => import('./GuestPdfEditor'))
const LandingDetectiveWall = lazy(() => import('./LandingDetectiveWall'))
const WorkflowWorkspace = lazy(() => import('./WorkflowWorkspace'))
const DocumentLibrary = lazy(() => import('./DocumentLibrary'))

const views = {
  home:'Home', workspace:'Workspace', tasks:'Tasks', calendar:'Calendar', documents:'Document library', notes:'Notes',
  study:'Question bank', jobs:'Jobs', 'detective-wall':'Detective wall',
}
const guestHidden = [...navigationPages.map(([route]) => route).filter(route => !Object.hasOwn(views,route)), 'global-search', 'home-quick-actions', 'graph', 'interview-coach', 'interview-practice', 'cold-emails']
const normalizeTask = task => ({ ...task, _id:task.id, text:task.title, calendarDate:task.dueDate, calendarAllDay:!!task.dueDate })
const normalizeEvent = event => ({ ...event, _id:event.id, title:event.title, kind:'appointment', allDay:true, startDate:event.day, endDate:event.day })
const EMPTY_FOLDERS = []
const guestPins = [...defaultNavigationPins, 'detective-wall']
const accountFeatures = {
  home: ['Pick up on another device', 'An account keeps your signed-in workspace available across devices and lets you bring in Canvas deadlines.'],
  workspace: ['Take your setup with you', 'Save workspace profiles to your account so your layouts and scratchpads are ready on your other devices.'],
  tasks: ['Bring your classes and teammates into the plan', 'Import Canvas assignments and share a task folder so everyone can see what’s due.'],
  calendar: ['Put coursework and campus plans on one calendar', 'Connect Canvas, subscribe to supported university feeds, and share events with the people joining you.'],
  documents: ['Keep files ready wherever you work', 'Save documents to your account, share them with classmates, and follow comments and file activity.'],
  notes: ['Keep your notes close on any device', 'Save notes to your account so you can open them alongside your course files after signing in.'],
  study: ['Build a question bank you can come back to', 'Save questions with answers and sources, then revisit material in the review queue.'],
  jobs: ['Keep the posting and the application together', 'Store resumes and cover letters alongside saved jobs, and open the interview practice tools.'],
  'detective-wall': ['Turn a pin into your next task', 'Save walls to your account and turn evidence or ideas into linked tasks you can follow up on.'],
}

const makeId = () => crypto.randomUUID()
const titleFrom = form => String(new FormData(form).get('title') || '').trim()
const summarize = guestFileSummary

function GuestTasks({ tasks, add, patch, remove, focusedTaskId }) {
  const [editing, setEditing] = useState(focusedTaskId)
  return <>
    <p>Plan your work and track progress.</p>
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
    <div className="task-board grid grid-cols-1 md:grid-cols-3 gap-4">
      {[['todo','To do','bg-primary-500'],['in-progress','In progress','bg-yellow-500'],['completed','Completed','bg-green-500']].map(([status,label,color]) => {
        const column = tasks.filter(task => task.status === status)
        function dropTask(event) {
          const id = event.dataTransfer.getData('application/x-assignmenttracker-guest-task')
          if (!tasks.some(task => task.id === id && task.status !== status)) return
          event.preventDefault()
          patch(id,{ status })
        }
        return <section key={status} data-task-status={status} className="min-h-[150px] rounded-2xl p-3"
          onDragOver={event => { if (event.dataTransfer.types.includes('application/x-assignmenttracker-guest-task')) event.preventDefault() }} onDrop={dropTask}>
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold"><span className={`h-2 w-2 rounded-full ${color}`} />{label} ({column.length})</h2>
          <ul className="guest-list">{column.map(task => <li key={task.id} draggable={editing !== task.id}
            onDragStart={event => { event.dataTransfer.setData('application/x-assignmenttracker-guest-task',task.id); event.dataTransfer.effectAllowed = 'move' }}>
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
    </li>)}</ul></section>
      })}
    </div>
  </>
}

function GuestCalendar({ tasks, events, add, patch, remove }) {
  const [day, setDay] = useState(() => calendarDay(new Date()))
  const [month, setMonth] = useState(day)
  const [editing, setEditing] = useState(null)
  const filtered = calendarItems(tasks.map(normalizeTask), events.map(normalizeEvent))
  function planDay(date) { setDay(date); setMonth(date); setEditing(null) }
  const itemButton = (item, compact, date) => <button key={item.id} type="button" className={`calendar-item source-${item.source}`} onClick={() => planDay(date)}>
    <i /><span><strong>{item.kind === 'deadline' ? 'Due: ' : item.source === 'planned' ? 'Do on: ' : ''}{item.title}</strong></span>
  </button>
  const matchingEvents = events.filter(event => event.day === day)
  const matchingTasks = tasks.filter(task => task.dueDate === day || task.scheduledDate === day)

  return <section className="calendar-page" aria-label="Guest calendar">
    <div className="calendar-toolbar"><div>
      <button type="button" aria-label="Previous month" onClick={() => setMonth(previous => shiftMonth(previous,-1))}><ChevronLeft size={19} aria-hidden="true" /></button>
      <button type="button" onClick={() => planDay(calendarDay(new Date()))}>Today</button>
      <button type="button" aria-label="Next month" onClick={() => setMonth(previous => shiftMonth(previous,1))}><ChevronRight size={19} aria-hidden="true" /></button>
      <h3>{dayLabel(month, { month:'long', year:'numeric' })}</h3>
    </div></div>
    <div className="calendar-layout"><div className="calendar-main"><CalendarMonth anchor={month} selectedDay={day}
      today={calendarDay(new Date())} filtered={filtered} itemButton={itemButton} planDay={planDay} /></div>
    <aside className="calendar-inspector">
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
      {matchingEvents.map(event => <li key={event.id}>
        <strong>{event.title}</strong>
        <button type="button" aria-expanded={editing === event.id} aria-label={'Edit ' + event.title}
          onClick={() => setEditing(previous => previous === event.id ? null : event.id)}>Edit</button>
        <button type="button" aria-label={'Remove ' + event.title} onClick={() => remove(event.id)}><X size={17} aria-hidden="true" /></button>
        {editing === event.id && <form className="guest-entry guest-edit-task" onSubmit={submit => {
          submit.preventDefault()
          const form = submit.currentTarget
          const title = titleFrom(form)
          if (!title) return
          const date = new FormData(form).get('day')
          patch(event.id, { title, day:date })
          planDay(date)
        }}>
          <label>Event title<input name="title" maxLength={160} defaultValue={event.title} required /></label>
          <label>Date<input type="date" name="day" defaultValue={event.day} required /></label>
          <button type="submit">Save changes</button>
        </form>}
      </li>)}
    </ul>
    {!matchingTasks.length && !matchingEvents.length && <p>No items on this day.</p>}
    </aside></div>
  </section>
}

function GuestList({ kind, items, add, patch, remove }) {
  const study = kind === 'study'
  return <>
    {study && <h2>Study checklist</h2>}
    <p>{study ? 'Cross off topics as you study. Sign in to use Study Phone flashcards and the focus timer.' : 'Keep track of applications and where each one stands.'}</p>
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

function GuestAccountPrompt({ page }) {
  const [title, description] = accountFeatures[page]
  return <aside className="guest-account-prompt" aria-labelledby="guest-account-prompt-title">
    <span className="guest-account-prompt-icon"><Lock size={17} aria-hidden="true" /></span>
    <div className="guest-account-prompt-copy">
      <h2 id="guest-account-prompt-title">{title}</h2>
      <p>{description}</p>
    </div>
    <div className="guest-account-prompt-actions">
      <a href="#/signin">Sign in</a>
      <a href="#/signup" className="guest-account-prompt-primary">Create an account <ArrowRight size={15} aria-hidden="true" /></a>
    </div>
  </aside>
}

export default function GuestWorkspace({ hash }) {
  const [expiresAt, setExpiresAt] = useState(startGuestWorkspace)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    function refresh() {
      const savedExpiry = guestExpiry()
      if (Date.now() >= expiresAt || (savedExpiry && savedExpiry !== expiresAt)) {
        setExpired(true)
        setExpiresAt(startGuestWorkspace())
      }
    }
    function sync(event) {
      if (event.key === guestExpiryKey) refresh()
    }
    const timer = window.setTimeout(refresh, Math.max(0, expiresAt - Date.now()))
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', sync)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', sync)
    }
  }, [expiresAt])

  return <GuestWorkspaceContent key={expiresAt} hash={hash} expiresAt={expiresAt} expired={expired} />
}

function GuestWorkspaceContent({ hash, expiresAt, expired }) {
  useDocumentTabTitle('AssignmentTracker | Guest workspace')
  const [workspace, setWorkspace] = useState(() => {
    const saved = readGuestWorkspace()
    return { ...saved, layout:saved.layout || defaultWorkspace() }
  })
  const currentWorkspace = useRef(workspace)
  function changeWorkspace(updater) {
    try {
      const next = updater(currentWorkspace.current)
      if (next === currentWorkspace.current) return
      serializeGuestWorkspace(next)
      currentWorkspace.current = next
      setWorkspace(next)
      setError('')
    } catch (failure) { setError(failure.message) }
  }
  function changeLocalLayout(updater) {
    changeWorkspace(value => {
      const layout = updater(value.layout)
      return layout && layout !== value.layout ? { ...value, layout } : value
    })
  }
  const requested = hash?.split('/')[2]
  const view = Object.hasOwn(views,requested) ? requested : 'home'
  const navigate = page => { window.location.hash = '/guest/' + page }
  const [focusedTaskId, setFocusedTaskId] = useState(null)
  const [selectedFolder, setSelectedFolder] = useState('all')
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [storageError, setStorageError] = useState('')
  const [modal, setModal] = useState(null)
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
    try { saveGuestWorkspace(workspace, expiresAt); setStorageError('') }
    catch (failure) { setStorageError(failure.message + ' Export your guest data before leaving.') }
  }, [workspace, expiresAt])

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
      changeWorkspace(previous => ({ ...previous, [key]:[...previous[key], { ...item, id }] }))
    },
    patch: (id, fields) => changeWorkspace(previous => ({ ...previous, [key]:previous[key].map(item => item.id === id ? { ...item, ...fields } : item) })),
    remove: id => changeWorkspace(previous => ({ ...previous, [key]:previous[key].filter(item => item.id !== id) })),
  })

  const rememberPdf = useCallback(file => {
    setFiles(previous => previous.some(item => item._id === file.id) ? previous.map(item => item._id === file.id ? summarize(file) : item) : [...previous,summarize(file)])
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
    if (!/\.pdf$/i.test(file.name) || file.size > guestLimits.pdfBytes) {
      setError('Choose a PDF up to 10 MB.')
      return
    }
    opening.current = true
    try {
      const pdfData = await blobBase64(file)
      const createdAt = new Date().toISOString()
      setError('')
      setModal({ kind:'pdf', file:{ id:makeId(), kind:'pdf', name:file.name, originalName:file.name, pdfData, annotations:[], createdAt, updatedAt:createdAt } })
    } catch { setError('Could not read this PDF.') }
    finally { opening.current = false }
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

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      if (expiresAt > Date.now() && guestExpiry() === expiresAt) localStorage.setItem('assignmenttracker:guest-theme',next)
    } catch { /* This visit keeps the theme. */ }
  }

  function openTask(task) {
    setFocusedTaskId(task._id)
    navigate('tasks')
  }

  function blankPdf() {
    const createdAt = new Date().toISOString()
    setModal({ kind:'pdf', file:{ id:makeId(), name:'Blank page.pdf', createdAt, updatedAt:createdAt } })
  }

  const guestLibrary = {
    request:guestLibraryRequest, notes:() => navigate('notes'), blank:blankPdf, read:readGuestFile,
    download:async file => {
      const saved = await readGuestFile(file._id)
      if (!saved) throw new Error('This file is no longer available.')
      await downloadBlob(new Blob([Uint8Array.from(atob(saved.pdfData), char => char.charCodeAt(0))], { type:'application/pdf' }), saved.originalName || saved.name)
    },
  }
  const tasks = workspace.tasks.map(normalizeTask)
  const events = workspace.events.map(normalizeEvent)
  const actions = <div className="guest-platform-actions">
    <a href="#/signin"><Lock size={15} aria-hidden="true" />Sign in for Study Phone</a>
    <button type="button" onClick={exportWorkspace}><Download size={17} aria-hidden="true" />Export guest data</button>
    <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}><ThemeIcon size={18} aria-hidden="true" /></button>
  </div>

  return <div className="platform-viewport min-h-screen py-8 px-4">
    <main className="app-shell w-full max-w-[1440px] mx-auto">
      <AppNavigation page={view === 'notes' ? 'documents' : view} user={{ username:'Guest' }} hiddenFeatures={guestHidden} profilePins={guestPins} guest />
      <div className="guest-platform-status">
        <p>Guest documents and workspace data are automatically deleted after 24 hours.
          {' '}This workspace expires <time dateTime={new Date(expiresAt).toISOString()}>{new Date(expiresAt).toLocaleString([], { dateStyle:'medium', timeStyle:'short' })}</time>. Export anything you want to keep.</p>{actions}
      </div>
      {expired && <p role="status">Your previous guest workspace expired. You’re using a new guest workspace.</p>}
      {(error || storageError) && <div role="alert" className="guest-error">{storageError || error}{error && <button type="button" onClick={() => setError('')}>Dismiss</button>}</div>}
      {view !== 'home' && <div className={'platform-page-title' + (view === 'documents' ? ' documents-page-title' : '')}>
        <div className="platform-page-title-row"><h1>{views[view]}</h1></div>
      </div>}
      <GuestAccountPrompt page={view} />
      {view === 'home' && <HomePage user={{ id:'local-guest-workspace' }} hiddenFeatures={guestHidden} localEntries={events}
        tasks={tasks} documents={files} folders={EMPTY_FOLDERS} onNavigate={navigate} onOpenTask={openTask}
        onOpenDocument={openPdf} onOpenCalendar={() => navigate('calendar')} onNewTask={() => { setFocusedTaskId(null); navigate('tasks') }}
        onUpload={() => { navigate('documents'); upload.current?.click() }}
        onRefresh={async () => setFiles(await guestLibraryRequest('/api/pdfs?includeTrash=1', 'GET'))} />}
      {view === 'workspace' && <Suspense fallback={<LoadingStatus label="Opening workspace…" />}>
        <WorkflowWorkspace open hiddenFeatures={guestHidden} localEntries={events} tasks={tasks} folders={EMPTY_FOLDERS}
          documents={files} documentFolders={EMPTY_FOLDERS}
          store={{ ready:true, status:storageError ? 'error' : 'saved', active:{ id:'guest' }, layout:workspace.layout,
            change:changeLocalLayout }}
          onCreateLocalTask={title => listActions('tasks').add({ title, status:'todo' })}
          onStatusChange={(id,status) => listActions('tasks').patch(id,{ status })}
          onNavigate={navigate} onOpenTask={openTask} onOpenCalendarEntry={() => navigate('calendar')}
          onOpenDocument={openPdf} onUpload={() => upload.current?.click()} keyboardEnabled={!modal} />
      </Suspense>}
      {view === 'tasks' && <GuestTasks key={focusedTaskId || 'tasks'} focusedTaskId={focusedTaskId} tasks={workspace.tasks} {...listActions('tasks')} />}
      {view === 'calendar' && <GuestCalendar tasks={workspace.tasks} events={workspace.events} {...listActions('events')} />}
      {view === 'study' && <GuestList kind="study" items={workspace.topics} {...listActions('topics')} />}
      {view === 'jobs' && <GuestList kind="career" items={workspace.jobs} {...listActions('jobs')} />}
      {view === 'notes' && <Suspense fallback={<LoadingStatus label="Opening notes…" />}><NoteStudio title="Guest notes" value={workspace.notes} rememberPreferences={false}
        onChange={notes => changeWorkspace(previous => ({ ...previous, notes }))} maxLength={guestLimits.notes} /></Suspense>}
      {view === 'documents' && <Suspense fallback={<LoadingStatus label="Opening document library…" />}>
        <p>Guest limit: up to {guestLimits.documents} PDFs including Trash, {guestLimits.pages} pages and 10 MB per PDF.</p>
        <DocumentLibrary guest={guestLibrary} documents={files} folders={EMPTY_FOLDERS} onDocumentsChange={setFiles}
          onFoldersChange={() => {}} selectedFolder={selectedFolder} onSelectFolder={setSelectedFolder}
          onUpload={() => upload.current?.click()} onOpen={openPdf} keyboardEnabled={!modal} />
      </Suspense>}
      {view === 'detective-wall' && <section className="detective-lobby"><div className="detective-intro"><div>
        <h2>Follow the threads</h2><p>Add notes and photos, connect the pins, or export a backup. Your wall is saved in this browser.</p>
        <button type="button" onClick={openWall}>Open wall</button>
      </div></div></section>}
      <input type="file" accept=".pdf,application/pdf" ref={upload} hidden onChange={event => { openUpload(event.target.files?.[0]); event.target.value = '' }} />
      <footer className="platform-legal-footer"><a href="#/landing">Landing page</a><a href="#/brochure">Feature brochure</a></footer>
    </main>

    {modal && <dialog className="landing-pdf-demo-dialog guest-tool-dialog" aria-label={modal.kind === 'pdf' ? 'Guest PDF editor' : 'Guest Detective Wall'} ref={dialog} onClose={() => setModal(null)}>
      <Suspense fallback={<LoadingStatus className="guest-tool-loading" label="Opening tool…" />}>
        {modal.kind === 'pdf' ? <GuestPdfEditor key={modal.file.id} file={modal.file} expiresAt={expiresAt} onClose={closeModal} onSaved={rememberPdf} /> :
          <LandingDetectiveWall theme={theme} onClose={closeModal} session={wallSession} portalHost={dialog}
            onPersist={board => saveGuestFile({ id:'guest-wall', kind:'wall', board }, expiresAt)} />}
      </Suspense>
    </dialog>}
  </div>
}
