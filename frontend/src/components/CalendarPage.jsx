import LoadingSkeleton from './LoadingSkeleton'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import PaginatedList from './ListPagination'
import CalendarSharedUpdates from './CalendarSharedUpdates'
import { CalendarEventShareLink } from './CalendarEventSharing'
import CalendarDayTaskInput from './CalendarDayTaskInput'
import ClassScheduleImport from './ClassScheduleImport'
import { downloadClassSchedule } from '../lib/classSchedulePdf'
import CalendarDayNote from './CalendarDayNote'
import { useAuth } from '../contexts/AuthContext'
import {TaskDayPlanner} from './TaskSchedule'
import EventAttendance from './EventAttendance'
import SuggestedEvents from './SuggestedEvents'
import CalendarRecurrence from './CalendarRecurrence'
import { recurringEntries } from '../lib/calendarRecurrence'
import useCalendarColors from '../hooks/useCalendarColors'
import CalendarColorPicker from './CalendarColorPicker'
import CalendarAttachments from './CalendarAttachments'
import { activeTimeZone } from '../lib/timeZone'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Plus, RefreshCw, Search, X, MapPin, Check, Trash2, Edit2, ArrowRight, ArrowUpRight } from 'lucide-react'
import useShortcuts from '../hooks/useShortcuts'
import useInlineConfirm from '../hooks/useInlineConfirm'
import InlineConfirmation from './InlineConfirmation'
import { CALENDAR_LABELS, validDay, calendarDay, shiftMonth, monthDays, dayLabel, calendarItems, birthdayItems, itemsOnDay, itemsInMonth, calendarTime, entryDraft, entryPayload } from '../lib/calendar'
import './CalendarPage.css'
import useTxstEvents from '../hooks/useTxstEvents'
import SimilarEvents from './SimilarEvents'
import CalendarUndo from './CalendarUndo'
import SportsSeasonImport from './SportsSeasonImport'
import CalendarCategories from './CalendarCategories'

function CampusEventDetails({event}) {
  const text=value=>value==null?'':typeof value==='string'?value:Array.isArray(value)?value.map(text).filter(Boolean).join(', '):typeof value==='object'?text(value.name||value.title||value.label||''):String(value)
  return <>{[['Categories',event.categories],['Themes',event.themes],['Benefits',event.benefits],['Online location',event.onlineLocation]].map(([label,value])=>text(value)?<p key={label}><strong>{label}:</strong> {text(value)}</p>:null)}</>
}

