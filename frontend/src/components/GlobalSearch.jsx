import SavedSearchControls from './SavedSearchControls'
import { calendarDay } from '../lib/calendar'
import { featureVisible, searchFeatures, shortcutVisible } from '../lib/featureVisibility'
import { findFeatureTerms } from '../lib/featureGlossary'
import {useEffect,useId,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Search,X,ArrowUpRight,Loader2} from 'lucide-react'
import {readApiJson} from '../lib/apiResponse'
import {SHORTCUTS} from '../lib/shortcuts'
import useTxstEvents from '../hooks/useTxstEvents'
import './GlobalSearch.css'

const PAGES=[['bookmarks','Bookmarks','Saved links favorites quick links'],['study','Study stars','Starred questions topics answers review learning notes'],['home','Home','Dashboard overview today'],['tasks','Tasks','Assignments deadlines todos folders subfolders drag drop sort priorities undo delete completion progress'],['calendar','Calendar','Schedule meetings appointments events sports NBA NFL F1 categories season import'],['documents','Documents','PDF editor notes handwriting calculator graph markdown OneNote folders subfolders upload annotation pen highlight eraser stylus palm finger scrolling pinch zoom fullscreen continuous pages delete reorder copy paste snippets cleanup stopwatch timer clock fonts text editing'],['workspace','Workspace','Windows tools layout'],['resumes','Resumes','Resume tailoring job application'],['cover-letters','Cover letters','Generate tailor cleanup letters'],['jobs','Jobs','Saved jobs Handshake import OCR'],['assistant','AI assistant','Chats conversations Gemini'],['visualization','Visualization','Task graph dependencies'],['canvas','Canvas','Courses sync ICS import'],['account','Account','Profile time zone AI access API keys settings connections preferences GitHub LinkedIn confirmation permissions'],['shortcuts','Keyboard shortcuts','Hotkeys help'],['slide-restyler','Slide Restyler','Redesign PowerPoint slides extract transcript'],['whiteboards','Team whiteboards','Draw brainstorm board'],['detective-wall','Detective Wall','Pin notes connect evidence mystery'],['tutorial','Tutorial','Learn how to use features glossary help']]
const ACTIONS = [
  ['new-task', 'tasks', 'Add a task', 'Open the task entry field', 'create new assignment todo'],
  ['upload-document', 'documents', 'Upload a document', 'Choose a file to add to Documents', 'add new file pdf notes'],
]
const SCOPES = { all: 'Everything', tasks: 'Tasks', documents: 'My documents', shared: 'Shared documents', events: 'Calendar events', jobs: 'Saved jobs' }
const LABELS={actions:'Actions',definitions:'Feature definitions',sharedDocuments:'Shared documents',study:'Starred questions & topics',pages:'Pages & features',shortcuts:'Keyboard shortcuts',tasks:'Tasks & Canvas items',documents:'Documents, notes, resumes & letters',events:'Calendar events',jobs:'Saved jobs',chats:'Assistant conversations',taskFolders:'Task folders',documentFolders:'Document folders',categories:'Calendar categories',campus:'TXST public events'}
export default function GlobalSearch({token,onChoose,hiddenFeatures}){
  const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[groups,setGroups]=useState([]),[categories,setCategories]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[indexing,setIndexing]=useState(null),[trash,setTrash]=useState(false),[active,setActive]=useState(0)
  const [scope, setScope] = useState('all')
  const [overdue, setOverdue] = useState(false)
  const canLookUpFeatures = featureVisible(hiddenFeatures, 'tutorial')
  const definitionScope = scope === 'definitions' && canLookUpFeatures
  const search = { query, scope, overdue: scope === 'tasks' && overdue, trash: (scope === 'all' || scope === 'documents') && trash }
  const scopeAvailable = value => value === 'all' || (Object.hasOwn(SCOPES, value) && featureVisible(hiddenFeatures, value === 'shared' ? 'documents' : searchFeatures[value]))
  const searchable = definitionScope || query.trim().length >= 2 || (!query.trim() && scope !== 'all')
  const params = (group, offset) => {
    const values = new URLSearchParams({ q: query.trim(), trash: String(search.trash) })
    if (group) values.set('group', group)
    if (offset !== undefined) values.set('offset', offset)
    if (search.overdue) { values.set('overdue', 'true'); values.set('today', calendarDay(new Date())) }
    return values
  }
  const root=useRef(null),input=useRef(null),previous=useRef(null),serial=useRef(0),id=useId()
  const {campus}=useTxstEvents(token,open)
  const [indexRevision,setIndexRevision]=useState(0)
  const close=()=>setOpen(false)
  useEffect(()=>{
    const show=event=>{
      if(typeof event?.detail?.query==='string'){
        setQuery(event.detail.query);setScope('all');setTrash(false);setOverdue(false);setActive(0)
      }
      previous.current=document.activeElement;setOpen(true);requestAnimationFrame(()=>input.current?.focus())
    }
    const key=event=>{
      if(event.isComposing)return
      if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.altKey&&event.key.toLowerCase()==='k'){event.preventDefault();event.stopImmediatePropagation();if(open){input.current?.focus();input.current?.select()}else show()}
      else if(open&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close()}
    }
    window.addEventListener('global-search-open',show);window.addEventListener('keydown',key,true)
    return()=>{window.removeEventListener('global-search-open',show);window.removeEventListener('keydown',key,true)}
  },[open])
  useEffect(()=>{if(!open)return;const timer=setTimeout(()=>input.current?.focus(),0);return()=>{clearTimeout(timer);if(previous.current?.isConnected)previous.current.focus({preventScroll:true})}},[open])
  useEffect(()=>{
    if(!open)return
    const generation=++serial.current,controller=new AbortController();let poll,timer
    setActive(0);setError('');setGroups([]);setCategories([])
    if(definitionScope || !searchable || !scopeAvailable(scope)){setBusy(false);setIndexing(null);return()=>controller.abort()}
    const load=async()=>{
      try{
        const headers = { Authorization: 'Bearer ' + token }
        const url = scope === 'shared' ? '/api/shared-with-me/documents'
          : '/api/search?' + params(scope === 'all' ? undefined : scope)
        const response = await fetch(url, { headers, signal: controller.signal, cache: 'no-store' })
        const data = await readApiJson(response)
        if (!response.ok) throw new Error(data.message || 'Search failed.')
        if(serial.current!==generation||controller.signal.aborted)return
        if (scope === 'shared') {
          const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
          const items = data.filter(file => {
            const text = [file.name, file.originalName, file.owner, file.role, file.friendMessage, file.shareMessage].join(' ').toLowerCase()
            return words.every(word => text.includes(word))
          }).map(file => ({ id: file._id, type: 'sharedDocuments', title: file.name,
            detail: [file.owner, file.role, file.shareMessage || file.friendMessage].filter(Boolean).join(' · '), path: file.openPath }))
          setGroups([{ type: 'sharedDocuments', items, total: items.length }])
          setIndexing(null)
        } else {
          setGroups(data.groups || []); setCategories(data.categories || []); setIndexing(data.indexing)
        }
        setBusy(false)
        if(data.indexing?.running)poll=setTimeout(load,1800)
      }catch(error){if(!controller.signal.aborted&&serial.current===generation){setError(error.message);setBusy(false)}}
    }
    setBusy(true);timer=setTimeout(load,250)
    return()=>{controller.abort();clearTimeout(timer);clearTimeout(poll)}
  },[query,open,token,trash,indexRevision,scope,overdue,hiddenFeatures,definitionScope])
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const actionTerms = terms.filter(term => !['a','an','the','to','how','do','i','can'].includes(term))
  const actions = ACTIONS.filter(([id, feature, title, detail, keywords]) => featureVisible(hiddenFeatures, feature) &&
    actionTerms.every(term => (title + ' ' + keywords).toLowerCase().includes(term)))
    .map(([id, , title, detail]) => ({ id, type: 'actions', title, detail }))
  const pageResults=PAGES.filter(page=>featureVisible(hiddenFeatures,page[0])&&(!terms.length||terms.every(term=>page.join(' ').toLowerCase().includes(term)))).map(([route,title,detail])=>({id:route,type:'pages',title,detail,route}))
  const shortcutResults=terms.length&&featureVisible(hiddenFeatures,'shortcuts')?SHORTCUTS.filter(item=>shortcutVisible(hiddenFeatures,item)&&terms.every(term=>`${item.label} ${item.scope} ${item.keys}`.toLowerCase().includes(term))).map(item=>({id:item.id,type:'shortcuts',title:item.label,detail:item.keys,route:'shortcuts'})):[]
  const campusResults=query.trim().length>=2&&!campus.hideTxstEvents?(campus.events||[]).filter(item=>item.url&&!(campus.hiddenCalendarIds||[]).includes(`txst:${item.id}`)&&terms.every(term=>JSON.stringify(item).toLowerCase().includes(term))).map(item=>({type:'campus',id:String(item.id),title:item.name||'University event',detail:String(item.description||'Public campus event').replace(/<[^>]*>/g,'').slice(0,200),url:item.url})):[]
  const matchingTerms = canLookUpFeatures && (definitionScope || (scope === 'all' && query.trim().length >= 2))
    ? findFeatureTerms(query, hiddenFeatures) : []
  const definitions = { type: 'definitions', items: (definitionScope ? matchingTerms : matchingTerms.slice(0, 8)).map(item => ({
    id: item.id, type: 'definitions', title: item.title, detail: item.definition, route: 'tutorial/glossary/' + item.id,
  })) }
  const sections=(definitionScope ? [definitions] : scope === 'all' ? [{type:'actions',items:actions},{type:'pages',items:pageResults},definitions,{type:'shortcuts',items:shortcutResults},...groups,{type:'categories',items:categories},{type:'campus',items:campusResults}] : groups.filter(group => group.type === (scope === 'shared' ? 'sharedDocuments' : scope))).filter(group=>!searchFeatures[group.type]||featureVisible(hiddenFeatures,searchFeatures[group.type]))
  const results=sections.flatMap(group=>group.items),activeIndex=Math.min(active,Math.max(0,results.length-1))
  useEffect(()=>{if(open)root.current?.querySelector(`[data-search-index="${activeIndex}"]`)?.scrollIntoView({block:'nearest'})},[activeIndex,open])
  const choose=async (result,event)=>{if(result.type==='actions'||(!event?.ctrlKey&&!event?.metaKey))close();try{await onChoose(result,event)}catch(error){setOpen(true);setError(error.message)}}
  const more=async group=>{
    const generation=serial.current
    setBusy(true);setError('')
    try{const response=await fetch('/api/search?' + params(group.type, group.offset + group.items.length),{headers:{Authorization:`Bearer ${token}`}}),data=await readApiJson(response);if(generation!==serial.current)return;if(!response.ok)throw new Error(data.message||'Could not load more results.');const next=data.groups?.[0];if(next)setGroups(previous=>previous.map(value=>value.type===group.type?{...next,offset:group.offset,items:[...value.items,...next.items]}:value))}catch(error){if(generation===serial.current)setError(error.message)}finally{if(generation===serial.current)setBusy(false)}
  }
  const reindex=async()=>{
    setBusy(true);setError('')
    try{const response=await fetch('/api/search/reindex',{method:'POST',headers:{Authorization:`Bearer ${token}`}}),data=await readApiJson(response);if(!response.ok)throw new Error(data.message||'Could not rebuild file search.');setIndexRevision(value=>value+1)}catch(error){setError(error.message)}finally{setBusy(false)}
  }
  if(!open)return null
  let resultIndex=0
  return createPortal(<div className="global-search-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}><section ref={root} role="dialog" aria-modal="true" aria-label="Search the entire platform" className="global-search-dialog" onKeyDown={event=>{
    if(event.key==='Tab'){const controls=[...root.current.querySelectorAll('input:not(:disabled),select:not(:disabled),button:not(:disabled)')];if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls.at(-1)?.focus()}else if(!event.shiftKey&&document.activeElement===controls.at(-1)){event.preventDefault();controls[0]?.focus()}return}
    if(event.target!==input.current)return
    if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();setActive(previous=>results.length?(previous+(event.key==='ArrowDown'?1:-1)+results.length)%results.length:0)}
    if(event.key==='Enter'&&results[activeIndex]){event.preventDefault();choose(results[activeIndex])}
  }}><div className="global-search-input"><Search size={21}/><input ref={input} role="combobox" aria-label="Search everything" aria-expanded="true" aria-controls={`${id}-results`} aria-activedescendant={results.length?`${id}-${activeIndex}`:undefined} autoComplete="off" placeholder={definitionScope ? 'Look up a feature or term…' : 'Search tasks, files, events, jobs, and features…'} maxLength={160} value={query} onChange={event=>setQuery(event.target.value)}/>{busy&&<Loader2 size={17} className="global-search-spinner"/>}<button type="button" onClick={close} aria-label="Close global search"><X size={18}/></button></div>
    <div className="global-search-options">
      <label>Search in<select value={scope} onChange={event => setScope(event.target.value)}>
        {Object.entries(SCOPES).filter(([value]) => scopeAvailable(value)).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        {canLookUpFeatures && <option value="definitions">Feature definitions</option>}
      </select></label>
      {scope === 'tasks' && <label><input type="checkbox" checked={overdue} onChange={event => setOverdue(event.target.checked)}/>Overdue only</label>}
      {(scope === 'all' || scope === 'documents') && <>
        <label><input type="checkbox" checked={trash} onChange={event => setTrash(event.target.checked)}/>Include trashed files</label>
        <button type="button" disabled={busy||indexing?.running} onClick={reindex}>Reindex file contents</button>
      </>}
      {scope === 'shared' && <span>Search shared file names, senders, and share messages.</span>}
    </div>
    {!definitionScope && <SavedSearchControls token={token} search={search} canSave={scopeAvailable(scope) && searchable && query.trim().split(/\s+/).length <= 12}
      scopes={SCOPES} scopeAvailable={scopeAvailable} onUse={item => {
        setQuery(item.query); setScope(item.scope); setTrash(item.trash); setOverdue(item.overdue)
        setIndexRevision(value => value + 1)
        input.current?.focus()
      }}/>}
    {error&&<p role="alert" className="global-search-error">{error}</p>}
    <div id={`${id}-results`} role="listbox" aria-label="Search results" className="global-search-results">{sections.filter(group=>group.items.length).map(group=><div key={group.type} role="group" aria-label={LABELS[group.type]}><h3>{LABELS[group.type]}{group.total!==undefined&&<span>{group.total}</span>}</h3>{group.items.map(result=>{const index=resultIndex++;return <button type="button" role="option" aria-selected={index===activeIndex} id={`${id}-${index}`} data-search-index={index} key={`${result.type}:${result.id}`} onMouseMove={()=>setActive(index)} onClick={event=>choose(result,event)}><span><strong>{result.title}{result.trashed?' · Trash':result.archived?' · Archived':''}</strong><small>{result.detail}</small></span><ArrowUpRight size={14}/></button>})}{group.hasMore&&<button type="button" className="global-search-more" disabled={busy} onClick={()=>more(group)}>Load more {LABELS[group.type].toLowerCase()}</button>}</div>)}{!definitionScope&&query.trim().length===1&&<p className="global-search-empty">Type at least two characters to search saved records.</p>}{searchable&&!busy&&!results.length&&<p className="global-search-empty">No matches. Try a different query or filter.</p>}</div>
    <footer><span><kbd>↑</kbd><kbd>↓</kbd> navigate · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close</span><span role="status">{indexing?.running?`Indexing files ${indexing.processed} / ${indexing.total}…`:'Ctrl / Cmd + K'}</span></footer>{indexing&&(indexing.failed||indexing.empty||indexing.unsupported||indexing.error)&&<p className="global-search-coverage">{indexing.failed||0} files could not be indexed; {indexing.empty||0} have no readable text; {indexing.unsupported||0} use unsupported content formats. Their names, tags and saved text annotations remain searchable. Images, scanned handwriting, audio and video need transcription/OCR; unsaved editor text is not indexed.</p>}
  {!definitionScope && <p className="global-search-coverage">Search covers saved, readable text. Scanned images, handwriting, audio and video require OCR or transcription. Unsaved edits and account credentials are not searched.</p>}</section></div>,document.fullscreenElement||document.body)
}
