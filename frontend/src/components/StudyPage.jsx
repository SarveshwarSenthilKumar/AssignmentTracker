import { useAuth } from '../contexts/AuthContext'
import { followUpTask } from '../lib/studyTaskFollowUp'
import StudyTaskFollowUp from './StudyTaskFollowUp'
import MistakeNotebook from './MistakeNotebook'
import LoadingSkeleton from './LoadingSkeleton'
import CopyTextButton from './CopyTextButton'
import StudyTopicChecklist from './StudyTopicChecklist'
import { PaginationControls, useListPagination } from './ListPagination'
import StudyAIPractice from './StudyAIPractice'
import { StudySourceLinks, StudySourcePicker, studyPdfs } from './StudySources'
import { workspaceNotes } from '../lib/studySources'
import StudyReviewQueue, { isReviewDue, reviewTime } from './StudyReviewQueue'
import {Component, lazy, Suspense, useEffect, useMemo, useRef, useState} from 'react'
import {Star,Plus,Check,ArrowUpRight,Pencil,Trash2,X} from 'lucide-react'
import {answersFor, studyRequest} from '../lib/study'
import AssistantMarkdown from './AssistantMarkdown'
import './StudyPage.css'

const StudyTablePractice = lazy(() => import('./StudyTablePractice'))

class TablePracticeBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (!this.state.failed) return this.props.children
    return <section className="study-empty">
      <h2>Could not open table practice</h2>
      <p role="alert">Reload AssignmentTracker to try again, or return to the question bank.</p>
      <button type="button" onClick={this.props.onClose}>Back to Question bank</button>
    </section>
  }
}

