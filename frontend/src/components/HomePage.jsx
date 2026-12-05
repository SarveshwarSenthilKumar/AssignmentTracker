import LoadingSkeleton from './LoadingSkeleton'
import { taskStageLabel } from '../lib/taskStages'
import { defaultTaskColumns } from '../lib/taskColumnNames'
import { featureVisible } from '../lib/featureVisibility'
import DocumentFileIcon from './DocumentFileIcon'
import SuggestedEvents from './SuggestedEvents'
import {useEffect,useMemo,useState} from 'react'
import {AlertCircle,ArrowUpRight,ArrowRight,Plus,Upload,CalendarDays,CheckCircle2,FileText,Clock,RefreshCw,Briefcase,Sparkles,Layers,FolderOpen,SlidersHorizontal,Search,X} from 'lucide-react'
import {calendarDay,calendarItems,calendarTime,dayLabel,itemsOnDay,shiftDay,CALENDAR_LABELS,taskDueLabel} from '../lib/calendar'
import {activeTimeZone} from '../lib/timeZone'
import {readApiJson} from '../lib/apiResponse'
import useTxstEvents from '../hooks/useTxstEvents'
import './HomePage.css'

const metricTitles = {
  open: 'Open tasks',
  today: 'Due today',
  events: 'Events ahead',
  documents: 'Documents',
  overdue: 'Overdue tasks',
  progress: 'In-progress tasks',
  completed: 'Completed tasks',
  completion: 'Completion rate',
  undated: 'Tasks without a deadline',
  totalTasks: 'Total tasks',
  toDo: 'To-do tasks',
  dueTomorrow: 'Due tomorrow',
  dueThisWeek: 'Due in the next 7 days',
  plannedToday: 'Work planned today',
  plannedThisWeek: 'Work planned in the next 7 days',
  unplanned: 'Unscheduled tasks',
  canvasTasks: 'Open Canvas tasks',
  eventsToday: 'Events today',
  eventsTomorrow: 'Events tomorrow',
  eventsThisMonth: 'Events remaining this month',
  classesToday: 'Classes today',
  allDayToday: 'All-day events today',
  notes: 'Notes and notebooks',
  pdfs: 'PDF files',
  resumes: 'Resumes',
  coverLetters: 'Cover letters',
  unfiled: 'Unfiled documents',
}
const defaultMetrics = ['open', 'today', 'events', 'documents']
const maxMetricCards = 8
const metricGroups = { tasks: 'Tasks', calendar: 'Calendar', documents: 'Documents' }

function readMetrics(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved) && saved.length <= maxMetricCards &&
      new Set(saved).size === saved.length && saved.every(id => Object.hasOwn(metricTitles, id))) return saved
  } catch {
    // Use the default cards if the preference cannot be read.
  }
  return defaultMetrics
}

