import LoadingSkeleton from './LoadingSkeleton'
import CopyTextButton from './CopyTextButton'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import {StudyPhoneButton} from './StudyPhone'
import NoteStudio from './NoteStudio'
import MarkdownPDFCreator from './MarkdownPDFCreator'
import {readApiJson} from '../lib/apiResponse'
import {registerEditor} from '../lib/editorBridge'
import useShortcuts from '../hooks/useShortcuts'
import useLiveText from '../hooks/useLiveText'
import useInlineConfirm from '../hooks/useInlineConfirm'
import InlineConfirmation from './InlineConfirmation'
import { useEffect, useState, useRef } from 'react'
import { X, Save, Download, Plus, FileText, Upload, MessageSquare } from 'lucide-react'
import { PDFDocument } from 'pdf-lib'
import PDFEditor from './PDFEditor'
import DocumentAccessNotice from './DocumentAccessNotice'
import DocumentEditHistory from './DocumentEditHistory'
import { imageFromFile } from './PDFInsertPanel'
import { fileKind, extensionOf, fileBytes, blobBase64, downloadBlob, parseDelimited, serializeDelimited } from '../lib/documentFormats'
import './DocumentEditor.css'

const cellText = value => value == null ? '' : typeof value === 'object' ? value.formula ? `=${value.formula}` : value.richText ? value.richText.map(run => run.text).join('') : String(value.text ?? value.result ?? value.error ?? '') : String(value)
const typedValue = value => value.startsWith('=') ? { formula: value.slice(1) } : /^(?:0|-?[1-9]\d*)(?:\.\d+)?$/.test(value) ? Number(value) : value

