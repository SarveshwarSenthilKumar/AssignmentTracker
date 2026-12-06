import CopyTextButton from './CopyTextButton'
import {StudyPhoneButton} from './StudyPhone'
import {memo,useDeferredValue,useEffect,useMemo,useRef,useState} from 'react'
import {Bold,Italic,Strikethrough,Code,List,ListOrdered,CheckSquare,Quote,Link2,Table,Minus,Undo2,Redo2,Search,PanelLeft,Maximize2,Minimize2,Download} from 'lucide-react'
import AssistantMarkdown from './AssistantMarkdown'
import {downloadBlob} from '../lib/documentFormats'
import './NoteStudio.css'

const Preview=memo(function Preview({text}){return <AssistantMarkdown preserveSpacing content={text||'*Your formatted notes will appear here.*'}/>})
export default function NoteStudio({value,onChange,title='Notes',disabled=false,maxLength,onExportPDF,onSave,saving=false,dirty=false,saveError='',onFocusChange,rememberPreferences=true}){
  const [mode,setMode]=useState('split'),[outline,setOutline]=useState(false),[focus,setFocus]=useState(false),[font,setFont]=useState('sans'),[size,setSize]=useState(16),[findOpen,setFindOpen]=useState(false),[find,setFind]=useState(''),[replacement,setReplacement]=useState(''),[matchCase,setMatchCase]=useState(false),[notice,setNotice]=useState(''),[historyVersion,setHistoryVersion]=useState(0)
  const editor=useRef(null),selection=useRef({start:0,end:0}),history=useRef({undo:[],redo:[],last:0}),current=useRef(value),lastMatch=useRef(-1),composing=useRef(false)
  const deferred=useDeferredValue(value)
  useEffect(()=>{if(!rememberPreferences)return;try{const preferences=JSON.parse(localStorage.getItem('note-studio-preferences')||'null');if(preferences){if(['write','split','preview'].includes(preferences.mode))setMode(preferences.mode);if(['sans','serif','mono'].includes(preferences.font))setFont(preferences.font);if([14,16,18,20].includes(preferences.size))setSize(preferences.size)}}catch{}},[rememberPreferences])
  const preferences=(key,next)=>{if(!rememberPreferences)return;try{const saved=JSON.parse(localStorage.getItem('note-studio-preferences')||'{}');localStorage.setItem('note-studio-preferences',JSON.stringify({...saved,[key]:next}))}catch{}}
  useEffect(()=>{if(current.current!==value){history.current.undo.push(current.current);history.current.undo=history.current.undo.slice(-30);history.current.redo=[];history.current.last=0;current.current=value;setHistoryVersion(n=>n+1)}},[value])
  useEffect(()=>()=>onFocusChange?.(false),[onFocusChange])
  const remember=()=>{const field=editor.current;if(field)selection.current={start:field.selectionStart,end:field.selectionEnd}}
  const place=(start,end=start)=>requestAnimationFrame(()=>{editor.current?.focus();editor.current?.setSelectionRange(start,end);selection.current={start,end}})
  const commit=(next,start,end=start,typing=false)=>{
    if(disabled||next===current.current)return
    if(maxLength&&next.length>maxLength){setNotice(`This document supports up to ${maxLength.toLocaleString()} characters.`);return}
    const now=Date.now(),state=history.current
    if(!typing||!state.last||now-state.last>650){state.undo.push(current.current);state.undo=state.undo.slice(-30)}
    state.redo=[];state.last=typing?now:0;current.current=next;onChange(next);setHistoryVersion(n=>n+1);if(start!==undefined)place(start,end)
  }
  const undo=redo=>{
    if(disabled)return
    const state=history.current,from=redo?state.redo:state.undo,to=redo?state.undo:state.redo;if(!from.length)return
    to.push(current.current);const next=from.pop();state.last=0;current.current=next;onChange(next);setHistoryVersion(n=>n+1)
  }
  const insert=(before,after='',placeholder='text')=>{
    if(mode==='preview')setMode('split')
    const {start,end}=selection.current,selected=value.slice(start,end)||placeholder
    commit(value.slice(0,start)+before+selected+after+value.slice(end),start+before.length,start+before.length+selected.length)
  }
  const block=prefix=>{
    if(mode==='preview')setMode('split')
    const {start,end}=selection.current,a=start===0?0:value.lastIndexOf('\n',start-1)+1,b=value.indexOf('\n',end),finish=end>start&&value[end-1]==='\n'?end-1:b<0?value.length:b
    const lines=value.slice(a,finish).split('\n'),remove=lines.every(line=>line.startsWith(prefix)),next=lines.map(line=>remove?line.slice(prefix.length):prefix+(/^#{1,6} $/.test(prefix)?line.replace(/^#{1,6}\s+/, ''):line)).join('\n')
    commit(value.slice(0,a)+next+value.slice(finish),a,a+next.length)
  }
  const headings=useMemo(()=>{let offset=0,inCode=false;return deferred.split('\n').flatMap((line,index)=>{const pos=offset;offset+=line.length+1;if(/^\s*(```|~~~)/.test(line)){inCode=!inCode;return []}const match=!inCode&&line.match(/^(#{1,6})\s+(.+)/);return match?[{line:index+1,offset:pos,level:match[1].length,title:match[2].replace(/\s+#+\s*$/,'')}]:[]})},[deferred])
  const matches=useMemo(()=>{if(!find)return [];const source=matchCase?value:value.toLocaleLowerCase(),needle=matchCase?find:find.toLocaleLowerCase(),found=[];let pos=0;while((pos=source.indexOf(needle,pos))!==-1){found.push(pos);pos+=needle.length}return found},[value,find,matchCase])
  useEffect(()=>{lastMatch.current=-1},[find,matchCase])
  const nextMatch=()=>{if(!matches.length){setNotice('No matching text.');return}setMode('write');lastMatch.current=(lastMatch.current+1)%matches.length;const pos=matches[lastMatch.current];place(pos,pos+find.length);requestAnimationFrame(()=>{const field=editor.current;if(field){const line=value.slice(0,pos).split('\n').length;field.scrollTop=Math.max(0,(line-5)*size*1.85)}})}
  const replaceAll=()=>{if(!find||!matches.length)return;let pos=0,next='';for(const index of matches){next+=value.slice(pos,index)+replacement;pos=index+find.length}next+=value.slice(pos);commit(next);setNotice(`Replaced ${matches.length} occurrence${matches.length===1?'':'s'}.`)}
  const downloadMarkdown=async()=>{
    try{
      const filename=title.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-')||'Notes'
      await downloadBlob(new Blob([value],{type:'text/markdown;charset=utf-8'}),`${filename}.md`)
    }catch(error){
      setNotice(error.message||'Could not download the notes.')
    }
  }
  const words=value.trim()?value.trim().split(/\s+/u).length:0,tasks=[...value.matchAll(/^\s*[-*+] \[([ xX])\]/gm)],done=tasks.filter(match=>match[1]!==' ').length
  const tool=(label,Icon,action)=><button type="button" title={label} aria-label={label} disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={action}><Icon size={16}/></button>
  return <section className={`note-studio${focus?' is-focus':''}`} data-history={historyVersion} style={{'--note-size':`${size}px`,'--note-font':font==='serif'?'Georgia, serif':font==='mono'?'ui-monospace, Consolas, monospace':'Inter, system-ui, sans-serif'}} aria-label="Notes writing studio" onKeyDown={event=>{if(event.key==='Escape'&&(focus||findOpen)){event.preventDefault();event.stopPropagation();if(findOpen)setFindOpen(false);else{setFocus(false);onFocusChange?.(false)}}}}>
    <div className="note-topbar"><div className="note-mode" aria-label="Editor view">{[['write','Write'],['split','Split'],['preview','Read']].map(([key,label])=><button type="button" key={key} aria-pressed={mode===key} onClick={()=>{setMode(key);preferences('mode',key)}}>{label}</button>)}</div><div className="note-view-tools"><StudyPhoneButton/><button type="button" onClick={()=>setOutline(!outline)} aria-pressed={outline}><PanelLeft size={15}/>Outline</button><button type="button" onClick={()=>setFindOpen(!findOpen)} aria-expanded={findOpen}><Search size={15}/>Find</button><button type="button" onClick={()=>{setFocus(!focus);onFocusChange?.(!focus)}} aria-pressed={focus}>{focus?<Minimize2 size={15}/>:<Maximize2 size={15}/>}<span>{focus?'Exit focus':'Focus'}</span></button></div></div>
    <div className="note-formatbar" role="group" aria-label="Insert formatting"><select aria-label="Heading style" value="" disabled={disabled} onChange={e=>{if(e.target.value)block(e.target.value)}}><option value="">Heading…</option><option value="# ">Title</option><option value="## ">Heading 2</option><option value="### ">Heading 3</option></select>{tool('Bold · Ctrl+B',Bold,()=>insert('**','**'))}{tool('Italic · Ctrl+I',Italic,()=>insert('*','*'))}{tool('Strikethrough',Strikethrough,()=>insert('~~','~~'))}{tool('Inline code',Code,()=>insert('`','`'))}<i/>{tool('Bullet list',List,()=>block('- '))}{tool('Numbered list',ListOrdered,()=>block('1. '))}{tool('Checklist',CheckSquare,()=>block('- [ ] '))}{tool('Quote / callout',Quote,()=>block('> '))}{tool('Insert link',Link2,()=>insert('[','](https://example.com)','link text'))}{tool('Insert table',Table,()=>insert('\n\n','\n','| Heading | Heading |\n| --- | --- |\n| Content | Content |'))}{tool('Divider',Minus,()=>insert('\n\n---\n\n','',''))}<button type="button" disabled={disabled} title="Insert math equation" onMouseDown={e=>e.preventDefault()} onClick={()=>insert('\n\n$$\n','\n$$\n','y = x^2')}>∑ Math</button><i/><button type="button" disabled={disabled||!history.current.undo.length} onClick={()=>undo(false)} title="Undo · Ctrl+Z"><Undo2 size={16}/></button><button type="button" disabled={disabled||!history.current.redo.length} onClick={()=>undo(true)} title="Redo · Ctrl+Shift+Z"><Redo2 size={16}/></button><select aria-label="Writing font" value={font} onChange={e=>{setFont(e.target.value);preferences('font',e.target.value)}}><option value="sans">Modern</option><option value="serif">Book</option><option value="mono">Mono</option></select><select aria-label="Writing text size" value={size} onChange={e=>{setSize(Number(e.target.value));preferences('size',Number(e.target.value))}}>{[14,16,18,20].map(n=><option key={n} value={n}>{n}px</option>)}</select></div>
    {findOpen&&<div className="note-find"><input aria-label="Find text" placeholder="Find text" value={find} onChange={e=>setFind(e.target.value)}/><input aria-label="Replace with" placeholder="Replace with" value={replacement} onChange={e=>setReplacement(e.target.value)}/><label><input type="checkbox" checked={matchCase} onChange={e=>setMatchCase(e.target.checked)}/>Match case</label><span>{matches.length} matches</span><button type="button" disabled={!matches.length} onClick={nextMatch}>Next</button><button type="button" disabled={disabled||!matches.length} onClick={replaceAll}>Replace all</button></div>}
    <div className={`note-workspace mode-${mode}`}>
      {outline&&<aside className="note-outline" aria-label="Document outline"><strong>ON THIS PAGE</strong>{headings.length?headings.map(heading=><button type="button" key={heading.offset} style={{paddingLeft:10+(heading.level-1)*10}} onClick={()=>{setMode('write');place(heading.offset);requestAnimationFrame(()=>{if(editor.current)editor.current.scrollTop=Math.max(0,(heading.line-3)*size*1.85)})}}>{heading.title}</button>):<p>Add headings to build your outline.</p>}</aside>}
      <div className="note-panes">{mode!=='preview'&&<div className="note-source"><div className="note-pane-label">WRITE · MARKDOWN</div><textarea ref={editor} aria-label="Document content" value={value} disabled={disabled} maxLength={maxLength} spellCheck placeholder="Start writing. Use the toolbar to add headings, lists, equations and more…" onSelect={remember} onClick={remember} onKeyUp={remember} onCompositionStart={()=>{composing.current=true}} onCompositionEnd={()=>{composing.current=false}} onChange={event=>{remember();commit(event.target.value,undefined,undefined,true)}} onKeyDown={event=>{
        if(event.isComposing||composing.current)return
        remember();const mod=event.ctrlKey||event.metaKey,key=event.key.toLowerCase()
        if(mod&&!event.altKey&&['b','i','z','y','f'].includes(key)){event.preventDefault();event.stopPropagation();if(key==='b')insert('**','**');else if(key==='i')insert('*','*');else if(key==='f')setFindOpen(true);else undo(key==='y'||event.shiftKey);return}
        if(event.key==='Tab'&&!event.shiftKey){event.preventDefault();const {start,end}=selection.current;commit(value.slice(0,start)+'  '+value.slice(end),start+2);return}
        if(event.key==='Enter'&&!event.shiftKey){const {start,end}=selection.current;if(start!==end)return;const begin=start===0?0:value.lastIndexOf('\n',start-1)+1,line=value.slice(begin,start),match=line.match(/^(\s*)([-*+] |\d+\. )(?:\[[ xX]\] )?/);if(!match)return;event.preventDefault();if(line===match[0]){commit(value.slice(0,begin)+value.slice(start),begin);return}const ordered=match[2].match(/^(\d+)\./),prefix=match[1]+(ordered?`${Number(ordered[1])+1}. `:match[2])+(match[0].includes('[')?'[ ] ':'');commit(value.slice(0,start)+'\n'+prefix+value.slice(end),start+1+prefix.length)}
      }}/></div>}{mode!=='write'&&<div className="note-preview"><div className="note-pane-label">FORMATTED PREVIEW</div><article><Preview text={deferred}/></article></div>}</div>
    </div>
    <div className="note-status"><span>{words.toLocaleString()} words · {value.length.toLocaleString()} characters · {Math.max(1,Math.ceil(words/220))} min read{tasks.length?` · ${done}/${tasks.length} checklist items`:''}</span><div>{onSave&&<button type="button" disabled={saving||!dirty} onClick={onSave}>{saving?'Saving…':dirty?'Save changes':'Saved'}</button>}<CopyTextButton text={value} label="Copy Markdown" /><button type="button" onClick={downloadMarkdown}><Download size={14}/>Markdown</button>{onExportPDF&&<button type="button" disabled={disabled||!value.trim()} onClick={onExportPDF}>Export PDF</button>}</div></div>{saveError&&<div className="note-notice note-save-error" role="alert">{saveError}</div>}{notice&&<div className="note-notice" role="status">{notice}<button type="button" onClick={()=>setNotice('')}>Dismiss</button></div>}
  </section>
}
