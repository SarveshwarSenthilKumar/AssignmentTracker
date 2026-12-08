import LoadingSkeleton from './LoadingSkeleton'
import AccountDataExport from './AccountDataExport'
import FileConverter from './FileConverter'
import { conversionTargets } from '../lib/fileConverter'
import { PaginationControls, useListPagination } from './ListPagination'
import DocumentActionsMenu from './DocumentActionsMenu'
import DocumentCopyNote from './DocumentCopyNote'
import { FileLockButton } from './SectionLock'
import DocumentFileIcon from './DocumentFileIcon'
import SharedFolders from './SharedFolders'
import SharedWithMe from './SharedWithMe'
import {Users} from 'lucide-react'
import DocumentShareLink from './DocumentShareLink'
import { offlineFiles, toggleOfflineFile } from '../lib/offlineWorkspace'
import { hasDuplicateName } from '../lib/duplicateName'
import { documentRoute, openInTab as openPlatformTab } from '../lib/openInTab'
import {FolderDescriptionInput} from './FolderDescription'
import {NOTE_TEMPLATES} from '../lib/noteTemplates'
import './NoteStudio.css'
import { documentTaskIds } from '../lib/taskAttachments'
import useShortcuts from '../hooks/useShortcuts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FileText, FileDown, Folder, FolderPlus, Upload, Search, Trash2, Edit2, ArrowRight, ArrowUpRight, RotateCcw, X, Download, Loader2, Files, Check, RefreshCw, Star, Copy, Link2, HardDriveDownload, ChevronDown, Palette } from 'lucide-react'
import { downloadBlob } from '../lib/documentFormats'
import { createDocument } from '../lib/createDocument'
import AIDocumentCreator from './AIDocumentCreator'
import MarkdownPDFCreator from './MarkdownPDFCreator'
import OneNoteImport from './OneNoteImport'
import './DocumentLibrary.css'
import {folderTree} from '../lib/folderHierarchy'
import FolderHierarchyControls from './FolderHierarchyControls'
import FolderParentSelect from './FolderParentSelect'

const documentIconColors = [
  ['Blue', '#6e9fc6'], ['Teal', '#64b3ab'], ['Green', '#86a395'],
  ['Violet', '#a08bc6'], ['Pink', '#d392a8'], ['Orange', '#d49a72'], ['Gold', '#c5b06b'],
]

