import {useEffect,useRef,useState} from 'react'
import {readApiJson} from '../lib/apiResponse'
import {calendarDay,calendarTime,dayLabel} from '../lib/calendar'

const SESSION_TYPES=[
  {id:'practice',label:'Free practice',detail:'FP1, FP2 and FP3',sessions:['FirstPractice','SecondPractice','ThirdPractice']},
  {id:'qualifying',label:'Qualifying',detail:'Grand Prix qualifying',sessions:['Qualifying']},
  {id:'sprintQualifying',label:'Sprint qualifying',detail:'Sprint qualifying / shootout',sessions:['SprintQualifying','SprintShootout']},
  {id:'sprint',label:'Sprints',detail:'Sprint races',sessions:['Sprint']},
  {id:'race',label:'Grands Prix',detail:'Main races',sessions:['Race']},
]
const matchesType=(entry,type)=>type.sessions.includes(entry.session)
const eligible=(data,types)=>data.entries.filter(entry=>SESSION_TYPES.some(type=>types.has(type.id)&&matchesType(entry,type)))

export default function SportsSeasonImport({token,disabled,onImported,categories=[]}){
  const [sport,setSport]=useState('f1'),[teamId,setTeamId]=useState('')
  const [teams,setTeams]=useState(null),[teamError,setTeamError]=useState(''),[teamAttempt,setTeamAttempt]=useState(0)
  const teamSport=sport!=='f1'
  const sportLabel=sport.toUpperCase()
  const endpoint='/api/calendar/sports/'+sport
  const entriesFor=data=>teamSport?data.entries:eligible(data,types)
  useEffect(()=>{
    if(!teamSport||!token)return
    const controller=new AbortController()
    setTeams(null);setTeamError('')
    fetch(endpoint+'/teams',{headers:{Authorization:'Bearer '+token},signal:controller.signal})
      .then(async response=>{
        const data=await readApiJson(response)
        if(!response.ok)throw new Error(data.message||'Could not load '+sportLabel+' teams.')
        if(!Array.isArray(data)||!data.length)throw new Error('No '+sportLabel+' teams are available.')
        if(!controller.signal.aborted)setTeams(data)
      }).catch(error=>{if(!controller.signal.aborted)setTeamError(error.message)})
    return()=>controller.abort()
  },[teamSport,endpoint,sportLabel,token,teamAttempt])

  const [categoryId,setCategoryId]=useState('')
  const [categorizeExisting,setCategorizeExisting]=useState(false)
  useEffect(()=>{setCategoryId(previous=>categories.some(category=>category.id===previous)?previous:'')},[categories])
  const [year,setYear]=useState(new Date().getFullYear()),[types,setTypes]=useState(()=>new Set(SESSION_TYPES.map(type=>type.id))),[preview,setPreview]=useState(null),[selected,setSelected]=useState(new Set()),[busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('')
  const lock=useRef(false)
  const resetPreview=()=>{setPreview(null);setSelected(new Set());setNotice('');setError('')}
  const chooseSport=next=>{
    const now=new Date()
    setSport(next);setTeamId('');setTeams(null);setTeamError('')
    setYear(now.getFullYear()-((next==='nba'&&now.getMonth()<8||next==='nfl'&&now.getMonth()<2)?1:0))
    resetPreview()
  }
  const chooseTypes=next=>{
    setTypes(next);setNotice('');setError('')
    if(preview)setSelected(previous=>new Set(eligible(preview,next).filter(entry=>previous.has(entry.externalId)||SESSION_TYPES.some(type=>next.has(type.id)&&!types.has(type.id)&&matchesType(entry,type))).map(entry=>entry.externalId)))
  }
  const onlyType=id=>{const next=new Set([id]);setTypes(next);setNotice('');setError('');if(preview)setSelected(new Set(eligible(preview,next).map(entry=>entry.externalId)))}
  const load=async event=>{
    event.preventDefault();if(lock.current||disabled||(teamSport&&(!teams||!teamId)))return
    lock.current=true;setBusy('load');setError('');setNotice('');setPreview(null)
    try{
      const query=new URLSearchParams({year})
      if(teamSport)query.set('teamId',teamId)
      const response=await fetch(endpoint+'?'+query,{headers:{Authorization:`Bearer ${token}`},cache:'no-store'}),data=await readApiJson(response)
      if(!response.ok)throw new Error(data.message||'Could not load the schedule.')
      if(!Array.isArray(data.entries))throw new Error('The schedule provider returned an invalid response.')
      setPreview(data);setSelected(new Set(entriesFor(data).map(entry=>entry.externalId)))
    }catch(error){setError(error.message)}finally{lock.current=false;setBusy('')}
  }
  const add=async()=>{
    if(lock.current||disabled||!preview)return
    const keys=entriesFor(preview).filter(entry=>selected.has(entry.externalId)).map(entry=>entry.externalId)
    if(!keys.length)return
    lock.current=true;setBusy('import');setError('');setNotice('')
    try{
      const response=await fetch(endpoint+'/import',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({year:preview.year,...(teamSport?{teamId:preview.teamId}:{}),keys,categoryId:categoryId||null,categorizeExisting})}),data=await readApiJson(response)
      if(!response.ok)throw new Error(data.message||'Could not import the schedule.')
      onImported(data.entries||[])
      window.dispatchEvent(new Event('calendar-changed'))
      setNotice(`${data.added} ${sportLabel} events added. ${data.updated||0} existing events moved to the chosen category. ${data.skipped} existing events skipped. Use calendar Undo to reverse these changes.`)
    }catch(error){setError(error.message)}finally{lock.current=false;setBusy('')}
  }
  const rows=preview?entriesFor(preview):[]
  const selectedCount=rows.filter(entry=>selected.has(entry.externalId)).length
  return <details className="calendar-f1-import"><summary>Import a sports season</summary><p>Preview a Formula 1 season or an NBA or NFL team’s regular season and add the events you want. Repeated imports skip events already saved.</p>
    <form onSubmit={load}>
      <label>Sport<select value={sport} disabled={!!busy||disabled} onChange={event=>chooseSport(event.target.value)}><option value="f1">Formula 1</option><option value="nba">NBA</option><option value="nfl">NFL</option></select></label>
      {teamSport&&<label>Team<select required value={teamId} disabled={!!busy||disabled||!teams} onChange={event=>{setTeamId(event.target.value);resetPreview()}}>
        <option value="">{teams?'Choose a '+sportLabel+' team':teamError?'Teams unavailable':'Loading '+sportLabel+' teams…'}</option>
        {teams?.map(team=><option key={team.id} value={team.id}>{team.name}</option>)}
      </select></label>}
      <label>{teamSport?'Season start year':'Season'}<input type="number" min="1950" max={new Date().getFullYear()+1} value={year} disabled={!!busy||disabled} onChange={event=>{setYear(event.target.value);resetPreview()}} required/></label><label>Category for new events<select value={categoryId} disabled={!!busy||disabled} onChange={event=>setCategoryId(event.target.value)}><option value="">Uncategorized</option>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label><button type="submit" disabled={!!busy||disabled||(teamSport&&(!teams||!teamId))}>{busy==='load'?'Loading schedule…':'Preview '+sportLabel+' season'}</button></form>
    {teamSport&&teamError&&<p role="alert" className="calendar-f1-error">{teamError} <button type="button" onClick={()=>setTeamAttempt(previous=>previous+1)}>Retry</button></p>}
    {!teamSport&&<fieldset className="calendar-f1-types" disabled={!!busy||disabled}><legend>Session types to import</legend><p>Choose any combination, or use Only to import a single type. Sprint qualifying is separate from Sprint races and Grand Prix qualifying.</p><div className="calendar-f1-type-grid">{SESSION_TYPES.map(type=><div key={type.id}><label className="calendar-check"><input type="checkbox" checked={types.has(type.id)} onChange={event=>{const next=new Set(types);if(event.target.checked)next.add(type.id);else next.delete(type.id);chooseTypes(next)}}/><span><strong>{type.label}</strong><small>{type.detail}{preview?` · ${preview.entries.filter(entry=>matchesType(entry,type)).length} available`:''}</small></span></label><button type="button" aria-label={`Import only ${type.label.toLowerCase()}`} onClick={()=>onlyType(type.id)}>Only</button></div>)}</div><button type="button" onClick={()=>{const next=new Set(SESSION_TYPES.map(type=>type.id));chooseTypes(next);if(preview)setSelected(new Set(eligible(preview,next).map(entry=>entry.externalId)))}}>All session types</button></fieldset>}
    <label className="calendar-check"><input type="checkbox" checked={categorizeExisting} disabled={!!busy||disabled} onChange={event=>setCategorizeExisting(event.target.checked)}/>Also move selected, already-imported events into this category. Their dates and other edits are kept.</label>
    {error&&<p role="alert" className="calendar-f1-error">{error}</p>}{notice&&<p role="status">{notice}</p>}
    {preview&&<><p><strong>{teamSport ? `${preview.team} · ${sport==='nba' ? preview.year+'–'+String(preview.year+1).slice(-2) : preview.year} · ${rows.length} games` : `${preview.year}: ${preview.races} race weekends · ${rows.length} matching sessions`} · {selectedCount} selected</strong></p><p>Start times use your calendar time zone. End times are estimated blocks. Unconfirmed start times appear as all-day placeholders. This is an import, not a live subscription; later schedule changes require editing existing events.</p><p>Schedule: <a href={preview.sourceUrl} target="_blank" rel="noopener noreferrer">{preview.source}</a>{!teamSport&&<> · <a href={`https://www.formula1.com/en/racing/${preview.year}`} target="_blank" rel="noopener noreferrer">Official F1 calendar</a></>}</p>
      {!!preview.warnings?.length&&<details><summary>Schedule information to review</summary><ul>{preview.warnings.map((warning,index)=><li key={index}>{warning}</li>)}</ul></details>}
      <div className="calendar-actions"><button type="button" disabled={!!busy||disabled} onClick={()=>setSelected(new Set(rows.map(entry=>entry.externalId)))}>Select all</button><button type="button" disabled={!!busy||disabled} onClick={()=>setSelected(new Set())}>Clear selection</button></div>
      {!rows.length&&<p role="status">{types.size?'No published sessions match these types for this season. Choose another type.':'Choose at least one session type above.'}</p>}
      <div className="calendar-f1-preview">{rows.map(entry=><label key={entry.externalId}><input type="checkbox" checked={selected.has(entry.externalId)} disabled={!!busy||disabled} onChange={event=>setSelected(previous=>{const next=new Set(previous);if(event.target.checked)next.add(entry.externalId);else next.delete(entry.externalId);return next})}/><span><strong>{entry.title}</strong><small>{dayLabel(entry.allDay?entry.startDate:calendarDay(entry.startAt),{month:'short',day:'numeric',year:'numeric'})} · {entry.allDay?'Time unconfirmed':calendarTime(entry)} · {entry.location}</small></span></label>)}</div>
      <button type="button" disabled={!!busy||disabled||!selectedCount} onClick={add}>{busy==='import'?'Adding events…':`Add ${selectedCount} selected ${sportLabel} events`}</button>
    </>}
  </details>
}