export default function DocumentEditor({ pdfId, documentSummary, openingRequest, token, onClose, onCleanCopy, onMetadataSaved, assistantOpen, onToggleAssistant, onAssistantHost, renderFolderNavigation, onTaskCreated, onOpenTutorial, hiddenFeatures, focusPin, focusPage }) {
  const confirmation = useInlineConfirm()
  // Use the library's file type when it is available at open time.
  const [opensAsPDF] = useState(() => documentSummary &&
    fileKind(documentSummary.originalName, documentSummary.mimeType || '') === 'pdf')
  const [data, setData] = useState(null), [kind, setKind] = useState(opensAsPDF ? 'pdf' : null), [loading, setLoading] = useState(!opensAsPDF)
  const [initialLiveDocument, setInitialLiveDocument] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [accessDenied,setAccessDenied]=useState(null)
  const [showHistory,setShowHistory]=useState(false)
  const [error, setError] = useState(''), [text, setText] = useState(''), [dirty, setDirty] = useState(false), [saving, setSaving] = useState(false)
  const [table, setTable] = useState([]), [sheets, setSheets] = useState([]), [sheetId, setSheetId] = useState(null)
  const [changes, setChanges] = useState({}), [gridSize, setGridSize] = useState({ rows: 20, cols: 5 })
  const [mediaUrl, setMediaUrl] = useState(''), [imageDocument, setImageDocument] = useState(null)
  const workbook = useRef(null), bytesRef = useRef(null), revision = useRef(0)
  const wordTemplate=useRef(null),saveLock=useRef(false),autoAttempt=useRef(-1)
  const [notesExport,setNotesExport]=useState(false),[autoSave,setAutoSave]=useState(false)
  const liveAssistantEditor=useRef(null)
  const [aiUndo,setAiUndo]=useState([])
  const mime = data?.mimeType || 'application/octet-stream'
  const filename = data?.originalName || 'document.txt'
  const isNotes=kind==='text'&&(data?.tags?.includes('notes')||['md','markdown'].includes(extensionOf(filename)))
  const liveTextEnabled = kind === 'text' && !loading && !loadFailed && !!token && /\.(md|markdown|txt)$/i.test(filename) && (bytesRef.current?.length || 0) <= 1024 * 1024
  const liveText = useLiveText({ url: `/api/pdfs/${pdfId}/text`, token, enabled: liveTextEnabled, value: text,
    onChange: value => { setText(value); revision.current++ }, onSaved: () => setDirty(false) })
  const separator = extensionOf(filename) === 'tsv' ? '\t' : ','

  useEffect(() => {
    if (opensAsPDF) return
    const controller = new AbortController()
    let cancelled = false, url
    const load = async () => {
      try {
        const response = await fetch(`/api/pdfs/${pdfId}`, { headers: { Authorization: `Bearer ${token}`, 'X-Document-Editor': '1' }, signal: controller.signal })
        const document = await response.json().catch(()=>({}))
        if(!cancelled&&[401,403,404,410].includes(response.status))setAccessDenied(document.message||'This document is unavailable.')
        if (!response.ok) throw new Error(document.message || 'Could not load the document.')
        if (cancelled) return
        setData(document)
        const type = fileKind(document.originalName, document.mimeType || '')
        setKind(type)
        if (type === 'pdf') {
          if (response.headers.get('X-PDF-Editor-Bootstrap') === '1') setInitialLiveDocument(document)
          return
        }
        const bytes = fileBytes(document.pdfData); bytesRef.current = bytes
        if (type === 'text' || type === 'table') {
          const content = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
          if (type === 'table') {
            const rows = parseDelimited(content, extensionOf(document.originalName) === 'tsv' ? '\t' : ',')
            if (rows.reduce((count, row) => count + row.length, 0) > 10000) { setKind('text'); setText(content) }
            else setTable(rows)
          }
          else setText(content)
        } else if (type === 'word') {
          const {openWordTemplate}=await import('../lib/wordTemplateEditor')
          const template=await openWordTemplate(bytes)
          if (!cancelled){wordTemplate.current=template;setText(template.text)}
        } else if (type === 'workbook') {
          const { default: ExcelJS } = await import('exceljs')
          const book = new ExcelJS.Workbook(); await book.xlsx.load(bytes.buffer)
          if (!book.worksheets.length) throw new Error('This workbook has no worksheets.')
          if (cancelled) return
          workbook.current = book
          setSheets(book.worksheets.map(sheet => ({ id: sheet.id, name: sheet.name })))
          const first = book.worksheets[0]; setSheetId(first.id)
          setGridSize({ rows: Math.min(200, Math.max(20, first.rowCount)), cols: Math.min(40, Math.max(5, first.columnCount)) })
        } else if (type === 'image') {
          const asset = await imageFromFile(new File([bytes], document.originalName, { type: document.mimeType }))
          const pdf = await PDFDocument.create(), image = await pdf.embedPng(asset.dataUrl)
          pdf.addPage([asset.width, asset.height]).drawImage(image, { x: 0, y: 0, width: asset.width, height: asset.height })
          const encoded = await blobBase64(new Blob([await pdf.save()]))
          if (!cancelled) setImageDocument({ ...document, pdfData: encoded })
        } else if (type === 'audio' || type === 'video') {
          url = URL.createObjectURL(new Blob([bytes], { type: document.mimeType })); if (!cancelled) setMediaUrl(url)
        }
        if (!cancelled && ['text','word','table','workbook'].includes(type)) {
          try {
            const draft = JSON.parse(sessionStorage.getItem(`document-draft:${pdfId}`) || 'null')
            if (draft && draft.version === document.updatedAt) {
              setText(draft.text || ''); setTable(draft.table || []); setChanges(draft.changes || {}); setDirty(true)
            }
          } catch { /* The loaded document is still usable when local draft storage is unavailable. */ }
        }
      } catch (err) { if (!cancelled) { setLoadFailed(true); setError(err.message || 'This file could not be opened.') } }
      finally { if (!cancelled) setLoading(false) }
    }
    load()
    return () => { cancelled = true; controller.abort(); if (url) URL.revokeObjectURL(url) }
  }, [pdfId, token, opensAsPDF])
  useEffect(() => {
    if (loading || !data || loadFailed) return
    const key = `document-draft:${pdfId}`
    try {
      if (dirty) sessionStorage.setItem(key, JSON.stringify({ version: data.updatedAt, text, table, changes }))
      else sessionStorage.removeItem(key)
    } catch { setError('Local draft storage is unavailable. Use Save to keep your edits.') }
  }, [dirty, text, table, changes, loading, loadFailed, pdfId, data])
  const markDirty = () => { revision.current++; setDirty(true) }
  const leave = async (destination) => {
    if (saveLock.current) return false
    if (liveTextEnabled && dirty && !await liveText.sync()) { setError('Your live changes are still synchronizing. Resolve any overlapping edits before leaving.'); return false }
    if (!await confirmation.ask(
      dirty ? 'Leave this document and discard your unsaved edits?' : 'Leave this document?',
      dirty ? 'Discard and leave' : 'Leave document',
      { required: true },
    )) return false
    try { sessionStorage.removeItem(`document-draft:${pdfId}`) } catch { /* Closing remains available without local storage. */ }
    destination()
    return true
  }
  const close = () => leave(onClose)
  const serialize = async () => {
    if (kind === 'word') {
      if(!wordTemplate.current)throw new Error('The original Word template is unavailable. Reopen the document before saving.')
      return wordTemplate.current.serialize(text)
    }
    if (kind === 'workbook') {
      Object.entries(changes).forEach(([key, value]) => { const [sheet, row, col] = key.split(':').map(Number); workbook.current.getWorksheet(sheet).getCell(row, col).value = typedValue(value) })
      workbook.current.calcProperties.fullCalcOnLoad = true
      return new Blob([await workbook.current.xlsx.writeBuffer()], { type: mime })
    }
    return new Blob([kind === 'table' ? serializeDelimited(table, separator) : text], { type: mime })
  }
  const save = async (replacement) => {
    if (liveTextEnabled && !replacement) { await liveText.sync(); return }
    if (saveLock.current) return
    saveLock.current=true
    if (replacement && !await confirmation.ask('Replace this file and leave the document?', 'Replace and leave', { required: true })) {
      saveLock.current = false
      return
    }
    const currentRevision = revision.current
    setSaving(true); setError('')
    try {
      const blob = replacement || await serialize()
      const response = await fetch(`/api/pdfs/${pdfId}/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ data: await blobBase64(blob), mimeType: replacement?.type || mime }) })
      const result = await readApiJson(response)
      if([401,403,404,410].includes(response.status))setAccessDenied(result.message||'Your document access is no longer available.')
      if (!response.ok) throw new Error(result.message || 'Could not save this document.')
      bytesRef.current = new Uint8Array(await blob.arrayBuffer())
      if(kind==='word'){
        const {openWordTemplate}=await import('../lib/wordTemplateEditor')
        wordTemplate.current=await openWordTemplate(bytesRef.current)
      }
      setData(prev => ({ ...prev, updatedAt:result.updatedAt||prev.updatedAt, hasOriginalBackup: true, offline: result.offline === true }))
      if (revision.current === currentRevision) setDirty(false)
      if (replacement) onClose()
    } catch (err) { setError(err.message) }
    finally { saveLock.current=false;setSaving(false) }
  }
  useEffect(()=>{
    if(!autoSave||!isNotes||!dirty||loading||loadFailed||saving||autoAttempt.current===revision.current)return
    const timer=setTimeout(()=>{autoAttempt.current=revision.current;save()},1800)
    return()=>clearTimeout(timer)
  },[autoSave,isNotes,dirty,text,loading,loadFailed,saving])
  const download = async (original = false) => {
    try {
      if (original) {
        const response = await fetch(`/api/pdfs/${pdfId}/original`, { headers: { Authorization: `Bearer ${token}` } })
        if (!response.ok) throw new Error('Could not download the original.')
        await downloadBlob(await response.blob(), filename)
      } else if (kind === 'table' && !loadFailed) {
        const exportText = serializeDelimited(table, separator, { escapeFormulas: true })
        await downloadBlob(new Blob([exportText], { type: mime }), filename)
      } else await downloadBlob(dirty && !loadFailed && ['text','word','workbook'].includes(kind) ? await serialize() : new Blob([bytesRef.current], { type: mime }), filename)
    } catch (err) { setError(err.message) }
  }
  useShortcuts('Document editor', {
    save: () => { if (!loadFailed && ['text','word','table','workbook'].includes(kind)) save() },
    download: () => download(), close,
  }, !loading && !saving && !confirmation.pending && !accessDenied && !liveText.accessDenied && kind !== 'pdf' && kind !== 'image')
  liveAssistantEditor.current={snapshot:()=>!loading&&!saving&&!loadFailed&&kind==='text'&&text.length<=30000?{kind:'text',texts:[{id:'document',text}],version:revision.current}:null,apply:actions=>{
    if(loading||saving||loadFailed||kind!=='text'||actions.length!==1||actions[0].type!=='replace_text'||actions[0].id!=='document')throw new Error('This document does not support that edit.')
    setAiUndo(previous=>[...previous.slice(-9),text]);revision.current++;setText(actions[0].text);setDirty(true)
  }}
  useEffect(()=>{
    if ((kind === 'pdf' && !loading && !error) || (kind === 'image' && imageDocument && !error)) return
    return registerEditor(pdfId,{snapshot:()=>liveAssistantEditor.current.snapshot(),apply:actions=>liveAssistantEditor.current.apply(actions),close,leave})
  },[pdfId,kind,dirty,saving,loading,error,imageDocument,onClose])
  const usesVisualEditor = !error && ((kind === 'pdf' && !loading) || (kind === 'image' && imageDocument))
  useDocumentTabTitle(usesVisualEditor || error ? null : data?.name)
  if(accessDenied||liveText.accessDenied)return <DocumentAccessNotice message={accessDenied||liveText.accessDenied} onClose={onClose} onRetry={()=>window.location.reload()} onSaveDraft={data?()=>download():undefined}/>
  if (kind === 'pdf' && !loading && !error) return <PDFEditor openingRequest={openingRequest} initialLiveDocument={initialLiveDocument} focusPin={focusPin} focusPage={focusPage} hiddenFeatures={hiddenFeatures} onOpenTutorial={onOpenTutorial} assistantOpen={assistantOpen} onToggleAssistant={onToggleAssistant} onAssistantHost={onAssistantHost} onCleanCopy={onCleanCopy} onMetadataSaved={onMetadataSaved} pdfId={pdfId} token={token} onClose={onClose} renderFolderNavigation={renderFolderNavigation} onTaskCreated={onTaskCreated} />
  if (kind === 'image' && imageDocument && !error) return <PDFEditor hiddenFeatures={hiddenFeatures} onOpenTutorial={onOpenTutorial} assistantOpen={assistantOpen} onToggleAssistant={onToggleAssistant} onAssistantHost={onAssistantHost} onCleanCopy={onCleanCopy} onMetadataSaved={onMetadataSaved} pdfId={pdfId} token={token} onClose={onClose} renderFolderNavigation={renderFolderNavigation} initialDocument={imageDocument} exportImage />
  const editable = ['text','word','table','workbook'].includes(kind) && !loading && !loadFailed
  const rows = kind === 'workbook' ? gridSize.rows : table.length
  const cols = kind === 'workbook' ? gridSize.cols : Math.max(1, ...table.map(row => row.length))
  return <div className="document-editor" role="region" aria-label="Document editor">
    <header><div className="document-title"><FileText size={22} /><div><h2>{data?.name || 'Document editor'}</h2><p>{filename} · {loading ? 'Loading…' : dirty ? 'Unsaved changes' : data?.offline ? 'Saved on device' : 'Saved'}</p></div></div><div className="document-actions"><StudyPhoneButton/>
      {onToggleAssistant&&<button type="button" onClick={onToggleAssistant} aria-pressed={assistantOpen}><MessageSquare size={17}/>AI assistant</button>}
      <button type="button" disabled={loading||!data} onClick={()=>setShowHistory(true)}>Edit history</button>
      {isNotes&&<label className="note-autosave"><input type="checkbox" checked={autoSave} onChange={e=>{autoAttempt.current=-1;setAutoSave(e.target.checked)}}/>Autosave</label>}
      {kind==='text'&&aiUndo.length>0&&<button disabled={saving} onClick={()=>{const previous=aiUndo[aiUndo.length-1];setAiUndo(history=>history.slice(0,-1));revision.current++;setText(previous);setDirty(true)}}>Undo AI edit</button>}
      {editable && <button className="document-save" disabled={saving || !dirty} onClick={() => save()}><Save size={17} />{saving ? 'Saving…' : 'Save'}</button>}
      {editable && !isNotes && (kind === 'text' || kind === 'word') && <CopyTextButton text={text} />}
      <button disabled={loading || saving || !data} onClick={() => download()}><Download size={17} />Download</button>
      {data?.hasOriginalBackup && <button disabled={saving} onClick={() => download(true)}>Original file</button>}
      <button aria-label="Close editor" disabled={saving} onClick={close}><X size={20} /></button>
    </div></header>
    {renderFolderNavigation?.(leave, loading || saving || confirmation.pending)}
    {showHistory&&<DocumentEditHistory url={`/api/pdfs/${pdfId}/history`} token={token} onClose={()=>setShowHistory(false)}/>}
    {liveTextEnabled && <div className="library-sharing-panel"><p role="status">{liveText.status}</p>{liveText.conflict && <><p>Another editor changed the same text. Your draft is retained.</p><details><summary>Shared version</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{liveText.conflict.text}</pre></details><div className="library-sharing-actions"><button type="button" onClick={()=>liveText.resolve(false)}>Use shared version</button><button type="button" onClick={()=>liveText.resolve(true)}>Keep my version</button></div></>}</div>}
    <InlineConfirmation {...confirmation} />
    {error && <div role="alert" className="document-error">{error}<button onClick={() => setError('')}>Dismiss</button></div>}
    {kind === 'word' && <p className="document-notice">Text review uses the editor’s display font. Save and Download retain the original Word fonts, sizes, styles, headers, images, tables and layout settings. Keep the existing paragraph breaks. Open the downloaded DOCX in Word to see its formatted layout.</p>}
    {kind === 'workbook' && <div className="document-tools"><label>Worksheet <select value={sheetId || ''} onChange={e => { const id = Number(e.target.value), sheet = workbook.current.getWorksheet(id); setSheetId(id); setGridSize({rows:Math.min(200,Math.max(20,sheet.rowCount)),cols:Math.min(40,Math.max(5,sheet.columnCount))}) }}>{sheets.map(sheet => <option key={sheet.id} value={sheet.id}>{sheet.name}</option>)}</select></label><span>Cell values and formulas; formulas recalculate when opened in Excel. Showing up to 200 rows × 40 columns; other cells are retained.</span></div>}
    {(kind === 'table' || kind === 'workbook') && editable && <div className="document-tools"><button onClick={() => { if (kind === 'table') setTable(prev => [...prev, Array(cols).fill('')]); else setGridSize(prev => ({...prev,rows:Math.min(500,prev.rows+1)})); markDirty() }}><Plus size={15} />Row</button><button onClick={() => { if (kind === 'table') setTable(prev=>prev.map(row=>[...Array.from({length:cols},(_,i)=>row[i]||''),''])); else setGridSize(prev=>({...prev,cols:Math.min(100,prev.cols+1)})); markDirty() }}><Plus size={15} />Column</button></div>}
    <main>
      {loading ? <LoadingSkeleton label="Loading document…" layout="page" /> : !loadFailed && isNotes ? <NoteStudio key={pdfId} value={text} title={data?.name||'Notes'} onSave={()=>save()} saving={saving} dirty={dirty} saveError={error} onChange={value=>{setText(value);markDirty()}} onExportPDF={()=>setNotesExport(true)}/> : !loadFailed && (kind === 'text' || kind === 'word') ? <textarea aria-label="Document content" className={`document-text ${kind === 'word'||isNotes ? 'document-prose' : ''}`} spellCheck={kind === 'word'||isNotes} placeholder={isNotes?'Start writing your notes…':undefined} value={text} onChange={e=>{setText(e.target.value);markDirty()}} /> : !loadFailed && (kind === 'table' || kind === 'workbook') ? <div className="document-grid"><table><thead><tr><th>#</th>{Array.from({length:cols},(_,c)=><th key={c}>{c+1}</th>)}</tr></thead><tbody>{Array.from({length:rows},(_,r)=><tr key={r}><th>{r+1}</th>{Array.from({length:cols},(_,c)=>{
        const key=`${sheetId}:${r+1}:${c+1}`
        const value=kind==='table' ? table[r]?.[c]||'' : changes[key] ?? cellText(workbook.current.getWorksheet(sheetId).getCell(r+1,c+1).value)
        return <td key={c}><input aria-label={`Row ${r+1}, column ${c+1}`} value={value} onChange={e=>{const value=e.target.value;if(kind==='table')setTable(prev=>prev.map((row,i)=>i===r?Array.from({length:cols},(_,j)=>j===c?value:row[j]||''):row));else setChanges(prev=>({...prev,[key]:value}));markDirty()}} /></td>
      })}</tr>)}</tbody></table></div> : <div className="document-empty">
        {!loadFailed && kind==='audio' && <audio controls src={mediaUrl} />}{!loadFailed && kind==='video' && <video controls src={mediaUrl} />}
        <h3>{kind==='audio'||kind==='video' ? 'Media preview' : 'File attachment'}</h3><p>{kind==='audio'||kind==='video' ? 'Playback depends on your browser’s codec support.' : 'This format is stored as an attachment. Download it to edit in its native application.'}</p>
        <label className="document-replace"><Upload size={18} />Replace file contents<input type="file" disabled={saving} accept={extensionOf(filename) ? `.${extensionOf(filename)}` : undefined} onChange={e=>{const file=e.target.files[0];if(!file)return;if(file.size>10*1024*1024){setError('Choose a file smaller than 10 MB.');return}if(extensionOf(file.name)!==extensionOf(filename)){setError('Replace with a file of the same type.');return}save(file)}} /></label>
      </div>}
    </main>
    {notesExport&&<div className="notes-export-overlay"><MarkdownPDFCreator token={token} initialTitle={data?.name||'Notes'} initialMarkdown={text} allowSave={false} onClose={()=>setNotesExport(false)}/></div>}
  </div>
}