function studyFollowUp(hash) {
  return hash.split('?')[0].match(/^#\/study\/(table-practice|question-practice)\/([a-f\d]{24})(?:\/([a-f\d]{64})\/(matching|flashcards)\/(\d+(?:-\d+)+))?$/i)
}

const blank={kind:'question',title:'',topic:'',answers:[''],notes:'',sources:[]}
export default function StudyPage({token,questionsOnly=false,documents=[],workspaceLibrary,onTaskCreated,tasks=[]}){
  const { user } = useAuth()
  const [notebookOpen, setNotebookOpen] = useState(false)
  const pdfSources = useMemo(() => studyPdfs(documents), [documents])
  const noteSources = useMemo(() => workspaceNotes(workspaceLibrary), [workspaceLibrary])
  const [reviewOpen, setReviewOpen] = useState(false)
  const [practiceOpen, setPracticeOpen] = useState(false)
  const [tablePracticeOpen, setTablePracticeOpen] = useState(false)
  const [studyHash, setStudyHash] = useState(() => window.location.hash)
  const followUp = studyFollowUp(studyHash)
  const task = followUp && followUpTask(tasks, studyHash)
  const renderTaskFollowUp = task && onTaskCreated && user?.id ? attempt =>
    <StudyTaskFollowUp key={task._id} task={task} account={user.id} token={token} attempt={attempt} onSaved={onTaskCreated}/>
    : null
  useEffect(() => {
    const update = () => setStudyHash(window.location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  function closeFollowUp() {
    if (followUp) window.location.hash = '/study'
    setTablePracticeOpen(false)
    setReviewOpen(false)
  }
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const timer = setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  const [subject,setSubject]=useState(''),[deleting,setDeleting]=useState(null)
  const [items,setItems]=useState([]),[draft,setDraft]=useState(null),[query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[error,setError]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[revealed,setRevealed]=useState({})
  const [referenceIds,setReferenceIds]=useState([]),[generating,setGenerating]=useState(false)
  const generationLock=useRef(false)
  useEffect(()=>{setReferenceIds([])},[draft?._id,!!draft])
  const generateAnswer=async()=>{
    if(generationLock.current)return
    generationLock.current=true;setGenerating(true);setError('')
    try{
      const data=await studyRequest(token,'/answer',{method:'POST',body:JSON.stringify({question:draft.title,referenceIds})})
      const sources=data.references.map((reference,index)=>`[Reference ${index+1}]: ${reference.title}`).join('\n\n')
      const answer=`${data.answer}\n\n**Saved Q&A sources**\n\n${sources}`
      if(answer.length>24000)throw new Error('The generated answer plus sources is too long. Try fewer references.')
      setDraft(previous=>previous?({...previous,answers:[...previous.answers.filter(value=>value.trim()),answer]}):previous)
    }catch(err){setError(err.message)}finally{generationLock.current=false;setGenerating(false)}
  }
  const lock=useRef(false)
  useEffect(() => {
    let controller
    const load = () => {
      controller?.abort()
      const request = new AbortController()
      controller = request
      studyRequest(token, '', { signal: request.signal }).then(data => {
        if (!Array.isArray(data)) throw new Error('Could not read the study collection. Refresh the page to try again.')
        if (!request.signal.aborted) { setItems(data); setError('') }
      }).catch(failure => {
        if (!request.signal.aborted) setError(failure.message)
      }).finally(() => {
        if (!request.signal.aborted) setLoading(false)
      })
    }
    load()
    window.addEventListener('study-changed', load)
    return () => { controller?.abort(); window.removeEventListener('study-changed', load) }
  }, [token])
  const mutate=async(path,options)=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await studyRequest(token,path,options);setDraft(null);return true}catch(err){setError(err.message);return false}finally{lock.current=false;setBusy(false)}}
  async function toggleStudied(item, studied = !item.studied) {
    if (lock.current || generating || studied === !!item.studied) return
    const apply = value => setItems(previous => previous.map(entry =>
      entry._id === item._id ? { ...entry, studied: value } : entry))
    lock.current = true
    setBusy(true)
    setError('')
    apply(studied)
    try {
      const saved = await studyRequest(token, `/${item._id}`, { method:'PATCH', body:JSON.stringify({ studied }) })
      if (saved._id !== item._id || typeof saved.studied !== 'boolean') throw new Error('Could not confirm the study update.')
      apply(saved.studied)
    } catch (error) {
      apply(!!item.studied)
      setError(error.message)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const focusedItem = useRef(null)
  const [focusItemId, setFocusItemId] = useState(null)
  useEffect(() => {
    const focus = () => {
      const id = window.location.hash.match(/^#\/study\/([a-f0-9]{24})$/i)?.[1]
      if (!id) { focusedItem.current = null; setFocusItemId(null); return }
      if (focusedItem.current === id || !items.some(item => item._id === id)) return
      focusedItem.current = id
      setReviewOpen(false); setPracticeOpen(false); setTablePracticeOpen(false); setQuery(''); setFilter('all'); setSubject('')
      setFocusItemId(id)
    }
    focus()
    window.addEventListener('hashchange', focus)
    return () => window.removeEventListener('hashchange', focus)
  }, [items])
  const collection=items.filter(item=>!questionsOnly||item.kind==='question')
  const subjects=[...new Set(collection.map(item=>item.topic).filter(Boolean))].sort((a,b)=>a.localeCompare(b))
  const needsReview = item => item.kind === 'question' ? isReviewDue(item, now) : !item.studied
  const shown=collection.filter(item=>(!subject||item.topic===subject)&&(filter==='all'||filter==='review'&&needsReview(item)||filter==='studied'&&item.studied||filter===item.kind)&&[item.title,item.topic,...answersFor(item),item.notes].join(' ').toLowerCase().includes(query.toLowerCase()))
  const targetIndex = focusItemId ? shown.findIndex(item => item._id === focusItemId) : -1
  const pagination = useListPagination(shown, {
    resetKey: JSON.stringify([questionsOnly, query, filter, subject]),
    targetIndex,
  })
  useEffect(() => {
    if (!focusItemId) return
    const card = document.getElementById('study-' + focusItemId)
    card?.scrollIntoView({ block: 'center' })
    card?.focus({ preventScroll: true })
    setFocusItemId(null)
  }, [focusItemId])
  const due = items.filter(item => isReviewDue(item, now)).length
  if (tablePracticeOpen || followUp?.[1] === 'table-practice') return <div className="study-page">
    <TablePracticeBoundary onClose={closeFollowUp}>
      <Suspense fallback={<LoadingSkeleton label="Opening table practice…" />}>
        <StudyTablePractice key={followUp ? studyHash : "table-library"} token={token} onClose={closeFollowUp}
          documents={pdfSources} onTaskCreated={onTaskCreated} followUp={followUp} renderTaskFollowUp={renderTaskFollowUp} />
      </Suspense>
    </TablePracticeBoundary>
  </div>
  if (practiceOpen) return <div className="study-page">
    <StudyAIPractice token={token} items={items} documents={pdfSources} notes={noteSources} onClose={() => setPracticeOpen(false)}/>
  </div>
  if (reviewOpen || followUp?.[1] === 'question-practice') return <div className="study-page">
    {error && <p role="alert">{error}</p>}
    <StudyReviewQueue documents={pdfSources} notes={noteSources} token={token} now={now} items={items} onClose={closeFollowUp}
      key={followUp ? studyHash : 'review-queue'} renderTaskFollowUp={renderTaskFollowUp} focusId={followUp?.[2]} loading={loading} onTaskCreated={onTaskCreated}
      onRated={saved => setItems(previous => previous.map(item => item._id === saved._id ? saved : item))}/>
  </div>
  if (notebookOpen && user?.id) return <MistakeNotebook key={user.id} account={user.id} onClose={() => setNotebookOpen(false)}/>
  return <section className="study-page"><div className="study-banner"><div><Star size={22}/><h2>{questionsOnly?'Question bank':'Question bank & study collection'}</h2><p>{collection.filter(needsReview).length} to review · {collection.filter(item=>item.studied).length} studied</p></div><div className="study-review-entry"><button type="button" disabled={loading||busy||generating||!!draft} onClick={() => {
    setNow(Date.now()); setReviewOpen(true)
  }}>Review queue · {due} due</button><button type="button" disabled={busy||generating||!!draft} onClick={() => setTablePracticeOpen(true)}>Practice from a table</button>{user?.id && <button type="button" onClick={() => setNotebookOpen(true)}>Mistake notebook</button>}<button data-ai-feature type="button" disabled={loading||busy||generating||!!draft} onClick={() => setPracticeOpen(true)}>AI practice</button><button disabled={busy||generating} onClick={()=>setDraft({...blank})}><Plus size={16}/>Add question</button></div></div>
    {!questionsOnly && <StudyTopicChecklist token={token} loading={loading} onToggle={toggleStudied} busy={busy || generating} topics={items.filter(item => item.kind === 'topic')}
      onSaved={topic => setItems(previous => previous.some(item => item._id === topic._id)
        ? previous.map(item => item._id === topic._id ? topic : item)
        : [topic, ...previous])} />}
    <div className="study-controls"><input type="search" aria-label="Search study collection" placeholder="Search questions, topics and notes…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter study collection" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All saved</option><option value="review">To review</option><option value="studied">Studied</option><option value="question">Questions</option>{!questionsOnly&&<option value="topic">Topics</option>}</select><select aria-label="Filter by subject" value={subject} onChange={event=>setSubject(event.target.value)}><option value="">All subjects</option>{subjects.map(value=><option key={value} value={value}>{value}</option>)}</select></div><p className="study-bank-count">{shown.length} saved {shown.length===1?'item':'items'} · Questions and answers are private to your account. Markdown and math are supported in answers.</p>
    {error&&<p role="alert">{error}</p>}
    {draft&&<form className="study-form" onSubmit={e=>{e.preventDefault();if(generating)return;mutate(draft._id?`/${draft._id}`:'',{method:draft._id?'PATCH':'POST',body:JSON.stringify(Object.fromEntries(Object.keys(blank).map(key=>[key,draft[key] ?? blank[key]])))})}}><h3>{draft._id?'Edit study item':'Add question and answers'}</h3>{!questionsOnly&&<label>Type<select value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value})}><option value="question">Question</option><option value="topic">Topic</option></select></label>}<label>Question or topic<textarea required maxLength={500} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label>Subject / topic<input maxLength={120} value={draft.topic} onChange={e=>setDraft({...draft,topic:e.target.value})}/></label><fieldset className="study-answer-fields" disabled={busy||generating}><legend>Answers / study material</legend>{draft.answers.map((answer,index)=><div className="study-answer-field" key={index}><label>Answer {index+1}<textarea maxLength={24000} value={answer} onChange={event=>setDraft(previous=>({...previous,answers:previous.answers.map((value,i)=>i===index?event.target.value:value)}))}/></label><button type="button" aria-label={`Remove answer ${index+1}`} onClick={()=>setDraft(previous=>({...previous,answers:previous.answers.filter((_,i)=>i!==index)}))}><X size={14}/>Remove answer</button></div>)}<button type="button" disabled={draft.answers.length>=20} onClick={()=>setDraft(previous=>({...previous,answers:[...previous.answers,'']}))}><Plus size={14}/>Add another answer</button><p>Up to 20 answers. Each answer supports Markdown and math.</p></fieldset><fieldset data-ai-feature className="study-answer-fields" disabled={busy||generating}><legend>Answer from saved Q&amp;A</legend><p>Select earlier questions to share with AI. The generated answer is added to this draft for review; save when ready.</p><div className="study-reference-list">{items.filter(item=>item.kind==='question'&&item._id!==draft._id&&answersFor(item).length).map(item=><label key={item._id} className="study-reference-choice"><input type="checkbox" checked={referenceIds.includes(item._id)} disabled={!referenceIds.includes(item._id)&&referenceIds.length>=10} onChange={event=>setReferenceIds(previous=>event.target.checked?[...previous,item._id]:previous.filter(id=>id!==item._id))}/><span>{item.title}</span></label>)}</div>{!items.some(item=>item.kind==='question'&&item._id!==draft._id&&answersFor(item).length)&&<p>Save an answer to another question first.</p>}<button type="button" disabled={generating||!draft.title.trim()||!referenceIds.length||draft.answers.filter(value=>value.trim()).length>=20} onClick={generateAnswer}>{generating?'Generating answer�':'Answer from selected Q&A'}</button></fieldset><StudySourcePicker key={draft._id || 'new'} sources={draft.sources} documents={pdfSources} notes={noteSources}
      disabled={busy || generating} onChange={sources => setDraft(previous => ({ ...previous, sources }))}/><label>Your notes<textarea maxLength={12000} value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})}/></label><div><button disabled={busy||generating} type="submit">{busy?'Saving…':'Save question'}</button><button type="button" disabled={busy||generating} onClick={()=>setDraft(null)}><X size={14}/>Cancel</button></div></form>}
    {loading?<LoadingSkeleton label="Loading your study list…" />:!shown.length?<div className="study-empty"><Star size={30}/><h3>{items.length?'No matching study items':'Build your question bank'}</h3><p>Add your own questions and answers here, or star questions in the AI assistant. Organize by subject and reveal answers when you are ready to review.</p></div>:<div className="study-grid"><PaginationControls pagination={pagination} label="Study collection" />{pagination.items.map(item=><article className={`study-card${item.studied?' is-studied':''}`} key={item._id} tabIndex={-1} id={`study-${item._id}`}><div className="study-card-meta"><span>{item.kind==='question'?'Question':'Topic'}{item.topic?` · ${item.topic}`:''}</span><button type="button" disabled={busy||generating||!!draft} aria-label={`Delete ${item.title}`} title="Delete study item" onClick={()=>setDeleting({id:item._id})}><Trash2 size={16}/>Delete</button></div>
      {deleting?.id===item._id&&deleting.answerIndex===undefined&&<div className="study-delete-confirm">
        <p>Delete this {item.kind==='question'?'question and its answers':'topic'}?</p>
        <button type="button" disabled={busy||generating||!!draft} onClick={async ()=>{
          if(await mutate(`/${item._id}`,{method:'DELETE'}))setDeleting(null)
        }}>Delete permanently</button>
        <button type="button" disabled={busy} onClick={()=>setDeleting(null)}>Cancel</button>
      </div>}<h3>{item.title}</h3>{item.notes&&<p className="study-notes">{item.notes}</p>}{(answersFor(item).length > 0 || item.sources?.length > 0)&&<><button className="study-reveal" aria-expanded={!!revealed[item._id]} onClick={()=>setRevealed({...revealed,[item._id]:!revealed[item._id]})}>{revealed[item._id]?'Hide answers and sources':answersFor(item).length ? `Reveal answers (${answersFor(item).length})` : 'Reveal sources'}</button>{revealed[item._id]&&<div className="study-answers">{answersFor(item).map((answer,index)=><section className="study-answer" key={index}><h4>Answer {index+1}</h4><CopyTextButton text={answer} label="Copy answer" />
      <button type="button" disabled={busy||generating||!!draft} onClick={()=>setDeleting({id:item._id,answerIndex:index,answer})}><Trash2 size={14}/>Delete answer</button>
      {deleting?.id===item._id&&deleting.answerIndex===index&&<div className="study-delete-confirm">
        <p>Delete answer {index+1} from this study item?</p>
        <button type="button" disabled={busy||generating||!!draft} onClick={async ()=>{
          const answers=answersFor(item)
          if(answers[index]!==deleting.answer){setDeleting(null);setError('This answer changed. Review it before deleting.');return}
          if(await mutate(`/${item._id}`,{method:'PATCH',body:JSON.stringify({answers:answers.filter((_,i)=>i!==index)})}))setDeleting(null)
        }}>Delete permanently</button>
        <button type="button" disabled={busy} onClick={()=>setDeleting(null)}>Cancel</button>
      </div>}<AssistantMarkdown content={answer}/></section>)}<StudySourceLinks sources={item.sources} documents={pdfSources} notes={noteSources}/></div>}</>}{item.kind === 'question' && item.review?.dueAt && <p className="study-review-meta">{isReviewDue(item, now) ? 'Due for review' : 'Next review ' + reviewTime(item.review.dueAt)}</p>}<footer><button disabled={busy||generating} aria-pressed={item.studied} onClick={()=>toggleStudied(item)}><Check size={15}/>{item.studied?'Mark unstudied':'Mark studied'}</button><button disabled={busy||generating} onClick={()=>setDraft({...item,answers:answersFor(item).length?answersFor(item):['']})} aria-label="Edit study item"><Pencil size={15}/></button>{item.conversationId&&<a href={`#/assistant/${item.conversationId}`}><ArrowUpRight size={15}/>Conversation</a>}</footer></article>)}</div>}
  </section>
}