export default function CalendarPage({ gridOnly = false, initialDate, onSimplifyFile, tasks, tasksEnabled=true, canvasEnabled=true, documentsEnabled=true, sharingEnabled=true, documents=[], documentFolders=[], onDocumentsChange, onOpenDocument, token, onOpenTask, onRefreshTasks, onTaskCreated, onSyncCanvas, onCanvasSettings, canvasStatus, syncing, keyboardEnabled=true,focusEntryId,onEntryFocused,focusCategoryId,onCategoryFocused }) {
  useDocumentTabTitle(gridOnly ? 'Calendar | Assignment Tracker' : null)
  const today=calendarDay(new Date()), zone=activeTimeZone()
  const { user } = useAuth()
  const quickTaskInput=useRef(null),currentDay=useRef(today)
  const [planFocusRequest,setPlanFocusRequest]=useState(0)
  const [fullDayDisplay, setFullDayDisplay] = useState(() => {
    try { return localStorage.getItem('calendar-full-day-display') === 'true' }
    catch { return false }
  })
  const [collapsedDays, setCollapsedDays] = useState(() => new Set())
  const toggleDayDisplay = day => setCollapsedDays(previous => {
    const next = new Set(previous)
    if (next.has(day)) next.delete(day)
    else next.add(day)
    return next
  })
  const toggleFullDayDisplay = () => {
    const next = !fullDayDisplay
    setFullDayDisplay(next)
    try { localStorage.setItem('calendar-full-day-display', String(next)) }
    catch { /* The setting still applies for this visit. */ }
  }
  const startingDay = validDay(initialDate) ? initialDate : today
  const [showGridDetails,setShowGridDetails]=useState(false)
  const [anchor,setAnchor]=useState(startingDay),[selectedDay,setSelectedDay]=useState(startingDay),[view,setView]=useState('month'),[entries,setEntries]=useState([]),[query,setQuery]=useState('')
  currentDay.current=selectedDay
  useEffect(()=>{if(!planFocusRequest)return;const frame=requestAnimationFrame(()=>{quickTaskInput.current?.focus({preventScroll:true});quickTaskInput.current?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'})});return()=>cancelAnimationFrame(frame)},[planFocusRequest])
  const planDay=day=>{setSelectedDay(day);setSelectedId(null);if(gridOnly){setShowGridDetails(true);focusEventDetails()}else setPlanFocusRequest(value=>value+1)}
  const [sources,setSources]=useState(new Set(Object.keys(CALENDAR_LABELS))),[hideDone,setHideDone]=useState(false),[selectedId,setSelectedId]=useState(null),[draft,setDraft]=useState(null)
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
  const [attachmentBusy,setAttachmentBusy]=useState(false)
  const [categories,setCategories]=useState([]),[categoryFilter,setCategoryFilter]=useState('all')
  useEffect(()=>{if(focusCategoryId){setCategoryFilter(focusCategoryId);setQuery('');setSources(new Set(Object.keys(CALENDAR_LABELS)));setHideDone(false);onCategoryFocused?.()}},[focusCategoryId])
  const {colors,changeColor,loading:colorsLoading,error:colorsError}=useCalendarColors(token)
  const {campus,refreshCampus,changeVisibility}=useTxstEvents(token)
  const [editingCampusFeed, setEditingCampusFeed] = useState(false)
  const [campusFeedUrl, setCampusFeedUrl] = useState('')
  const campusOptions = campus.universityOptions || [{ id: 'txst', label: 'Texas State University' }]
  const [attendanceEvent,setAttendanceEvent]=useState(null)
  const [interestedIds,setInterestedIds]=useState(null)
  const [interestedOnly,setInterestedOnly]=useState(false)
  const [interestError,setInterestError]=useState('')
  const [dayNotes,setDayNotes]=useState(null)
  const [dayNotesError,setDayNotesError]=useState('')
  const [dayNotesRetry,setDayNotesRetry]=useState(0)
  const [similarTarget,setSimilarTarget]=useState(null)
  const [calendarRevision,setCalendarRevision]=useState(0)
  useEffect(()=>{
    const changed=()=>setCalendarRevision(value=>value+1)
    window.addEventListener('calendar-changed',changed)
    return()=>window.removeEventListener('calendar-changed',changed)
  },[])
  const changeAttachment=(key,action,id)=>setDraft(previous=>({...previous,[key]:action==='add'?[...new Set([...(previous[key]||[]),id])]:(previous[key]||[]).filter(value=>value!==id)}))
  const lock=useRef(false), eventDetails=useRef(null), detailsScroll=useRef(null), panel=useRef(null), search=useRef(null), confirmation=useInlineConfirm()
  const request=async(url,options={})=>{const response=await fetch(url,{...options,headers:{Authorization:`Bearer ${token}`,...options.headers}});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.message||'Could not update your calendar.');if(options.method&&options.method!=='GET')window.dispatchEvent(new Event('calendar-changed'));return data}
  useEffect(()=>{
    const controller=new AbortController()
    setDayNotes(null)
    setDayNotesError('')
    request('/api/calendar-day-notes',{signal:controller.signal}).then(data=>{
      if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Could not read day notes.')
      if(!controller.signal.aborted)setDayNotes(data)
    }).catch(error=>{if(!controller.signal.aborted)setDayNotesError(error.message)})
    return()=>controller.abort()
  },[token,dayNotesRetry])
  const saveDayNote=async(day,note)=>{
    const saved=await request(`/api/calendar-day-notes/${day}`,{
      method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({note})
    })
    if(typeof saved.note!=='string')throw new Error('The server did not confirm the note save.')
    setDayNotes(previous=>{
      const next={...previous}
      if(saved.note)next[day]=saved.note
      else delete next[day]
      return next
    })
  }
  useEffect(()=>{
    const controller=new AbortController()
    setInterestedIds(null)
    setInterestError('')
    request('/api/calendar-interests',{signal:controller.signal}).then(data=>{
      if(!Array.isArray(data))throw new Error('Could not load interested events.')
      if(!controller.signal.aborted)setInterestedIds(new Set(data))
    }).catch(error=>{if(!controller.signal.aborted)setInterestError(error.message)})
    return()=>controller.abort()
  },[token])
  const toggleInterest=item=>run(async()=>{
    if (!interestedIds) return
    const original = interestedIds
    const interested = !original.has(item.id)
    const next = new Set(original)
    if (interested) next.add(item.id)
    else next.delete(item.id)
    setInterestedIds(next)
    try {
      const ids = await request('/api/calendar-interests', {
        method:'PUT', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ id:item.id, interested })
      })
      if (!Array.isArray(ids)) throw new Error('Could not save your event interest.')
      setInterestedIds(current => current === next ? new Set(ids) : current)
    } catch (error) {
      setInterestedIds(current => current === next ? original : current)
      throw error
    }
  })
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError('')
    request('/api/calendar-entries',{signal:controller.signal}).then(data=>{if(!Array.isArray(data))throw new Error('Unexpected calendar response.');setEntries(data)}).catch(error=>{if(error.name!=='AbortError')setError(error.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return()=>controller.abort()
  },[token,calendarRevision])
  useEffect(()=>{
    if(loading||!focusEntryId)return
    const entry=entries.find(entry=>entry._id===focusEntryId)
    if(entry){setInterestedOnly(false);const day=entry.allDay?entry.startDate:calendarDay(entry.startAt);setAnchor(day);setSelectedDay(day);setSelectedId(`entry:${entry._id}`);setQuery('');setSources(new Set(Object.keys(CALENDAR_LABELS)));setHideDone(false);setCategoryFilter('all')}
    else setError('That calendar entry is no longer available.')
    onEntryFocused?.()
  },[loading,entries,focusEntryId])
  useEffect(()=>{if(!draft)return;const previous=document.activeElement;panel.current?.scrollIntoView({block:'nearest'});panel.current?.querySelector('input')?.focus();return()=>previous?.focus?.({preventScroll:true})},[draft?._id,!!draft])
  useEffect(()=>{
    const controller=new AbortController()
    request('/api/calendar/categories',{signal:controller.signal}).then(data=>{if(!Array.isArray(data))throw new Error('Could not read calendar categories.');setCategories(data);setCategoryFilter(previous=>previous==='all'||previous==='none'||data.some(category=>category.id===previous)?previous:'all')}).catch(error=>{if(error.name!=='AbortError')setError(error.message)})
    return()=>controller.abort()
  },[token,calendarRevision])
  const calendarYear = Number(anchor.slice(0,4))
  const all=useMemo(()=>[...calendarItems(tasks,entries,campus.events,colors),...birthdayItems(user?.birthday,calendarYear)].filter(item=>!(campus.hiddenCalendarIds||[]).includes(item.id)&&!(campus.hideTxstEvents&&item.source==='txst')).map(item=>{
    const category=categories.find(category=>category.id===item.entry?.categoryId)
    return category?{...item,category,color:item.color||category.color,context:[category.name,item.context].filter(Boolean).join(' · ')}:item
  }),[tasks,entries,campus,zone,colors,categories,user?.birthday,calendarYear])
  const filtered=useMemo(()=>all.filter(item=>(!interestedOnly||interestedIds?.has(item.id))&&(item.kind==='deadline'?sources.has('tasks'):sources.has(item.source))&&(!hideDone||!item.done)&&(categoryFilter==='all'||(categoryFilter==='none'?!item.category:item.category?.id===categoryFilter))&&`${item.title} ${item.notes||''} ${item.entry?.meetingNotes||''} ${item.location||''} ${item.context||''}`.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>a.startDate.localeCompare(b.startDate)||Number(b.kind==='deadline')-Number(a.kind==='deadline')||Number(b.source==='planned')-Number(a.source==='planned')||String(a.startAt||'').localeCompare(String(b.startAt||''))),[all,sources,hideDone,query,categoryFilter,interestedOnly,interestedIds])
  const month=itemsInMonth(filtered,anchor), dayItems=itemsOnDay(filtered,selectedDay), selected=filtered.find(item=>item.id===selectedId), unscheduled=tasks.filter(task=>!task.dueDate||!Number.isFinite(Date.parse(task.dueDate)))
  const openForm=(kind='appointment',entry=null)=>{setError('');setNotice('');setDraft(entryDraft(selectedDay,kind,entry));setSelectedId(entry?`entry:${entry._id}`:null)}
  const applySharedEvent = entry => {
    setEntries(previous => previous.map(item => item._id === entry._id ? entry : item))
    const day = entry.allDay ? entry.startDate : calendarDay(entry.startAt)
    setSelectedDay(day); setAnchor(day)
    setSources(previous => new Set([...previous, entry.kind]))
    setQuery('')
  }
  const openClassSchedule=()=>{
    openForm('class')
    const weekday=new Date(`${selectedDay}T12:00:00Z`).getUTCDay()
    setDraft(previous=>({...previous,recurrence:{unit:'weeks',interval:1,count:12,end:'until',until:'',weekdays:[weekday]}}))
  }
  const reviewImportedClass=row=>{
    openForm('class')
    const startDate=row.startDate||selectedDay
    setDraft(previous=>({
      ...previous,title:row.title,location:row.location,
      startLocal:row.startTime?`${startDate}T${row.startTime}`:'',
      endLocal:row.endTime?`${startDate}T${row.endTime}`:'',
      recurrence:{unit:'weeks',interval:1,count:12,end:'until',until:row.endDate,weekdays:row.weekdays}
    }))
    if(!row.startDate||!row.endDate)setNotice('Review the term dates. If the start date was missing, the selected calendar day was used as a starting point.')
  }
  const navigate=count=>{const next=shiftMonth(anchor,count);setAnchor(next);setSelectedDay(next);setSelectedId(null);setShowGridDetails(false)}
  const showToday=()=>{setAnchor(today);setSelectedDay(today);setSelectedId(null);setShowGridDetails(false)}
  const run=async operation=>{if(lock.current||loading||attachmentBusy)return;lock.current=true;setBusy(true);setError('');try{await operation()}catch(error){setError(error.message)}finally{lock.current=false;setBusy(false)}}
  const refresh=()=>run(async()=>{const [data]=await Promise.all([request('/api/calendar-entries'),onRefreshTasks()]);if(!Array.isArray(data))throw new Error('Could not read calendar entries.');setEntries(data);setNotice('Calendar refreshed.')})
  const save=event=>{event.preventDefault();run(async()=>{
    const payload=entryPayload(draft),id=draft._id,repeated=!id?recurringEntries(draft):null
    const url=draft._seriesDetails?`/api/calendar-series/${draft.seriesId}`:repeated?'/api/calendar-series':id?`/api/calendar-entries/${id}`:'/api/calendar-entries'
    const result=await request(url,{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(repeated||payload)})
    const saved=result.entries||[result]
    setEntries(previous=>draft._seriesDetails?[...previous.filter(entry=>entry.seriesId!==draft.seriesId),...saved]:id?previous.map(entry=>entry._id===id?saved[0]:entry):[...previous,...saved])
    const target=saved.find(entry=>entry._id===id)||saved[0]
    setDraft(null);setSelectedId(`entry:${target._id}`);setCategoryFilter('all');setSources(previous=>new Set([...previous,target.kind]));setQuery('');setHideDone(false)
    const date=target.allDay?target.startDate:calendarDay(target.startAt);setSelectedDay(date);setAnchor(date)
    setNotice(repeated?`${saved.length} recurring meetings created.`:draft._seriesDetails?'Series details updated for every meeting.':id?'Calendar entry updated.':'Calendar entry added.')
  })}
  const removeSeries=async entry=>{
    const count=entries.filter(item=>item.seriesId===entry.seriesId).length
    if(!await confirmation.ask(`Delete all ${count} meetings in “${entry.title}”? This removes the entire series. Undo can restore it.`,'Delete entire series'))return
    run(async()=>{await request(`/api/calendar-series/${entry.seriesId}`,{method:'DELETE'});setEntries(previous=>previous.filter(item=>item.seriesId!==entry.seriesId));setSelectedId(null);setDraft(null);setNotice('Meeting series deleted. Use Undo to restore it.')})
  }
  const remove=async entry=>{if(!await confirmation.ask(`Delete “${entry.title}” from your personal calendar? You can restore it with Undo.`,'Delete entry'))return;run(async()=>{await request(`/api/calendar-entries/${entry._id}`,{method:'DELETE'});setEntries(prev=>prev.filter(item=>item._id!==entry._id));setSelectedId(null);setDraft(null);setNotice('Calendar entry deleted.')})}
  const toggleDone = entry => run(async () => {
    const done = !entry.done
    const apply = value => setEntries(previous => previous.map(item => item._id === entry._id ? { ...item, done: value } : item))
    apply(done)
    try {
      const result = await request(`/api/calendar-entries/${entry._id}`, {
        method:'PUT', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(entryPayload({ ...entryDraft(selectedDay, entry.kind, entry), done }))
      })
      if (result._id !== entry._id || typeof result.done !== 'boolean') throw new Error('Could not confirm the calendar update.')
      apply(result.done)
    } catch (error) {
      apply(entry.done)
      throw error
    }
  })
  const removeExternal=item=>run(async()=>{await changeVisibility('hide',item.id);setSelectedId(null);setNotice('Only the selected event was removed. Similar events were kept. Use Undo to restore it.')})
  useShortcuts('Calendar',{...(!gridOnly&&{'calendar-new':()=>openForm(),'calendar-marker':()=>openForm('marker')}),'calendar-today':showToday,'calendar-prev':()=>navigate(-1),'calendar-next':()=>navigate(1),'calendar-search':()=>search.current?.focus(),'calendar-dismiss':()=>{setDraft(null);setSelectedId(null);setShowGridDetails(false)}},keyboardEnabled&&!loading&&!busy&&!attachmentBusy&&!confirmation.pending)
  useEffect(()=>()=>{if(detailsScroll.current!==null)cancelAnimationFrame(detailsScroll.current)},[])
  const focusEventDetails=()=>{
    if(detailsScroll.current!==null)cancelAnimationFrame(detailsScroll.current)
    detailsScroll.current=requestAnimationFrame(()=>{
      detailsScroll.current=null
      const details=eventDetails.current
      if(!details)return
      details.focus({preventScroll:true})
      details.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start',inline:'nearest'})
    })
  }
  const choose=(item,day=item.startDate)=>{setSelectedDay(day);setSelectedId(item.id);if(gridOnly)setShowGridDetails(true);focusEventDetails()}
  const itemButton=(item,compact=false,day=item.startDate)=><button type="button" key={item.id} style={item.color?{'--event-color':item.color}:undefined} className={`calendar-item source-${item.source} ${item.kind==='deadline'?'is-deadline':''} ${item.done?'is-done':''} ${selectedId===item.id?'is-selected':''}`} onClick={()=>choose(item,day)} title={`${item.title}${item.context?` · ${item.context}`:''} · ${calendarTime(item)} · ${CALENDAR_LABELS[item.source]}`}><i/><span><strong>{item.kind==='deadline'?'Due: ':item.source==='planned'?'Do on: ':''}{item.title}{interestedIds?.has(item.id)?' · Interested':''}</strong><small>{compact?calendarTime(item): `${CALENDAR_LABELS[item.source]}${item.context?` · ${item.context}`:''} · ${calendarTime(item)}${item.done?' · Completed':''}`}</small></span></button>
  const calendarToolbar = (
    <div className="calendar-toolbar"><div><button type="button" aria-label="Previous calendar month" onClick={()=>navigate(-1)}><ChevronLeft size={17}/></button><button type="button" onClick={showToday}>Today</button><button type="button" aria-label="Next calendar month" onClick={()=>navigate(1)}><ChevronRight size={17}/></button><h3>{dayLabel(`${anchor.slice(0,7)}-01`,{month:'long',year:'numeric'})}</h3></div><div className="calendar-view-switch"><button aria-pressed={view==='month'} onClick={()=>setView('month')}>Month</button><button aria-pressed={view==='agenda'} onClick={()=>setView('agenda')}>Agenda</button><button type="button" aria-pressed={fullDayDisplay} onClick={toggleFullDayDisplay}>Full day display</button></div></div>
  )
  const calendarFilters = (
    <div className="calendar-filters"><label className="calendar-search"><Search size={15}/><input ref={search} aria-label="Search calendar" placeholder="Search your calendar…" value={query} onChange={event=>setQuery(event.target.value)}/></label><div>{Object.entries(CALENDAR_LABELS).map(([key,label])=><label className={`calendar-check source-${key}`} key={key}><input type="checkbox" checked={sources.has(key)} onChange={()=>setSources(prev=>{const next=new Set(prev);next.has(key)?next.delete(key):next.add(key);return next})}/><i/>{label}</label>)}<label className="calendar-check"><input type="checkbox" checked={hideDone} onChange={event=>setHideDone(event.target.checked)}/>Hide completed</label></div></div>
  )
  const calendarGrid = (
    <div className="calendar-main">{view==='month'?<><div className="calendar-weekdays">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><span key={day}>{day}</span>)}</div><div className="calendar-month-grid">{monthDays(anchor).map(day=>{const items=itemsOnDay(filtered,day);const expanded=fullDayDisplay&&!collapsedDays.has(day);return <section key={day} className={`calendar-day ${expanded?'is-expanded':''} ${day.slice(0,7)!==anchor.slice(0,7)?'is-outside':''} ${day===selectedDay?'is-selected':''}`} onClick={event=>{if(!event.target.closest('button'))planDay(day)}} aria-label={dayLabel(day,{weekday:'long',month:'long',day:'numeric'})}><button className={`calendar-day-number ${day===today?'is-today':''}`} onClick={()=>planDay(day)} aria-label={`Select ${dayLabel(day,{month:'long',day:'numeric',year:'numeric'})}`} aria-pressed={day===selectedDay}>{Number(day.slice(-2))}{dayNotes?.[day]&&<span className="calendar-day-note-dot" role="img" aria-label="Has a day note" title="Has a day note"/>}</button>{fullDayDisplay&&items.length>0&&<button type="button" className="calendar-day-display-toggle" aria-expanded={expanded} aria-label={`${expanded?'Shrink':'Expand'} ${dayLabel(day,{month:'long',day:'numeric'})}`} title={expanded?'Shrink day':'Expand day'} onClick={()=>toggleDayDisplay(day)}>{expanded?<ChevronUp size={13}/>:<ChevronDown size={13}/>}</button>}<div>{(expanded ? items : items.slice(0,3)).map(item=>itemButton(item,true,day))}</div>{!expanded&&items.length>3&&<button className="calendar-more" onClick={()=>planDay(day)}>{items.length-3} more</button>}</section>})}</div></>:<div className="calendar-agenda">{month.length?<PaginatedList items={month} label="Agenda entries" resetKey={JSON.stringify([anchor, query, categoryFilter, hideDone, interestedOnly, [...sources]])}>{item=><div className="calendar-agenda-row" key={item.id}><button className="calendar-agenda-date" onClick={()=>choose(item)}><strong>{dayLabel(item.startDate,{day:'numeric'})}</strong><span>{dayLabel(item.startDate,{month:'short',weekday:'short'})}</span></button>{itemButton(item)}{item.endDate!==item.startDate&&<small>Through {dayLabel(item.endDate,{month:'short',day:'numeric'})}</small>}</div>}</PaginatedList>:<p>{loading?'Loading calendar…':'No entries match this month and these filters.'}</p>}</div>}</div>
  )

  if (gridOnly) return <section className={`calendar-page calendar-standalone${fullDayDisplay ? ' calendar-full-day-display' : ''}`}
    aria-label="Standalone calendar" aria-busy={loading || busy}>
    <header className="calendar-heading">
      <div><CalendarDays size={21} aria-hidden="true"/><h1>Calendar</h1></div>
      <div className="calendar-actions">
        <button type="button" onClick={refresh} disabled={loading || busy} aria-label="Refresh calendar"><RefreshCw size={15}/></button>
        <a href="#/calendar">Open full Calendar <ArrowRight size={15} aria-hidden="true"/></a>
      </div>
    </header>
    {calendarToolbar}
    {calendarFilters}
    {loading && <p role="status">Loading events…</p>}
    {(error || campus.warning) && <p className="calendar-feedback is-error" role="alert">{error || campus.warning}</p>}
    {notice && <p role="status">{notice}</p>}
    {calendarGrid}
    {showGridDetails && <section ref={eventDetails} tabIndex={-1} className="calendar-inspector" aria-label="Selected day and event details">
      <div className="calendar-panel-heading">
        <h2>{dayLabel(selectedDay,{weekday:'long',month:'long',day:'numeric'})}</h2>
        <button type="button" onClick={()=>{setSelectedId(null);setShowGridDetails(false)}} aria-label="Close event details"><X size={16}/></button>
      </div>
      {selected && <article className="calendar-selected">
        <span className={`calendar-source source-${selected.source}`}>{selected.kind==='deadline'?'Due date':CALENDAR_LABELS[selected.source]}</span>
        <h3>{selected.title}</h3>
        <p>{calendarTime(selected)}{selected.location && ` · ${selected.location}`}</p>
        {selected.notes && <p className="calendar-notes">{selected.campusEvent ? selected.notes.replace(/<[^>]*>/g,'') : selected.notes}</p>}
        {selected.campusEvent?.url && <a href={selected.campusEvent.url} target="_blank" rel="noopener noreferrer">View event source</a>}
      </article>}
      <div className="calendar-day-list">
        <PaginatedList items={dayItems} label="Events for this day" resetKey={selectedDay} pageSize={15}>
          {item=>itemButton(item,false,selectedDay)}
        </PaginatedList>
        {!dayItems.length && <p>No entries for this day.</p>}
      </div>
    </section>}
  </section>

  return <section className={`calendar-page${fullDayDisplay ? ' calendar-full-day-display' : ''}`} aria-label="Workspace calendar" aria-busy={loading||busy}>
    <div className="calendar-heading"><div><CalendarDays size={21}/><div><h2>Your calendar</h2><p>Task deadlines, Canvas assignments, university events, appointments, and date markers · {zone}</p></div></div><div className="calendar-actions"><a className="calendar-open-grid" href={`#/calendar/view?date=${encodeURIComponent(anchor)}`} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={15} aria-hidden="true"/>Open calendar grid in new tab</a><button type="button" disabled={busy||loading||attachmentBusy} onClick={refresh} aria-label="Refresh calendar"><RefreshCw size={15}/></button>{canvasEnabled && <button type="button" disabled={busy||loading||syncing||!canvasStatus?.hasCredentials} onClick={onSyncCanvas}><RefreshCw size={15}/>{syncing?'Syncing…':'Sync Canvas'}</button>}{canvasEnabled&&!canvasStatus?.hasCredentials&&<button type="button" onClick={onCanvasSettings}>Connect Canvas</button>}<button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>openForm()}><Plus size={15}/>Appointment</button><button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>openForm('marker')}><Plus size={15}/>Date marker</button></div></div>
    <InlineConfirmation {...confirmation} reveal/>
    <CalendarUndo token={token} enabled={keyboardEnabled&&!busy&&!attachmentBusy&&!confirmation.pending&&!similarTarget} globalShortcut/>
    {similarTarget&&<SimilarEvents key={similarTarget.id} target={similarTarget} items={all.filter(item=>item.kind!=='birthday')} onClose={()=>setSimilarTarget(null)} onRemove={async ids=>{await changeVisibility('hide-many',ids);setSelectedId(null);setNotice(`${ids.length} events removed from your calendar.`)}}/>}
    <div className={`calendar-feedback ${campus.warning?'is-error':''}`}>
      <label className="calendar-university">University events
        <select value={editingCampusFeed ? 'custom' : campus.calendarUniversity || 'none'} disabled={busy || loading} onChange={event => {
          const university = event.target.value
          if (university === 'custom') {
            setCampusFeedUrl(campus.calendarFeedUrl || '')
            setEditingCampusFeed(true)
            return
          }
          setEditingCampusFeed(false)
          run(async () => {
            await changeVisibility('set-university', university)
            setSelectedId(previous => previous?.startsWith('txst:') ? null : previous)
            if (university !== 'none') setSources(previous => new Set([...previous, 'txst']))
            setNotice(university === 'none' ? 'University events turned off.' : 'University events enabled.')
          })
        }}>
          <option value="none">None</option>
          {campusOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
          <option value="custom">Use a public calendar link</option>
        </select>
      </label>
      {campus.calendarUniversity === 'custom' && !editingCampusFeed && <button type="button" disabled={busy} onClick={() => {
        setCampusFeedUrl(campus.calendarFeedUrl || '')
        setEditingCampusFeed(true)
      }}>Edit calendar link</button>}
      {editingCampusFeed && <form className="calendar-feed-form" onSubmit={event => {
        event.preventDefault()
        run(async () => {
          await changeVisibility('set-university', 'custom', campusFeedUrl.trim())
          setSources(previous => new Set([...previous, 'txst']))
          setSelectedId(previous => previous?.startsWith('txst:') ? null : previous)
          setEditingCampusFeed(false)
          setNotice('Public university calendar enabled.')
        })
      }}>
        <label>Public iCal subscription URL<input type="text" inputMode="url" value={campusFeedUrl}
          onChange={event => setCampusFeedUrl(event.target.value)} maxLength={2048}
          placeholder="https://…/calendar.ics" required disabled={busy} /></label>
        <button type="submit" disabled={busy || !campusFeedUrl.trim()}>Connect calendar</button>
        <button type="button" disabled={busy} onClick={() => setEditingCampusFeed(false)}>Cancel</button>
      </form>}
      {campus.warning && <span role="alert">{campus.warning}</span>}
      {campus.warning && campus.universityCalendarSite && <a href={campus.universityCalendarSite}
        target="_blank" rel="noopener noreferrer">Open university calendar <ArrowRight size={14}/></a>}
      {campus.sourceNote && <span>{campus.sourceNote}</span>}
      {!campus.hideTxstEvents && <>
        {(!campus.warning || campus.events.length > 0 || campus.syncing) && <span role="status">{campus.syncing ? campus.progress || 'Loading university events…' : `${campus.events.filter(event=>!(campus.hiddenCalendarIds||[]).includes(`txst:${event.id}`)).length} university events in your calendar`}</span>}
        <button type="button" onClick={refreshCampus} disabled={campus.syncing}><RefreshCw size={14}/>{campus.syncing?'Loading…':'Refresh university events'}</button>
      </>}
      {campus.hiddenCalendarIds?.length>0&&<button type="button" disabled={busy||loading} onClick={()=>run(async()=>{await changeVisibility('restore');setNotice('Removed calendar items restored.')})}>Restore removed events</button>}
    </div>
    {error&&<div className="calendar-feedback is-error" role="alert">{error}<button onClick={()=>setError('')} aria-label="Dismiss calendar error"><X size={15}/></button></div>}{notice&&<div className="calendar-feedback" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss calendar notice"><X size={15}/></button></div>}
    <CalendarCategories categories={categories} token={token} disabled={busy||loading||attachmentBusy} onChange={setCategories} onCreated={category=>setDraft(previous=>previous?{...previous,categoryId:category.id}:previous)} onAdd={categoryId=>{openForm();setDraft({...entryDraft(selectedDay),categoryId})}}/>
    <label className="calendar-category-filter">Category<select value={categoryFilter} onChange={event=>setCategoryFilter(event.target.value)}><option value="all">All categories</option><option value="none">Uncategorized</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    <SportsSeasonImport categories={categories} token={token} disabled={busy||loading||attachmentBusy} onImported={added=>{setCategoryFilter('all');setEntries(previous=>{const ids=new Set(added.map(entry=>entry._id));return [...previous.filter(entry=>!ids.has(entry._id)),...added]});setSources(previous=>new Set([...previous,'sports']));setHideDone(false);setQuery('');if(added.length){const next=added.find(entry=>(entry.allDay?entry.startDate:calendarDay(entry.startAt))>=today)||added[0];const day=next.allDay?next.startDate:calendarDay(next.startAt);setAnchor(day);setSelectedDay(day);setSelectedId(`entry:${next._id}`)}}}/>
    <ClassScheduleImport token={token} disabled={busy||loading||attachmentBusy} onReview={reviewImportedClass}/>
    <div className="calendar-actions calendar-sports-actions">
      <button type="button" disabled={busy||loading||attachmentBusy} onClick={openClassSchedule}><Plus size={15}/>Add class schedule</button>
      <button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>run(()=>downloadClassSchedule(entries,selectedDay))}>Download class schedule PDF</button>
      <span>Exports the week of {dayLabel(selectedDay,{month:'short',day:'numeric'})}.</span>
      <button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>openForm('sports')}><Plus size={15}/>Sports event</button>
    </div>
    {draft&&<form ref={panel} className="calendar-entry-form" noValidate onSubmit={save} aria-label={draft._id?'Edit calendar entry':'New calendar entry'}><div className="calendar-form-heading"><h3>{draft._seriesDetails?'Edit series details':draft._id?'Edit calendar entry':draft.kind==='class'?'Add class schedule':draft.kind==='sports'?'New sports event':'New calendar entry'}</h3><button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>setDraft(null)} aria-label="Close calendar form"><X size={17}/></button></div><div className="calendar-form-fields">
      <label className="calendar-form-title">Title<input required maxLength={200} value={draft.title} disabled={busy||loading||attachmentBusy} onChange={event=>setDraft(prev=>({...prev,title:event.target.value}))} placeholder={draft.kind==='sports'?'Event title, or leave blank to use the teams':draft.kind==='class'?'Course name, e.g. Calculus I':'Calendar entry title'}/></label>
      <label>Type<select value={draft.kind} disabled={busy||loading||attachmentBusy||draft._seriesDetails} onChange={event=>setDraft(prev=>({...prev,kind:event.target.value,allDay:event.target.value==='marker'?true:prev.allDay}))}><option value="appointment">Appointment</option><option value="sports">Sports event</option><option value="class">Class</option><option value="marker">Date marker</option></select></label>
      <label>Category<select value={draft.categoryId||''} disabled={busy||loading||attachmentBusy} onChange={event=>setDraft(previous=>({...previous,categoryId:event.target.value||null}))}><option value="">Uncategorized</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      {draft.kind==='sports'&&<div className="calendar-sports-fields">{[['sport','Sport','e.g. Football, basketball, soccer'],['league','League / competition','e.g. NCAA, NFL, intramural'],['team','Team / participant','e.g. Texas State Bobcats'],['opponent','Opponent','Opposing team or participant']].map(([key,label,placeholder])=><label key={key}>{label}<input maxLength={120} value={draft.sports?.[key]||''} disabled={busy||loading||attachmentBusy} onChange={event=>setDraft(previous=>({...previous,sports:{...previous.sports,[key]:event.target.value}}))} placeholder={placeholder}/></label>)}</div>}
      {draft.kind!=='marker'&&<label className="calendar-check"><input type="checkbox" checked={draft.allDay} disabled={busy||loading||attachmentBusy||draft._seriesDetails} onChange={event=>setDraft(prev=>({...prev,allDay:event.target.checked}))}/>All day</label>}
      {draft.kind!=='marker'&&draft.kind!=='class'&&<div className="calendar-detail-actions">
        <button type="button" disabled={busy||loading||attachmentBusy||draft._seriesDetails} onClick={()=>setDraft(previous=>{
          const day=(previous.allDay ? previous.startDate : previous.startLocal?.slice(0,10)) || selectedDay
          return {...previous,allDay:false,startLocal:`${day}T09:00`,endLocal:`${day}T17:00`}
        })}>All work day (9 AM–5 PM)</button>
      </div>}
      {draft.allDay||draft.kind==='marker'?<><label>Start date<input type="date" required value={draft.startDate} disabled={busy||loading||attachmentBusy||draft._seriesDetails} onChange={event=>setDraft(prev=>({...prev,startDate:event.target.value,endDate:prev.endDate<event.target.value?event.target.value:prev.endDate}))} onInput={event=>setDraft(prev=>({...prev,startDate:event.target.value,endDate:prev.endDate<event.target.value?event.target.value:prev.endDate}))}/></label><label>End date (inclusive)<input type="date" required min={draft.startDate} value={draft.endDate} disabled={busy||loading||attachmentBusy||draft._seriesDetails} onChange={event=>setDraft(prev=>({...prev,endDate:event.target.value}))} onInput={event=>setDraft(prev=>({...prev,endDate:event.target.value}))}/></label></>:<><label>Start time<input type="datetime-local" required value={draft.startLocal} disabled={busy||loading||attachmentBusy||draft._seriesDetails} onChange={event=>setDraft(prev=>({...prev,startLocal:event.target.value}))} onInput={event=>setDraft(prev=>({...prev,startLocal:event.target.value}))}/></label><label>End time{draft.kind==='appointment'?' (optional)':''}<input type="datetime-local" required={draft.kind!=='appointment'} min={draft.startLocal} value={draft.endLocal} disabled={busy||loading||attachmentBusy||draft._seriesDetails} onChange={event=>setDraft(prev=>({...prev,endLocal:event.target.value}))} onInput={event=>setDraft(prev=>({...prev,endLocal:event.target.value}))}/></label></>}
      <label>Reminder<select value={draft.reminderMinutes ?? ''} disabled={busy||loading||attachmentBusy} onChange={event=>{const value=event.target.value;setDraft(previous=>({...previous,reminderMinutes:value===''?null:Number(value)}))}}>
        <option value="">No reminder</option>
        <option value="0">At {draft.allDay||draft.kind==='marker'?'9:00 AM':'start time'}</option>
        <option value="5">5 minutes before</option>
        <option value="15">15 minutes before</option>
        <option value="30">30 minutes before</option>
        <option value="60">1 hour before</option>
        <option value="1440">24 hours before</option>
      </select><small>Shows in the open app. All-day reminders count back from 9:00 AM in {zone}.</small></label>
      <label>Location (optional)<input maxLength={300} value={draft.location} disabled={busy||loading||attachmentBusy} onChange={event=>setDraft(prev=>({...prev,location:event.target.value}))} placeholder="Room, address, or meeting link"/></label><label className="calendar-form-notes">Description<textarea rows={3} maxLength={4000} value={draft.notes || ''}
        disabled={busy||loading||attachmentBusy} placeholder="Purpose, agenda, or preparation"
        onChange={event=>setDraft(prev=>({...prev,notes:event.target.value}))}/></label>
      {!draft._seriesDetails && <label className="calendar-form-notes">Meeting notes (private)<textarea rows={4} maxLength={12000}
        value={draft.meetingNotes || ''} disabled={busy||loading||attachmentBusy} placeholder="Discussion, decisions, and follow-up actions"
        onChange={event=>setDraft(prev=>({...prev,meetingNotes:event.target.value}))}/>
        <small>Notes stay with this occurrence and are excluded from event sharing.</small>
      </label>}
    </div><CalendarRecurrence draft={draft} onChange={setDraft} disabled={busy||loading||attachmentBusy}/><CalendarAttachments onSimplifyFile={onSimplifyFile} tasksEnabled={tasksEnabled} documentsEnabled={documentsEnabled} entry={draft} tasks={tasks} documents={documents} folders={documentFolders} token={token} onChange={changeAttachment} onDocumentsChange={onDocumentsChange} onOpenTask={onOpenTask} onOpenDocument={onOpenDocument} disabled={busy||loading} onBusyChange={setAttachmentBusy}/><div className="calendar-form-footer"><small>Personal entries save to your account. They are not sent to Canvas. Times use {zone}.</small><button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>setDraft(null)}>Cancel</button><button type="submit" disabled={busy||loading||attachmentBusy}>{busy?'Saving…':'Save entry'}</button></div></form>}
    {colorsError&&<p className="calendar-feedback is-error" role="alert">{colorsError} Restart the backend if this feature was just added.</p>}
    <div className="calendar-actions"><label className="calendar-check"><input type="checkbox" disabled={!interestedIds} checked={interestedOnly} onChange={event=>setInterestedOnly(event.target.checked)}/>Interested events only</label>{interestError&&<span role="status">{interestError}</span>}</div>
    {calendarToolbar}
    {calendarFilters}
    <div className="calendar-summary"><span><strong>{month.filter(item=>item.kind==='deadline'&&!item.done).length}</strong>open due dates</span><span><strong>{month.filter(item=>item.source==='canvas').length}</strong>Canvas / imported items</span><span><strong>{month.filter(item=>item.source==='txst').length}</strong>university events</span><span><strong>{month.filter(item=>item.source==='appointment').length}</strong>appointments</span><span><strong>{month.filter(item=>item.source==='marker').length}</strong>date markers</span></div>
    <CalendarDayNote key={selectedDay} dateLabel={dayLabel(selectedDay,{weekday:'long',month:'long',day:'numeric',year:'numeric'})} note={dayNotes?.[selectedDay]||''} loading={!dayNotes&&!dayNotesError} loadError={dayNotesError} onRetry={()=>setDayNotesRetry(value=>value+1)} onSave={note=>saveDayNote(selectedDay,note)}/>
    <div className="calendar-layout">{calendarGrid}
    <aside className="calendar-inspector"><div className="calendar-panel-heading"><h3>{dayLabel(selectedDay,{weekday:'short',month:'short',day:'numeric'})}</h3><span>{dayItems.length} {dayItems.length===1?'entry':'entries'}</span></div><div className="calendar-detail-actions"><button disabled={busy||loading||attachmentBusy} onClick={()=>openForm()}><Plus size={14}/>Appointment</button><button disabled={busy||loading||attachmentBusy} onClick={()=>openForm('marker')}>Mark date</button></div>{tasksEnabled && <CalendarDayTaskInput day={selectedDay} token={token} inputRef={quickTaskInput} disabled={busy||attachmentBusy} onCreated={task=>{onTaskCreated?.(task);if(!onTaskCreated)onRefreshTasks();setSources(previous=>new Set([...previous,'planned']));setCategoryFilter('all');setQuery('');if(currentDay.current===task.scheduledDate)setSelectedId(`planned:${task._id}`)}}/>}{selected?.kind==='birthday'&&<div ref={eventDetails} tabIndex={-1} role="region" aria-label="Birthday details" className="calendar-selected"><h4>Your birthday</h4><p>{dayLabel(selected.startDate,{month:'long',day:'numeric',year:'numeric'})} · All day</p><a className="calendar-event-link" href="#/account">Change birthday in Account</a></div>}{selected&&selected.kind!=='birthday'&&<div ref={eventDetails} tabIndex={-1} role="region" aria-label={`Event details: ${selected.title}`} className="calendar-selected"><span style={selected.color?{'--event-color':selected.color}:undefined} className={`calendar-source source-${selected.source}`}>{selected.kind==='deadline'?'Due date':CALENDAR_LABELS[selected.source]}{selected.done?' · Completed':''}</span><h4>{selected.kind==='deadline'?'Due: ':selected.source==='planned'?'Do on: ':''}{selected.title}</h4>{selected.entry?.seriesId&&<p className="calendar-series-badge">Recurring series · {entries.filter(entry=>entry.seriesId===selected.entry.seriesId).length} meetings</p>}{selected.context&&<p>{selected.context}</p>}<p>{dayLabel(selected.startDate,{month:'long',day:'numeric',year:'numeric'})}{selected.endDate!==selected.startDate?` – ${dayLabel(selected.endDate,{month:'long',day:'numeric'})}`:''}<br/>{calendarTime(selected)}</p>{selected.location&&<p className="calendar-location"><MapPin size={14}/>{selected.location}</p>}{selected.notes&&<div className="calendar-entry-text">{selected.entry&&<h5>Description</h5>}<p className="calendar-notes">{selected.entry ? selected.notes : selected.notes.replace(/<[^>]*>/g,'')}</p></div>}{selected.entry?.meetingNotes&&<div className="calendar-entry-text"><h5>Private meeting notes</h5><p className="calendar-notes">{selected.entry.meetingNotes}</p></div>}{selected.campusEvent&&<CampusEventDetails event={selected.campusEvent}/>}<div className="calendar-detail-actions">{selected.kind!=='deadline'&&selected.kind!=='work'&&<button type="button" disabled={!interestedIds||busy||loading} aria-pressed={interestedIds?.has(selected.id)||false} onClick={()=>toggleInterest(selected)}>{interestedIds?.has(selected.id)?'Interested ✓':'Interested in going'}</button>}{selected.kind!=='deadline'&&selected.kind!=='work'&&<button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>setAttendanceEvent({...selected})}>Log attendance</button>}<button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>setSimilarTarget(selected)}>Remove similar events</button>{selected.campusEvent?(selected.campusEvent.url&&<a className="calendar-event-link" href={selected.campusEvent.url} target="_blank" rel="noopener noreferrer"><ArrowRight size={14}/>View event source</a>):selected.task?<button onClick={()=>onOpenTask(selected.task)}><ArrowRight size={14}/>{selected.source==='planned'?'Open task / edit schedule':'Open task / edit deadline'}</button>:<><button disabled={busy||loading||attachmentBusy} onClick={()=>openForm(selected.entry.kind,selected.entry)}><Edit2 size={14}/>Edit</button><button disabled={busy||loading||attachmentBusy} onClick={()=>toggleDone(selected.entry)}><Check size={14}/>{selected.done?'Mark unfinished':'Mark done'}</button><button disabled={busy||loading||attachmentBusy} title="Delete only this selected event" onClick={()=>remove(selected.entry)}><Trash2 size={14}/>Delete this event</button></>}{(selected.campusEvent||selected.task)&&<button disabled={busy||loading||attachmentBusy} title="Remove only this selected event; keep events with the same or similar names" onClick={()=>removeExternal(selected)}><Trash2 size={14}/>Remove this event</button>}</div><CalendarColorPicker key={selected.id} color={selected.color} disabled={busy||loading||attachmentBusy||colorsLoading} onChange={color=>run(async()=>{await changeColor(selected.id,color);setNotice('Event color updated. Use Undo to restore the previous color.')})}/>{selected.entry?.seriesId&&<div className="calendar-detail-actions"><button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>{openForm(selected.entry.kind,selected.entry);setDraft({...entryDraft(selectedDay,selected.entry.kind,selected.entry),_seriesDetails:true})}}>Edit series details</button><button type="button" disabled={busy||loading||attachmentBusy} onClick={()=>removeSeries(selected.entry)}>Delete entire series</button></div>}{sharingEnabled&&selected.entry?.sharedFromEventId&&!draft&&<CalendarSharedUpdates key={'updates:'+selected.entry._id} entryId={selected.entry._id} token={token} disabled={busy||loading||attachmentBusy} onApplied={applySharedEvent}/>}{sharingEnabled&&selected.entry&&!draft&&<CalendarEventShareLink key={selected.entry._id} entry={selected.entry} token={token} disabled={busy||loading||attachmentBusy}/>}{selected.entry&&!draft&&<CalendarAttachments onSimplifyFile={onSimplifyFile} tasksEnabled={tasksEnabled} documentsEnabled={documentsEnabled} key={selected.entry._id} entry={selected.entry} tasks={tasks} documents={documents} folders={documentFolders} token={token} onOpenTask={onOpenTask} onOpenDocument={onOpenDocument}/>}</div>}{tasksEnabled && <TaskDayPlanner day={selectedDay} tasks={tasks} token={token} onSaved={()=>onRefreshTasks()}/>}<div className="calendar-day-list"><PaginatedList items={dayItems} label="Events for this day" resetKey={JSON.stringify([selectedDay, query, categoryFilter, hideDone, interestedOnly, [...sources]])} pageSize={15}>{item=>itemButton(item,false,selectedDay)}</PaginatedList>{!dayItems.length && (loading ? <LoadingSkeleton label="Loading events for this day…" layout="compact" /> : <p>No entries for this day.</p>)}</div>{tasksEnabled && <details className="calendar-undated"><summary>{unscheduled.length} {unscheduled.length===1?'task':'tasks'} without a deadline</summary><p>Add a due date or choose a Do on day in task details to place these on the calendar.</p><PaginatedList items={unscheduled} label="Undated tasks" pageSize={15}>{task=><button key={task._id} onClick={()=>onOpenTask(task)}>{task.text}</button>}</PaginatedList></details>}</aside></div>
    <SuggestedEvents items={all} enabled={sources.has('txst')&&!campus.hideTxstEvents} loading={campus.syncing} warning={campus.warning} disabled={busy||loading||attachmentBusy} onSelect={item=>{setSelectedDay(item.startDate);setAnchor(item.startDate);setSelectedId(item.id);focusEventDetails()}}/>
    <EventAttendance token={token} event={attendanceEvent} onEventHandled={()=>setAttendanceEvent(null)}/>
    <p className="calendar-footnote">Task due dates appear automatically, with a Due label; date-only deadlines appear on their assigned day, and timed deadlines use your account time zone. The Due dates filter includes manual and Canvas assignment deadlines independently of the Canvas events filter. Do on entries show planned work separately. Task and Canvas dates update from your task records. Sync Canvas to refresh assignments and imported events. Public university events refresh hourly while the calendar is open. Use the University events filter to hide them. Personal appointments and markers stay in this workspace. All-day ranges include their end date.</p>
  </section>
}