function DocumentSelectionSurface({ selected, onSelect, disabled, children }) {
  const gesture = useRef(null)
  const [preview, setPreview] = useState(null)

  function start(event) {
    if (disabled || event.button !== 0 || event.pointerType === 'touch' || !event.isPrimary) return
    const surface = event.currentTarget
    const fromMargin = event.target === surface
    const fromHeader = event.target.closest('thead th') &&
      !event.target.closest('button, a, input, select, [role="button"]')
    if (!fromMargin && !fromHeader) return
    const bounds = surface.getBoundingClientRect()
    gesture.current = {
      pointerId: event.pointerId, surface, selected, fromMargin,
      x: event.clientX - bounds.left, y: event.clientY - bounds.top,
      clientX: event.clientX, clientY: event.clientY, active: false,
      mode: event.ctrlKey || event.metaKey ? 'toggle' : event.shiftKey ? 'add' : 'replace',
    }
    event.preventDefault()
    surface.setPointerCapture(event.pointerId)
  }

  function measure(active, clientX, clientY) {
    const bounds = active.surface.getBoundingClientRect()
    const x = Math.max(0, Math.min(bounds.width, clientX - bounds.left))
    const y = Math.max(0, Math.min(bounds.height, clientY - bounds.top))
    if (!active.active && Math.hypot(x - active.x, y - active.y) < 5) return null
    active.active = true
    const left = Math.min(active.x, x), right = Math.max(active.x, x)
    const top = Math.min(active.y, y), bottom = Math.max(active.y, y)
    const ids = new Set(active.mode === 'replace' ? [] : active.selected)
    const tableView = active.surface.querySelector('.library-table-scroll')
    const viewport = tableView?.getBoundingClientRect()
    for (const row of tableView?.querySelectorAll('[data-library-file-id]') || []) {
      const rect = row.getBoundingClientRect()
      if (Math.min(rect.right, viewport.right) < bounds.left + left ||
          Math.max(rect.left, viewport.left) > bounds.left + right ||
          rect.bottom < bounds.top + top || rect.top > bounds.top + bottom) continue
      const id = row.dataset.libraryFileId
      if (active.mode === 'toggle' && active.selected.has(id)) ids.delete(id)
      else ids.add(id)
    }
    return { ids, left, top, width: right - left, height: bottom - top }
  }

  function move(event) {
    const active = gesture.current
    if (!active || active.pointerId !== event.pointerId) return
    active.clientX = event.clientX
    active.clientY = event.clientY
    setPreview(measure(active, active.clientX, active.clientY))
  }

  function cancel() {
    const active = gesture.current
    if (!active) return
    gesture.current = null
    if (active.surface.hasPointerCapture(active.pointerId)) active.surface.releasePointerCapture(active.pointerId)
    setPreview(null)
  }

  function finish(event) {
    const active = gesture.current
    if (!active || active.pointerId !== event.pointerId) return
    const result = measure(active, event.clientX, event.clientY)
    cancel()
    if (result) onSelect(result.ids)
    else if (active.fromMargin && active.mode === 'replace') onSelect(new Set())
  }

  const dragging = preview !== null
  useEffect(() => {
    if (!dragging) return
    function onScroll() {
      const active = gesture.current
      if (active) setPreview(measure(active, active.clientX, active.clientY))
    }
    function onKey(event) {
      if (event.key !== 'Escape' || !gesture.current) return
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [dragging])

  return <div className="library-selection-surface" onPointerDown={start} onPointerMove={move}
    onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel}>
    {children(preview?.ids ?? selected)}
    {preview && <div className="library-selection-box" aria-hidden="true"
      style={{ left: preview.left, top: preview.top, width: preview.width, height: preview.height }} />}
  </div>
}

export default function DocumentLibrary({ tasks = [], onOpenTask, loading = false, documents, folders, token, onOpen, onUpload, uploadPanel, onDocumentsChange, onFoldersChange, selectedFolder, onSelectFolder, keyboardEnabled = true,onSimplifyFile,navigationTarget,onNavigationHandled, guest }) {
  const openInTab = (event, route) => !guest && openPlatformTab(event, route)
  const [search, setSearch] = useState(''), [sort, setSort] = useState('updated')
  const [notebookPages,setNotebookPages]=useState(5),[notebookSize,setNotebookSize]=useState('letter')
  const [aiCreator,setAiCreator]=useState(null)
  const [shareFile, setShareFile] = useState(null)
  const [exportDocuments, setExportDocuments] = useState(false)
  const [offlinePins, setOfflinePins] = useState([])
  useEffect(() => {
    if (guest) return
    let active = true
    const refresh = () => offlineFiles(token).then(files => { if (active) setOfflinePins(files) }).catch(() => {})
    refresh()
    window.addEventListener('offline-workspace-change', refresh)
    return () => { active = false; window.removeEventListener('offline-workspace-change', refresh) }
  }, [token, guest])
  const [mergeIds, setMergeIds] = useState(null)
  const [mergeName, setMergeName] = useState('Merged PDF')
  const [noteTemplate,setNoteTemplate]=useState('blank')
  const [markdownCreator,setMarkdownCreator]=useState(null)
  const [converter,setConverter]=useState(null)
  const [oneNoteCreator,setOneNoteCreator]=useState(null)
  const [selected, setSelected] = useState(new Set()), [modal, setModal] = useState(null), [value, setValue] = useState(''), [destination, setDestination] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(null), [dropTarget, setDropTarget] = useState(null)
  const busyRef = useRef(false), dialogRef = useRef(null), previousFocus = useRef(null)
  const active = documents.filter(file => !file.deletedAt), trashed = documents.filter(file => file.deletedAt)
  const inTrash = selectedFolder === 'trash'
  const inStarred = selectedFolder === 'starred'
  const inShared = selectedFolder === 'shared'
  const destinationFolder = selectedFolder && !['all', 'trash', 'starred', 'shared'].includes(selectedFolder) ? selectedFolder : null
  const selectedFolderRecord = folders.find(folder => folder._id === destinationFolder)
  const namingFolder = modal?.type === 'new-folder' || modal?.type === 'rename-folder'
  const namingFile = ['rename', 'new-notes', 'new-notebook'].includes(modal?.type)
  const nameConflict = namingFolder
    ? hasDuplicateName(folders, value, 'parentId', modal.folder ? modal.folder.parentId : modal.parentId === undefined ? destinationFolder : modal.parentId, modal.folder?._id)
    : namingFile && hasDuplicateName(documents, value, 'pdfFolder', modal.file ? modal.file.pdfFolder : destinationFolder, modal.file?._id)
  const nameConflictMessage = `A ${namingFolder ? 'folder' : 'document'} with this name already exists here.`
  const folderName = selectedFolder === 'all' ? 'All documents' : inStarred ? 'Starred' : inTrash ? 'Trash' : selectedFolder === null ? 'Unfiled' : folderTree(folders).find(folder => folder._id === selectedFolder)?.path || 'Folder'
  const visible = useMemo(() => {
    const query = navigationTarget ? '' : search.trim().toLowerCase()
    return documents.filter(file => {
      const location = selectedFolder === 'trash' ? !!file.deletedAt : !file.deletedAt && (selectedFolder === 'all' || (selectedFolder === 'starred' ? file.starred === true : selectedFolder === null ? !file.pdfFolder : file.pdfFolder === selectedFolder))
      return location && (!query || [file.name, file.originalName, ...(file.tags || [])].some(value => value?.toLowerCase().includes(query)))
    }).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'type' ? (a.originalName?.split('.').pop() || '').localeCompare(b.originalName?.split('.').pop() || '') || a.name.localeCompare(b.name) : new Date(sort === 'created' ? b.createdAt : b.updatedAt || b.createdAt) - new Date(sort === 'created' ? a.createdAt : a.updatedAt || a.createdAt))
  }, [documents, selectedFolder, search, sort, navigationTarget])
  useEffect(() => { setSelected(new Set()) }, [selectedFolder, search])
  const pagination = useListPagination(visible, {
    resetKey: JSON.stringify([selectedFolder, navigationTarget ? '' : search, sort]),
    targetIndex: navigationTarget?.fileId ? visible.findIndex(file => file._id === navigationTarget.fileId) : -1,
  })
  useEffect(()=>{
    if(!navigationTarget)return
    if (search) { setSearch(''); return }
    setSelected(new Set(navigationTarget.fileId?[navigationTarget.fileId]:[]))
    const frame=requestAnimationFrame(()=>{if(navigationTarget.fileId){const row=document.querySelector(`[data-library-file-id="${navigationTarget.fileId}"]`);row?.scrollIntoView({block:'center'});row?.focus({preventScroll:true})}onNavigationHandled?.()})
    return()=>cancelAnimationFrame(frame)
  },[navigationTarget, search])
  useEffect(() => {
    if (!modal) return
    setError('')
    previousFocus.current = document.activeElement
    dialogRef.current?.querySelector('input, select, button')?.focus()
    return () => previousFocus.current?.focus?.()
  }, [modal])
  const request = async (url, method, body) => {
    if (guest) return guest.request(url, method, body)
    const response = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.message || 'The operation could not be completed.')
    return result
  }
  const run = async callback => {
    if (busyRef.current) return
    busyRef.current = true; setBusy(true); setError('')
    try { await callback() } catch (err) { setError(err.message) }
    finally { busyRef.current = false; setBusy(false) }
  }
  const isPDF = file => file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.originalName || '')
  const offlineButton = file => {
    if (!isPDF(file) && !/\.(md|markdown|txt)$/i.test(file.originalName || '')) return null
    const pin = offlinePins.find(item => item.id === file._id)
    return <button type="button" disabled={busy} aria-pressed={!!pin} aria-label={`${pin ? 'Remove offline copy of' : 'Make available offline:'} ${file.name}`}
      title={pin ? `Available offline since ${new Date(pin.savedAt).toLocaleString()}` : 'Make available offline'}
      onClick={() => run(async () => {
        await toggleOfflineFile(token, file, !pin)
        setNotice({ text: pin ? 'Offline copy removed.' : `${file.name} is available offline.` })
      })}>
      {pin ? <Check size={16} aria-hidden="true"/> : <HardDriveDownload size={16} aria-hidden="true"/>}<span>{pin ? 'Remove offline copy' : 'Make available offline'}</span>
    </button>
  }
  const selectedFiles = visible.filter(file => selected.has(file._id))
  const canMerge = !guest && !inTrash && selectedFiles.length >= 2 && selectedFiles.length <= 10 && selectedFiles.every(isPDF)
  const mergeConflict = mergeIds && hasDuplicateName(documents, mergeName, 'pdfFolder', destinationFolder)
  const mergeDocuments = event => {
    event.preventDefault()
    if (!mergeName.trim() || mergeConflict) return
    run(async () => {
      const file = await request('/api/documents/merge', 'POST', { ids: mergeIds, name: mergeName.trim(), folderId: destinationFolder })
      if (!file._id) throw new Error('The server did not confirm creation. Refresh the library before retrying.')
      onDocumentsChange(previous => [file, ...previous])
      setMergeIds(null)
      setSearch('')
      setSelected(new Set())
      setNotice({ text: `Created ${file.name}.` })
      onOpen(file._id)
    })
  }

  const moveMergeFile = (index, direction) => setMergeIds(previous => {
    const next = [...previous]
    const target = index + direction
    ;[next[index], next[target]] = [next[target], next[index]]
    return next
  })
  const refresh = () => run(async () => {
    const [files, locations] = await Promise.all([request('/api/pdfs?includeTrash=1&summary=1', 'GET'), request('/api/pdf-folders', 'GET')])
    onDocumentsChange(files); onFoldersChange(locations); setSelected(new Set())
    if (selectedFolder && !['all','trash','starred','shared'].includes(selectedFolder) && !locations.some(folder => folder._id === selectedFolder)) onSelectFolder('all')
    setNotice({ text: 'Library refreshed.' })
  })
  const toggleStar = (file, undoing = false) => run(async () => {
    const original = !!file.starred
    const apply = starred => onDocumentsChange(previous => previous.map(item => item._id === file._id ? { ...item, starred } : item))
    apply(!original)
    let starred
    try {
      const result = await request(`/api/pdfs/${file._id}/star`, 'PUT', { starred: !original })
      if (typeof result.starred !== 'boolean') throw new Error('The server did not confirm the star change.')
      starred = result.starred
      apply(starred)
    } catch (error) {
      apply(original)
      throw error
    }
    if (inStarred && !starred) setSelected(previous => {
      const next = new Set(previous)
      next.delete(file._id)
      return next
    })
    setNotice({
      text: starred ? 'Document starred.' : 'Star removed.',
      undoStar: !undoing && starred !== original ? { id: file._id, starred } : null,
    })
  })
  const undoStarFile = notice?.undoStar && documents.find(file =>
    file._id === notice.undoStar.id && !file.deletedAt && !!file.starred === notice.undoStar.starred)
  const copyDocument = (file,includeAnnotations=true) => run(async () => {
    const copy = await request(`/api/pdfs/${file._id}/copy`, 'POST',{includeAnnotations})
    if (!copy._id) throw new Error('The server did not return the copy. Refresh the library before trying again.')
    onDocumentsChange(previous => [copy, ...previous.filter(item => item._id !== copy._id)])
    setSearch('')
    if (inStarred) onSelectFolder(copy.pdfFolder || null)
    setNotice({ text: `Created ${copy.name}.` })
  })
  const action = async (type, ids, folderId = null) => {
    const result = await request('/api/documents/actions', 'POST', { action: type, ids, folderId })
    const set = new Set(result.ids)
    onDocumentsChange(prev => prev.map(file => !set.has(file._id) ? file : { ...file, ...(type === 'move' ? { pdfFolder: folderId } : { deletedAt: result.deletedAt }), updatedAt: new Date().toISOString() }))
    setSelected(new Set()); setModal(null)
    setNotice({ text: `${result.ids.length} ${result.ids.length === 1 ? 'document' : 'documents'} ${type === 'trash' ? 'moved to Trash' : type === 'restore' ? 'restored' : `moved to ${folders.find(folder => folder._id === folderId)?.name || 'Unfiled'}`}.`, undo: type === 'trash' ? result.ids : null })
  }
  const permanentlyDelete = file => {
    if (!window.confirm(`Permanently delete “${file.name}” and its annotations? This cannot be undone.`)) return
    run(async () => {
      await request('/api/pdfs/' + file._id + '/permanent', 'DELETE')
      onDocumentsChange(previous => previous.filter(item => item._id !== file._id))
      setSelected(previous => new Set([...previous].filter(id => id !== file._id)))
      if (!guest) await toggleOfflineFile(token, file, false).catch(() => {})
      setNotice({ text: 'Document permanently deleted.' })
    })
  }
  const openMove = ids => { setDestination(selectedFolder && !['all','trash','starred','shared'].includes(selectedFolder) ? selectedFolder : ''); setModal({ type: 'move', ids }) }
  const toggle = id => setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  const submit = (deleteContents = false) => run(async () => {
    if (modal.type === 'icon-color') {
      const id = modal.file._id
      const updated = await request(`/api/pdfs/${id}/icon-color`, 'PUT', { color: value || null })
      if (updated._id !== id || !Object.hasOwn(updated, 'iconColor')) {
        throw new Error('The server did not confirm the icon color. Restart the updated backend and try again.')
      }
      onDocumentsChange(previous => previous.map(file => file._id === id ? { ...file, iconColor: updated.iconColor } : file))
      setModal(null)
      setNotice({ text: updated.iconColor ? 'Document icon color saved.' : 'Default document icon color restored.' })
      return
    }
    if (modal.type === 'move') { await action('move', modal.ids, destination || null); return }
    if (modal.type === 'delete-folder') {
      const result=await request(`/api/pdf-folders/${modal.folder._id}${deleteContents ? '/with-contents' : ''}`, 'DELETE'),parentId=result.parentId||null
      if (deleteContents) {
        if (!Array.isArray(result.folderIds) || !Array.isArray(result.itemIds)) throw new Error('The server did not confirm deleting the folder and its contents.')
        const deletedFolders = new Set(result.folderIds)
        const deletedFiles = new Set(result.itemIds)
        onFoldersChange(previous => previous.filter(folder => !deletedFolders.has(folder._id)))
        onDocumentsChange(previous => previous.filter(file => !deletedFiles.has(file._id)))
        setSelected(previous => new Set([...previous].filter(id => !deletedFiles.has(id))))
        if (deletedFolders.has(selectedFolder)) onSelectFolder(parentId)
        setModal(null)
        setNotice({ text: `Folder and contents permanently deleted. ${deletedFiles.size} ${deletedFiles.size === 1 ? 'document' : 'documents'} removed.` })
        await Promise.allSettled(offlinePins.filter(pin => deletedFiles.has(pin.id))
          .map(pin => toggleOfflineFile(token, { _id: pin.id }, false)))
        return
      }
      onFoldersChange(prev => prev.filter(folder => folder._id !== modal.folder._id).map(folder=>folder.parentId===modal.folder._id?{...folder,parentId}:folder))
      onDocumentsChange(prev => prev.map(file => file.pdfFolder === modal.folder._id ? { ...file, pdfFolder: parentId } : file))
      if (selectedFolder === modal.folder._id) onSelectFolder(parentId)
      setNotice({ text: 'Folder removed. Its documents and subfolders were kept and moved up one level.' }); setModal(null); return
    }
    const name = value.trim()
    if (!name) throw new Error('Enter a name.')
    if (nameConflict) throw new Error(nameConflictMessage)
    if(modal.type==='new-notes'||modal.type==='new-notebook'){
      const notebook=modal.type==='new-notebook'
      const folderId = destinationFolder
      let file
      if(notebook){
        const count=Number(notebookPages)
        if(!Number.isInteger(count)||count<1||count>500)throw new Error('Choose a whole number of pages between 1 and 500.')
        file = await request('/api/pdfs/blank-notebook', 'POST', { name, folderId, pageCount: count, pageSize: notebookSize, plainPdf: !!modal.plainPdf })
        if (!file._id) throw new Error('The server did not return the new notebook. Refresh the library before retrying.')
      } else {
        const content = (NOTE_TEMPLATES.find(template=>template.id===noteTemplate)||NOTE_TEMPLATES[0]).content(name)
        file = await createDocument({ token, name, folderId, content, mime: 'text/plain', extension: 'md', tags: ['notes'] })
      }
      onDocumentsChange(previous=>[file,...previous]);setSearch('');setSelected(new Set());setModal(null);setNotice({text:modal.plainPdf?'Blank PDF created.':notebook?'Blank notebook created.':'Notes created.'});onOpen(file._id);return
    }
    if (modal.type === 'new-folder') {
      const folder = await request('/api/pdf-folders', 'POST', { name, description:modal.description||'', color: '#6d879e',parentId:modal.parentId===undefined?(selectedFolder&&!['all','trash','starred','shared'].includes(selectedFolder)?selectedFolder:null):modal.parentId })
      onFoldersChange(prev => [...prev, folder]); onSelectFolder(folder._id)
    } else if (modal.type === 'rename-folder') {
      await request(`/api/pdf-folders/${modal.folder._id}`, 'PUT', { name })
      onFoldersChange(prev => prev.map(folder => folder._id === modal.folder._id ? { ...folder, name } : folder))
    } else {
      const id = modal.file._id
      const original = documents.find(file => file._id === id)?.name ?? modal.file.name
      onDocumentsChange(previous => previous.map(file => file._id === id ? { ...file, name } : file))
      try {
        await request(`/api/pdfs/${id}`, 'PUT', { name })
      } catch (error) {
        onDocumentsChange(previous => previous.map(file => file._id === id && file.name === name ? { ...file, name: original } : file))
        throw error
      }
      onDocumentsChange(previous => previous.map(file => file._id === id && file.name === name ? { ...file, updatedAt: new Date().toISOString() } : file))
    }
    setNotice({ text: modal.type === 'new-folder' ? 'Folder created.' : 'Name updated.' }); setModal(null)
  })
  const folderDrop = destination => ({
    onDragOver: event => {
      if (busyRef.current || !event.dataTransfer.types.includes('application/x-assignment-documents')) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      setDropTarget(destination)
    },
    onDragLeave: event => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        setDropTarget(previous => previous === destination ? null : previous)
      }
    },
    onDrop: event => {
      if (!event.dataTransfer.types.includes('application/x-assignment-documents')) return
      event.preventDefault()
      setDropTarget(null)
      if (busyRef.current) return
      let ids
      try { ids = JSON.parse(event.dataTransfer.getData('application/x-assignment-documents')) }
      catch { return }
      if (!Array.isArray(ids) || !ids.length || ids.some(id => !active.some(file => file._id === id))) return
      if (destination === 'trash') run(() => action('trash', ids))
      else run(() => action('move', ids, destination === 'unfiled' ? null : destination))
    },
  })
  const download = file => run(async () => {
    if (guest) return guest.download(file)
    const response = await fetch(`/api/pdfs/${file._id}/download`, { headers: { Authorization: `Bearer ${token}` } })
    if (!response.ok) throw new Error('Could not download the document.')
    await downloadBlob(await response.blob(), file.originalName)
  })
  const downloadAnnotated = file => run(async () => {
    const document = guest ? await guest.read(file._id) : await request(`/api/pdfs/${file._id}`, 'GET')
    const bytes = Uint8Array.from(atob(document.pdfData), character => character.charCodeAt(0))
    const annotations = (document.annotations || []).filter(item => item.tool !== 'text' || item.text?.trim() || item.sourceText)
    let output = bytes
    if (annotations.length) {
      const { burnAnnotations } = await import('./PDFEditor')
      output = await burnAnnotations(bytes, annotations, true)
    }
    const name = (file.originalName || file.name || 'document').replace(/\.pdf$/i, '')
    await downloadBlob(new Blob([output], { type: 'application/pdf' }), `${name}-annotated.pdf`)
  })
  useShortcuts('Documents', {
    upload: () => { if (!inTrash) onUpload() },
    folder: () => { if (guest) return false; setValue(''); setModal({type:'new-folder'}) },
    'select-all': () => setSelected(new Set(visible.map(file=>file._id))),
    move: () => { if (guest) return false; if (selected.size && !inTrash) openMove([...selected]) },
    trash: () => { if (selected.size && !inTrash) run(()=>action('trash',[...selected])) },
    restore: () => { if (selected.size && inTrash) run(()=>action('restore',[...selected])) },
    rename: () => { if (selected.size===1 && !inTrash) { const file=documents.find(file=>selected.has(file._id)); if(file){setValue(file.name);setModal({type:'rename',file})} } },
    'download-file': () => {if(selected.size===1){const file=documents.find(file=>selected.has(file._id));if(file)download(file)}},
    refresh,
  }, keyboardEnabled && !inShared && !busy && !modal && !aiCreator && !markdownCreator && !oneNoteCreator && !converter)
  const creating = !!(aiCreator || markdownCreator || oneNoteCreator || converter)
  const modalTitle = modal?.type === 'move' ? `Move ${modal.ids.length === 1 ? 'document' : `${modal.ids.length} documents`}` : modal?.type === 'new-folder' ? 'New folder' : modal?.type === 'delete-folder' ? 'Delete folder' : 'Rename'
  return <section className="document-library" aria-label="Document library" aria-busy={busy}>
    {shareFile && <DocumentShareLink key={shareFile._id} file={shareFile} token={token} onClose={()=>setShareFile(null)}/>}
    {mergeIds && <div className="library-modal-backdrop"><form onSubmit={mergeDocuments} aria-labelledby="library-merge-title" onKeyDown={event => {
      if (event.key === 'Escape' && !busy) { event.stopPropagation(); setMergeIds(null) }
    }}>
      <div className="library-modal-heading"><h3 id="library-merge-title">Merge selected PDFs</h3><button type="button" disabled={busy} aria-label="Close PDF merge" onClick={()=>setMergeIds(null)}><X size={18}/></button></div>
      <label htmlFor="library-merge-name">New PDF name</label>
      <input id="library-merge-name" autoFocus required maxLength={120} value={mergeName} disabled={busy} onChange={event=>{setMergeName(event.target.value);setError('')}}/>
      <p>Set the order the PDFs should appear in the merged file.</p>
      <ol className="library-merge-list">{mergeIds.map((id, index) => {
        const name = documents.find(file => file._id === id)?.name || 'Unavailable document'
        return <li key={id}><span>{name}</span><div>
          <button type="button" disabled={busy || index === 0} aria-label={`Move ${name} earlier`} onClick={()=>moveMergeFile(index,-1)}>↑</button>
          <button type="button" disabled={busy || index === mergeIds.length - 1} aria-label={`Move ${name} later`} onClick={()=>moveMergeFile(index,1)}>↓</button>
        </div></li>
      })}</ol>
      {(mergeConflict || error) && <p role="alert" className="library-modal-error">{mergeConflict ? 'A document with this name already exists here.' : error}</p>}
      <div className="library-modal-footer"><button type="button" disabled={busy} onClick={()=>setMergeIds(null)}>Cancel</button><button type="submit" className="library-primary" disabled={busy || !!mergeConflict || !mergeName.trim()}>{busy ? 'Merging…' : 'Merge and open PDF'}</button></div>
    </form></div>}
    {modal?.type === 'icon-color' && <div className="library-modal-backdrop">
      <form ref={dialogRef} className="library-icon-color-form" aria-labelledby="library-icon-color-title"
        onSubmit={event=>{event.preventDefault();submit()}} onKeyDown={event=>{
          if (event.key === 'Escape' && !busy) { event.stopPropagation(); setModal(null) }
        }}>
        <div className="library-modal-heading"><h3 id="library-icon-color-title">Document icon color</h3>
          <button type="button" disabled={busy} onClick={()=>setModal(null)} aria-label="Close icon color picker"><X size={17}/></button>
        </div>
        <div className="library-icon-color-preview">
          <span className="library-file-glyph" style={value ? {'--document-icon-color':value} : undefined}><DocumentFileIcon file={modal.file} size={17}/></span>
          <strong>{modal.file.name}</strong>
        </div>
        <div className="library-icon-swatches" role="group" aria-label="Icon colors">
          {documentIconColors.map(([label,color])=><button type="button" key={color} disabled={busy}
            aria-label={label} title={label} aria-pressed={value===color}
            style={{'--swatch':color}} onClick={()=>setValue(color)}/>)}
          <label>Custom <input type="color" value={value || '#6e9fc6'} disabled={busy}
            onChange={event=>setValue(event.target.value)} /></label>
          <button type="button" disabled={busy || !value} onClick={()=>setValue('')}>Use default</button>
        </div>
        {error&&<p role="alert" className="library-modal-error">{error}</p>}
        <div className="library-modal-footer">
          <button type="button" disabled={busy} onClick={()=>setModal(null)}>Cancel</button>
          <button className="library-primary" type="submit" disabled={busy || value === (modal.file.iconColor || '')}>{busy?'Saving…':'Save color'}</button>
        </div>
      </form>
    </div>}
    {modal&&modal.type!=='icon-color'&&<div className="library-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setModal(null)}}><form ref={dialogRef} role="region" aria-labelledby="library-modal-title" onSubmit={e=>{e.preventDefault();submit()}} onKeyDown={e=>{if(e.key==='Escape'&&!busy){setModal(null);return}}}><div className="library-modal-heading"><h3 id="library-modal-title">{modal.type==='new-notebook'?(modal.plainPdf?'Blank PDF':'Blank notebook'):modal.type==='new-notes'?'Create notes':modalTitle}</h3><button type="button" aria-label="Close document dialog" disabled={busy} onClick={()=>setModal(null)}><X size={18}/></button></div>{modal.type==='move'?<><label htmlFor="library-destination">Destination folder</label><select id="library-destination" value={destination} disabled={busy} onChange={e=>setDestination(e.target.value)}><option value="">Unfiled</option>{folderTree(folders).map(folder=><option key={folder._id} value={folder._id}>{folder.path}</option>)}</select><p>Files keep their contents, annotations, and tags.</p></>:modal.type==='delete-folder'?<><p><strong>Remove folder only</strong> moves the documents and subfolders in “{modal.folder.name}” up one level.</p><p><strong>Delete folder and contents</strong> permanently deletes this folder, its subfolders, and all documents inside, including those already in Trash.</p></>:<><label htmlFor="library-name">{modal.type==='new-folder'?'Folder name':'Name'}</label><input id="library-name" aria-invalid={nameConflict || undefined} aria-describedby={nameConflict ? 'library-name-conflict' : undefined} value={value} maxLength={120} required disabled={busy} onChange={e=>{setValue(e.target.value);setError('')}}/>{nameConflict&&<p id="library-name-conflict" className="library-modal-error" role="status">{nameConflictMessage}</p>}</>}{modal.type==='new-folder'&&<FolderParentSelect folders={folders} value={modal.parentId===undefined?(selectedFolder&&!['all','trash','starred','shared'].includes(selectedFolder)?selectedFolder:null):modal.parentId} onChange={parentId=>setModal(previous=>({...previous,parentId}))} disabled={busy}/>}{modal.type==='new-folder'&&<FolderDescriptionInput value={modal.description||''} onChange={description=>setModal(previous=>({...previous,description}))} disabled={busy}/>}{modal.type==='new-notes'&&<><p className="notes-creator-explainer">Your writing studio includes formatting, math, checklists, a live preview, an outline, and PDF export. Start fresh or choose a structure.</p><div className="note-template-grid" role="group" aria-label="Note template">{NOTE_TEMPLATES.map(template=><button type="button" disabled={busy} key={template.id} aria-pressed={noteTemplate===template.id} onClick={()=>setNoteTemplate(template.id)}><strong>{template.name}</strong><small>{template.description}</small></button>)}</div>{noteTemplate!=='blank'&&<pre className="note-template-preview" aria-label="Template preview">{NOTE_TEMPLATES.find(template=>template.id===noteTemplate)?.content(value||'Untitled notes')}</pre>}</>}{modal.type==='new-notebook'&&<><label htmlFor="notebook-pages">Number of blank pages</label><input id="notebook-pages" type="number" min="1" max="500" step="1" required disabled={busy} value={notebookPages} onChange={event=>setNotebookPages(event.target.value)}/><label htmlFor="notebook-size">Page size</label><select id="notebook-size" disabled={busy} value={notebookSize} onChange={event=>setNotebookSize(event.target.value)}><option value="letter">US Letter</option><option value="a4">A4</option></select><p>{modal.plainPdf ? 'Create 1–500 blank pages and open the PDF editor.' : 'Create 1–500 empty pages for handwriting. Your notebook opens directly in the PDF editor with the pen selected.'}</p></>}{error&&<p role="alert" className="library-modal-error">{error}</p>}<div className="library-modal-footer"><button type="button" disabled={busy} onClick={()=>setModal(null)}>Cancel</button>{modal.type==='delete-folder'&&<button type="button" className="library-danger" disabled={busy} onClick={()=>submit(true)}>Delete folder and contents</button>}<button className="library-primary" type="submit" disabled={busy||nameConflict||(!['move','delete-folder'].includes(modal.type)&&!value.trim())}>{busy?'Working…':modal.type==='move'?'Move documents':modal.type==='delete-folder'?'Remove folder only':modal.type==='new-folder'?'Create folder':modal.type==='new-notebook'?'Create & open PDF editor':modal.type==='new-notes'?'Create & open':'Save name'}</button></div></form></div>}
    <div className="library-layout"><aside aria-label="Document folders">
      <div className="library-sidebar-heading"><span>Library</span>
        {!guest&&<button type="button" aria-label="New folder" title="New folder" disabled={busy}
          onClick={()=>{setValue('');setModal({type:'new-folder'})}}><FolderPlus size={17}/></button>}
      </div>
      <button className={selectedFolder==='all'?'is-active':''} onClick={event=>{if(!openInTab(event, `documents/folder/all`))onSelectFolder('all')}}><Files size={17}/><span>All documents</span><small>{active.length}</small></button><button className={`${selectedFolder===null?'is-active':''} ${dropTarget==='unfiled'?'is-drop-target':''}`} {...(!guest ? folderDrop('unfiled') : {})} onClick={event=>{if(!openInTab(event, `documents/folder/inbox`))onSelectFolder(null)}}><Folder size={17}/><span>Unfiled</span><small>{active.filter(file=>!file.pdfFolder).length}</small></button>
      <button type="button" className={inStarred ? 'is-active' : ''} aria-current={inStarred ? 'true' : undefined} onClick={event => { if (!openInTab(event, 'documents/folder/starred')) onSelectFolder('starred') }}><Star size={17} aria-hidden="true"/><span>Starred</span><small>{active.filter(file => file.starred).length}</small></button>
      {!guest&&<button type="button" className={inShared?'is-active':''} aria-current={inShared?'page':undefined} onClick={event=>{if(!openInTab(event,'documents/folder/shared'))onSelectFolder('shared')}}><Users size={17}/><span>Shared with me</span></button>}
      {!guest&&<p className="library-sidebar-label">Folders</p>}
      {!guest&&folders.length===0 && <p className="library-sidebar-help">Create a folder to organize your files.</p>}
      {folderTree(folders).map(folder=><div key={folder._id} style={{marginLeft:folder.depth*12}} className={`library-folder ${selectedFolder===folder._id?'is-active':''} ${dropTarget===folder._id?'is-drop-target':''}`} {...folderDrop(folder._id)}><button className="library-folder-open" onClick={event=>{if(!openInTab(event, `documents/folder/${folder._id}`))onSelectFolder(folder._id)}}><Folder size={16} style={{color:folder.color}}/><span title={folder.path}>{folder.name}</span><small>{active.filter(file=>file.pdfFolder===folder._id).length}</small></button><button className="library-icon" disabled={busy} aria-label={`Rename folder ${folder.name}`} onClick={()=>{setValue(folder.name);setModal({type:'rename-folder',folder})}}><Edit2 size={13}/></button><button className="library-icon" disabled={busy} aria-label={`Remove folder ${folder.name}`} onClick={()=>setModal({type:'delete-folder',folder})}><X size={14}/></button></div>)}
      <button type="button" className={`library-trash ${inTrash?'is-active':''} ${dropTarget==='trash'?'is-drop-target':''}`} {...folderDrop('trash')} onClick={event=>{if(!openInTab(event, `documents/folder/trash`))onSelectFolder('trash')}}><Trash2 size={17}/><span>Trash</span><small>{trashed.length}</small></button><p className="library-sidebar-help">Drag documents to a folder or Trash.</p>
    </aside><div className="library-content">
      {inShared?<SharedWithMe token={token}/>:<>
      <div className="library-content-top">
        <div className="library-location">
          <h2>{folderName}</h2>
          <span>{visible.length} {visible.length === 1 ? 'file' : 'files'}</span>
        </div>
        <div className="library-header-actions">
          {!guest && <button type="button" disabled={busy} aria-expanded={exportDocuments}
            onClick={() => setExportDocuments(true)}><Download size={16} aria-hidden="true" />Download all documents</button>}
          {!guest && selectedFolderRecord && <button type="button" className="library-danger" disabled={busy || creating}
            onClick={() => setModal({ type: 'delete-folder', folder: selectedFolderRecord })}>
            <Trash2 size={16} aria-hidden="true" />Delete folder and contents
          </button>}
          <button type="button" className="library-refresh" disabled={busy} aria-label="Refresh document library" title="Refresh library" onClick={refresh}><RefreshCw size={16}/></button>
          {!inTrash && <>
            <button type="button" disabled={busy || creating} onClick={()=>{if(guest){guest.notes();return}setValue('Untitled notes');setNoteTemplate('blank');setModal({type:'new-notes'})}}><FileText size={16}/>{guest?'Notes':'New notes'}</button>
            <DocumentActionsMenu name="library" label="Create & convert">
              {!guest&&<button type="button" disabled={busy || creating} onClick={()=>{setValue('Untitled notebook');setNotebookPages(5);setNotebookSize('letter');setModal({type:'new-notebook'})}}><Files size={16}/>Blank notebook</button>}
              <button type="button" disabled={busy || creating} onClick={()=>{if(guest){guest.blank();return}setValue('Untitled PDF');setNotebookPages(1);setNotebookSize('letter');setModal({type:'new-notebook',plainPdf:true})}}><FileText size={16}/>Blank PDF</button>
              {!guest&&<button type="button" disabled={busy || creating} onClick={()=>setOneNoteCreator({folderId:destinationFolder})}><Upload size={16}/>Import OneNote</button>}
              {!guest&&<button type="button" disabled={busy || creating} onClick={()=>setMarkdownCreator({folderId:destinationFolder})}><FileText size={16}/>Markdown to PDF</button>}
              <button type="button" disabled={busy || creating} onClick={()=>setConverter({folderId:destinationFolder})}><FileDown size={16}/>File Converter</button>
              {!guest&&<button type="button" data-ai-feature disabled={busy || creating} onClick={()=>setAiCreator({folderId:destinationFolder})}><FileText size={16}/>Create with AI</button>}
              {!guest&&<button type="button" data-ai-feature disabled={busy || creating} onClick={()=>setAiCreator({folderId:destinationFolder,studyGuide:true})}><FileText size={16}/>Study guide from outline</button>}
            </DocumentActionsMenu>
            <button type="button" className="library-primary" disabled={busy || creating} onClick={onUpload}><Upload size={16}/>Upload</button>
          </>}
        </div>
      </div>
      {exportDocuments && <AccountDataExport token={token} documentsOnly onClose={() => setExportDocuments(false)} />}
    {oneNoteCreator&&<OneNoteImport token={token} folderId={oneNoteCreator.folderId} onClose={()=>setOneNoteCreator(null)} onCreated={file=>{onDocumentsChange(previous=>[file,...previous]);setOneNoteCreator(null);setSearch('');setNotice({text:'OneNote notebook imported as notes.'});onOpen(file._id)}}/>}
    {markdownCreator&&<MarkdownPDFCreator token={token} folderId={markdownCreator.folderId} onClose={()=>setMarkdownCreator(null)} onCreated={file=>{onDocumentsChange(previous=>[file,...previous]);setMarkdownCreator(null);setSearch('');setNotice({text:'Markdown converted and saved as a PDF.'});onOpen(file._id)}}/>}
    {aiCreator&&<AIDocumentCreator token={token} folderId={aiCreator.folderId} sourceFolder={aiCreator.sourceFolder} studyGuide={aiCreator.studyGuide} onClose={()=>setAiCreator(null)} onCreated={file=>{onDocumentsChange(previous=>[file,...previous]);setAiCreator(null);setSearch('');setNotice({text:file.generationNotice||'AI document created. Open its editable text blocks to revise the content.'});onOpen(file._id)}}/>}
    {converter && <FileConverter allowSave={!guest} source={converter.source} folderId={converter.folderId} token={token}
      onClose={() => setConverter(null)} onSaved={file => onDocumentsChange(previous => [file, ...previous.filter(item => item._id !== file._id)])} />}
    {uploadPanel}
      {destinationFolder && <details key={destinationFolder} className="library-folder-settings">
        <summary><Folder size={15}/> Folder options <ChevronDown size={14} aria-hidden="true"/></summary>
        <FolderHierarchyControls folders={folders} selected={selectedFolder} token={token} base="/api/pdf-folders" documents={documents} onDocumentsChange={onDocumentsChange} onOpenDocument={onOpen} onFoldersChange={onFoldersChange} onSelect={onSelectFolder} onCreate={parentId=>{setValue('');setModal({type:'new-folder',parentId})}} disabled={busy}/>
        <div className="library-folder-extras">
          <SharedFolders token={token} selectedFolder={selectedFolder} folderName={folderName} showReceivedShortcut={false}/>
          <button data-ai-feature type="button" disabled={busy || creating} onClick={()=>setAiCreator({folderId:destinationFolder,sourceFolder:{_id:destinationFolder,name:folderName}})}><FileText size={16}/>Create practice packet</button>
        </div>
      </details>}
      <div className="library-filters"><label className="library-search"><Search size={17}/><input aria-label="Search documents" placeholder={`Search ${folderName.toLowerCase()}…`} value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button aria-label="Clear document search" onClick={()=>setSearch('')}><X size={14}/></button>}</label><select aria-label="Sort documents" value={sort} onChange={e=>setSort(e.target.value)}><option value="updated">Recently updated</option><option value="created">Newest uploaded</option><option value="name">Name A–Z</option><option value="type">File type</option></select></div>
      {error&&modal?.type!=='icon-color'&&<div className="library-feedback library-error" role="alert">{error}<button aria-label="Dismiss document error" onClick={()=>setError('')}><X size={15}/></button></div>}
      {notice&&<div className="library-feedback" role="status"><Check size={16}/><span>{notice.text}</span>{notice.undo&&<button disabled={busy} onClick={()=>run(()=>action('restore',notice.undo))}>Undo</button>}{undoStarFile&&<button disabled={busy} onClick={()=>toggleStar(undoStarFile,true)}>Undo</button>}<button aria-label="Dismiss document notification" onClick={()=>setNotice(null)}><X size={15}/></button></div>}
      {inTrash&&<p className="library-trash-info">Restore files from Trash or permanently delete them to free storage.</p>}
      <div className="library-list-controls">
      <div className="library-selection"><label><input type="checkbox" aria-label="Select all matching documents" ref={input => { if (input) input.indeterminate = selected.size > 0 && !visible.every(file => selected.has(file._id)) }} checked={visible.length>0&&visible.every(file=>selected.has(file._id))} disabled={busy||!visible.length} onChange={e=>setSelected(e.target.checked?new Set(visible.map(file=>file._id)):new Set())}/>{selected.size?`${selected.size} selected`:'Select documents'}</label>{selected.size>0&&<><button disabled={busy} onClick={()=>setSelected(new Set())}>Clear</button>{inTrash?<button disabled={busy} onClick={()=>run(()=>action('restore',[...selected]))}><RotateCcw size={15}/>Restore</button>:<>{!guest&&<button disabled={busy} onClick={()=>openMove([...selected])}><ArrowRight size={15}/>Move</button>}{canMerge && <button type="button" disabled={busy} onClick={()=>{setMergeName('Merged PDF');setError('');setMergeIds(selectedFiles.map(file=>file._id))}}><Files size={15}/>Merge PDFs</button>}<button className="library-danger" disabled={busy} onClick={()=>run(()=>action('trash',[...selected]))}><Trash2 size={15}/>Move to Trash</button></>}</>}{busy&&<Loader2 className="animate-spin" size={17}/>}</div>
      <PaginationControls pagination={pagination} label="Documents" />
      </div>
      {visible.length > 0 && <>
        <p className="library-selection-hint">Drag from a column header or the empty margin to select files.</p>
        <DocumentSelectionSurface key={`${selectedFolder}-${search}-${sort}-${pagination.page}`}
          selected={selected} onSelect={setSelected} disabled={busy || !keyboardEnabled || !!modal}>
          {highlighted => <div className="library-table-scroll"><table className="library-table"><thead><tr><th className="library-check-column"></th><th>Name</th><th>Folder</th><th>Updated</th><th className="library-actions-heading">Actions</th></tr></thead><tbody>{pagination.items.map(file=><tr key={file._id} data-library-file-id={file._id} tabIndex={-1} className={highlighted.has(file._id)?'is-selected':''} draggable={!inTrash&&!busy} onDragStart={e=>{const ids=selected.has(file._id)?[...selected]:[file._id];e.dataTransfer.setData('application/x-assignment-documents',JSON.stringify(ids));e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>setDropTarget(null)}><td><input type="checkbox" aria-label={`Select ${file.name}`} checked={highlighted.has(file._id)} disabled={busy} onChange={()=>toggle(file._id)}/></td><td><button className="library-file-open" disabled={inTrash||busy} onClick={event => onOpen(file._id, event)}><span className="library-file-glyph" style={/^#[a-f\d]{6}$/i.test(file.iconColor || '') ? {'--document-icon-color':file.iconColor} : undefined}><DocumentFileIcon file={file} size={17}/></span><span><strong>{file.name}</strong><DocumentCopyNote name={file.copiedFromName}/><small>{file.originalName}</small>{file.tags?.length>0&&<small>{file.tags.join(' · ')}</small>}</span><em>{file.originalName?.split('.').pop()||'FILE'}</em></button><div className="flex flex-wrap gap-1 mt-1">{tasks.filter(task=>documentTaskIds(file).includes(task._id)).map(task=><button key={task._id} type="button" className="text-xs text-slate-300 border border-slate-600 rounded px-2 py-1" onClick={()=>onOpenTask?.(task)} title={`Open task: ${task.text}`}>Task: {task.text}</button>)}</div></td><td><span className="library-folder-name">{folders.find(folder=>folder._id===file.pdfFolder)?.name||'Unfiled'}</span></td><td><time dateTime={file.updatedAt||file.createdAt}>{new Date(file.updatedAt||file.createdAt).toLocaleDateString()}</time></td><td><div className="library-row-actions">{inTrash?<><button disabled={busy} aria-label={`Restore ${file.name}`} onClick={()=>run(()=>action('restore',[file._id]))}><RotateCcw size={16}/><span>Restore</span></button><button type="button" className="library-danger" disabled={busy} onClick={()=>permanentlyDelete(file)}><Trash2 size={16}/><span>Delete permanently</span></button></>:<>{!guest&&<button type="button" disabled={busy} aria-label={`Share link for ${file.name}`} title="Share link" onClick={()=>setShareFile(file)}><Link2 size={16}/><span>Share</span></button>}<DocumentActionsMenu name={file.name}>
        {!guest&&<a href={`#/${documentRoute(file._id)}`} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={16} aria-hidden="true"/>Open in new tab</a>}
        <button type="button" disabled={busy} onClick={()=>{setValue(file.iconColor || '');setModal({type:'icon-color',file})}}><Palette size={16}/>Icon color</button>{!guest && conversionTargets(file).length > 0 && <button type="button" disabled={busy || !!converter}
        onClick={() => setConverter({ source: file, folderId: file.pdfFolder || null })}><FileDown size={16}/>Convert file</button>}{onSimplifyFile && <button type="button" disabled={busy} onClick={() => onSimplifyFile(file)}>Simplify with AI</button>}{!guest&&<button type="button" onClick={()=>{window.location.hash='/document-discussion/'+file._id}}>Comments</button>}{!guest&&<FileLockButton file={file} disabled={busy} showLabel/>}{!guest&&offlineButton(file)}{!guest&&<button type="button" disabled={busy} aria-label={`Copy ${file.name} with annotations`} title="Copy with annotations" onClick={()=>copyDocument(file,true)}><Copy size={16}/><span>Copy with annotations</span></button>}{!guest&&<button type="button" disabled={busy} aria-label={`Copy ${file.name} without annotations`} title="Copy without annotations" onClick={()=>copyDocument(file,false)}><Copy size={16}/><span>Copy without annotations</span></button>}<button type="button" className="library-star" disabled={busy} aria-label={`Star ${file.name}`} aria-pressed={!!file.starred} title={file.starred ? 'Remove star' : 'Star document'} onClick={()=>toggleStar(file)}><Star size={16} fill={file.starred ? 'currentColor' : 'none'} aria-hidden="true"/><span>{file.starred ? 'Remove star' : 'Star document'}</span></button>{!guest&&<button disabled={busy} aria-label={`Move ${file.name}`} title="Move to folder" onClick={()=>openMove([file._id])}><ArrowRight size={16}/><span>Move to folder</span></button>}<button disabled={busy} aria-label={`Rename ${file.name}`} title="Rename" onClick={()=>{setValue(file.name);setModal({type:'rename',file})}}><Edit2 size={16}/><span>Rename</span></button><button disabled={busy} aria-label={`Download ${file.name}`} title="Download original" onClick={()=>download(file)}><Download size={16}/><span>Download original</span></button>{(file.mimeType==='application/pdf'||/\.pdf$/i.test(file.originalName||''))&&<button disabled={busy} aria-label={`Download annotated PDF of ${file.name}`} title="Download annotated PDF" onClick={()=>downloadAnnotated(file)}><FileDown size={16}/><span>Download annotated PDF</span></button>}<button disabled={busy} aria-label={`Move ${file.name} to Trash`} title="Move to Trash" className="library-danger" onClick={()=>run(()=>action('trash',[file._id]))}><Trash2 size={16}/><span>Move to Trash</span></button></DocumentActionsMenu></>}</div></td></tr>)}</tbody></table></div>}
        </DocumentSelectionSurface>
      </>}
      {!visible.length && loading && !documents.length && <LoadingSkeleton label="Loading documents…" />}
      {!visible.length&&(!loading || documents.length > 0)&&<div className="library-empty"><Folder size={36}/><h3>{search?'No matching documents':inTrash?'Trash is empty':inStarred?'No starred documents':'This folder is empty'}</h3><p>{search?'Try a different name, filename, or tag.':inTrash?'Deleted documents will appear here for restoration.':inStarred?'Star a document in the library to find it here.':'Create notes, upload documents, or move files from another folder.'}</p>{!inTrash&&!inStarred&&!search&&<button className="library-primary" onClick={onUpload}><Upload size={16}/>Upload documents</button>}</div>}
      </>}
    </div></div>

  </section>
}