export default function HomePage({statusLabels=defaultTaskColumns,headerAction,hiddenFeatures,user,token,tasks,documents,folders,loading,libraryLoading=false,onNavigate,onOpenTask,onOpenDocument,onOpenCalendar,onNewTask,onUpload,onRefresh,canvasStatus,localEntries}){
  const available = route => featureVisible(hiddenFeatures, route)
  const calendarEnabled = available('calendar')
  const [nextSearch, setNextSearch] = useState('')
  const metricsKey = `home-stat-cards:${user?.id ?? user?._id ?? 'local'}`
  const [metricSlots, setMetricSlots] = useState(() => readMetrics(metricsKey))
  const [draftMetrics, setDraftMetrics] = useState(null)
  const saveMetrics = slots => {
    setMetricSlots(slots)
    try {
      localStorage.setItem(metricsKey, JSON.stringify(slots))
    } catch {
      // The selected cards are still available for this visit.
    }
  }
  const changeMetric = (index, id) => {
    setDraftMetrics(slots => {
      const previous = slots[index]
      return slots.map((current, slot) => slot === index ? id : current === id ? previous : current)
    })
  }
  const addMetric = () => {
    setDraftMetrics(slots => {
      if (slots.length >= maxMetricCards) return slots
      const next = Object.keys(metricTitles).find(id => !slots.includes(id))
      return next ? [...slots, next] : slots
    })
  }
  const [now,setNow]=useState(()=>new Date()),[entries,setEntries]=useState([]),[remoteCalendarLoading,setCalendarLoading]=useState(true),[calendarError,setCalendarError]=useState(''),[revision,setRevision]=useState(0),[refreshing,setRefreshing]=useState(false),[refreshError,setRefreshError]=useState('')
  const local = Array.isArray(localEntries)
  const calendarLoading = !local && remoteCalendarLoading
  const {campus}=useTxstEvents(token,calendarEnabled&&!local)
  const today=calendarDay(now),zone=activeTimeZone()
  const [selectedDay,setSelectedDay]=useState(today)
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(timer)},[])
  useEffect(()=>{setSelectedDay(today)},[today])
  useEffect(()=>{
    const changed=()=>setRevision(value=>value+1)
    window.addEventListener('calendar-changed',changed);window.addEventListener('workspace-reset',changed);window.addEventListener('focus',changed)
    return()=>{window.removeEventListener('calendar-changed',changed);window.removeEventListener('workspace-reset',changed);window.removeEventListener('focus',changed)}
  },[])
  useEffect(()=>{
    if (!calendarEnabled || local) return
    const controller=new AbortController();setCalendarLoading(true);setCalendarError('')
    fetch('/api/calendar-entries',{headers:{Authorization:`Bearer ${token}`},signal:controller.signal,cache:'no-store'}).then(async response=>{const data=await readApiJson(response);if(!response.ok||!Array.isArray(data))throw new Error(data.message||'Could not load your schedule.');if(!controller.signal.aborted)setEntries(data)}).catch(error=>{if(!controller.signal.aborted)setCalendarError(error.message)}).finally(()=>{if(!controller.signal.aborted)setCalendarLoading(false)})
    return()=>controller.abort()
  },[token,revision,calendarEnabled,local])
  const activeDocuments=useMemo(()=>documents.filter(file=>!file.deletedAt),[documents])
  const taskRecords=useMemo(()=>tasks.filter(task=>task.canvasType!=='calendar_event'),[tasks])
  const activeTasks=useMemo(()=>taskRecords.filter(task=>task.status!=='completed'),[taskRecords])
  const focusTasks=useMemo(()=>[...activeTasks].sort((a,b)=>(Date.parse(a.dueDate)||Infinity)-(Date.parse(b.dueDate)||Infinity)||Number(b.status==='in_progress')-Number(a.status==='in_progress')||String(b.createdAt||'').localeCompare(String(a.createdAt||''))).slice(0,5),[activeTasks])
  const recent=useMemo(()=>[...activeDocuments].sort((a,b)=>Date.parse(b.updatedAt||b.createdAt)-Date.parse(a.updatedAt||a.createdAt)).slice(0,4),[activeDocuments])
  const events=useMemo(()=>calendarItems(tasks,local?localEntries:entries,campus.events||[]).filter(item=>!item.done&&!(campus.hiddenCalendarIds||[]).includes(item.id)&&!(campus.hideTxstEvents&&item.source==='txst')),[tasks,entries,campus,local,localEntries])
  const agenda=itemsOnDay(events,selectedDay),week=Array.from({length:7},(_,index)=>shiftDay(today,index))
  const overdue=activeTasks.filter(task=>task.dueDate&&(task.calendarAllDay?(task.calendarAllDay&&task.calendarDate?task.calendarDate:calendarDay(task.dueDate))<today:Date.parse(task.dueDate)<now.getTime())).length
  const tomorrow = shiftDay(today, 1)
  const weekEnd = shiftDay(today, 6)
  const dueDays = activeTasks.map(task => task.calendarAllDay && task.calendarDate ? task.calendarDate : calendarDay(task.dueDate))
  const dueToday = dueDays.filter(day => day === today).length
  const calendarEvents = events.filter(item => item.kind !== 'deadline' && item.kind !== 'work')
  const countEvents = (start, end = start) => calendarEvents.filter(item => item.startDate <= end && item.endDate >= start).length
  const eventsToday = calendarEvents.filter(item => item.startDate <= today && item.endDate >= today)
  const countTagged = tag => activeDocuments.filter(file => file.tags?.includes(tag)).length
  const completed=taskRecords.length-activeTasks.length,progress=taskRecords.length?Math.round(completed/taskRecords.length*100):0
  const metrics = {
    open: [CheckCircle2, activeTasks.length, 'Your current to-do list', 'tasks'],
    today: [Clock, dueToday, 'Task deadlines in your time zone', 'tasks'],
    events: [CalendarDays, countEvents(today, weekEnd), 'Over the next seven days', 'calendar'],
    documents: [FolderOpen, activeDocuments.length, 'Notes, files, resumes and letters', 'documents'],
    overdue: [AlertCircle, overdue, 'Open tasks past their deadline', 'tasks'],
    progress: [Clock, activeTasks.filter(task => task.status === 'in-progress' || task.status === 'in_progress').length, 'Tasks you’ve started', 'tasks'],
    completed: [CheckCircle2, completed, 'Finished tasks', 'tasks'],
    completion: [CheckCircle2, `${progress}%`, 'Share of all tasks completed', 'tasks'],
    undated: [CalendarDays, activeTasks.filter(task => !task.dueDate && !(task.calendarAllDay && task.calendarDate)).length, 'Open tasks without a due date', 'tasks'],
    totalTasks: [CheckCircle2, taskRecords.length, 'Open and completed tasks', 'tasks'],
    toDo: [CheckCircle2, activeTasks.filter(task => !task.status || task.status === 'todo').length, 'Tasks marked to do', 'tasks'],
    dueTomorrow: [Clock, dueDays.filter(day => day === tomorrow).length, 'Open tasks with a deadline tomorrow', 'tasks'],
    dueThisWeek: [Clock, dueDays.filter(day => day && day >= today && day <= weekEnd).length, 'Open tasks due today through six days from now', 'tasks'],
    plannedToday: [CalendarDays, activeTasks.filter(task => task.scheduledDate === today).length, 'Open tasks scheduled for today', 'tasks'],
    plannedThisWeek: [CalendarDays, activeTasks.filter(task => task.scheduledDate >= today && task.scheduledDate <= weekEnd).length, 'Open tasks scheduled over the next seven days', 'tasks'],
    unplanned: [CalendarDays, activeTasks.filter(task => !task.scheduledDate).length, 'Open tasks without a planned work day', 'tasks'],
    canvasTasks: [Layers, activeTasks.filter(task => Boolean(task.canvasType)).length, 'Open tasks imported from Canvas', 'tasks'],
    eventsToday: [CalendarDays, eventsToday.length, 'Calendar events that overlap today', 'calendar'],
    eventsTomorrow: [CalendarDays, countEvents(tomorrow), 'Calendar events that overlap tomorrow', 'calendar'],
    eventsThisMonth: [CalendarDays, calendarEvents.filter(item => item.startDate.slice(0, 7) <= today.slice(0, 7) && item.endDate >= today).length, 'Calendar events from today through month end', 'calendar'],
    classesToday: [CalendarDays, eventsToday.filter(item => item.kind === 'class').length, 'Class meetings on your calendar today', 'calendar'],
    allDayToday: [CalendarDays, eventsToday.filter(item => item.allDay).length, 'All-day calendar events today', 'calendar'],
    notes: [FileText, activeDocuments.filter(file => file.tags?.some(tag => tag === 'notes' || tag === 'handwritten-notebook')).length, 'Notes and handwritten notebooks', 'documents'],
    pdfs: [FileText, activeDocuments.filter(file => file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.originalName || '')).length, 'Active PDF files', 'documents'],
    resumes: [FileText, countTagged('resume'), 'Documents tagged as resumes', 'documents'],
    coverLetters: [FileText, countTagged('cover-letter'), 'Documents tagged as cover letters', 'documents'],
    unfiled: [FolderOpen, activeDocuments.filter(file => !file.pdfFolder).length, 'Documents outside any folder', 'documents'],
  }
  const firstName=(user?.name||user?.username||'').trim().split(/\s+/)[0]
  const hour=Number(new Intl.DateTimeFormat('en',{timeZone:zone,hour:'numeric',hourCycle:'h23'}).format(now))
  const greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening'
  const next=events.find(item=>item.allDay?item.startDate>=today:Date.parse(item.startAt)>=now.getTime())
  const openEvent=(item,event)=>{
    if(item.task)return onOpenTask(item.task,event)
    if(item.entry)return onOpenCalendar(item.entry,event)
    if(item.campusEvent?.url){try{const url=new URL(item.campusEvent.url);if(['http:','https:'].includes(url.protocol)){window.open(url.href,'_blank','noopener,noreferrer');return}}catch{}}
    onNavigate('calendar',event)
  }
  const refresh=async()=>{if(refreshing)return;setRefreshing(true);setRefreshError('');setRevision(value=>value+1);try{await onRefresh()}catch(error){setRefreshError(error.message||'Could not refresh your dashboard.')}finally{setRefreshing(false)}}
  const renderEvent=item=><div className="home-agenda-row" key={item.id}><span className="home-agenda-time">{item.allDay?'All day':new Date(item.startAt).toLocaleTimeString(undefined,{timeZone:zone,hour:'numeric',minute:'2-digit'})}</span><div><span className={`home-event-type is-${item.source}`}>{CALENDAR_LABELS[item.source]||'Event'}</span>{item.campusEvent?.url?<a href={item.campusEvent.url} target="_blank" rel="noopener noreferrer">{item.title}<ArrowUpRight size={13}/></a>:<button type="button" onClick={event=>openEvent(item,event)}>{item.title}<ArrowUpRight size={13}/></button>}<small>{item.location||calendarTime(item)}</small></div></div>
  return <section className="home-page" aria-label="Home dashboard">
    <div className="home-topline"><span><i/>YOUR PERSONAL WORKSPACE</span><button type="button" disabled={refreshing||loading} onClick={refresh}><RefreshCw size={14} className={refreshing?'home-spinning':''}/>{refreshing?'Refreshing…':'Refresh'}</button></div>
    <div className="home-hero"><div className="home-hero-copy"><p className="home-eyebrow">{dayLabel(today,{weekday:'long',month:'long',day:'numeric',year:'numeric'})} · {zone}</p><h1>{greeting}{firstName?`, ${firstName}`:''}<span>Make room for what matters.</span></h1><p>Your tasks, plans, notes, and next opportunities. Pick up where you left off.</p>
      {available('global-search') && <form className="home-next-search" role="search" aria-label="Find your next action" onSubmit={event => {
        event.preventDefault()
        window.dispatchEvent(new CustomEvent('global-search-open', { detail: { query: nextSearch.trim() } }))
      }}>
        <label htmlFor="home-next-search">What would you like to do next?</label>
        <div>
          <Search size={22} aria-hidden="true"/>
          <input id="home-next-search" type="search" maxLength={160} value={nextSearch}
            onChange={event => setNextSearch(event.target.value)} placeholder="Search actions, tools, tasks, and files…" />
          <button type="submit">Search <ArrowRight size={16} aria-hidden="true"/></button>
        </div>
      </form>}
      <div className="home-hero-actions">{available('tasks') && <button className="home-primary" type="button" onClick={onNewTask}><Plus size={16}/>Add a task</button>}{available('workspace') && <button type="button" onClick={event => onNavigate('workspace', event)}><Layers size={16}/>Open workspace<ArrowUpRight size={15}/></button>}{headerAction}</div></div>
      {calendarEnabled && <aside className="home-next-card"><div><span className="home-eyebrow"><Clock size={14}/>NEXT ON YOUR CALENDAR</span><CalendarDays size={21}/></div>{calendarLoading && !next ? <LoadingSkeleton label="Loading your schedule…" layout="compact" />:next?<><span className="home-next-date">{dayLabel(next.startDate,{month:'short',day:'numeric',weekday:'short'})}</span><h2>{next.title}</h2><p>{calendarTime(next)}</p><button type="button" onClick={event=>openEvent(next,event)}>View details<ArrowRight size={15}/></button></>:<><h2>A little breathing room.</h2><p>{calendarError?'Your saved schedule could not be loaded.':'No upcoming items in the loaded schedule.'}</p><button type="button" onClick={event => onNavigate('calendar', event)}>Plan something<ArrowRight size={15}/></button></>}</aside>}
    </div>
    {((calendarEnabled&&calendarError)||refreshError)&&<p className="home-notice" role="alert">{(calendarEnabled&&calendarError)||refreshError} <button type="button" onClick={refresh}>Retry</button></p>}
    {available('home-metrics') && <section className="home-stat-section" aria-label="Dashboard metrics">
      <div className="home-stat-settings">
        <button className="home-stat-toggle" type="button" aria-expanded={Boolean(draftMetrics)} onClick={() => setDraftMetrics(draftMetrics ? null : metricSlots)}>
          <SlidersHorizontal size={15} aria-hidden="true" /> Customize stats
        </button>
        {draftMetrics && (
        <div className="home-stat-picker">
          {draftMetrics.map((id, index) => (
            <div className="home-stat-slot" key={index}>
              <label>
                Card {index + 1}
                <select value={id} onChange={event => changeMetric(index, event.target.value)}>
                {Object.entries(metricGroups).map(([route, label]) => (
                  <optgroup key={route} label={label}>
                    {Object.keys(metrics).filter(value => metrics[value][3] === route).map(value => (
                      <option key={value} value={value}>{metricTitles[value]}</option>
                    ))}
                  </optgroup>
                ))}
                </select>
              </label>
              <button type="button" className="home-stat-remove" aria-label={`Remove card ${index + 1}: ${metricTitles[id]}`}
                onClick={() => setDraftMetrics(slots => slots.filter((_, slot) => slot !== index))}>
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          ))}
          <div className="home-stat-actions">
            <button type="button" onClick={() => setDraftMetrics(defaultMetrics)}>Reset to defaults</button>
            <button type="button" disabled={draftMetrics.length >= maxMetricCards} onClick={addMetric}>
              Add card ({draftMetrics.length}/{maxMetricCards})
            </button>
            <button type="button" onClick={() => setDraftMetrics(null)}>Cancel</button>
            <button type="button" onClick={() => {
              saveMetrics(draftMetrics)
              setDraftMetrics(null)
            }}>Save layout</button>
          </div>
        </div>
        )}
      </div>
      {draftMetrics && <h2 className="home-stat-preview-label">Live preview</h2>}
      {draftMetrics?.length === 0 && <p className="home-stat-preview-label">No stat cards selected.</p>}
      <div className="home-stats" aria-label={draftMetrics ? 'Stat card preview' : undefined}>
        {(draftMetrics || metricSlots).map(id => {
          const [Icon, value, detail, route] = metrics[id]
          if (!available(route)) return null
          const pending = route === 'calendar' ? calendarLoading || loading : loading
          const Card = draftMetrics ? 'div' : 'button'
          return <Card className="home-stat-card" key={id} {...(!draftMetrics && { type: 'button', onClick: event => onNavigate(route, event) })}>
            <div><Icon size={18} aria-hidden="true" /><ArrowUpRight size={14} aria-hidden="true" /></div>
            <strong>
              {pending ? '—' : value}
              {!pending && id === 'today' && overdue > 0 && (
                <> <span className="home-stat-overdue">({overdue}) overdue</span></>
              )}
            </strong>
            <span>{metricTitles[id]}</span>
            <small>{detail}</small>
          </Card>
        })}
      </div>
    </section>}
    <div className="home-main-grid">{available('tasks') && <section className="home-panel home-focus"><header><div><span className="home-eyebrow">A GOOD PLACE TO START</span><h2>Your focus list</h2></div><button type="button" onClick={event => onNavigate('tasks', event)}>All tasks<ArrowUpRight size={14}/></button></header>{loading && !focusTasks.length ? <LoadingSkeleton label="Loading tasks…" />:focusTasks.length?<div className="home-task-list">{focusTasks.map(task=>{const day=(task.calendarAllDay&&task.calendarDate?task.calendarDate:calendarDay(task.dueDate)),late=task.dueDate&&(task.calendarAllDay?day<today:Date.parse(task.dueDate)<now.getTime());return <button className="home-task-row" key={task._id} type="button" onClick={event=>onOpenTask(task,event)}><span className={`home-task-status${task.status==='in_progress'?' is-progress':''}`}><span/></span><span><strong>{task.text}</strong><small>{folders.find(folder=>folder._id===task.folder)?.name||'Inbox'} · {taskStageLabel(task, folders, statusLabels)}</small></span><time className={late?'is-overdue':''}>{task.dueDate?taskDueLabel(task):'No due date'}</time><ArrowUpRight size={14}/></button>})}</div>:<div className="home-empty"><CheckCircle2 size={28}/><h3>{taskRecords.length?'You’re all caught up.':'Start with one small task.'}</h3><p>{taskRecords.length?'Your completed work is still available in Tasks.':'Give your next idea or deadline a place to land.'}</p><button type="button" onClick={onNewTask}>Add a task<Plus size={14}/></button></div>}<footer className="home-progress"><div><span>Overall task progress</span><strong>{loading?'—':`${completed} of ${taskRecords.length} complete`}</strong></div><progress aria-label="Overall task completion" value={completed} max={Math.max(1,taskRecords.length)}/><small>{taskRecords.length?`${progress}% complete`:'Your progress will appear as you complete tasks.'}</small></footer></section>}
      {calendarEnabled && <section className="home-panel home-schedule"><header><div><span className="home-eyebrow">MAKE TIME FOR IT</span><h2>Your schedule</h2></div><button type="button" onClick={event => onNavigate('calendar', event)}>Calendar<ArrowUpRight size={14}/></button></header><div className="home-week" role="group" aria-label="Choose an agenda date">{week.map(day=><button type="button" key={day} aria-pressed={selectedDay===day} onClick={()=>setSelectedDay(day)}><span>{dayLabel(day,{weekday:'short'})}</span><strong>{Number(day.slice(-2))}</strong><i className={events.some(item=>item.startDate<=day&&item.endDate>=day)?'has-events':''}/></button>)}</div><h3 className="home-agenda-label">{selectedDay===today?'Today':dayLabel(selectedDay,{weekday:'long',month:'short',day:'numeric'})}</h3>{calendarLoading && !agenda.length ? <LoadingSkeleton label="Loading calendar…" />:agenda.length?<div className="home-agenda">{agenda.slice(0,5).map(renderEvent)}{agenda.length>5&&<button type="button" className="home-more" onClick={event => onNavigate('calendar', event)}>See {agenda.length-5} more in Calendar<ArrowRight size={14}/></button>}</div>:<div className="home-empty home-empty-small"><CalendarDays size={25}/><p>No loaded events or deadlines for this day.</p><button type="button" onClick={event => onNavigate('calendar', event)}>Open calendar<ArrowRight size={14}/></button></div>}{campus.warning&&<p className="home-data-note">University events couldn’t refresh. <a href="#/calendar">Open Calendar for details.</a></p>}</section>}
      {available('documents') && <section className="home-panel home-files"><header><div><span className="home-eyebrow">BACK TO YOUR IDEAS</span><h2>Recent documents</h2></div><button type="button" onClick={event => onNavigate('documents', event)}>Library<ArrowUpRight size={14}/></button></header>{libraryLoading && !recent.length ? <LoadingSkeleton label="Loading files…" layout="cards" />:recent.length?<div className="home-file-grid">{recent.map(file=><button type="button" key={file._id} onClick={event => onOpenDocument(file._id, event)}><span className="home-file-icon"><DocumentFileIcon file={file} size={23}/><small>{file.originalName?.split('.').pop()?.toUpperCase()||'FILE'}</small></span><span><strong>{file.name}</strong><small>{file.tags?.includes('resume')?'Resume':file.tags?.includes('cover-letter')?'Cover letter':file.tags?.includes('notes')?'Notes':'Document'}</small></span><ArrowUpRight size={14}/></button>)}</div>:<div className="home-empty home-empty-small"><FileText size={25}/><p>Your notes and files belong here.</p><button type="button" onClick={onUpload}>Upload your first document<Upload size={14}/></button></div>}</section>}
      {['resumes','cover-letters','jobs'].some(available) && <section className="home-panel home-career"><header><div><span className="home-eyebrow">BUILD WHAT’S NEXT</span><h2>Your next opportunity</h2></div><Briefcase size={20}/></header><p>Keep the role, your experience, and your voice together.</p>{[['resumes','Resumes','Tailor a resume to a saved role',FileText],['cover-letters','Cover letters','Build on your previous writing',Sparkles],['jobs','Saved jobs','Bring your next opportunity into focus',Briefcase]].filter(([route])=>available(route)).map(([route,title,detail,Icon])=><button className="home-career-row" type="button" key={route} onClick={event => onNavigate(route, event)}><Icon size={17}/><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={14}/></button>)}</section>}
    </div>
    {calendarEnabled && <SuggestedEvents items={events} enabled={!campus.hideTxstEvents} loading={campus.syncing} warning={campus.warning} now={now} onSelect={openEvent}/>}
    {available('home-quick-actions') && <section className="home-shortcuts" aria-label="Quick actions">{[['documents',Upload,'Upload a document',onUpload],['assistant',Sparkles,'Ask your assistant',event=>onNavigate('assistant',event)],['workspace',Layers,'Arrange your workspace',event=>onNavigate('workspace',event)],['canvas',CalendarDays,canvasStatus?.hasCredentials?'Canvas settings':'Connect Canvas',event=>onNavigate('canvas',event)]].filter(([route])=>available(route)).map(([,Icon,title,action])=><button type="button" key={title} onClick={action}><Icon size={18}/><span>{title}</span><ArrowUpRight size={14}/></button>)}</section>}
  </section>
}
