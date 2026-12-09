import {StudyPhoneButton} from './StudyPhone'
import DocumentCopyNote from './DocumentCopyNote'
import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react'
import { FileText, ChevronDown, ChevronLeft, ChevronRight, Pen, Highlighter, Type, Move, Eraser, Undo, Redo, Save, Download, Files, Settings, X, Maximize, Sun, Moon, LineChart, Calculator, Plus, Trash2, RotateCw, ZoomIn, ZoomOut, MessageSquare, SlidersHorizontal, Copy, PanelLeft, Loader2, Minimize2, Maximize2, TextSelect, Ruler, Scissors, Check } from 'lucide-react'
import PDFAnnotationKits from './PDFAnnotationKits'
import PDFEraserControls from './PDFEraserControls'
import PDFEditorClock from './PDFEditorClock'
import PDFStopwatch from './PDFStopwatch'
import PDFCountdown from './PDFCountdown'
import PDFFingerMode from './PDFFingerMode'
import PDFScrollSettings from './PDFScrollSettings'
import './PDFEditorChrome.css'
import { Layers, Palette, Share2 } from 'lucide-react'
import {openPageFaviconPicker} from '../lib/pageFavicon'
import {History} from 'lucide-react'

function DocumentName({ name, onRename, disabled }) {
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const input = useRef(null)
  const trigger = useRef(null)
  const restoreFocus = useRef(false)
  const editing = draft !== null

  useEffect(() => {
    if (editing) {
      input.current?.focus()
      input.current?.select()
    } else if (restoreFocus.current) {
      restoreFocus.current = false
      trigger.current?.focus()
    }
  }, [editing])

  const finish = () => {
    restoreFocus.current = true
    setDraft(null)
    setError('')
  }

  const submit = async event => {
    event.preventDefault()
    if (disabled || saving || !draft.trim()) return
    const nextName = draft.trim()
    if (nextName === name) { finish(); return }
    setSaving(true)
    setError('')
    try {
      await onRename(nextName)
      finish()
    } catch (failure) {
      setError(failure.message || 'Could not rename the document.')
    } finally {
      setSaving(false)
    }
  }

  if (!onRename) return <strong title={name}>{name || 'Document editor'}</strong>
  if (!editing) return <button ref={trigger} type="button" className="pc-rename-trigger"
    aria-label={`Rename ${name}`} title="Rename document" disabled={disabled}
    onClick={() => setDraft(name)}><strong>{name}</strong></button>

  return <form className="pc-rename-form" onSubmit={submit} data-keep-text-active
    onKeyDown={event => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      if (!saving) finish()
    }}>
    <input ref={input} aria-label="Document name" maxLength={120} value={draft} readOnly={saving}
      onChange={event => { setDraft(event.target.value); setError('') }} />
    <button type="submit" aria-label="Save document name" title="Save name"
      disabled={disabled || saving || !draft.trim()}>{saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}</button>
    <button type="button" aria-label="Cancel rename" title="Cancel rename" disabled={saving} onClick={finish}><X size={15} /></button>
    {error && <span className="pc-rename-error" role="alert">{error}</span>}
  </form>
}

const annotationTools=[['read','Select text',TextSelect],['pen','Pen',Pen],['highlighter','Highlight',Highlighter],['text','Text',Type],['select','Move',Move],['eraser','Erase',Eraser]]

const compactToolsKey = 'pdf-toolbar-compact-tools'
const previousDefaults = ['insert', 'pages', 'view', 'tools', 'side']
const hiddenByDefault = [
  ...previousDefaults, 'kits', 'sticky', 'stops', 'find', 'quick', 'tutorial',
  'lock', 'finger', 'scroll', 'clock', 'stopwatch', 'countdown',
  'document', 'phone', 'assistant', 'history', 'share', 'save',
]
function readCompactTools() {
  try {
    const saved = JSON.parse(localStorage.getItem(compactToolsKey))
    if (Array.isArray(saved)) {
      const keys = saved.filter(key => typeof key === 'string')
      if (keys.length !== previousDefaults.length || !previousDefaults.every(key => keys.includes(key))) return keys
    }
  } catch { /* Use defaults if storage is unavailable. */ }
  return hiddenByDefault
}

