import {useEffect,useState} from 'react'
import {readApiJson} from '../lib/apiResponse'
import {taskDueLabel} from '../lib/calendar'
import {STATUS_LABELS} from '../lib/taskVisualization'
import CopyTaskFolderLink from './CopyTaskFolderLink'
import './TaskFolderSharing.css'
import {Palette} from 'lucide-react'
import {openPageFaviconPicker} from '../lib/pageFavicon'

export default function PublicTaskFolder({token}){
  const [folder,setFolder]=useState(null),[error,setError]=useState(''),[version,setVersion]=useState(0)
  const [after,setAfter]=useState('')
  useEffect(()=>{
    if(!token){setError('This task folder link is unavailable.');return}
    const controller=new AbortController()
    setError('');setFolder(null)
    fetch('/api/shared-task-folder/'+token+(after?'?after='+encodeURIComponent(after):''),{signal:controller.signal,cache:'no-store',referrerPolicy:'no-referrer'})
      .then(async response=>{
        const data=await readApiJson(response)
        if(!response.ok)throw new Error(data.message||'Could not open the shared folder.')
        if(!controller.signal.aborted)setFolder(data)
      })
      .catch(error=>{if(!controller.signal.aborted)setError(error.message)})
    return()=>controller.abort()
  },[token,version,after])
  return <main className="public-task-folder">
    <a href="#/tasks">Assignment Tracker</a>
    <div className="tab-color-page-heading">
      <h1>{folder?.name||'Shared task folder'}</h1>
      <button type="button" onClick={openPageFaviconPicker}><Palette size={16} aria-hidden="true"/>Tab icon color</button>
    </div>
    {error&&<p role="alert">{error}</p>}
    {!folder&&!error&&<p role="status">Loading shared tasks…</p>}
    {folder&&<>
      <p>Live, read-only task list. This link expires {new Date(folder.expiresAt).toLocaleString()}.</p>
      <CopyTaskFolderLink url={window.location.href}/>
      <button type="button" onClick={()=>{setAfter('');setVersion(value=>value+1)}}>Refresh tasks</button>
      <ul>{folder.tasks.map(task=><li key={task._id}>
        <strong>{task.text}</strong><span>{STATUS_LABELS[task.status]||STATUS_LABELS.todo} · {taskDueLabel(task,true)}</span>
      </li>)}</ul>
      {!folder.tasks.length&&<p>This folder has no tasks.</p>}
      {folder.next&&<button type="button" onClick={()=>setAfter(folder.next)}>Next page</button>}
    </>}
  </main>
}
