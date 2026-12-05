import { featureVisible } from '../lib/featureVisibility'
import {downloadBlob} from '../lib/documentFormats'
import { useEffect, useRef, useState } from 'react'
import { Plus, X, Layout, Grid, Layers, Lock, Unlock, Settings, Download, Upload, Undo2, Redo2, Maximize2, Minimize2, ChevronLeft, ChevronRight, Pencil, Check } from 'lucide-react'
import WorkspaceProfiles from './WorkspaceProfiles'
import useShortcuts from '../hooks/useShortcuts'
import WorkspaceWindow from './WorkspaceWindow'
import WorkflowTools from './WorkflowTools'
import useTxstEvents from '../hooks/useTxstEvents'
import { TOOLS, defaultWorkspace, importWorkspace, paneFor, templateWindows, windowFor, workspaceId } from '../lib/workspace'
import './WorkflowWorkspace.css'

export default function WorkflowWorkspace({open,token,store,navigationPins,keyboardEnabled=true,hiddenFeatures,localEntries,...toolProps}){
  const available = route => featureVisible(hiddenFeatures, route)
  const [toolQuery, setToolQuery] = useState('')
  const query = toolQuery.trim().toLowerCase()
  const availableTools = Object.entries(TOOLS).filter(([type, tool]) =>
    available(type) && (tool.label + ' ' + tool.description).toLowerCase().includes(query)
  )
  const calendarEnabled = open && available('calendar')
  const visibleWindows = windows => windows.map(win => ({
    ...win, panes: win.panes.filter(pane => available(pane.type)),
  })).filter(win => win.panes.length)
  const local = Array.isArray(localEntries)
  const {campus,refreshCampus,changeVisibility}=useTxstEvents(token,calendarEnabled&&!local)
  const { layout, change, status, error, ready, active } = store
  const [bounds,setBounds]=useState({width:1200,height:1000,visibleHeight:640}),[mobile,setMobile]=useState(false),[focused,setFocused]=useState(false),[locked,setLocked]=useState(false),[catalog,setCatalog]=useState(null),[paneMover,setPaneMover]=useState(null),[settingsOpen,setSettingsOpen]=useState(false),[rename,setRename]=useState(null),[title,setTitle]=useState(''),[notice,setNotice]=useState(''),[confirmation,setConfirmation]=useState(null),[calendarEntries,setCalendarEntries]=useState([]),[calendarLoading,setCalendarLoading]=useState(false),[calendarError,setCalendarError]=useState(''),[historyVersion,setHistoryVersion]=useState(0)
  const viewport=useRef(null),stage=useRef(null),upload=useRef(null),undo=useRef([]),redo=useRef([]),layoutRef=useRef(layout),loadedCalendar=useRef(false),calendarController=useRef(null),root=useRef(null)
  layoutRef.current=layout
  useEffect(() => {
    undo.current = []
    redo.current = []
    setHistoryVersion(value => value + 1)
    setCatalog(null)
    setPaneMover(null)
    setRename(null)
    setConfirmation(null)
    setNotice('')
    viewport.current?.scrollTo({ top: 0, left: 0 })
  }, [active?.id, ready])
  const tab=layout?.tabs.find(item=>item.id===layout.activeTabId)
  const commit=(updater,{record=true}={})=>change(previous=>{
    const next=typeof updater==='function'?updater(previous):updater;if(!next||next===previous)return previous
    if(record){undo.current=[...undo.current.slice(-24),previous];redo.current=[];setHistoryVersion(value=>value+1)}
    return next
  })
  const updateTab=(tabId,updater,options)=>commit(previous=>({...previous,tabs:previous.tabs.map(item=>item.id===tabId?updater(item):item)}),options)
  const updateWindow=(tabId,windowId,changes,options)=>updateTab(tabId,current=>({...current,windows:current.windows.map(item=>item.id===windowId?{...item,...changes}:item)}),options)
  const focusWindow=(tabId,windowId)=>{
    const current=layoutRef.current?.tabs.find(item=>item.id===tabId)
    if(!current||current.activeWindowId===windowId)return
    updateTab(tabId,item=>({...item,activeWindowId:windowId}),{record:false})
  }
  const refreshCalendar=async()=>{
    if(local)return
    calendarController.current?.abort();const controller=new AbortController();calendarController.current=controller;setCalendarLoading(true);setCalendarError('')
    try{const response=await fetch('/api/calendar-entries',{headers:{Authorization:`Bearer ${token}`},signal:controller.signal}),data=await response.json();if(!response.ok)throw new Error(data.message||'Could not load calendar.');if(!controller.signal.aborted){setCalendarEntries(data);loadedCalendar.current=true}}
    catch(error){if(error.name!=='AbortError')setCalendarError(error.message)}finally{if(!controller.signal.aborted)setCalendarLoading(false)}
  }
  useEffect(()=>{if(calendarEnabled)refreshCalendar()},[calendarEnabled,token])
  useEffect(()=>{
    const changed=()=>{if(calendarEnabled)refreshCalendar()}
    window.addEventListener('calendar-changed',changed)
    return()=>window.removeEventListener('calendar-changed',changed)
  },[calendarEnabled,token])
  useEffect(()=>()=>calendarController.current?.abort(),[])
  useEffect(()=>{
    if(!open||!ready)return
    const measure=()=>{if(!stage.current?.clientWidth)return;setMobile(window.innerWidth<1025);setBounds({width:stage.current.clientWidth,height:layoutRef.current?.preferences.canvasHeight||1000,visibleHeight:Math.max(260,viewport.current?.clientHeight||640)})}
    measure();const observer=new ResizeObserver(measure);observer.observe(stage.current);if(viewport.current)observer.observe(viewport.current);window.addEventListener('resize',measure)
    return()=>{observer.disconnect();window.removeEventListener('resize',measure)}
  },[open,ready,focused,layout?.preferences.canvasHeight])
  useEffect(()=>{if(!focused)return;const before=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=before}},[focused])
  useEffect(()=>{if(!open)setFocused(false)},[open])
  const newTab=(preset=null)=>{
    const current=layoutRef.current;if(!current||current.tabs.length>=8){setNotice('Up to eight workflow tabs are supported.');return}
    const windows=preset?templateWindows(preset,bounds.width):[],next={id:workspaceId(),title:preset?{planning:'Daily planning',research:'Research desk',minimal:'Minimal focus'}[preset]:`Workspace ${current.tabs.length+1}`,windows,activeWindowId:windows[0]?.id||null}
    commit(previous=>({...previous,tabs:[...previous.tabs,next],activeTabId:next.id}));setCatalog(null);setNotice(preset?'New workflow created from the preset. Your existing tabs are preserved.':'New workflow tab created. Add a window to get started.')
  }
  const addTool=type=>{
    if(locked||!tab||!available(type))return
    if(catalog?.windowId){const win=tab.windows.find(win=>win.id===catalog.windowId);if(!win||win.panes.length>=6){setNotice('Each window supports up to six tool tabs.');return}const pane=paneFor(type);updateWindow(tab.id,win.id,{panes:[...win.panes,pane],activePaneId:pane.id})}
    else{if(tab.windows.length>=10){setNotice('Each workflow supports up to ten windows.');return}const win=windowFor(type,tab.windows.length);win.width=Math.min(520,Math.max(280,bounds.width-48));updateTab(tab.id,item=>({...item,windows:[...item.windows,win],activeWindowId:win.id}))}
    setCatalog(null)
  }
  useEffect(() => { if (!catalog) setToolQuery('') }, [catalog])
  const closeWindow=(tabId,windowId)=>updateTab(tabId,item=>({...item,windows:item.windows.filter(win=>win.id!==windowId),activeWindowId:item.windows.filter(win=>win.id!==windowId).at(-1)?.id||null}))
  const closePane=(tabId,windowId,paneId)=>{
    const current=layoutRef.current.tabs.find(item=>item.id===tabId),win=current?.windows.find(item=>item.id===windowId);if(!win)return
    if(win.panes.length===1){closeWindow(tabId,windowId);return}
    const panes=win.panes.filter(pane=>pane.id!==paneId);updateWindow(tabId,windowId,{panes,activePaneId:win.activePaneId===paneId?panes[0].id:win.activePaneId})
  }
  const detach=(tabId,windowId,paneId)=>{
    const current=layoutRef.current.tabs.find(item=>item.id===tabId),win=current?.windows.find(item=>item.id===windowId)
    if(!win||win.panes.length===1){setNotice('This tool already has its own window.');return}
    if(current.windows.length>=10){setNotice('Each workflow supports up to ten windows.');return}
    const pane=win.panes.find(item=>item.id===paneId),next={...windowFor(pane.type,current.windows.length),panes:[pane],activePaneId:pane.id}
    updateTab(tabId,item=>({...item,windows:[...item.windows.map(value=>value.id===windowId?{...value,panes:value.panes.filter(pane=>pane.id!==paneId),activePaneId:value.activePaneId===paneId?value.panes.find(pane=>pane.id!==paneId).id:value.activePaneId}:value),next],activeWindowId:next.id}))
  }
  const dropPane=(tabId,targetWindowId,payload,beforePaneId)=>{
    let data;try{data=JSON.parse(payload)}catch{return}
    const current=layoutRef.current.tabs.find(item=>item.id===tabId),source=current?.windows.find(item=>item.id===data.windowId),target=current?.windows.find(item=>item.id===targetWindowId),pane=source?.panes.find(item=>item.id===data.paneId)
    if(!pane||!target)return
    if(source.id===target.id){
      if(beforePaneId===pane.id)return
      const panes=target.panes.filter(item=>item.id!==pane.id),index=panes.findIndex(item=>item.id===beforePaneId);panes.splice(index<0?panes.length:index,0,pane);updateWindow(tabId,target.id,{panes,activePaneId:pane.id});return
    }
    if(target.panes.length>=6){setNotice('Each window supports up to six tool tabs.');return}
    updateTab(tabId,item=>({...item,activeWindowId:target.id,windows:item.windows.flatMap(win=>win.id===source.id?(win.panes.length===1?[]:[{...win,panes:win.panes.filter(value=>value.id!==pane.id),activePaneId:win.activePaneId===pane.id?win.panes.find(value=>value.id!==pane.id).id:win.activePaneId}]):[win.id===target.id?{...win,panes:[...win.panes,pane],activePaneId:pane.id}:win])}))
  }
  const arrange=kind=>{
    if(locked||!tab)return
    const visible=visibleWindows(tab.windows).filter(win=>!win.minimized);if(!visible.length)return
    const columns=Math.min(Math.max(1,Math.floor(bounds.width/300)),Math.ceil(Math.sqrt(visible.length))),rows=Math.ceil(visible.length/columns)
    const canvasHeight=[720,1000,1400].find(height=>height>=Math.max(layout.preferences.canvasHeight,rows*234+14))||1400
    const width=(bounds.width-14*(columns+1))/columns,height=Math.min(450,(canvasHeight-14*(rows+1))/rows)
    let index=0
    commit(previous=>({...previous,preferences:{...previous.preferences,canvasHeight},tabs:previous.tabs.map(item=>item.id===tab.id?{...item,windows:item.windows.map(win=>{if(win.minimized)return win;const position=index++;return {...win,maximized:false,...(kind==='tile'?{x:14+(position%columns)*(width+14),y:14+Math.floor(position/columns)*(height+14),width:Math.max(280,width),height:Math.max(220,height)}:{x:16+position*30,y:16+position*30,width:Math.min(580,bounds.width-40),height:440})}})}:item)}))
    viewport.current?.scrollTo({top:0,behavior:'smooth'})
  }
  const history=direction=>{
    if(locked)return
    const source=direction==='undo'?undo:redo,target=direction==='undo'?redo:undo;if(!source.current.length)return
    const snapshot=source.current.at(-1),notes=new Map(layoutRef.current.tabs.flatMap(tab=>tab.windows.flatMap(win=>win.panes.filter(pane=>pane.type==='notes').map(pane=>[pane.id,pane.note]))))
    const next={...snapshot,tabs:snapshot.tabs.map(tab=>({...tab,windows:tab.windows.map(win=>({...win,panes:win.panes.map(pane=>notes.has(pane.id)?{...pane,note:notes.get(pane.id)}:pane)}))}))}
    source.current=source.current.slice(0,-1);target.current=[...target.current,layoutRef.current];change(next);setHistoryVersion(value=>value+1);setNotice(direction==='undo'?'Layout change undone.':'Layout change restored.')
  }
  const exportLayout=async()=>{try{const saved=await downloadBlob(new Blob([JSON.stringify(layout,null,2)],{type:'application/json'}),'assignment-tracker-workspace.json');if(saved)setNotice('Exported your layout and workflow notes. Tasks and document contents are not included.')}catch(error){setNotice(error.message||'Could not export your layout.')}}
  const importLayout=async file=>{if(!file)return;try{if(file.size>250000)throw new Error('Choose a layout file under 250 KB.');const value=importWorkspace(JSON.parse(await file.text()));setConfirmation({label:'Replace this workspace with the imported layout and notes? Current changes can be restored with Undo.',run:()=>{commit(value);setConfirmation(null);setNotice('Workspace layout imported.')}})}catch(error){setNotice(error.message)}}
  const moveTab=(tabId,offset)=>commit(previous=>{const tabs=[...previous.tabs],index=tabs.findIndex(item=>item.id===tabId),next=index+offset;if(index<0||next<0||next>=tabs.length)return previous;[tabs[index],tabs[next]]=[tabs[next],tabs[index]];return {...previous,tabs}})
  useShortcuts('Workspace',{'workspace-new':()=>{if(locked)return false;setCatalog({windowId:null})},'workspace-tile':()=>arrange('tile'),'workspace-focus':()=>setFocused(value=>!value),'workspace-undo':()=>history('undo'),'workspace-redo':()=>history('redo'),'workspace-dismiss':()=>{if(paneMover){setPaneMover(null);return}if(confirmation){setConfirmation(null);return}if(rename){setRename(null);return}if(catalog){setCatalog(null);return}if(settingsOpen){setSettingsOpen(false);return}if(focused){setFocused(false);return}return false}},open&&keyboardEnabled)
  if(!ready)return open?<div className="workflow-loading" role="status">Loading your workspace…</div>:null
  return <section ref={root} hidden={!open} className={`workflow-workspace${focused?' is-fullscreen':''} density-${layout.preferences.density}`} aria-label="Customizable workflow workspace">
    <header className="workflow-toolbar"><div><Layout size={17}/><div><strong>Workspace studio</strong><small>{status==='saved'?'All changes saved':status==='saving'?'Saving…':status==='unsaved'?'Saving shortly…':status==='conflict'?'Conflicting saved layout':status==='loading'?'Loading…':'Local draft preserved'} · {visibleWindows(tab?.windows || []).length} windows</small></div></div><div><button disabled={locked} type="button" onClick={()=>setCatalog(catalog?null:{windowId:null})}><Plus size={14}/>Add window</button><button disabled={locked||mobile} type="button" onClick={()=>arrange('tile')} title="Tile windows"><Grid size={14}/><span>Tile</span></button><button disabled={locked||mobile} type="button" onClick={()=>arrange('cascade')} title="Cascade windows"><Layers size={14}/></button><button disabled={locked||!undo.current.length} type="button" onClick={()=>history('undo')} aria-label="Undo layout change"><Undo2 size={14}/></button><button disabled={locked||!redo.current.length} type="button" onClick={()=>history('redo')} aria-label="Redo layout change"><Redo2 size={14}/></button><button type="button" aria-pressed={locked} onClick={()=>{setLocked(value=>!value);setCatalog(null)}} title={locked?'Unlock layout':'Lock layout'}>{locked?<Lock size={14}/>:<Unlock size={14}/>}</button><button type="button" aria-expanded={settingsOpen} onClick={()=>setSettingsOpen(value=>!value)} title="Workspace settings"><Settings size={14}/></button><button type="button" aria-pressed={focused} title={focused?'Exit focus view':'Full-screen workspace'} onClick={()=>setFocused(value=>!value)}>{focused?<Minimize2 size={14}/>:<Maximize2 size={14}/>}</button></div></header>
    {!local&&<WorkspaceProfiles store={store} navigationPins={navigationPins} hiddenFeatures={hiddenFeatures} width={bounds.width}
      locked={locked} onConfirm={(label, operation) => setConfirmation({ label, run: () => { operation(); setConfirmation(null) } })}/>}
    <div className="workflow-tabs" role="tablist" aria-label="Workflow tabs">{layout.tabs.map((item,index)=><div key={item.id} className={item.id===tab.id?'is-active':''}><button type="button" role="tab" id={`workflow-desktop-tab-${item.id}`} aria-controls={`workflow-desktop-${item.id}`} tabIndex={item.id===tab.id?0:-1} onKeyDown={event=>{if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?layout.tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+layout.tabs.length)%layout.tabs.length;commit(previous=>({...previous,activeTabId:layout.tabs[next].id}),{record:false});setCatalog(null);document.getElementById('workflow-desktop-tab-'+layout.tabs[next].id)?.focus()}} aria-selected={item.id===tab.id} onClick={()=>{commit(previous=>({...previous,activeTabId:item.id}),{record:false});setCatalog(null);viewport.current?.scrollTo({top:0})}} draggable={!locked} onDragStart={event=>event.dataTransfer.setData('application/x-workflow-tab',item.id)} onDragOver={event=>{if(!locked&&event.dataTransfer.types.includes('application/x-workflow-tab'))event.preventDefault()}} onDrop={event=>{if(locked)return;const sourceId=event.dataTransfer.getData('application/x-workflow-tab');commit(previous=>{const source=previous.tabs.find(value=>value.id===sourceId);if(!source||source.id===item.id)return previous;const tabs=previous.tabs.filter(value=>value.id!==sourceId);tabs.splice(tabs.findIndex(value=>value.id===item.id),0,source);return {...previous,tabs}})}}>{item.title}</button>{item.id===tab.id&&<><button disabled={locked||index===0} type="button" aria-label="Move workflow tab left" onClick={()=>moveTab(item.id,-1)}><ChevronLeft size={11}/></button><button disabled={locked||index===layout.tabs.length-1} type="button" aria-label="Move workflow tab right" onClick={()=>moveTab(item.id,1)}><ChevronRight size={11}/></button><button disabled={locked} type="button" aria-label="Rename workflow tab" onClick={()=>{setRename(item.id);setTitle(item.title)}}><Pencil size={11}/></button></>}<button disabled={locked||layout.tabs.length===1} type="button" aria-label={`Close ${item.title} workflow`} onClick={()=>setConfirmation({label:`Close ${item.title} and its window notes? Tasks and files remain. Undo can restore this layout.`,run:()=>{commit(previous=>{const tabs=previous.tabs.filter(value=>value.id!==item.id);return {...previous,tabs,activeTabId:previous.activeTabId===item.id?tabs[0].id:previous.activeTabId}});setConfirmation(null)}})}><X size={11}/></button></div>)}<button type="button" disabled={locked||layout.tabs.length>=8} onClick={()=>newTab()} aria-label="New workflow tab"><Plus size={15}/></button></div>
    {rename&&<form className="workflow-inline-form" onSubmit={event=>{event.preventDefault();if(title.trim()){updateTab(rename,item=>({...item,title:title.trim()}));setRename(null)}}}><label>Workflow name<input autoFocus maxLength={60} value={title} onChange={event=>setTitle(event.target.value)}/></label><button type="submit" disabled={!title.trim()}><Check size={13}/>Save</button><button type="button" onClick={()=>setRename(null)}>Cancel</button></form>}
    {paneMover&&<div className="workflow-inline-form"><span>Move this tool tab to a window:</span>{(layout.tabs.find(item=>item.id===paneMover.tabId)?.windows||[]).filter(win=>win.id!==paneMover.windowId&&win.panes.length<6).map(win=><button disabled={locked} type="button" key={win.id} onClick={()=>{dropPane(paneMover.tabId,win.id,JSON.stringify(paneMover));setPaneMover(null)}}>{TOOLS[win.panes.find(pane=>pane.id===win.activePaneId)?.type||win.panes[0].type].label} · {win.panes.length} tabs</button>)}<button type="button" onClick={()=>setPaneMover(null)}>Cancel</button><small>Use Add window first if there is no available target.</small></div>}
    {error&&<div className="workflow-save-error" role="alert"><span>{error}</span><button type="button" onClick={()=>setConfirmation({label:'Reload the saved workspace and discard this local layout draft?',run:()=>{store.reload();setConfirmation(null)}})}>Reload saved</button><button type="button" onClick={()=>setConfirmation({label:'Save your current layout over the latest server version? Changes from another session may be replaced.',run:()=>{store.keepLocal();setConfirmation(null)}})}>Save this version</button></div>}
    {confirmation&&<div className="workflow-confirm" role="alert"><span>{confirmation.label}</span><button type="button" onClick={confirmation.run}>Confirm</button><button type="button" onClick={()=>setConfirmation(null)}>Cancel</button></div>}
    {catalog && <section className="workflow-toolbox" aria-label="Add a workspace tool">
      <div><strong>{catalog.windowId ? 'Add a tool tab to this window' : 'Add a window'}</strong><button type="button" aria-label="Close tool picker" onClick={() => setCatalog(null)}><X size={14}/></button></div>
      <label className="workflow-tool-search">Find a tool<input type="search" value={toolQuery} onChange={event => setToolQuery(event.target.value)}/></label>
      <div>{availableTools.map(([type, tool]) => <button type="button" key={type} onClick={() => addTool(type)}>
        <strong>{tool.label}</strong><span>{tool.description}</span>
      </button>)}
      {!availableTools.length && <p role="status">No tools match your search.</p>}</div>
    </section>}
    {settingsOpen&&<section className="workflow-settings" aria-label="Workspace layout settings"><div><label><input type="checkbox" checked={layout.preferences.snap} disabled={locked} onChange={event=>commit(previous=>({...previous,preferences:{...previous.preferences,snap:event.target.checked}}))}/>Snap windows to grid and edges</label><label><input type="checkbox" checked={layout.preferences.grid} onChange={event=>commit(previous=>({...previous,preferences:{...previous.preferences,grid:event.target.checked}}))}/>Show canvas grid</label><label>Density<select value={layout.preferences.density} onChange={event=>commit(previous=>({...previous,preferences:{...previous.preferences,density:event.target.value}}))}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label><label>Canvas height<select value={layout.preferences.canvasHeight} disabled={locked} onChange={event=>commit(previous=>({...previous,preferences:{...previous.preferences,canvasHeight:Number(event.target.value)}}))}>{[720,1000,1400].map(height=><option key={height} value={height}>{height} px</option>)}</select></label></div><div className="workflow-presets"><span>New workflow from preset:</span>{['planning','research','minimal'].map(preset=><button type="button" key={preset} disabled={locked||layout.tabs.length>=8} onClick={()=>newTab(preset)}>{preset==='planning'?'Daily planning':preset==='research'?'Research desk':'Minimal focus'}</button>)}</div><div><button type="button" onClick={exportLayout}><Download size={13}/>Export layout & notes</button><button type="button" disabled={locked} onClick={()=>upload.current?.click()}><Upload size={13}/>Import layout</button><button type="button" disabled={locked} onClick={()=>setConfirmation({label:'Reset this profile’s tabs and notes to the starter layout? Undo can restore the current layout.',run:()=>{commit(defaultWorkspace());setConfirmation(null)}})}>Reset workspace layout</button><input hidden type="file" accept=".json,application/json" ref={upload} onChange={event=>{importLayout(event.target.files[0]);event.target.value=''}}/></div></section>}
    <div className="workflow-canvas-viewport" ref={viewport}><div ref={stage} className={`workflow-stage${layout.preferences.grid?' show-grid':''}${locked?' is-locked':''}`} style={{height:mobile?'auto':layout.preferences.canvasHeight}}>{layout.tabs.map(workflow=><div key={active.id+':'+workflow.id} id={`workflow-desktop-${workflow.id}`} role="tabpanel" aria-labelledby={`workflow-desktop-tab-${workflow.id}`} className="workflow-desktop" hidden={workflow.id!==tab.id}>{visibleWindows(workflow.windows).map((win,index)=><WorkspaceWindow key={win.id} win={win} bounds={bounds} active={workflow.activeWindowId===win.id&&workflow.id===tab.id} zIndex={workflow.activeWindowId===win.id?100:10+index} snap={layout.preferences.snap} locked={locked} mobile={mobile} onFocus={()=>focusWindow(workflow.id,win.id)} onChange={changes=>{updateWindow(workflow.id,win.id,changes);if(changes.maximized)viewport.current?.scrollTo({top:0,behavior:'smooth'})}} onClose={()=>{closeWindow(workflow.id,win.id);setNotice('Window closed. Undo restores its tool tabs and notes.')}} onAddPane={()=>setCatalog({windowId:win.id})} onClosePane={paneId=>{closePane(workflow.id,win.id,paneId);setNotice('Tool tab closed. Undo restores it.')}} onDetach={paneId=>detach(workflow.id,win.id,paneId)} onMovePane={paneId=>setPaneMover({tabId:workflow.id,windowId:win.id,paneId})} onDropPane={(payload,before)=>dropPane(workflow.id,win.id,payload,before)} renderPane={(pane,active)=><WorkflowTools {...toolProps} local={local} token={token} pane={pane} canvasTasksEnabled={available('tasks')} onOpenTask={task=>{setFocused(false);toolProps.onOpenTask(task)}} onOpenDocument={(id,event)=>{if(!event?.ctrlKey&&!event?.metaKey)setFocused(false);toolProps.onOpenDocument(id,event)}} onUpload={()=>{setFocused(false);toolProps.onUpload()}} active={active&&open} keyboardEnabled={keyboardEnabled&&open} tasks={toolProps.tasks} campus={campus} onRefreshCampus={refreshCampus} onCalendarVisibility={changeVisibility} calendarEntries={local?localEntries:calendarEntries} entries={local?localEntries:calendarEntries} calendarLoading={calendarLoading} calendarError={calendarError} onRefreshCalendar={refreshCalendar} onNoteChange={note=>updateWindow(workflow.id,win.id,{panes:layoutRef.current.tabs.find(item=>item.id===workflow.id).windows.find(item=>item.id===win.id).panes.map(item=>item.id===pane.id?{...item,note}:item)},{record:false})}/>}/>)}{!workflow.windows.length&&<div className="workflow-empty-desktop"><Layout size={36}/><h3>Build your own workspace</h3><p>Add tools as windows, group them into tabs, and arrange a workflow that fits how you work.</p><button type="button" disabled={locked} onClick={()=>setCatalog({windowId:null})}><Plus size={14}/>Add your first window</button></div>}</div>)}</div></div>
    <footer className="workflow-dock"><div><Layers size={14}/><span>{visibleWindows(tab.windows).filter(win=>!win.minimized).length} open · {visibleWindows(tab.windows).filter(win=>win.minimized).length} minimized</span>{visibleWindows(tab.windows).filter(win=>win.minimized).map(win=><button type="button" key={win.id} disabled={locked} onClick={()=>{updateWindow(tab.id,win.id,{minimized:false});focusWindow(tab.id,win.id)}}>{TOOLS[win.panes.find(pane=>pane.id===win.activePaneId)?.type||win.panes[0].type].label} ↑</button>)}</div><small>{mobile?'Stacked layout on smaller screens':locked?'Layout locked · Tools remain usable':'Drag headers to move · Drag corners to resize · Drag tool tabs between windows'}</small></footer>
    {notice&&<div className="workflow-notice" role="status"><span>{notice}</span><button type="button" onClick={()=>setNotice('')} aria-label="Dismiss workspace message"><X size={13}/></button></div>}
  </section>
}