export default function PDFEditorChrome({doc,tools,pages,view,utilities,input,insert,onRuler,onStickyNote,onSearch,onTutorial,searchActions,bookView,onBookView,onQuickActions,whiteboardAppearance,onPresentation,readingCheckpoints,annotationKits,aiEnabled=true,showGlobalSearch=true, demo=false}){
  const searchable = []
  const savedViewLabel = readingCheckpoints ? 'Reading checkpoints' : 'Presentation stops'
  useEffect(() => {
    if (!searchActions) return
    searchActions.current = [
      ...annotationTools.map(([key,label]) => ({ label, description:'Annotation tool', active:tools.current===key, run:()=>{close();tools.onTool(key)} })),
      ...searchable,
      ...['Insert','Pages','View','More tools','Annotation color','Brush size','Scroll & glide'].map((label,index)=>({
        label, description:'Open controls', run:()=>{setCompact(false);setOpen(['insert','pages','view','tools','color','brush','scroll'][index])}
      })).filter(item=>item.label!=='Insert'&&!(doc.exportImage&&item.label==='Pages')),
      ...(onPresentation ? [{label:savedViewLabel,run:()=>{close();onPresentation()}}] : []),
      ...(annotationKits ? [{label:'Annotation kits',description:'Switch or edit saved tool kits',run:()=>setOpen('kits')}] : []),
      {label:'Sticky note',description:'Add an editable note',run:onStickyNote,disabled:!pages.canAdd},
      ...(onTutorial?[{label:'Tutorial',description:'Learn editor tools and shortcuts',run:onTutorial}]:[]),
      {label:'Insert',run:()=>{close();setCompact(false);requestAnimationFrame(()=>root.current?.querySelector('.insert-trigger')?.click())}},
      {label:'Document',run:()=>{setCompact(false);setOpen('document')}},
      {label:'Find',run:onSearch},
      {label:'Save',run:doc.onSave,disabled:doc.saveStatus==='saving'},
      ...(doc.onHistory?[{label:'Edit history',description:'See who changed the document and when',run:doc.onHistory}]:[]),
      ...(doc.onShare?[{label:'Share document',description:'Create or manage a share link',run:doc.onShare}]:[]),
      {label:'Free zoom',description:'Zoom around the pointer and select pages manually',active:view.freeZoom,run:view.onFreeZoom},
      {label:'Customize compact toolbar',run:()=>{setCompact(true);setOpen('compact-tools')}},
      {label:'Finger drawing',active:!input.scroll,run:()=>input.onChange(false)},
      {label:'Finger scrolling',active:input.scroll,run:()=>input.onChange(true)},
      {label:'Countdown timer',active:utilities.timer,run:()=>utilities.onTimer(!utilities.timer)},
      {label:'Stopwatch',active:utilities.stopwatch,run:()=>utilities.onStopwatch(!utilities.stopwatch)},
      ...(utilities.onAssistant?[{label:'AI assistant',active:utilities.assistantOpen,run:utilities.onAssistant}]:[]),
      {label:input.pageLocked?'Unlock page':'Lock page',description:'Finger drawing without scrolling',run:()=>input.onPageLock(!input.pageLocked)},
      ...['top','bottom','left','right'].map(position=>({label:`Toolbar ${position}`,description:'Move the toolbar',run:()=>view.onToolbarPosition(position)}))
    ].filter((item,index,items)=>items.findIndex(candidate=>candidate.label===item.label)===index)
  })
  const [open,setOpen]=useState(null),root=useRef(null),trigger=useRef(null),id=useId()
  const [narrowScreen,setNarrowScreen]=useState(()=>window.matchMedia('(max-width:760px), (max-height:500px) and (orientation:landscape)').matches)
  useEffect(()=>{
    const media=window.matchMedia('(max-width:760px), (max-height:500px) and (orientation:landscape)')
    const changed=()=>{setNarrowScreen(media.matches);setOpen(null)}
    media.addEventListener('change',changed)
    return()=>media.removeEventListener('change',changed)
  },[])
  const [compact,setCompact]=useState(()=>{try{return localStorage.getItem('pdf-toolbar-compact')==='true'}catch{return false}})
  useEffect(()=>{if(demo)return;try{localStorage.setItem('pdf-toolbar-compact',String(compact))}catch{}},[compact])
  const [hiddenCompactTools, setHiddenCompactTools] = useState(readCompactTools)
  useEffect(() => {
    if (demo) return
    try { localStorage.setItem(compactToolsKey, JSON.stringify(hiddenCompactTools)) } catch { /* Keep changes for this session. */ }
  }, [hiddenCompactTools])
  const toolVisible = key => !compact || !hiddenCompactTools.includes(key)
  const close=()=>setOpen(null)
  useEffect(()=>{
    if(!open)return
    const outside=event=>{if(!root.current?.contains(event.target))close()}
    document.addEventListener('pointerdown',outside,true)
    return()=>document.removeEventListener('pointerdown',outside,true)
  },[open])
  useEffect(()=>close(),[view.focus])
  useEffect(()=>close(),[view.toolbarPosition])
  const preferredEdge=view.toolbarPosition==='auto'?(view.focus?'bottom':'top'):view.toolbarPosition
  const toolbarEdge=narrowScreen&&['left','right'].includes(preferredEdge)?(view.focus?'bottom':'top'):preferredEdge
  const vertical=toolbarEdge==='left'||toolbarEdge==='right'
  useEffect(()=>{
    const toolbar=root.current?.querySelector('.pc-toolbar')
    if(!toolbar)return
    const measure=()=>{
      const height=`${toolbar.offsetHeight}px`
      root.current?.style.setProperty('--pdf-toolbar-height',height)
      root.current?.parentElement?.style.setProperty('--pdf-editor-toolbar-height',height)
      root.current?.parentElement?.style.setProperty('--pdf-header-height',`${root.current?.querySelector('.pc-header')?.offsetHeight||0}px`)
    }
    measure()
    const observer=new ResizeObserver(measure);observer.observe(toolbar)
    const header=root.current?.querySelector('.pc-header');if(header)observer.observe(header)
    return()=>observer.disconnect()
  },[view.focus,toolbarEdge,compact])
  const run=fn=>()=>{close();fn?.()}
  const iconButton=(Icon,label,fn,disabled=false,active=false)=><button type="button" className={`pc-button pc-icon${active?' is-active':''}`} title={label} aria-label={label} disabled={disabled} onClick={fn}><Icon size={17}/></button>
  const action=(Icon,label,fn,{disabled=false,active=false,danger=false,detail}={})=>{
    searchable.push({label,description:detail||'',disabled,active,run:run(fn)})
    return <button type="button" className={`pc-menu-action${danger?' is-danger':''}${active?' is-active':''}`} onClick={run(fn)} disabled={disabled}><Icon size={16}/><span>{label}{detail&&<small>{detail}</small>}</span>{active&&<i aria-label="Enabled"/>}</button>
  }
  const menu=(key,label,Icon,children,{left=false,custom=null,iconOnly=false}={})=><div className={`pc-menu-anchor${left?' is-left':''}${key==='scroll'?' pc-scroll-menu':''}`}>
    <button type="button" className={`pc-button${iconOnly?' pc-icon':''}${open===key||key==='tools'&&['calculate','function','graph','number-line','snippet'].includes(tools.current)?' is-active':''}`} aria-label={iconOnly?label:undefined} aria-expanded={open===key} aria-controls={open===key?`${id}-${key}`:undefined} onClick={event=>{trigger.current=event.currentTarget;setOpen(previous=>previous===key?null:key)}} title={label}>{iconOnly?<Icon size={16}/>:<>{custom||<><Icon size={16}/><span>{label}</span></>}<ChevronDown size={12}/></>}</button>
    {open===key&&<section id={`${id}-${key}`} className={`pc-popover pc-popover-${key}`} aria-label={label}><div className="pc-popover-title">{label}</div>{children}</section>}
  </div>
  const documentMenu=menu('document','Document',FileText,<>
    <DocumentCopyNote name={doc.copiedFromName}/>
    {action(Download,doc.downloading?'Exporting…':'Download annotated PDF',()=>doc.onDownload('pdf'),{disabled:doc.downloading,detail:'Include the current text boxes, ink, and inserts'})}
    {doc.onCarryover&&action(Copy,'Keep a copy for my workspace',doc.onCarryover,{disabled:doc.downloading,detail:'Save a PDF copy in this tab to import after signing in'})}
    {action(Download,'Download without annotations',()=>doc.onDownload('pdf-without-annotations'),{disabled:doc.downloading,detail:'Download the current PDF pages without editor ink, text, sticky notes, or inserts'})}
    {doc.exportImage&&action(Download,'Download edited PNG',doc.onDownload,{disabled:doc.downloading})}
    {doc.onCopyWithAnnotations&&action(Copy,'Create copy with annotations',doc.onCopyWithAnnotations,{disabled:doc.copying||pages.busy,detail:'Keep editable ink, text, sticky notes, and inserts in a separate document'})}
    {doc.onCleanCopy&&action(Copy,'Create copy without annotations',doc.onCleanCopy,{disabled:doc.copying||pages.busy,detail:'Keep the current pages and remove editor annotations from the copy'})}
    {doc.onCleanup&&action(Pen,'Clean up PDF',doc.onCleanup,{disabled:pages.busy,detail:'Use your comments to prepare and review text corrections'})}
    {utilities.onSettings&&<><hr/>{action(Settings,'Document settings',utilities.onSettings,{active:utilities.settingsOpen,detail:'Name, folder, tags and document actions'})}</>}
    {action(Pen,'Stylus setup',utilities.onStylus,{detail:'Button assignments and eraser preferences'})}
    <hr/>{action(X,'Close document',doc.onClose)}
  </>,{left:true})
  const viewMenu=menu('view','View',Maximize,<>
    {action(Minimize2,'Zen mode',view.onZen,{detail:'Hide everything and keep your current tool · Escape to exit'})}
    {action(SlidersHorizontal,'Editor layout',view.onVisibility,{detail:'Show or hide editor panels and controls'})}
    {!demo&&action(Palette,'Tab icon color',openPageFaviconPicker,{detail:'Customize this document’s browser tab'})}
    {onPresentation&&action(Files,savedViewLabel,onPresentation)}
    {whiteboardAppearance&&<>{whiteboardAppearance}<hr/></>}
    {!doc.exportImage&&!doc.whiteboard&&action(Files,'Book view',onBookView,{active:bookView,detail:'Read two pages side by side and flip through spreads'})}
    <label className="pc-field">Toolbar position<select value={view.toolbarPosition} onChange={event=>view.onToolbarPosition(event.target.value)}><option value="auto">Automatic</option><option value="top">Top</option><option value="bottom">Bottom</option><option value="left">Left · vertical</option><option value="right">Right · vertical</option></select></label>
    <div className="pc-zoom-controls">{iconButton(ZoomOut,'Zoom out',view.onZoomOut)}<span>{Math.round(view.scale*100)}%</span>{iconButton(ZoomIn,'Zoom in',view.onZoomIn)}</div>
    {action(ZoomIn,'Free zoom',view.onFreeZoom,{active:view.freeZoom,detail:'Zoom around the pointer or pinch. Select a page when you want to edit it.'})}
    {action(Maximize,'Fit page width',view.onFit)}{action(RotateCw,'Rotate view',view.onRotate)}<hr/>
    {!doc.exportImage&&!doc.whiteboard&&action(Files,'Continuous scrolling',view.onContinuous,{active:view.continuous,disabled:pages.busy})}
    {!doc.exportImage&&<label className="pc-checkbox"><input type="checkbox" checked={doc.copyParagraphs} onChange={event=>doc.onCopyParagraphs(event.target.checked)}/>Join wrapped lines when copying</label>}
    {view.onDark&&action(view.dark?Sun:Moon,view.dark?'Switch to light pages':'Switch to dark pages',view.onDark,{detail:'Display only; exports keep original colors'})}
    {action(Maximize,view.focus?'Exit fullscreen':'Enter fullscreen',view.focus?view.onExitFocus:view.onFocus)}
  </>)
  const splitRange=pages.current>1&&pages.current<=pages.count?`${pages.current}–${pages.count}`:null
  const canSplitPages=!!splitRange&&!pages.busy&&!doc.copying
  const pagesMenu=!doc.exportImage&&menu('pages',doc.whiteboard?'Sections':'Pages',Files,<>
    {pages.onExtend&&action(Plus,'Extend whiteboard',pages.onExtend,{disabled:!pages.canAdd,detail:'Add more canvas below · extend again whenever you need more room'})}
    <div className="pc-page-controls">{iconButton(ChevronLeft,'Previous page',()=>pages.onNavigate(pages.current-1),pages.current<=1||pages.busy)}<span>{pages.current} of {pages.count||'…'}</span>{iconButton(ChevronRight,'Next page',()=>pages.onNavigate(pages.current+1),pages.current>=pages.count||pages.busy)}</div>
    {action(PanelLeft,doc.whiteboard?'Section thumbnails':'Page thumbnails',pages.onToggleThumbnails,{active:pages.showThumbnails})}
    {action(Files,'Side page',view.onReference,{active:view.reference,disabled:!pages.count||pages.busy})}
    <hr/>{action(Plus,'Add blank page after',pages.onAddBlank,{disabled:!pages.canAdd})}
    <p className="pc-menu-note">Import or duplicate pages from Insert → Pages. Drag thumbnails to reorder.</p>
    {pages.onExtract&&<>
      {action(Copy,'Copy pages to a new PDF',()=>pages.onExtract(false),{
        disabled:!canSplitPages,detail:splitRange ? `Keep pages ${splitRange} in the original.` : 'Go to page 2 or later.'
      })}
      {action(Scissors,'Move pages to a new PDF',()=>pages.onExtract(true),{
        disabled:!canSplitPages,danger:true,detail:splitRange ? `Remove pages ${splitRange} from the original.` : 'Go to page 2 or later.'
      })}
    </>}
    <hr/>{action(Trash2,`Delete page ${pages.current}`,pages.onDelete,{danger:true,disabled:!pages.count||pages.count<=1||pages.busy})}
  </>)
  const utilityMenu=menu('tools','More tools',SlidersHorizontal,<>
    {showGlobalSearch&&action(FileText,'Search the platform',()=>window.dispatchEvent(new Event('global-search-open')),{detail:'Ctrl / Cmd + K · tasks, files, events and more'})}
    {doc.onCleanup&&action(Pen,'Clean up PDF',doc.onCleanup,{disabled:pages.busy,detail:'Describe changes and review before applying'})}
    <label className="pc-checkbox"><input type="checkbox" checked={utilities.timer} onChange={event=>utilities.onTimer(event.target.checked)}/>Show countdown timer</label>
    <label className="pc-checkbox"><input type="checkbox" checked={utilities.stopwatch} onChange={event=>utilities.onStopwatch(event.target.checked)}/>Show stopwatch</label>
    <label className="pc-checkbox"><input type="checkbox" checked={tools.autoStraightLines} onChange={tools.onAutoStraightLines}/>Detect long straight pen lines</label>
    <label className="pc-checkbox"><input type="checkbox" checked={tools.autoDottedLines} onChange={tools.onAutoDottedLines}/>Detect dotted pen lines</label>
    <label className="pc-checkbox"><input type="checkbox" checked={tools.autoDashedLines} onChange={tools.onAutoDashedLines}/>Detect dashed / broken pen lines</label>
    <label className="pc-checkbox"><input type="checkbox" checked={tools.autoNumberLines} onChange={tools.onAutoNumberLines}/>Detect pen-drawn number lines</label>
    <p className="pc-menu-note">For number lines, draw a long axis and at least three evenly spaced crossing ticks. Labels stay as drawn. Detection runs locally; Undo restores the original strokes.</p>
    <p className="pc-menu-note">Draw at least three short strokes along a rough row. Detection straightens and evenly spaces the dashes.</p>
    <p className="pc-menu-note">Draw at least four separate dots along a rough row in any direction. Small flicks, loops, uneven spacing and placement errors are allowed; detection turns them into evenly spaced round dots.</p>
    <label className="pc-checkbox"><input type="checkbox" checked={tools.lineUndoTimer} onChange={tools.onLineUndoTimer}/>Auto-hide line undo notice after 15 seconds</label>
    <p className="pc-menu-note">Turn off to keep the notice until you choose Keep or Undo, draw another detected line, or leave the page. Saved on this device.</p><hr/>
    {action(Calculator,'Calculator',utilities.onCalculator,{active:utilities.calculator})}
    {action(Ruler,'Ruler',onRuler,{active:tools.current==='ruler',detail:'Drag to draw a straight line and see its length in PDF points'})}
    {action(FileText,'Sticky note',onStickyNote,{disabled:!pages.canAdd,detail:'Add an editable note to the page'})}
    {action(Calculator,'Calculate selected region',utilities.onCalculate,{active:tools.current==='calculate',detail:'Read printed expressions from the selected area'})}
    {action(Calculator,'Scan function → calculate',utilities.onScanFunction,{active:tools.current==='function',detail:'Select f(x), enter x, and calculate its value'})}
    {action(LineChart,'Graph selected region',utilities.onGraph,{active:tools.current==='graph',detail:'Plot a printed or handwritten function of x'})}
    {aiEnabled&&action(LineChart,'Detect selected number line',utilities.onDetectNumberLine,{active:tools.current==='number-line',detail:'Drag around a labeled number line; AI reads its range and tick spacing for review'})}
    {action(LineChart,'Generate number line',utilities.onNumberLine,{detail:'Choose a range and tick spacing, then insert on the page'})}
    {aiEnabled&&(tools.current==='calculate'||tools.current==='function'||tools.current==='graph')&&<label className="pc-field">Recognition<select value={utilities.recognition} onChange={event=>utilities.onRecognition(event.target.value)}><option value="auto">Auto · AI fallback</option><option value="vision">Handwriting / AI</option><option value="text">Text only · local</option></select></label>}
    <label className="pc-checkbox"><input type="checkbox" checked={['arrow-copy','arrow-paste'].includes(tools.current)} onChange={utilities.onArrowCopy}/>Arrow copy</label>
    <p className="pc-menu-note">Turn on, select a region, then draw an arrow in one or several strokes. A detached arrowhead is supported. Review the preview and press Paste copy. Stays on for more copies.</p>
    <hr/>{action(Copy,utilities.copying?'Copying region…':'Copy region',utilities.onCopyRegion,{active:tools.current==='snippet',disabled:utilities.copying,detail:'Drag a box around the content to copy'})}
    {action(Files,'Paste snippet',utilities.onPaste,{disabled:!utilities.canPaste,detail:utilities.snippetReady?'Copied content ready to paste':'Copy a region first'})}
    {utilities.onOpenSnippetTray && action(Files,'Add snippet to tray',utilities.onAddSnippetToTray,{disabled:!utilities.snippetReady||utilities.copying})}
    {utilities.onOpenSnippetTray && action(Files,'Open snippet tray',utilities.onOpenSnippetTray)}
    {action(Download,'Save snippet as PNG',()=>utilities.onSaveSnippet('png'),{disabled:!utilities.snippetReady||utilities.copying||utilities.savingSnippet})}
    {action(Download,'Save snippet as PDF',()=>utilities.onSaveSnippet('pdf'),{disabled:!utilities.snippetReady||utilities.copying||utilities.savingSnippet})}
    <hr/>{action(Pen,'Stylus setup',utilities.onStylus)}
  </>)
  const colorMenu=menu('color','Annotation color',Pen,<>
    <div className="pc-swatches">{tools.colors.map(color=><button key={color} type="button" style={{backgroundColor:color}} aria-label={tools.colorNames[color]||color} title={tools.colorNames[color]||color} aria-pressed={tools.color===color} onClick={()=>tools.onColor(color)}/>)}</div>
    <label className="pc-field pc-custom-color">Custom color<input type="color" value={tools.color} onChange={event=>tools.onColor(event.target.value)}/></label>
  </>,{custom:<span className="pc-color-chip" style={{backgroundColor:tools.color}}/>,left:true})
  const text=tools.current==='text',erase=tools.current==='eraser'
  const size=text?tools.fontSize:erase?tools.eraser.size:tools.strokeWidth
  const [exactTip,setExactTip]=useState(null)
  const standardTipStep=tools.current==='highlighter'?.5:.1
  const tipStep=size<=standardTipStep?Number((size/2).toPrecision(12)):standardTipStep
  const tipMaximum=tools.current==='highlighter'?120:40
  const adjustTip=direction=>tools.onWidth(Number((size+direction*tipStep).toPrecision(15)))
  const commitTip=event=>{
    tools.onWidth(Number(event.currentTarget.value))
    setExactTip(null)
  }
  const sizeMenu=menu('brush',erase?'Eraser settings':text?'Text settings':'Stroke settings',SlidersHorizontal,<>
    {erase?<PDFEraserControls {...tools.eraser}/>:<>
      <label className="pc-field">{text?'Font size':'Stroke width'}<div className="pc-size-input">
        <input type="range" min={text?6:.01} max={text?144:tipMaximum} step={text?1:.01} value={size} onChange={event=>(text?tools.onFontSize:tools.onWidth)(Number(event.target.value))}/>
        {text ? <input type="number" aria-label="Exact font size" min={6} max={144} step={1} value={size} onChange={event=>{if(event.target.value)tools.onFontSize(Math.max(6,Math.min(144,Number(event.target.value))))}}/> :
          <input type="number" inputMode="decimal" aria-label="Exact stroke width" step="any" value={exactTip?.tool===tools.current?exactTip.value:size} onChange={event=>setExactTip({tool:tools.current,value:event.target.value})} onBlur={commitTip} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur()}}}/>}
        <span>pt</span>
      </div></label>
      {!text&&<><div className="pc-tip-adjust" role="group" aria-label="Gradually adjust tip size"><button type="button" onClick={()=>adjustTip(-1)} disabled={tipStep<=0 || size-tipStep<=0} aria-label={`Decrease tip size by ${tipStep} points`}>− {tipStep} pt</button><output aria-live="polite">{size} pt</output><button type="button" onClick={()=>adjustTip(1)} disabled={tipStep<=0 || !Number.isFinite(size+tipStep) || size+tipStep===size} aria-label={`Increase tip size by ${tipStep} points`}>+ {tipStep} pt</button></div><p className="pc-menu-note">Type any positive width and press Enter. Use + or − for small adjustments.</p><p className="pc-menu-note">{tools.current==='highlighter'?'Highlighter: 12 pt suits a line of text.':'Pen: 1.5 pt suits handwriting and fine notes.'} Sizes show the actual stroke width and save separately on this device.</p><button type="button" className="pc-menu-action" onClick={()=>tools.onWidth(tools.current==='highlighter'?12:1.5)}>Use recommended {tools.current==='highlighter'?'highlighter':'pen'} size ({tools.current==='highlighter'?12:1.5} pt)</button></>}
      {!text&&<label className="pc-checkbox"><input type="checkbox" checked={tools.usePressure} onChange={tools.onPressure}/>Use pen pressure</label>}
      {!text&&<><label className="pc-checkbox"><input type="checkbox" checked={tools.autoStraightLines} onChange={tools.onAutoStraightLines}/>Straight-line detection</label><p className="pc-menu-note">Automatically straighten long pen strokes. Turn off to keep freehand strokes. Saved on this device.</p></>}
      {!text&&<label className="pc-checkbox"><input type="checkbox" checked={tools.autoDottedLines} onChange={tools.onAutoDottedLines}/>Dotted-line detection</label>}
      {!text&&<label className="pc-checkbox"><input type="checkbox" checked={tools.autoDashedLines} onChange={tools.onAutoDashedLines}/>Dashed / broken-line detection</label>}
      {!text&&<><label className="pc-checkbox"><input type="checkbox" checked={tools.lineUndoTimer} onChange={tools.onLineUndoTimer}/>Auto-hide line undo notice after 15 seconds</label><p className="pc-menu-note">Turn off to keep the Keep/Undo notice available. This does not change regular editor undo.</p></>}
    </>}
  </>,{custom:<span className="pc-size-label">{size} <small>pt</small></span>,left:true})
  const compactOptions = [
    ...annotationTools.map(([key, label]) => [key, label]),
    ['color', 'Annotation color'], ['size', 'Brush and text settings'],
    annotationKits && ['kits', 'Annotation kits'], insert && ['insert', 'Insert'],
    ['sticky', 'Sticky note'], onPresentation && ['stops', savedViewLabel],
    !doc.exportImage && ['pages', 'Pages'], ['view', 'View'], ['tools', 'More tools'],
    ['find', 'Find'], onQuickActions && ['quick', 'Quick actions'],
    onTutorial && ['tutorial', 'Tutorial'], ['lock', 'Page lock'],
    ['finger', 'Finger drawing / scrolling'], ['scroll', 'Scroll & glide'],
    ['clock', 'Clock'], ['stopwatch', 'Stopwatch'], ['countdown', 'Countdown timer'],
    view.focus && ['document', 'Document menu'],
    view.focus && ['history-controls', 'Undo and redo'],
    view.focus && !doc.exportImage && ['side', 'Side page'],
    view.focus && !demo && ['phone', 'Study Phone'],
    view.focus && utilities.onAssistant && ['assistant', 'AI assistant'],
    view.focus && doc.onHistory && ['history', 'Edit history'],
    view.focus && doc.onShare && ['share', 'Share'],
    view.focus && ['save', 'Save'],
  ].filter(Boolean)
  const visibleAnnotationTools = annotationTools.filter(([key]) => toolVisible(key))
  return <div ref={root} className={`pdf-chrome is-${toolbarEdge}${view.focus?' is-focus':''}${compact?' is-compact':''}`} data-keep-text-active onKeyDown={event=>{if(open&&event.key==='Escape'){event.preventDefault();event.stopPropagation();close();trigger.current?.focus()}}}>
    {!view.focus&&<header className="pc-header">
      {documentMenu}<div className="pc-file-name"><DocumentName name={doc.name} onRename={doc.onRename} disabled={doc.renameDisabled}/><span className={`pc-save-state is-${doc.saveStatus}`} role="status"><i/>{doc.saveStatus==='saving'?'Saving…':doc.saveStatus==='saved'?'Saved':doc.saveStatus==='offline'?'Saved on device':doc.saveStatus==='error'?'Save failed':'Unsaved'}</span></div>
      {doc.onShare&&<button type="button" className="pc-button" onClick={doc.onShare} title="Share document"><Share2 size={16}/><span>Share</span></button>}
      {pages.onExtend&&<button type="button" className="pc-button" onClick={pages.onExtend} disabled={!pages.canAdd} title="Add more canvas below"><Plus size={16}/><span>Extend board</span></button>}
      {doc.onHistory&&<button type="button" className="pc-button" onClick={doc.onHistory} title="Edit history"><History size={16}/><span>History</span></button>}
      <div className="pc-history">{iconButton(Undo,'Undo (Ctrl+Z)',doc.onUndo,!doc.history.undo)}{iconButton(Redo,'Redo (Ctrl+Shift+Z)',doc.onRedo,!doc.history.redo)}</div>
      {!doc.exportImage&&<button type="button" className={`pc-button pc-side-button${view.reference?' is-active':''}`} onClick={view.onReference} aria-pressed={view.reference} disabled={!pages.count||pages.busy}><Files size={16}/><span>Side page</span></button>}
      {!demo&&<StudyPhoneButton className="pc-button pdf-phone-shortcut"/>}{utilities.onAssistant&&<button type="button" className={`pc-button pdf-assistant-shortcut${utilities.assistantOpen?' is-active':''}`} onClick={utilities.onAssistant} aria-pressed={utilities.assistantOpen}><MessageSquare size={16}/><span>AI assistant</span></button>}
      {iconButton(Maximize,'Fullscreen',view.onFocus)}
      <button type="button" className="pc-button pc-save" onClick={doc.onSave} disabled={doc.saveStatus==='saving'}>{doc.saveStatus==='saving'?<Loader2 size={16} className="animate-spin"/>:<Save size={16}/>}<span>Save</span></button>
      {iconButton(X,'Close editor',doc.onClose)}
    </header>}
    <div className="pc-toolbar" role="toolbar" aria-label="PDF annotation tools" aria-orientation={vertical?'vertical':'horizontal'} onMouseDown={event=>{if(event.target.closest('button')&&!event.target.closest('.pc-popover,.pdf-insert-popover'))event.preventDefault()}}>
      <button type="button" className="pc-button pc-compact-toggle" aria-label={compact?'Expand tools toolbar':'Shrink tools toolbar'} title={compact?'Expand toolbar to show all tools':'Shrink toolbar'} aria-pressed={compact} onClick={()=>{close();setCompact(previous=>!previous)}}>{compact?<Maximize2 size={16}/>:<Minimize2 size={16}/>}<span>{compact?'Expand':'Shrink'}</span></button>
      {compact && menu('compact-tools', 'Customize compact toolbar', Settings, <>
        <p className="pc-menu-note">Choose what stays visible when the toolbar is shrunk.</p>
        <div className="pc-compact-options">
          {compactOptions.map(([key, label]) => <label className="pc-checkbox" key={key}>
            <input type="checkbox" checked={toolVisible(key)} onChange={event => {
              const checked = event.target.checked
              setHiddenCompactTools(previous => checked ? previous.filter(item => item !== key) : [...previous, key])
            }}/>
            {label}
          </label>)}
        </div>
        <button type="button" className="pc-menu-action" onClick={() => setHiddenCompactTools(hiddenByDefault)}>Restore defaults</button>
      </>, {left: true, iconOnly: true})}
      {!compact && <label className="pc-toolbar-placement">Toolbar
        <select aria-label="Toolbar position" value={view.toolbarPosition} onChange={event=>{close();view.onToolbarPosition(event.target.value)}}>
          <option value="auto">Automatic</option>
          <option value="top">Top</option>
          <option value="bottom">Bottom</option>
          <option value="left">Left</option>
          <option value="right">Right</option>
        </select>
      </label>}
      <div className="pc-toolbar-tools">
      {view.focus&&toolVisible('document')&&documentMenu}
      {visibleAnnotationTools.length > 0 && <div className="pc-annotation-group" role="group" aria-label="Annotation tools">{visibleAnnotationTools.map(([key,label,Icon])=><button key={key} type="button" className={`pc-button pc-tool${tools.current===key?' is-active':''}`} aria-pressed={tools.current===key} title={label} aria-label={label} onClick={()=>{close();tools.onTool(key)}}><Icon size={18}/><span>{label}</span></button>)}</div>}
      {(toolVisible('color') || toolVisible('size')) && <div className="pc-brush-group">{toolVisible('color')&&colorMenu}{toolVisible('size')&&sizeMenu}</div>}
      {annotationKits && toolVisible('kits') && menu('kits', 'Annotation kits', Layers,
        <PDFAnnotationKits key={annotationKits.token} {...annotationKits} onClose={close}/>,
        { custom: <><Layers size={16}/><span className="annotation-kit-trigger-label">{annotationKits.active?.name || 'Annotation kits'}</span></> })}
      {toolVisible('insert')&&<div className="pc-insert-slot">{isValidElement(insert)?cloneElement(insert,{onOpen:close,closeSignal:`${open||''}:${compact}`}):insert}</div>}
      {toolVisible('sticky')&&<button type="button" className="pc-button" title="Add Sticky note" aria-label="Add Sticky note" disabled={!pages.canAdd} onClick={()=>{close();onStickyNote()}}><FileText size={18} aria-hidden="true"/><span>Sticky note</span></button>}
      {onPresentation&&toolVisible('stops')&&<button type="button" className="pc-button" onClick={()=>{close();onPresentation()}} title={savedViewLabel}><Files size={16}/><span>{readingCheckpoints ? 'Checkpoints' : 'Stops'}</span></button>}
      {((pagesMenu && toolVisible('pages')) || toolVisible('view') || toolVisible('tools')) &&
        <div className="pc-tool-menus">{toolVisible('pages')&&pagesMenu}{toolVisible('view')&&viewMenu}{toolVisible('tools')&&utilityMenu}</div>}
      {toolVisible('find')&&<button type="button" className="pc-button" onClick={()=>{close();onSearch()}} title="Search document (Ctrl/Cmd+F)">Find</button>}
      {onQuickActions&&toolVisible('quick')&&<button type="button" className="pc-button" onClick={()=>{close();onQuickActions()}} title="Quick actions (N)">Quick actions</button>}
      {onTutorial && toolVisible('tutorial') && <button type="button" className="pc-button" onClick={()=>{close();onTutorial()}} title="Learn the PDF editor">Tutorial</button>}
      {toolVisible('lock')&&<button type="button" className="pc-button pc-page-lock" aria-pressed={input.pageLocked}
        onClick={()=>{close();input.onPageLock(!input.pageLocked)}}
        title="Lock scrolling and draw with your finger">
        <span>{input.pageLocked ? 'Unlock page' : 'Lock page'}</span>
      </button>}
      {toolVisible('finger')&&<PDFFingerMode {...input}/>}
      {toolVisible('scroll')&&menu('scroll','Scroll & glide',SlidersHorizontal,<PDFScrollSettings value={input.scrollSettings} onChange={input.onScrollSettings} scrollMode={input.scroll} currentTool={tools.current} onEnableScroll={()=>{input.onChange(true);if(tools.current==='read')tools.onTool('select')}}/>,{custom:<span className="pdf-scroll-trigger"><SlidersHorizontal size={18}/><span><strong>Scroll &amp; glide</strong><small>Adjust speed &amp; stopping</small></span></span>})}
      {utilities.clock&&toolVisible('clock')&&<PDFEditorClock/>}
      <PDFStopwatch visible={utilities.stopwatch&&toolVisible('stopwatch')} onHide={()=>utilities.onStopwatch(false)}/>
      <PDFCountdown visible={utilities.timer&&toolVisible('countdown')} onHide={()=>utilities.onTimer(false)}/>
      {view.focus&&<>
        {toolVisible('history-controls')&&<>{iconButton(Undo,'Undo',doc.onUndo,!doc.history.undo)}{iconButton(Redo,'Redo',doc.onRedo,!doc.history.redo)}</>}
        {!doc.exportImage&&toolVisible('side')&&<button type="button" className={`pc-button pc-side-button${view.reference?' is-active':''}`} onClick={view.onReference} aria-pressed={view.reference} disabled={!pages.count||pages.busy}><Files size={16}/>Side page</button>}
        {!demo&&toolVisible('phone')&&<StudyPhoneButton className="pc-button pdf-phone-shortcut"/>}{utilities.onAssistant&&toolVisible('assistant')&&<button type="button" className={`pc-button pdf-assistant-shortcut${utilities.assistantOpen?' is-active':''}`} onClick={utilities.onAssistant} aria-pressed={utilities.assistantOpen}><MessageSquare size={16}/>AI assistant</button>}
        {doc.onHistory&&toolVisible('history')&&iconButton(History,'Edit history',doc.onHistory)}{doc.onShare&&toolVisible('share')&&iconButton(Share2,'Share document',doc.onShare)}{toolVisible('save')&&iconButton(Save,'Save',doc.onSave,doc.saveStatus==='saving')}{iconButton(X,'Exit fullscreen',view.onExitFocus)}
      </>}
      </div>
    </div>
  </div>
}
