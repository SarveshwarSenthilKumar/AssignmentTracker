import LoadingSkeleton from './components/LoadingSkeleton'
import { createOfflineTaskId } from './lib/offlineWorkspace'
import { fileKind } from './lib/documentFormats'
import PaginatedList from './components/ListPagination'
import { studyNoteRoute, studyPdfPageRoute } from './lib/studySources'
import { StudyNoteSource } from './components/StudySources'
import useWorkspaceLayout from './hooks/useWorkspaceLayout'
import { boardPinRoute } from './lib/boardPinRoute'
import { DocumentActivityInbox, DocumentDiscussion } from './components/DocumentActivity'
import AssignmentHandoff from './components/AssignmentHandoff'
import DocumentShareLink from './components/DocumentShareLink'
import { FriendInvitePage } from './components/FriendInvite'
import AccountCustomization from './components/AccountCustomization'
import NavigationMenuSettings from './components/NavigationMenuSettings'
import NavigationPersonalization from './components/NavigationPersonalization'
import TutorialWelcomeBanner from './components/TutorialWelcomeBanner'
import TaskColumnSettings from './components/TaskColumnSettings'
import { taskColumnNames } from './lib/taskColumnNames'
import { nextTaskStage, taskStageId, taskFolder, taskStageLabel, taskStages } from './lib/taskStages'
import TaskStageSettings from './components/TaskStageSettings'
import InterfaceAppearanceSettings from './components/InterfaceAppearanceSettings'
import PDFToolbarSettings from './components/PDFToolbarSettings'
import SectionNewTabSettings, { SectionNewTabButton } from './components/SectionNewTabSettings'
import NavigationSettings from './components/NavigationSettings'
import FeatureVisibilitySettings from './components/FeatureVisibilitySettings'
import { featureVisible } from './lib/featureVisibility'
import { SharedCalendarEvent } from './components/CalendarEventSharing'
import CanvasWorkload, { canvasEstimateLabel } from './components/CanvasWorkload'
import DocumentFolderNavigation from './components/DocumentFolderNavigation'
import TaskSchedule from './components/TaskSchedule'
import BirthdaySettings from './components/BirthdaySettings'
import TaskCleanupSettings from './components/TaskCleanupSettings'
import TaskProgress, { ProgressCreateFields, ProgressSummary } from './components/TaskProgress'
import TaskStreaks from './components/TaskStreaks'
import PrivacyPage from './components/PrivacyPage'
import TermsPage from './components/TermsPage'
import {taskDateSuggestions} from './lib/taskDateSuggestions'
import TaskDueInput,{taskDuePayload} from './components/TaskDueInput'
import './components/TaskSearch.css'
import {HIDDEN_PAGES} from './lib/hiddenPages'
import StudyPhoneSettings from './components/StudyPhoneSettings'
import StudyPhone from './components/StudyPhone'
import {FolderDescriptionInput} from './components/FolderDescription'
import TaskDisplaySettings from './components/TaskDisplaySettings'
import AccountConnections from './components/AccountConnections'
import AccountAIAccess from './components/AccountAIAccess'
import HomePage from './components/HomePage'
import AppNavigation from './components/AppNavigation'
import GlobalSearch from './components/GlobalSearch'
import PageFind from './components/PageFind'
import OfflineWorkspaceStatus from './components/OfflineWorkspaceStatus'
import SectionLock, { SectionLockSettings } from './components/SectionLock'
import { documentRoute, openInTab } from './lib/openInTab'
import {closeEditorForNavigation} from './lib/editorBridge'
import {folderTree} from './lib/folderHierarchy'
import FolderHierarchyControls from './components/FolderHierarchyControls'
import FolderParentSelect from './components/FolderParentSelect'
import TaskDeletionUndo, { notifyTaskDeletion } from './components/TaskDeletionUndo'
import TimeZoneSettings from './components/TimeZoneSettings'

import useTaskPointerDrag from './hooks/useTaskPointerDrag'
import ConfirmationSettings from './components/ConfirmationSettings'
import { readApiJson } from './lib/apiResponse'
import AccountAISettings from './components/AccountAISettings'
import SetupBanner from './components/SetupBanner'
import AccountFriends from './components/AccountFriends'
import AccountSignupReferrals from './components/AccountSignupReferrals'
import TaskFolderSharing from './components/TaskFolderSharing'
import SetupBannerSettings from './components/SetupBannerSettings'
import { SHORTCUTS, matchesShortcut } from './lib/shortcuts'
import { localToInstant, zonedLocal } from './lib/timeZone'
import { taskDueLabel,dayLabel } from './lib/calendar'
import { isOverdue } from './lib/taskVisualization'
import CalendarReminderNotifications from './components/CalendarReminderNotifications'
import TaskDependencies from './components/TaskDependencies'
import { dependencySummary } from './lib/taskDependencies'
import AccountReset from './components/AccountReset'
import AccountDataExport from './components/AccountDataExport'
import TaskAttachments, { TaskDescription } from './components/TaskAttachments'
import { documentTaskIds } from './lib/taskAttachments'
import useInlineConfirm from './hooks/useInlineConfirm'
import InlineConfirmation from './components/InlineConfirmation'
import useShortcuts from './hooks/useShortcuts'
import { toggleNavigationAutoHide } from './lib/navigationAutoHide'
import ShortcutsPage from './components/ShortcutsPage'
import './Navigation.css'
import './components/AccountPage.css'
import AccountAdminBadge from './components/AccountAdminBadge'
import ChangePasswordSettings from './components/ChangePasswordSettings'
import AccountSessionsSettings from './components/AccountSessionsSettings'
import { lazy, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { AlertCircle, Plus, Trash2, Check, X, Loader2, FolderPlus, Folder, LogOut, Sparkles, Link2, ChevronDown, ChevronUp, Edit2, Copy, Save, User, Trophy, Target, Calendar, ArrowUpDown, RefreshCw, Terminal, ChevronRight, FileText, Keyboard, Star } from 'lucide-react'
import { cn } from './lib/utils'
import { useAuth } from './contexts/AuthContext'
import Auth from './components/Auth'
import LandingPage from './components/LandingPage'
import LandingDemoImport from './components/LandingDemoImport'
import LoadingStatus from './components/LoadingStatus'

function deferred(load, fallback = <LoadingStatus className="py-4" />) {
  const Feature = lazy(load)
  return function DeferredFeature(props) {
    return <Suspense fallback={fallback}>
      <Feature {...props} />
    </Suspense>
  }
}

const BoardPinWhiteboard = deferred(() => import('./components/BoardPinWhiteboard'))
const BookmarksPage = deferred(() => import('./components/BookmarksPage'))
const AdminPortal = deferred(() => import('./components/AdminPortal'))
const FeatureSuggestionsPage = deferred(() => import('./components/FeatureSuggestionsPage'))
const BugReportsPage = deferred(() => import('./components/BugReportsPage'))
const SiteRoadmapPage = deferred(() => import('./components/SiteRoadmapPage'))
const AnalyticsPage = deferred(() => import('./components/AnalyticsPage'))
const HandbookPage = deferred(() => import('./components/HandbookPage'))
const UpdateLogbookPage = deferred(() => import('./components/UpdateLogbookPage'))
const PrepPage = deferred(() => import('./components/PrepPage'))
const StudyPage = deferred(() => import('./components/StudyPage'))
const ResumesPage = deferred(() => import('./components/ResumesPage'))
const JobsPage = deferred(() => import('./components/JobsPage'))
const CoverLettersPage = deferred(() => import('./components/CoverLettersPage'))
const Whiteboards = deferred(() => import('./components/Whiteboards'))
const PresentationRestyler = deferred(() => import('./components/PresentationRestyler'))
const DetectiveWalls = deferred(() => import('./components/DetectiveWalls'))
const WorkflowWorkspace = deferred(() => import('./components/WorkflowWorkspace'))
const AssistantChat = deferred(() => import('./components/AssistantChat'))
const CalendarPage = deferred(() => import('./components/CalendarPage'))
const TaskVisualization = deferred(() => import('./components/TaskVisualization'))
const PlatformTutorial = deferred(() => import('./components/PlatformTutorial'))
const DocumentLibrary = deferred(() => import('./components/DocumentLibrary'), <LoadingSkeleton label="Loading documents…" />)
const loadDocumentEditor = () => import('./components/DocumentEditor')
const DocumentEditor = deferred(loadDocumentEditor,
  <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950"><LoadingSkeleton label="Opening document…" layout="page" /></div>
)
const PDFUploadModal = deferred(() => import('./components/PDFUploadModal'))

const libraryPages = new Set(['home', 'workspace', 'documents', 'tasks', 'calendar', 'cover-letters', 'prep', 'resumes', 'study', 'whiteboards', 'visualization', 'bookmarks', 'document-discussion'])

function App({onFaviconPage, currentHash}) {
  const { isAuthenticated, token, logout, user, updatePreferences, loading: authLoading, sessionUnavailable, retrySession } = useAuth()
  const [adminToken, setAdminToken] = useState(null)
  const isAdmin = !!token && adminToken === token
  const hiddenFeatures = useMemo(() => user?.aiEnabled === false
    ? [...new Set([...(user.hiddenFeatures || []), 'assistant', 'interview-coach', 'interview-practice', 'cold-emails'])]
    : user?.hiddenFeatures, [user?.hiddenFeatures, user?.aiEnabled])
  const available = route => featureVisible(hiddenFeatures, route)
  const workspaceStore = useWorkspaceLayout({ token: isAuthenticated && available('workspace') ? token : null, userId: user?.id })
  const hiddenPages = HIDDEN_PAGES.filter(item => (!item.adminOnly || isAdmin) && available(item.route))
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    const check = () => fetch('/api/account/admin-status', {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: controller.signal
    }).then(response => response.ok ? response.json() : null).then(data => {
      if (!controller.signal.aborted) setAdminToken(data?.administrator === true ? token : null)
    }).catch(() => { if (!controller.signal.aborted) setAdminToken(null) })
    check()
    window.addEventListener('focus', check)
    return () => { controller.abort(); window.removeEventListener('focus', check) }
  }, [token])
  const columnNames = taskColumnNames(user?.taskColumnNames)
  const showInProgressColumn=user?.showInProgressColumn!==false
  const taskConfirmation = useInlineConfirm('tasks')
  const deletingTaskIds=useRef(new Set())
  const statusUpdateLocks=useRef(new Set())
  const [updatingStatusIds,setUpdatingStatusIds]=useState(new Set())
  const readPage = () => {
    const route = window.location.hash.replace(/^#\/?/, '').split('/')[0]
    return ['document-activity','document-discussion','friend-invite','shared-calendar-event','tutorial','bookmarks','home','study','tasks','calendar','documents','whiteboards','slide-restyler','detective-wall','visualization','canvas','account','shortcuts','assistant','workspace','prep','analytics','terms','privacy','roadmap','report-bug','suggest-feature',...HIDDEN_PAGES.map(item=>item.route),'resumes','jobs','cover-letters'].includes(route) ? route : 'home'
  }
  const pendingLibraryTask = useRef(null)
  const pageFindScope = useRef(null)
  const [requestedPage, setPage] = useState(readPage)
  const readCalendarView = () => /^#\/calendar\/view(?:\?|$)/.test(window.location.hash)
    ? new URLSearchParams(window.location.hash.split('?')[1]).get('date') || 'today' : ''
  const [calendarViewDate, setCalendarViewDate] = useState(readCalendarView)
  const [personalization, setPersonalization] = useState(() => window.location.hash === '#/account/personalization')
  useEffect(() => {
    const changed = () => setPersonalization(window.location.hash === '#/account/personalization')
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  const unavailablePage = !available(requestedPage) || (['document-activity','document-discussion'].includes(requestedPage) && !available('documents')) || (requestedPage === 'shared-calendar-event' && !available('calendar-sharing'))
  const page = unavailablePage ? 'account' : requestedPage === 'admin' && !isAdmin ? (available('home') ? 'home' : 'account') : requestedPage
  const sectionNewTab = <SectionNewTabButton page={page} enabled={user?.navigationNewTabs} />
  const [editorAssistantHost,setEditorAssistantHost]=useState(null)
  const [assistantRouteId,setAssistantRouteId]=useState(()=>window.location.hash.match(/^#\/assistant\/([a-f\d]{24})$/i)?.[1]||null)
  const navigate = (next, event) => { if(!available(next))return false; if(openInTab(event,next))return; setHandoffPage(null); setHandoffFile(null); if(next==='assistant')setAssistantRouteId(null); window.location.hash = `/${next}`; setPage(next.split('/')[0]); setShowCommandMenu(false); window.scrollTo({top:0}) }
  useEffect(() => { const change = () => { setHandoffPage(null);setHandoffFile(null);setPage(readPage()); setCalendarViewDate(readCalendarView()); setAssistantRouteId(window.location.hash.match(/^#\/assistant\/([a-f\d]{24})$/i)?.[1]||null); setShowCommandMenu(false); setContextMenu(null); setSelectedTask(pendingLibraryTask.current); pendingLibraryTask.current = null; setShowFolderModal(false); window.scrollTo({top:0}) }; window.addEventListener('hashchange',change); return () => window.removeEventListener('hashchange',change) }, [])
  const [todos, setTodos] = useState([])
  const [taskSearch,setTaskSearch]=useState(''),[taskSearchAll,setTaskSearchAll]=useState(true)
  const [taskStarFilter, setTaskStarFilter] = useState('all')
  const taskSearchRef=useRef(null)
  const [selectedTaskIds,setSelectedTaskIds]=useState(new Set())
  const [bulkDeleting,setBulkDeleting]=useState(false)
  const bulkDeleteLock=useRef(false)
  const toggleTaskSelection=id=>setSelectedTaskIds(previous=>{const next=new Set(previous);next.has(id)?next.delete(id):next.add(id);return next})
  const [folders, setFolders] = useState([])
  const [selectedFolder, setSelectedFolder] = useState(() => window.location.hash.match(/^#\/tasks\/folder\/([a-f\d]{24}|all|starred)$/i)?.[1] || null)
  const inStarredTasks = selectedFolder === 'starred'
  const taskDestination = selectedFolder === 'all' || inStarredTasks ? null : selectedFolder
  const taskStarLocks = useRef(new Set())
  const [pendingTaskStars, setPendingTaskStars] = useState(new Set())
  const [taskStarError, setTaskStarError] = useState(null)
  const applyTaskStar = (id, starred) => {
    setTodos(previous => previous.map(item => item._id === id ? { ...item, starred } : item))
    setSelectedTask(previous => previous?._id === id ? { ...previous, starred } : previous)
  }
  const toggleTaskStar = async task => {
    const id = task._id
    if (taskStarLocks.current.has(id)) return
    taskStarLocks.current.add(id)
    setPendingTaskStars(previous => new Set(previous).add(id))
    setTaskStarError(null)
    const starred = !task.starred
    // Keep the row visible until the server confirms an unstar in Starred.
    const optimistic = !inStarredTasks || starred
    if (optimistic) applyTaskStar(id, starred)
    try {
      const response = await fetch(`/api/todos/${id}/star`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ starred })
      })
      if (response.status === 404 && !response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('This backend does not have the task star endpoint. Restart the backend and try again.')
      }
      const result = await readApiJson(response)
      if (!response.ok) throw new Error(result.message || 'Could not update the task star.')
      if (typeof result.starred !== 'boolean') throw new Error('The server did not confirm the task star.')
      applyTaskStar(id, result.starred)
      if (!result.starred && inStarredTasks) setSelectedTaskIds(previous => {
        const next = new Set(previous)
        next.delete(id)
        return next
      })
    } catch (error) {
      if (optimistic) applyTaskStar(id, !!task.starred)
      setTaskStarError({ id, message: error.message })
    } finally {
      taskStarLocks.current.delete(id)
      setPendingTaskStars(previous => {
        const next = new Set(previous)
        next.delete(id)
        return next
      })
    }
  }
  const taskStarButton = (task, showError = true) => (
    <div className="relative shrink-0">
    <button type="button" className={cn('rounded-lg p-2 hover:bg-white/10', task.starred ? 'text-amber-400' : 'text-slate-400')}
      disabled={pendingTaskStars.has(task._id)} aria-label={`Star ${task.text}`} aria-pressed={!!task.starred}
      title={task.starred ? 'Remove star' : 'Star task'} onClick={event => { event.stopPropagation(); toggleTaskStar(task) }}>
      <Star size={17} fill={task.starred ? 'currentColor' : 'none'} aria-hidden="true"/>
    </button>
    {showError && taskStarError?.id === task._id && <p role="alert" className="absolute right-0 z-20 w-56 rounded-lg border border-red-400/30 bg-slate-900 p-2 text-xs text-red-200">{taskStarError.message}</p>}
    </div>
  )
  useEffect(()=>{setSelectedTaskIds(new Set())},[selectedFolder,token,taskSearch,taskSearchAll,taskStarFilter])
  const [input, setInput] = useState('')
  const [newProgress,setNewProgress]=useState({enabled:false,target:'',unit:'',autoComplete:false})
  const saveProgressTask=updated=>{setTodos(previous=>previous.map(task=>task._id===updated._id?updated:task));setSelectedTask(previous=>previous?._id===updated._id?updated:previous)}
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showFolderModal, setShowFolderModal] = useState(false)
  useEffect(()=>{if(showFolderModal)setNewFolderParent(taskDestination)},[showFolderModal,taskDestination])
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [newFolderDescription,setNewFolderDescription]=useState('')
  useEffect(()=>{if(showFolderModal)setNewFolderDescription('')},[showFolderModal])
  const [newFolderParent,setNewFolderParent]=useState(null)
  const [newFolderColor, setNewFolderColor] = useState('#64788b')


  const [expandedTodos, setExpandedTodos] = useState(new Set())
  const [editingTodos, setEditingTodos] = useState(new Set())
  const [editData, setEditData] = useState({})
  const editRefs = useRef({})
  const [selectedTask, setSelectedTask] = useState(null)
  const updateTaskLinks = (id, links) => {
    setTodos(previous => previous.map(task => task._id === id ? { ...task, links } : task))
    setSelectedTask(previous => previous?._id === id ? { ...previous, links } : previous)
    setEditData(previous => previous[id] ? { ...previous, [id]: { ...previous[id], links: links.join('\n') } } : previous)
  }
  useEffect(() => {
    if (!token) return
    const id = window.location.hash.match(/^#\/tasks\/([a-f\d]{24})$/i)?.[1]
    if (!id) return
    const controller = new AbortController()
    fetch(`/api/search/tasks/${id}`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Could not open this task.')
        const task = await readApiJson(response)
        if (!controller.signal.aborted && window.location.hash === `#/tasks/${id}`) setSelectedTask(task)
      })
      .catch(error => {
        if (!controller.signal.aborted && window.location.hash === `#/tasks/${id}`) setError(error.message)
      })
    return () => controller.abort()
  }, [token])
  const [deadlineTime, setDeadlineTime] = useState(Date.now)
  const showTaskDeadlines = page === 'tasks' || Boolean(selectedTask)
  useEffect(() => {
    if (!showTaskDeadlines) return
    const refresh = () => setDeadlineTime(Date.now())
    refresh()
    const timer = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [showTaskDeadlines])
  const [searchJobId,setSearchJobId]=useState(()=>window.location.hash.match(/^#\/jobs\/([a-f\d]{24})$/i)?.[1]||null),[searchCategoryId,setSearchCategoryId]=useState(()=>window.location.hash.match(/^#\/calendar\/category\/([a-f\d]{24})$/i)?.[1]||null),[searchShortcutsQuery,setSearchShortcutsQuery]=useState('')
  const [searchLibraryTarget,setSearchLibraryTarget]=useState(null)
  const inputRef = useRef(null)
  const commandInputRef = useRef(null)
  const [sortBy, setSortBy] = useState(user?.taskSortBy||'dueDate')
  const [completedSort, setCompletedSort] = useState(()=>{try{const saved=localStorage.getItem('tasks-completed-sort');return !saved||saved==='default'?'completedAt:desc':saved}catch{return 'completedAt:desc'}})
  useEffect(()=>{try{localStorage.setItem('tasks-completed-sort',completedSort)}catch{}},[completedSort])
  const [showFullTaskTitles,setShowFullTaskTitles]=useState(()=>{try{return localStorage.getItem('tasks-show-full-titles')==='true'}catch{return false}})
  useEffect(()=>{try{localStorage.setItem('tasks-show-full-titles',String(showFullTaskTitles))}catch{}},[showFullTaskTitles])
  const [reordering,setReordering]=useState(false)
  const reorderLock=useRef(false)
  const [sortOrder, setSortOrder] = useState(user?.taskSortOrder||'asc')
  const [savingSort,setSavingSort]=useState(false)
  const sortSaveLock=useRef(false)
  useEffect(()=>{setSortBy(user?.taskSortBy||'dueDate');setSortOrder(user?.taskSortOrder||'asc')},[user?.id,user?.taskSortBy,user?.taskSortOrder])
  const [editingFolder, setEditingFolder] = useState(null)
  const [editFolderName, setEditFolderName] = useState('')
  const [contextMenu, setContextMenu] = useState(null)
  const [canvasUrl, setCanvasUrl] = useState('')
  const [canvasToken, setCanvasToken] = useState('')
  const [canvasStatus, setCanvasStatus] = useState(null)
  const [canvasNotice, setCanvasNotice] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [testing, setTesting] = useState(false)
  const [icsFile, setIcsFile] = useState(null)
  const [dueDate, setDueDate] = useState('')
  const [dueHasTime,setDueHasTime]=useState(false)
  const [scheduledDay,setScheduledDay]=useState('')
  const [taskView,setTaskView]=useState('active')
  const [recreatingTask,setRecreatingTask]=useState(null)
  const recreateLock=useRef(false)
  useEffect(()=>{setTaskView('active')},[page,selectedTask])
  const [taskDatePrompt,setTaskDatePrompt]=useState(null),[creatingTask,setCreatingTask]=useState(false)
  const createTaskLock=useRef(false)
  const taskCreationAttempt=useRef(null)
  const taskDatePromptRef=useRef(null)
  const refocusTaskAfterCreate=useRef(false)
  useEffect(()=>{
    if(creatingTask||!refocusTaskAfterCreate.current)return
    refocusTaskAfterCreate.current=false
    const input=inputRef.current
    const focused=document.activeElement
    if(input&&(focused===document.body||input.form?.contains(focused))){
      input.focus({preventScroll:true})
    }
  },[creatingTask])
  useEffect(()=>{
    if(!taskDatePrompt)return
    const frame=requestAnimationFrame(()=>taskDatePromptRef.current?.querySelector('button:not(:disabled)')?.focus({preventScroll:true}))
    return()=>cancelAnimationFrame(frame)
  },[taskDatePrompt])
  useEffect(()=>{setTaskDatePrompt(null)},[input,dueDate,dueHasTime,selectedFolder,scheduledDay])
  const [showCommandMenu, setShowCommandMenu] = useState(false)
  useEffect(() => {
    if (!showCommandMenu || typeof window.CloseWatcher !== 'function') return
    const watcher = new window.CloseWatcher()
    watcher.addEventListener('close', () => setShowCommandMenu(false))
    return () => watcher.destroy()
  }, [showCommandMenu])
  const [commandInput, setCommandInput] = useState('')
  const [commandNotice,setCommandNotice]=useState('')
  const [errorDetails, setErrorDetails] = useState(null)
  const [showErrorDetails, setShowErrorDetails] = useState(false)
  const [handoffPage, setHandoffPage] = useState(null)
  const [handoffFile, setHandoffFile] = useState(null)
  const [showPDFUploadModal, setShowPDFUploadModal] = useState(false)
  const [pinRoute, setPinRoute] = useState(() => boardPinRoute(window.location.hash))
  const [sourcePdf, setSourcePdf] = useState(() => studyPdfPageRoute(window.location.hash))
  const [sourceNote, setSourceNote] = useState(() => studyNoteRoute(window.location.hash))
  const [selectedPDF, setSelectedPDF] = useState(() => available('documents') &&
    (available('whiteboards') && pinRoute?.page === 'documents' ? pinRoute.boardId
      : sourcePdf?.documentId || window.location.hash.match(/^#\/documents\/([a-f\d]{24})$/i)?.[1]) || null)
  useEffect(() => {
    const change = () => {
      setSourceNote(studyNoteRoute(window.location.hash))
      const target = boardPinRoute(window.location.hash)
      const pdf = studyPdfPageRoute(window.location.hash)
      const pin = target?.page === 'documents' && available('whiteboards') ? target : null
      const id = pin?.boardId || pdf?.documentId || window.location.hash.match(/^#\/documents\/([a-f\d]{24})$/i)?.[1]
      if (!available('documents') || !id) return
      const open = () => { setPinRoute(pin); setSourcePdf(pdf); setSelectedPDF(id) }
      if (selectedPDF && (selectedPDF !== id || Boolean(pinRoute?.boardId === selectedPDF) !== Boolean(pin))) {
        closeEditorForNavigation(selectedPDF, open).catch(failure => setError(failure.message))
      } else open()
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [selectedPDF, pinRoute?.boardId, hiddenFeatures])
  const registerPinTask = task => setTodos(previous => [task, ...previous.filter(item => item._id !== task._id)])
  useEffect(() => {
    if (selectedPDF || !(/^#\/documents\/[a-f\d]{24}$/i.test(window.location.hash) || boardPinRoute(window.location.hash)?.page === 'documents' || studyPdfPageRoute(window.location.hash))) return
    setPinRoute(null)
    setSourcePdf(null)
    window.history.replaceState(window.history.state, '', '#/documents')
  }, [selectedPDF])
  useEffect(() => {
    if (!selectedPDF) return
    const confirmExit = event => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', confirmExit)
    return () => window.removeEventListener('beforeunload', confirmExit)
  }, [selectedPDF])
  const pdfOpeningRequest = useRef(null)
  const openDocument = async (id, event) => {
    if (!available('documents')) return false
    if (openInTab(event, documentRoute(id))) return
    if (id === selectedPDF) return
    if (selectedPDF) {
      await closeEditorForNavigation(selectedPDF, () => setSelectedPDF(id))
    } else {
      const file = pdfs.find(item => item._id === id)
      if (page === 'documents' && token && file && fileKind(file.originalName, file.mimeType || '') === 'pdf') {
        pdfOpeningRequest.current?.controller.abort()
        const controller = new AbortController()
        const request = fetch(`/api/pdfs/${id}/live`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        }).then(async response => {
          const data = await readApiJson(response)
          return { ok: response.ok, status: response.status, json: async () => data }
        })
        // The response can finish before the editor module is ready to consume it.
        request.catch(() => {})
        pdfOpeningRequest.current = { id, token, controller, request }
      }
      setSelectedPDF(id)
    }
  }
  useEffect(() => {
    const opening = pdfOpeningRequest.current
    if (!opening || opening.id !== selectedPDF) return
    return () => {
      opening.controller.abort()
      if (pdfOpeningRequest.current === opening) pdfOpeningRequest.current = null
    }
  }, [selectedPDF, token])

  useEffect(() => {
    if (page !== 'documents' || selectedPDF || !token) return
    const warm = () => { loadDocumentEditor().catch(() => {}) }
    if (typeof window.requestIdleCallback === 'function') {
      const idle = window.requestIdleCallback(warm)
      return () => window.cancelIdleCallback(idle)
    }
    const timer = window.setTimeout(warm, 250)
    return () => window.clearTimeout(timer)
  }, [page, selectedPDF, token])

  const [pdfs, setPdfs] = useState([])
  const [pdfFolders, setPdfFolders] = useState([])
  const [selectedPDFFolder, setSelectedPDFFolder] = useState(() => {
    const folder = window.location.hash.match(/^#\/documents\/folder\/([a-f\d]{24}|all|inbox|trash|starred|shared)$/i)?.[1]
    return folder === 'inbox' ? null : folder || 'all'
  })
  const activeFileIsWhiteboard = !!selectedPDF && pdfs.some(file => file._id === selectedPDF && file.documentKind === 'whiteboard')
  useLayoutEffect(()=>{
    const folder=page==='documents'?selectedPDFFolder:page==='tasks'?selectedFolder:null
    const activeFolder = folder && /^(?:[a-f\d]{24}|trash|starred|shared)$/i.test(folder)
    const path = selectedPDF
      ? (activeFileIsWhiteboard ? `whiteboards/${encodeURIComponent(selectedPDF)}` : documentRoute(selectedPDF))
      : page === 'tasks' && selectedTask?._id ? `tasks/${encodeURIComponent(selectedTask._id)}`
      : activeFolder ? `${page}/folder/${folder}` : null
    onFaviconPage?.(path?'#/'+path:null)
    return()=>onFaviconPage?.(null)
  },[page,selectedPDF,activeFileIsWhiteboard,selectedTask?._id,selectedFolder,selectedPDFFolder,onFaviconPage])

  const [assistantOpen,setAssistantOpen]=useState(false),[assistantGeneration,setAssistantGeneration]=useState(0),[assistantCalendarId,setAssistantCalendarId]=useState(()=>new URLSearchParams(window.location.hash.split('?')[1]).get('event'))
  useEffect(()=>{
    if(!isAuthenticated){setAssistantOpen(false);return}
    const shortcut=SHORTCUTS.find(item=>item.id==='assistant-toggle')
    const listener=event=>{
      if(event.repeat||event.isComposing)return
      if(available('workspace')&&matchesShortcut(event,SHORTCUTS.find(item=>item.id==='nav-workspace'))){event.preventDefault();event.stopImmediatePropagation();setAssistantOpen(false);navigate('workspace');return}
      if(available('assistant')&&matchesShortcut(event,SHORTCUTS.find(item=>item.id==='nav-assistant'))){event.preventDefault();event.stopImmediatePropagation();setAssistantOpen(false);navigate('assistant');return}
      if(available('assistant')&&matchesShortcut(event,shortcut)){event.preventDefault();event.stopImmediatePropagation();if(page==='assistant'&&!selectedPDF)document.getElementById('assistant-question')?.focus();else setAssistantOpen(previous=>!previous)}
    }
    window.addEventListener('keydown',listener,true);return()=>window.removeEventListener('keydown',listener,true)
  },[isAuthenticated,page,selectedPDF,hiddenFeatures])
  const [assistantStarter, setAssistantStarter] = useState(null)
  const simplifyFile = available('assistant') ? file => {
    setAssistantStarter({ documentIds: [file._id] })
    setAssistantOpen(true)
  } : undefined
  const openAssistantSource=source=>{
    if(selectedPDF && !(source.type==='document'&&source.id===selectedPDF))return false
    if(source.type==='document'){if(!available('documents'))return false;setSelectedPDF(source.id);return true}
    if(source.type==='task'){
      if(!available('tasks'))return false
      const task=todos.find(task=>task._id===source.id);if(!task)return false
      setSelectedFolder('all');if(page==='tasks')setSelectedTask(task);else {pendingLibraryTask.current=task;navigate('tasks')}
      return true
    }
    if(source.type==='calendar'){if(!available('calendar'))return false;setAssistantCalendarId(source.id);navigate('calendar');return true}
    return false
  }

  useEffect(() => {
    if (isAuthenticated) {
      fetchTodos()
      fetchFolders()
      fetchCanvasStatus()
    }
  }, [isAuthenticated, token])

  const [workspaceVisited, setWorkspaceVisited] = useState(false)
  const [assistantVisited, setAssistantVisited] = useState(false)
  const workspaceRequested = page === 'workspace' && !sourceNote
  const assistantRequested = assistantOpen || (page === 'assistant' && !selectedPDF)
  useEffect(() => { if (workspaceRequested) setWorkspaceVisited(true) }, [workspaceRequested])
  useEffect(() => { if (assistantRequested) setAssistantVisited(true) }, [assistantRequested])

  const libraryNeeded = libraryPages.has(page) || !!selectedPDF || showPDFUploadModal || assistantRequested
  const libraryStarted = useRef(null)
  const [libraryLoadedFor, setLibraryLoadedFor] = useState(null)
  const libraryLoading = !!token && libraryLoadedFor !== token
  useEffect(() => {
    if (!isAuthenticated) {
      libraryStarted.current = null
      return
    }
    if (!libraryNeeded || libraryStarted.current === token) return
    libraryStarted.current = token
    Promise.allSettled([fetchPDFs(), fetchPDFFolders()]).then(() => {
      if (libraryStarted.current === token) setLibraryLoadedFor(token)
    })
  }, [isAuthenticated, token, libraryNeeded])

  useEffect(() => {
    if (!(showFolderModal || showProfileModal || showCommandMenu || selectedTask || contextMenu)) return
    const panels = document.querySelectorAll('.app-inline-panel')
    const panel = panels[panels.length - 1]
    panel?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [showFolderModal, showProfileModal, showCommandMenu, selectedTask, contextMenu])

  useShortcuts('Platform', {
    'nav-auto-hide': toggleNavigationAutoHide,
    'nav-tasks': () => navigate('tasks'), 'nav-documents': () => navigate('documents'),
    'nav-calendar': () => navigate('calendar'), 'nav-canvas': () => navigate('canvas'), 'nav-account': () => navigate('account'),
    'nav-visualization': () => navigate('visualization'), 'nav-shortcuts': () => navigate('shortcuts'), help: () => navigate('shortcuts'),
    dismiss: () => { if(!showCommandMenu&&!showFolderModal&&!showPDFUploadModal&&!selectedTask&&!contextMenu)return false; setShowCommandMenu(false); setShowFolderModal(false); setShowPDFUploadModal(false); setSelectedTask(null); setContextMenu(null) },
    commands: () => { if(!available('commands'))return false; setShowCommandMenu(true); setTimeout(() => commandInputRef.current?.focus(),0) },
    search: () => { const field = page === 'documents' ? document.querySelector('[aria-label="Search documents"]') : page === 'shortcuts' ? document.querySelector('[aria-label="Search keyboard shortcuts"]') : page === 'tasks' ? taskSearchRef.current : null; if(!field)return false; field.focus() },
  }, isAuthenticated && !assistantOpen && !selectedPDF && !taskConfirmation.pending)
  useShortcuts('Tasks', { 'new-task': () => inputRef.current?.focus(), 'task-folder': () => setShowFolderModal(true),
    'save-task': () => {if(editingFolder)updateFolder(editingFolder);else [...editingTodos].forEach(id=>saveEdit(id))},
    'edit-task': () => {const id=document.activeElement?.closest('[data-task-id]')?.dataset.taskId; const task=todos.find(task=>task._id===id); if(task)startEditing(task)},
    'advance-task': () => {const id=document.activeElement?.closest('[data-task-id]')?.dataset.taskId; if(id)cycleTodoStatus(id)},
    'delete-task': () => {const id=document.activeElement?.closest('[data-task-id]')?.dataset.taskId; if(id)deleteTodo(id)},
  }, isAuthenticated && !assistantOpen && page === 'tasks' && taskView==='active' && !selectedPDF && !taskConfirmation.pending)

  useShortcuts('Canvas', {
    'calendar-file': () => document.querySelector('[data-canvas-import] input[type="file"]')?.click(),
    'calendar-import': () => { if(icsFile) document.querySelector('[data-canvas-import] form[data-ics-import]')?.requestSubmit(); else setError('Choose an ICS calendar file first.') },
  }, isAuthenticated && !assistantOpen && page === 'canvas' && !selectedPDF && !syncing)

  // Click outside to save edit
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (event.target.closest('[data-assistant-ui]')) return
      editingTodos.forEach((id) => {
        const ref = editRefs.current[id]
        if (ref && !ref.contains(event.target)) {
          // Call saveEdit directly here to avoid dependency issues
          const data = editData[id]
          if (data) {
            const linksArray = data.links.split('\n').filter(link => link.trim()).map(link => link.trim())

            fetch(`/api/todos/${id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                text: data.text,
                description: data.description,
                links: linksArray
              }),
            })
            .then(res => {
              if (!res.ok) throw new Error('Failed to update todo')
              return readApiJson(res)
            })
            .then(updatedTodo => {
              setTodos(todos.map(t => t._id === id ? updatedTodo : t))
              const newEditing = new Set(editingTodos)
              newEditing.delete(id)
              setEditingTodos(newEditing)
              const newEditData = { ...editData }
              delete newEditData[id]
              setEditData(newEditData)
            })
            .catch(err => setError(err.message))
          }
        }
      })
    }

    if (editingTodos.size > 0) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [editingTodos, editData, token, todos])

  // Click outside to close task detail modal
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (event.target.closest('[data-assistant-ui]')) return
      if (selectedTask && event.target.closest('.task-detail-modal') === null) {
        setSelectedTask(null)
      }
    }

    if (selectedTask) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [selectedTask])

  // Click outside to close context menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (event.target.closest('[data-assistant-ui]')) return
      if (contextMenu && !event.target.closest('.context-menu')) {
        setContextMenu(null)
      }
    }

    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [contextMenu])

  const fetchTodos = async (reportErrors=true) => {
    try {
      const response = await fetch('/api/todos', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to fetch todos'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const data = await readApiJson(response)
      if(!Array.isArray(data))throw new Error('The task API returned an invalid task list. Existing tasks have been kept.');
      setTodos(data)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else if(reportErrors) {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchFolders = async () => {
    try {
      const response = await fetch('/api/folders', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to fetch folders'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const data = await readApiJson(response)
      setFolders(data)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    }
  }

  const fetchPDFs = async () => {
    try {
      const response = await fetch('/api/pdfs?includeTrash=1&summary=1', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to fetch PDFs'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const data = await readApiJson(response)
      setPdfs(data)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message || 'Could not load application data. Please retry.')
      }
    }
  }

  const handlePDFUploadSuccess = (uploadedPDF) => {
    setPdfs(previous => [uploadedPDF, ...previous.filter(file => file._id !== uploadedPDF._id)])
    openDocument(uploadedPDF._id)
  }

  const fetchPDFFolders = async () => {
    try {
      const response = await fetch('/api/pdf-folders', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to fetch PDF folders'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const data = await readApiJson(response)
      setPdfFolders(data)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message || 'Could not load application data. Please retry.')
      }
    }
  }

  const createTask=async(snapshot,date,time)=>{
    if(createTaskLock.current)return
    createTaskLock.current=true;setCreatingTask(true)
    try{
      const payload = {text:snapshot.text,folder:snapshot.folder,scheduledDate:snapshot.scheduledDate||null,...taskDuePayload(date,time),...(snapshot.progress||{})}
      const fingerprint = JSON.stringify(payload)
      if (taskCreationAttempt.current?.fingerprint !== fingerprint || taskCreationAttempt.current.token !== token) {
        taskCreationAttempt.current = { fingerprint, token, id: createOfflineTaskId() }
      }
      const offlineId = taskCreationAttempt.current.id
      const response=await fetch('/api/todos',{
        method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':offlineId,Authorization:`Bearer ${token}`},
        body:JSON.stringify({ ...payload, offlineId })
      })
      const data=await readApiJson(response)
      if(!response.ok){if(data.message==='Invalid or expired token'){logout();return}throw new Error(data.message||data.error||'Could not create task.')}
      if(!data._id)throw new Error('The server did not confirm that the task was saved. Refresh your tasks before trying again.')
      taskCreationAttempt.current = null
      refocusTaskAfterCreate.current=true
      setTodos(previous=>previous.some(task=>task._id===data._id)?previous.map(task=>task._id===data._id?data:task):[...previous,data]);setInput('');setDueDate('');setDueHasTime(false);setScheduledDay('');setTaskDatePrompt(null);setNewProgress({enabled:false,target:'',unit:'',autoComplete:false})
    }catch(err){setError(err.message);setErrorDetails(err.stack||err.toString());setShowErrorDetails(false)}
    finally{createTaskLock.current=false;setCreatingTask(false)}
  }
  const addTodo=async e=>{
    e.preventDefault()
    if(!input.trim()||createTaskLock.current)return
    const snapshot={text:input.trim(),folder:taskDestination,scheduledDate:scheduledDay,progress:newProgress.enabled?{progressTarget:Number(newProgress.target),progressUnit:newProgress.unit,progressAutoComplete:newProgress.autoComplete,progressMilestones:(newProgress.milestones||[]).map(item=>({day:item.day,target:Number(item.target)}))}:null}
    if(!dueDate){
      const suggestions=taskDateSuggestions(snapshot.text)
      if(suggestions.length){setTaskDatePrompt({...snapshot,suggestions});return}
    }
    await createTask(snapshot,dueDate,dueHasTime)
  }

  const updateTodoStatus = async (id, newStatus) => {
    if(statusUpdateLocks.current.has(id)||deletingTaskIds.current.has(id)||reorderLock.current)return
    const task = todos.find(item => item._id === id)
    if (!task) return
    const stage = taskStages(taskFolder(task, folders), columnNames).find(item => item.id === newStatus)
    const original = { status: task.status, stageId: task.stageId, completedAt: task.completedAt }
    const optimistic = stage && {
      status: stage.complete ? 'completed' : newStatus === 'todo' ? 'todo' : 'in-progress',
      stageId: stage.id.startsWith('stage-') ? stage.id : null,
      completedAt: stage.complete ? task.completedAt || new Date().toISOString() : null,
    }
    const updateStatusFields = fields => {
      const update = item => item?._id === id ? { ...item, ...fields } : item
      setTodos(previous => previous.map(update))
      setSelectedTask(update)
    }
    statusUpdateLocks.current.add(id)
    setUpdatingStatusIds(previous=>new Set([...previous,id]))
    if (optimistic) updateStatusFields(optimistic)
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        throw new Error(errorData.message || errorData.error || 'Failed to update todo')
      }
      const updatedTodo = await readApiJson(response)
      if (updatedTodo._id !== id || !updatedTodo.status) throw new Error('The server did not confirm the task update.')
      updateStatusFields({ status: updatedTodo.status, stageId: updatedTodo.stageId, completedAt: updatedTodo.completedAt })
    } catch (err) {
      if (optimistic) updateStatusFields(original)
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    } finally {
      statusUpdateLocks.current.delete(id)
      setUpdatingStatusIds(previous=>{const next=new Set(previous);next.delete(id);return next})
    }
  }

  const cycleTodoStatus = async (id) => {
    const todo = todos.find(t => t._id === id)
    if(!todo||statusUpdateLocks.current.has(id))return
    await updateTodoStatus(id, nextTaskStage(todo, folders, columnNames).id)
  }

  const beginTaskPointerDrag=useTaskPointerDrag({
    enabled:page==='tasks'&&!bulkDeleting&&!reordering&&!savingSort&&!taskSearch.trim(),
    onDrop:(moving,destination)=>reorderTasks(moving,todos.find(task=>task._id===destination.id)||null,destination.status,destination.position),

  })
  const reorderTasks=async(moving,target,status,position)=>{
    if(reorderLock.current||sortSaveLock.current||statusUpdateLocks.current.size||moving._id===target?._id)return
    const destination = !boardFolder && status === moving.status ? taskStageId(moving) : status
    const stage = taskStages(taskFolder(moving, folders), columnNames).find(item => item.id === destination)
    if (!stage) return
    const canonicalStatus = stage.complete ? 'completed' : status === 'todo' ? 'todo' : 'in-progress'
    reorderLock.current=true;setReordering(true)
    const visibleCompleted=getSortedTodos(todos.filter(task=>task.status==='completed'),...(completedSort==='main'?[]:completedSort.split(':')))
    let completedIndex=0
    const ordered=getSortedTodos(todos).map(task=>task.status==='completed'?visibleCompleted[completedIndex++]:task).filter(task=>task._id!==moving._id)
    let index=target?ordered.findIndex(task=>task._id===target._id):ordered.reduce((last,task,i)=>(boardFolder ? taskStageId(task) : task.status)===status?i+1:last,ordered.length)
    if(target&&position==='after')index++
    ordered.splice(Math.max(0,index),0,moving)
    const ids=ordered.map(task=>task._id)
    const previousSort=sortBy
    const previousCompletedSort=completedSort
    const previousOrder=new Map(todos.map(task=>[task._id,{manualOrder:task.manualOrder,status:task.status,stageId:task.stageId,completedAt:task.completedAt}]))
    const optimisticRanks=new Map(ids.map((id,index)=>[id,index]))
    setSortBy('manual')
    if(stage.complete)setCompletedSort('manual:asc')
    setTodos(previous=>previous.map(task=>({...task,manualOrder:optimisticRanks.get(task._id)??task.manualOrder,...(task._id===moving._id?{status:canonicalStatus,stageId:destination.startsWith('stage-')?destination:null,completedAt:stage.complete?(task.completedAt||new Date().toISOString()):null}:{})})))
    try{
      const response=await fetch('/api/todos/reorder',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({ids,movedId:moving._id,status:destination})})
      const data=await readApiJson(response)
      if(!response.ok)throw new Error(data.message||'Could not save task order. Restart the updated backend.')
      if(!Array.isArray(data.ids)||!data.task)throw new Error('Unexpected task order response. Refresh your tasks.')
      const ranks=new Map(data.ids.map((id,index)=>[id,index]))
      setTodos(previous=>previous.map(task=>({...task,...(task._id===data.task._id?data.task:{}),...(ranks.has(task._id)?{manualOrder:ranks.get(task._id)}:{})})))
      setSortBy('manual');updatePreferences({taskSortBy:'manual'})
    }catch(error){
      setTodos(previous=>previous.map(task=>({...task,...(previousOrder.get(task._id)||{})})))
      setSortBy(previousSort);if(stage.complete)setCompletedSort(previousCompletedSort);setError(error.message)
    }finally{reorderLock.current=false;setReordering(false)}
  }

  const toggleExpand = (id) => {
    const newExpanded = new Set(expandedTodos)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedTodos(newExpanded)
  }

  const startEditing = (todo) => {
    setEditingTodos(new Set([...editingTodos, todo._id]))
    setEditData({
      ...editData,
      [todo._id]: {
        text: todo.text,
        dueDate: todo.calendarAllDay?todo.calendarDate||zonedLocal(todo.dueDate).slice(0,10):zonedLocal(todo.dueDate),
        dueHasTime: !!todo.dueDate&&!todo.calendarAllDay,
        description: todo.description || '',
        links: todo.links?.join('\n') || ''
      }
    })
  }

  const cancelEditing = (id) => {
    const newEditing = new Set(editingTodos)
    newEditing.delete(id)
    setEditingTodos(newEditing)
    const newEditData = { ...editData }
    delete newEditData[id]
    setEditData(newEditData)
  }

  const saveEdit = async (id) => {
    const data = editData[id]
    const linksArray = data.links.split('\n').filter(link => link.trim()).map(link => link.trim())

    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          text: data.text,
          description: data.description,
          links: linksArray,
          ...taskDuePayload(data.dueDate,data.dueHasTime)
        }),
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to update todo'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const updatedTodo = await readApiJson(response)
      setTodos(todos.map(t => t._id === id ? updatedTodo : t))
      cancelEditing(id)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    }
  }

  const getUserStats = () => {
    const total = todos.length
    const completed = todos.filter(t => t.status === 'completed').length
    const inProgress = todos.filter(t => t.status === 'in-progress').length
    const todoCount = todos.filter(t => t.status === 'todo').length
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0

    return { total, completed, inProgress, todoCount, completionRate }
  }

  const openTaskDetail = (todo) => {
    setSelectedTask(todo)
  }

  const saveTaskSort=async(nextBy,nextOrder)=>{
    if(sortSaveLock.current||reorderLock.current)return
    sortSaveLock.current=true;setSavingSort(true)
    const previous={by:sortBy,order:sortOrder}
    setSortBy(nextBy);setSortOrder(nextOrder)
    try{
      const response=await fetch('/api/account/preferences',{method:'PUT',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({taskSortBy:nextBy,taskSortOrder:nextOrder})})
      const data=await readApiJson(response)
      if(!response.ok||data.taskSortBy!==nextBy||data.taskSortOrder!==nextOrder)throw new Error(data.message||'Could not save sort preferences. Restart the updated backend.')
      updatePreferences({taskSortBy:nextBy,taskSortOrder:nextOrder})
    }catch(error){setSortBy(previous.by);setSortOrder(previous.order);setError(error.message)}
    finally{sortSaveLock.current=false;setSavingSort(false)}
  }
  const getSortedTodos=(todosToSort,selectedSortBy=sortBy,selectedSortOrder=sortOrder)=>{
    const created=task=>Date.parse(task.createdAt)||0
    const dueByTask = new Map()
    const due = task => {
      if (dueByTask.has(task)) return dueByTask.get(task)
      let value = Date.parse(task.dueDate)
      if (task.calendarAllDay && task.calendarDate) {
        try { value = Date.parse(localToInstant(task.calendarDate + 'T23:59')) }
        catch { value = Date.parse(task.calendarDate + 'T23:59:00Z') }
      }
      const timestamp = Number.isFinite(value) ? value : Infinity
      dueByTask.set(task, timestamp)
      return timestamp
    }
    const fallback=(a,b)=>created(b)-created(a)||String(a._id).localeCompare(String(b._id))
    const dueCompare=(a,b,direction='asc')=>{
      const left=due(a),right=due(b)
      if(left===Infinity&&right!==Infinity)return 1
      if(right===Infinity&&left!==Infinity)return -1
      return (left===right?0:(left<right?-1:1))*(direction==='asc'?1:-1)||fallback(a,b)
    }
    return [...todosToSort].sort((a,b)=>{
      if(selectedSortBy==='manual'){
        const left=a.manualOrder??Infinity,right=b.manualOrder??Infinity
        return (left===right?0:left<right?-1:1)||dueCompare(a,b)
      }
      if(selectedSortBy==='dueDate')return dueCompare(a,b,selectedSortOrder)
      let comparison=0
      if(selectedSortBy==='createdAt')comparison=created(a)-created(b)
      else if(selectedSortBy==='completedAt')comparison=(Date.parse(a.completedAt)||0)-(Date.parse(b.completedAt)||0)
      else if(selectedSortBy==='text')comparison=String(a.text).localeCompare(String(b.text))
      else if(selectedSortBy==='status'){const ranks={todo:0,'in-progress':1,completed:2};comparison=(ranks[a.status]??0)-(ranks[b.status]??0)}
      return (selectedSortOrder==='asc'?comparison:-comparison)||fallback(a,b)
    })
  }

  const commandTaskSearch=available('tasks') && commandInput.match(/^\s*(?:search|find|task)\s+([\s\S]*)$/i)
  const commandTaskQuery=commandTaskSearch?.[1]?.trim()||''
  const normalizeCommandText=value=>String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  const commandTaskTerms=normalizeCommandText(commandTaskQuery).split(/\s+/).filter(Boolean)
  const commandTaskResults=commandTaskTerms.length?todos.filter(task=>{
    if(task.canvasType==='calendar_event')return false
    const folder=folders.find(folder=>folder._id===(task.folder?._id||task.folder))
    const text=normalizeCommandText([task.text,typeof task.description==='string'?task.description.replace(/<[^>]*>/g,' '):'',folder?.name,task.status,task._id].join(' '))
    return commandTaskTerms.every(term=>text.includes(term))
  }).sort((a,b)=>Number(normalizeCommandText(b.text)===normalizeCommandText(commandTaskQuery))-Number(normalizeCommandText(a.text)===normalizeCommandText(commandTaskQuery))||Number(a.status==='completed')-Number(b.status==='completed')):[]
  const openCommandTask=task=>{
    setShowCommandMenu(false);setCommandNotice('');setCommandInput('');setSelectedFolder('all')
    if(page==='tasks')setSelectedTask(task)
    else{pendingLibraryTask.current=task;navigate('tasks')}
  }

  const executeCommand = (cmd) => {
    const parts = cmd.trim().split(/\s+/)
    const command = parts[0].toLowerCase()
    const args = parts.slice(1)

    if(isAdmin&&available('admin')&&((command==='admin'&&['stats','statistics'].includes(args[0]?.toLowerCase()))||command==='admin-stats')){
      setCommandNotice('');setCommandInput('');navigate('admin/stats');return
    }
    if (!available('tasks') && ['search','find','task','sort','folder','all','inbox','del'].includes(command)) {
      setCommandNotice('Tasks is turned off in Account settings.')
      return
    }
    if(['search','find','task'].includes(command)){
      setCommandInput(cmd.trim());setCommandNotice(args.join(' ').trim()?'Select a matching task below to open its details.':'Type search followed by a task name, description or folder.')
      setShowCommandMenu(true);requestAnimationFrame(()=>commandInputRef.current?.focus());return
    }
    const hiddenPage=hiddenPages.find(item=>item.route===command)
    if(command==='open'||hiddenPage){
      const target=hiddenPage?.route||args.join(' ').toLowerCase().replace(/^\/?#?\/?/,'').replace(/\/$/,'')
      const page=hiddenPages.find(item=>item.route===target)
      if(!page){setCommandNotice('Choose an available hidden page: '+hiddenPages.map(item=>item.route).join(', '));setShowCommandMenu(true);return}
      setCommandNotice('');setCommandInput('');navigate(page.route);return
    }
    switch (command) {
      case 'help':
      case 'pages':
      case 'hidden':
        setCommandNotice(command==='help'?'Commands and available hidden pages are listed below.':'Select a hidden page below, or type open followed by its name.')
        setCommandInput('');setShowCommandMenu(true);requestAnimationFrame(()=>commandInputRef.current?.focus());return
      case 'clear':
        setError(null)
        setErrorDetails(null)
        setShowErrorDetails(false)
        break
      case 'sort':
        if (args[0]) {
          const sortMap = { 'date': 'createdAt', 'due': 'dueDate', 'name': 'text', 'status': 'status' }
          if (sortMap[args[0]]) {
            saveTaskSort(sortMap[args[0]],sortMap[args[0]]==='dueDate'?'asc':sortOrder)
            setError(`Sorted by ${args[0]}`)
          } else {
            setError('Invalid sort option. Use: date, due, name, status')
          }
        }
        setShowErrorDetails(false)
        break
      case 'folder':
        if (args[0]) {
          const folder = folders.find(f => f.name.toLowerCase() === args[0].toLowerCase())
          if (folder) {
            setSelectedFolder(folder._id)
            setError(`Switched to folder: ${folder.name}`)
          } else {
            setError('Folder not found')
          }
        }
        setShowErrorDetails(false)
        break
      case 'all':
        setSelectedFolder('all')
        setError('Showing all tasks')
        setShowErrorDetails(false)
        break
      case 'inbox':
        setSelectedFolder(null)
        setError('Showing inbox')
        setShowErrorDetails(false)
        break
      case 'del':
        if (args[0] && !isNaN(args[0])) {
          const count = parseInt(args[0])
          if (count > 0) {
            const currentTodos = getSortedTodos(
              selectedFolder === 'all'
                ? todos
                : selectedFolder
                  ? todos.filter(t => t.folder === selectedFolder)
                  : todos.filter(t => !t.folder)
            )
            const toDelete = currentTodos.slice(0, count)
            if (toDelete.length > 0) {
              // Delete all tasks
              Promise.all(toDelete.map(todo => fetch(`/api/todos/${todo._id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              }))).then(() => {
                fetchTodos()
                setError(`Deleted ${toDelete.length} task(s)`)
              }).catch(err => {
                setError('Error deleting tasks')
              })
            } else {
              setError('No tasks to delete')
            }
          } else {
            setError('Please enter a positive number')
          }
        } else {
          setError('Please specify a number. Usage: del [x]')
        }
        setShowErrorDetails(false)
        break
      default:
        setError('Unknown command. Type "help" for available commands.')
        setShowErrorDetails(false)
    }

    setShowCommandMenu(false)
    setCommandInput('')
  }

  const handleCommandSubmit = (e) => {
    e.preventDefault()
    if (commandInput.trim()) {
      executeCommand(commandInput)
    }
  }

  const overdueWarning = task => task.canvasType !== 'calendar_event' && isOverdue(task, deadlineTime) ? (
    <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-current px-2 py-0.5 text-xs font-medium" style={{ color: 'var(--danger)' }}>
      <AlertCircle size={13} aria-hidden="true" /> Overdue
    </span>
  ) : null

  const renderTaskCard = (todo, statusColor) => {
    const isExpanded = expandedTodos.has(todo._id)
    const isEditing = editingTodos.has(todo._id)
    const connections = dependencySummary(todo._id, todos)
    const hasDetails = todo.scheduledDate || connections.prerequisites.length || connections.following.length || todo.description || (todo.links && todo.links.length > 0) || pdfs.some(file => !file.deletedAt && documentTaskIds(file).includes(todo._id))
    const folder = todo.folder ? folders.find(f => f._id === todo.folder) : null

    return (
      <div
        key={todo._id}
        data-task-id={todo._id}
        tabIndex={0}
        role="article"
        aria-label={todo.text}
        draggable={false}
        onDragStart={event=>event.preventDefault()}
        onPointerDown={event=>{if(!isEditing)beginTaskPointerDrag(event,todo)}}
        className={cn("group task-selectable",selectedTaskIds.has(todo._id)&&"is-bulk-selected")}
        ref={(el) => { if (isEditing) editRefs.current[todo._id] = el }}
      >
        <div
          onClick={() => !isEditing && openTaskDetail(todo)}
          className={cn(
            "flex items-center gap-3 p-3 rounded-xl transition-all cursor-grab active:cursor-grabbing",
            statusColor.bg,
            statusColor.border,
            " hover:shadow-lg"
          )}
        >
          <input type="checkbox" checked={selectedTaskIds.has(todo._id)} disabled={bulkDeleting} aria-label={`Select ${todo.text} for bulk deletion`} onClick={event=>event.stopPropagation()} onChange={()=>toggleTaskSelection(todo._id)} className="task-select-checkbox"/>
          <button
            type="button"
            disabled={updatingStatusIds.has(todo._id)||bulkDeleting||reordering}
            aria-busy={updatingStatusIds.has(todo._id)}
            aria-label={`${todo.text}: move to ${nextTaskStage(todo, folders, columnNames).name}`}
            onPointerDown={event=>event.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); cycleTodoStatus(todo._id) }}
            className="task-status-hitbox"
            title="Click to change status"
          >
            <span aria-hidden="true" className={cn('task-status-circle border-2 rounded-full flex items-center justify-center',statusColor.button)}>{updatingStatusIds.has(todo._id)?<Loader2 size={14} className="animate-spin"/>:statusColor.icon}</span>
          </button>

          <div className="flex-1 min-w-0">
            <div className={cn("task-title-row flex items-center gap-2",showFullTaskTitles&&"show-full-titles")}>
              {!isEditing && todo.stageId && !boardFolder && <span className="rounded bg-white/10 px-2 py-0.5 text-xs text-slate-300">{taskStageLabel(todo, folders, columnNames)}</span>}
              {isEditing ? (
                <input
                  type="text"
                  value={editData[todo._id]?.text || todo.text}
                  onChange={(e) => setEditData({
                    ...editData,
                    [todo._id]: { ...editData[todo._id], text: e.target.value }
                  })}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 bg-white/10 border border-white/20 rounded px-2 py-1 text-white text-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  autoFocus
                />
              ) : (
                <span title={todo.text} className={cn("task-card-title text-base transition-all", statusColor.text)}>
                  {todo.text}
                </span>
              )}

              {(selectedFolder === 'all'||(taskSearch.trim()&&taskSearchAll)) && !isEditing && (
                <span
                  className="flex-shrink-0 px-2 py-0.5 rounded-full text-xs"
                  style={{
                    backgroundColor: 'var(--surface-raised)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border)'
                  }}
                >
                  {folder ? folder.name : 'Inbox'}
                </span>
              )}

              {!isEditing && connections.prerequisites.length > 0 && <span className="text-xs text-slate-400 flex-shrink-0" title="Advisory prerequisite completion">{connections.completed}/{connections.prerequisites.length} before</span>}
              {hasDetails && !isEditing && (
                <button
                  onClick={(e) => { e.stopPropagation(); toggleExpand(todo._id) }}
                  className="flex-shrink-0 p-1 text-slate-400 hover:text-white transition-all"
                >
                  {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              )}
            </div>
            {!isEditing && overdueWarning(todo)}
            {todo.scheduledDate&&!isEditing&&<p className="task-plan-badge">Do on: {dayLabel(todo.scheduledDate,{weekday:'short',month:'short',day:'numeric'})}</p>}
          </div>

          <div className="flex items-center gap-2">
            {!isEditing && taskStarButton(todo, selectedTask?._id !== todo._id)}
            {isEditing ? (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); saveEdit(todo._id) }}
                  className="p-2 text-green-400 hover:bg-green-500/10 rounded-lg transition-all "
                  title="Save"
                >
                  <Save size={18} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); cancelEditing(todo._id) }}
                  className="p-2 text-slate-400 hover:bg-white/10 rounded-lg transition-all "
                  title="Cancel"
                >
                  <X size={18} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); startEditing(todo) }}
                  className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all "
                  title="Edit"
                >
                  <Edit2 size={18} />
                </button>
                {todo.status === 'completed' && (
                  <button type="button" className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all disabled:opacity-50" disabled={!!recreatingTask} title="Recreate task" aria-label="Recreate task" onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();recreateTask(todo._id)}}>
                    {recreatingTask === todo._id ? <Loader2 size={18} className="animate-spin"/> : <Copy size={18}/>}
                  </button>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); deleteTodo(todo._id) }}
                  className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all "
                  title="Delete"
                >
                  <Trash2 size={18} />
                </button>
              </>
            )}
          </div>
        </div>

        {!!todo.progressTarget && <details className="task-progress-quick" onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
          <summary><ProgressSummary task={todo}/><span>Log progress</span></summary>
          <TaskProgress key={todo._id} task={todo} token={token} onSaved={saveProgressTask} showSummary={false}/>
        </details>}
        {/* Expanded Details */}
        {(isExpanded || isEditing) && (
          <div className="mt-2 ml-12 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
            {isEditing ? (
              <>
                <div>
                  <label className="block text-slate-400 text-xs mb-1">Description</label>
                  <textarea
                    id={`task-description-${todo._id}`}
                    value={editData[todo._id]?.description || ''}
                    onChange={(e) => setEditData({
                      ...editData,
                      [todo._id]: { ...editData[todo._id], description: e.target.value }
                    })}
                    placeholder="Add a description..."
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none text-sm"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-xs mb-1">Links (one per line)</label>
                  <textarea
                    value={editData[todo._id]?.links || ''}
                    onChange={(e) => setEditData({
                      ...editData,
                      [todo._id]: { ...editData[todo._id], links: e.target.value }
                    })}
                    placeholder="https://example.com&#10;https://another-link.com"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none font-mono text-xs"
                    rows={3}
                  />
                </div>
                <div>
                  <TaskDueInput value={editData[todo._id]?.dueDate||''} hasTime={editData[todo._id]?.dueHasTime} onChange={value=>setEditData(previous=>({...previous,[todo._id]:{...previous[todo._id],dueDate:value}}))} onModeChange={(hasTime,value)=>setEditData(previous=>({...previous,[todo._id]:{...previous[todo._id],dueHasTime:hasTime,dueDate:value}}))}/>

                </div>
              </>
            ) : (
              <>
                {todo.description && (
                  <TaskDescription text={todo.description} documents={pdfs} onOpen={openDocument} />
                )}
                {todo.dueDate && (
                  <div className="flex items-center gap-2 text-slate-400 text-xs">
                    <Calendar size={12} />
                    <span>Due: {taskDueLabel(todo)}</span>
                  </div>
                )}
              </>
            )}
            {todo.canvasType!=='calendar_event'&&<TaskSchedule task={todo} token={token} onSaved={updated=>setTodos(previous=>previous.map(task=>task._id===updated._id?updated:task))}/>}
            {!todo.progressTarget && <TaskProgress key={`progress:${todo._id}`} task={todo} token={token} onSaved={saveProgressTask}/>}
            <TaskDependencies taskId={todo._id} tasks={todos} token={token} onTasksChange={setTodos} onOpenTask={setSelectedTask} />
            <TaskAttachments onSimplifyFile={simplifyFile} taskId={todo._id} links={todo.links} onLinksChange={links=>updateTaskLinks(todo._id, links)} documents={pdfs} folders={pdfFolders} token={token} onDocumentsChange={setPdfs} onOpen={openDocument} onLibrary={() => { setSelectedPDFFolder('all'); navigate('documents') }} onInsert={isEditing ? reference => {
              const field = document.getElementById(`task-description-${todo._id}`)
              const current = editData[todo._id]?.description || ''
              const start = field?.selectionStart ?? current.length, end = field?.selectionEnd ?? start
              setEditData(prev => ({ ...prev, [todo._id]: { ...prev[todo._id], description: current.slice(0, start) + reference + current.slice(end) } }))
              requestAnimationFrame(() => { field?.focus(); field?.setSelectionRange(start + reference.length, start + reference.length) })
            } : undefined} />
          </div>
        )}
      </div>
    )
  }

  const recreateTask = async (id, recordId) => {
    if (recreateLock.current) return
    recreateLock.current = true
    setRecreatingTask(id)
    setError(null)
    try {
      const url = recordId ? `/api/todos/deletion-history/${recordId}/recreate` : `/api/todos/${id}/recreate`
      const response = await fetch(url, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(recordId ? { taskId: id } : {})
      })
      const task = await readApiJson(response)
      if (!response.ok || !task._id) throw new Error(task.message || 'Could not recreate the task.')
      setTodos(previous => [...previous.filter(item => item._id !== task._id), task])
      setTaskView('active')
      setSelectedFolder('all')
      setSelectedTask(task)
    } catch (error) {
      if (recordId) throw error
      setError(error.message)
    } finally { recreateLock.current = false; setRecreatingTask(null) }
  }

  const deleteTodo = async (id) => {
    if(deletingTaskIds.current.has(id))return
    const task=todos.find(task=>task._id===id)
    if(!task)return
    if (!await taskConfirmation.ask(`Delete “${task?.text || 'this task'}”? You can restore deleted tasks from Recently deleted until their recovery period expires.`, 'Delete task')) return
    if(deletingTaskIds.current.has(id))return
    deletingTaskIds.current.add(id)
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to delete todo'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      notifyTaskDeletion()
      setTodos(previous=>previous.filter(item=>item._id!==id).map(item=>({...item,dependsOn:(item.dependsOn||[]).filter(dependency=>String(dependency?._id||dependency)!==String(id))})))
      setSelectedTask(previous=>previous?._id===id?null:previous)
      setExpandedTodos(previous=>{const next=new Set(previous);next.delete(id);return next})
      setEditingTodos(previous=>{const next=new Set(previous);next.delete(id);return next})
      setEditData(previous=>{const next={...previous};delete next[id];return next})
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    } finally {deletingTaskIds.current.delete(id)}
  }

  const deleteSelectedTasks=async()=>{
    if(bulkDeleteLock.current)return
    const visible=new Set(filteredTodos.map(task=>task._id))
    const ids=[...selectedTaskIds].filter(id=>visible.has(id))
    if(!ids.length)return
    bulkDeleteLock.current=true
    try{
      if(!await taskConfirmation.ask(`Delete ${ids.length} selected ${ids.length===1?'task':'tasks'}? Unselected tasks will stay. You can restore deleted tasks from Recently deleted until their recovery period expires.`,'Delete selected tasks'))return
      setBulkDeleting(true)
      const response=await fetch('/api/todos/bulk-delete',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({ids})})
      const data=await readApiJson(response)
      if(!response.ok)throw new Error(data.message||'Could not delete selected tasks. Restart the updated backend if this action is unavailable.')
      if(!Array.isArray(data.deletedIds))throw new Error('Unexpected deletion response. Refresh the task list.')
      notifyTaskDeletion()
      const removed=new Set(data.deletedIds)
      setTodos(previous=>previous.filter(task=>!removed.has(task._id)).map(task=>({...task,dependsOn:(task.dependsOn||[]).filter(id=>!removed.has(String(id?._id||id)))})))
      setSelectedTaskIds(new Set())
      setSelectedTask(previous=>removed.has(previous?._id)?null:previous)
      setExpandedTodos(previous=>new Set([...previous].filter(id=>!removed.has(id))))
      setEditingTodos(previous=>new Set([...previous].filter(id=>!removed.has(id))))
      setEditData(previous=>Object.fromEntries(Object.entries(previous).filter(([id])=>!removed.has(id))))
    }catch(error){setError(error.message);await fetchTodos(false)}
    finally{bulkDeleteLock.current=false;setBulkDeleting(false)}
  }

  const createFolder = async (e) => {
    e.preventDefault()
    if (!newFolderName.trim()) return

    try {
      const response = await fetch('/api/folders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newFolderName.trim(), color: newFolderColor,parentId:newFolderParent,description:newFolderDescription }),
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to create folder'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const newFolder = await readApiJson(response)
      setFolders(previous=>[...previous, newFolder]);setSelectedFolder(newFolder._id);setNewFolderParent(null)
      setNewFolderName('')
      setShowFolderModal(false)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    }
  }

  const deleteFolder = async (id, withContents = false) => {
    if (withContents) {
      const folder = folders.find(item => item._id === id)
      setContextMenu(null)
      if (!await taskConfirmation.ask(
        `Permanently delete “${folder?.name || 'this folder'}”, all subfolders, and every task inside? These tasks cannot be restored from Recently deleted.`,
        'Delete folder and contents', { required: true },
      )) return
    }
    try {
      const response = await fetch(`/api/folders/${id}${withContents ? '/with-contents' : ''}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to delete folder'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const result=await readApiJson(response),parentId=result.parentId||null
      if (withContents) {
        if (!Array.isArray(result.folderIds) || !Array.isArray(result.itemIds)) throw new Error('The server did not confirm deleting the folder and its contents.')
        const deletedFolders = new Set(result.folderIds)
        const deletedTasks = new Set(result.itemIds)
        const keepIds = previous => new Set([...previous].filter(taskId => !deletedTasks.has(taskId)))
        const updateTask = task => task && !deletedTasks.has(task._id)
          ? { ...task, dependsOn: (task.dependsOn || []).filter(dep => !deletedTasks.has(String(dep?._id || dep))) }
          : null
        setFolders(previous => previous.filter(folder => !deletedFolders.has(folder._id)))
        setTodos(previous => previous.map(updateTask).filter(Boolean))
        setSelectedTask(updateTask)
        setSelectedTaskIds(keepIds)
        setExpandedTodos(keepIds)
        setEditingTodos(keepIds)
        setEditData(previous => Object.fromEntries(Object.entries(previous).filter(([taskId]) => !deletedTasks.has(taskId))))
        setSelectedFolder(previous => deletedFolders.has(previous) ? parentId : previous)
        return
      }
      setFolders(previous=>previous.filter(f => f._id !== id).map(folder=>folder.parentId===id?{...folder,parentId}:folder))
      const moveTask = task => (task?.folder?._id || task?.folder) === id ? { ...task, folder: parentId, stageId: null } : task
      setTodos(previous=>previous.map(moveTask))
      setSelectedTask(moveTask)
      if (selectedFolder === id) setSelectedFolder(parentId)
      setContextMenu(null)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    }
  }

  const deleteAllTasksInFolder = async (folderId, status = null) => {
    try {
      const url = status
        ? `/api/todos/folder/${folderId}?status=${status}`
        : `/api/todos/folder/${folderId}`

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to delete folder tasks'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const data = await readApiJson(response)
      await fetchTodos()
      notifyTaskDeletion()
      setError(null)
      setContextMenu(null)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    }
  }

  const updateFolder = async (id) => {
    try {
      const response = await fetch(`/api/folders/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: editFolderName.trim() })
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to update folder'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const updatedFolder = await readApiJson(response)
      setFolders(folders.map(f => f._id === id ? updatedFolder : f))
      setEditingFolder(null)
      setEditFolderName('')
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    }
  }

  const handleContextMenu = (e, folder, isInbox = false) => {
    e.preventDefault()
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      folder,
      isInbox
    })
  }

  const startEditingFolder = (folder) => {
    setEditingFolder(folder._id)
    setEditFolderName(folder.name)
    setContextMenu(null)
  }

  const clearInbox = async (status = null) => {
    try {
      const url = status
        ? `/api/todos/clear-inbox?status=${status}`
        : '/api/todos/clear-inbox'

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to clear inbox'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const data = await readApiJson(response)
      await fetchTodos()
      notifyTaskDeletion()
      setError(null)
      setContextMenu(null)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    }
  }

  const fetchCanvasStatus = async () => {
    try {
      const response = await fetch('/api/user/canvas', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await readApiJson(response)
        setCanvasStatus(data)
        setCanvasUrl(data.canvasUrl || '')
      }
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message || 'Could not load application data. Please retry.')
      }
    }
  }

  const saveCanvasCredentials = async (e) => {
    e.preventDefault()
    if (!canvasUrl || !canvasToken) {
      setError('Please enter both Canvas URL and token')
      return
    }

    setCanvasNotice('')
    setSyncing(true)
    try {
      const response = await fetch('/api/user/canvas', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ canvasUrl, canvasToken })
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to save Canvas credentials'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const saved = await readApiJson(response)
      setCanvasStatus(saved)
      setCanvasUrl(saved.canvasUrl || '')
      setCanvasToken('')
      setError(null)
      setCanvasNotice('Canvas connection saved. Sync Canvas to fetch your assignments.')
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    } finally { setSyncing(false) }
  }

  const disconnectCanvas = async () => {
    if (syncing || testing) return
    setSyncing(true)
    setCanvasNotice('')
    setError(null)
    try {
      const response = await fetch('/api/user/canvas', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await readApiJson(response)
      if (response.status === 401) { logout(); return }
      if (!response.ok) throw new Error(data.message || 'Could not disconnect Canvas.')
      setCanvasStatus(data)
      setCanvasUrl('')
      setCanvasToken('')
      setCanvasNotice('Canvas disconnected. To revoke the token itself, remove it in Canvas account settings.')
    } catch (error) {
      setError(error.message)
    } finally {
      setSyncing(false)
    }
  }

  const syncCanvas = async () => {
    setCanvasNotice(''); setSyncing(true)
    try {
      const response = await fetch('/api/canvas/sync', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to sync Canvas'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }
      const data = await readApiJson(response)
      await fetchTodos()
      await fetchCanvasStatus()
      setError(null)

      // Show success message
      if (data.errors && data.errors.length > 0) {
        setCanvasNotice(`Canvas synced ${data.syncedCount} items. Some sources could not refresh: ${data.errors.join('; ')}`)
      } else {
        setCanvasNotice(`Canvas synced ${data.syncedCount} items. Their dates are now reflected in Calendar.`)
      }
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    } finally {
      setSyncing(false)
    }
  }

  const testCanvasConnection = async () => {
    if (!canvasUrl || !canvasToken) {
      setError('Please enter Canvas URL and token first')
      return
    }

    setCanvasNotice('')
    setTesting(true)
    try {
      const response = await fetch('/api/canvas/test', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ canvasUrl, canvasToken })
      })
      const data = await readApiJson(response)
      if (data.success) {
        setError(null)
        setCanvasNotice('Canvas connection successful. Save the connection to sync assignments.')
      } else {
        setError(`Canvas connection failed: ${data.error || 'Unknown error'}`)
      }
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(`Test failed: ${err.message}`)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    } finally {
      setTesting(false)
    }
  }

  const importCalendar = async (e) => {
    e.preventDefault()
    if (!icsFile) {
      setError('Please select an ICS file')
      return
    }

    setSyncing(true)
    try {
      const formData = new FormData()
      formData.append('icsFile', icsFile)

      const response = await fetch('/api/calendar/import', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      if (!response.ok) {
        const errorData = await readApiJson(response).catch(() => ({}))
        const errorMessage = errorData.message || errorData.error || 'Failed to import calendar'
        if (errorMessage === 'Invalid or expired token') {
          logout()
          return
        }
        throw new Error(errorMessage)
      }

      const data = await readApiJson(response)
      await fetchTodos()
      await fetchFolders()
      setError(null); setCanvasNotice(`Imported ${data.importedCount} calendar items. Their dates are now available in Calendar.`)
      setIcsFile(null)
    } catch (err) {
      if (err.message === 'Invalid or expired token') {
        logout()
      } else {
        setError(err.message)
        setErrorDetails(err.stack || err.toString())
        setShowErrorDetails(false)
      }
    } finally {
      setSyncing(false)
    }
  }

  const taskSearchTerms=normalizeCommandText(taskSearch.trim()).split(/\s+/).filter(Boolean)
  const stageFolder = !inStarredTasks && folders.find(folder => folder._id === selectedFolder)
  const boardFolder = stageFolder && !(taskSearchTerms.length && taskSearchAll) ? stageFolder : null
  const boardStages = taskStages(boardFolder, columnNames).filter(stage => showInProgressColumn || stage.id !== 'in-progress')
  const folderTodos=page!=='tasks'?[]:inStarredTasks?todos.filter(task=>task.starred):selectedFolder==='all'?todos:selectedFolder?todos.filter(task=>(task.folder?._id||task.folder)===selectedFolder):todos.filter(task=>!task.folder)
  const taskSearchPool=page==='tasks'&&taskSearchTerms.length&&taskSearchAll&&!inStarredTasks?todos:folderTodos
  const filteredTodos=getSortedTodos(taskSearchPool.filter(task=>{
    if (!inStarredTasks && taskStarFilter !== 'all' && !!task.starred !== (taskStarFilter === 'starred')) return false
    if(!taskSearchTerms.length)return true
    const folder=folders.find(folder=>folder._id===(task.folder?._id||task.folder))
    const text=normalizeCommandText([task.text,typeof task.description==='string'?task.description.replace(/<[^>]*>/g,' '):'',folder?.name,task.status,task._id].join(' '))
    return taskSearchTerms.every(term=>text.includes(term))
  }))

  const openTaskEntry = () => {
    setSelectedFolder('all')
    navigate('tasks')
    setTimeout(() => inputRef.current?.focus(), 0)
  }
  const openDocumentUpload = () => {
    setSelectedPDFFolder('all')
    setShowPDFUploadModal(true)
  }

  const openSearchResult=async (result,event)=>{
    if (result.type === 'tasks' && openInTab(event, `tasks/${result.id}`)) return
    if (result.type === 'taskFolders' && openInTab(event, `tasks/folder/${result.id}`)) return
    if (result.type === 'events' && openInTab(event, `calendar/?event=${encodeURIComponent(result.id)}`)) return
    if (result.type === 'categories' && openInTab(event, `calendar/category/${result.id}`)) return
    if (result.type === 'jobs' && openInTab(event, `jobs/${result.id}`)) return
    if (result.type === 'documents' && openInTab(event, result.trashed ? 'documents/folder/trash' : documentRoute(result.id))) return
    if (result.type === 'documentFolders' && openInTab(event, `documents/folder/${result.id}`)) return
    if (result.type === 'study' && openInTab(event, `study/${result.id}`)) return
    if (result.type === 'chats' && openInTab(event, `assistant/${result.id}`)) return
    if (result.route && openInTab(event, result.route)) return
    if (result.type === 'sharedDocuments' && /^#\/shared-document\/[A-Za-z0-9_-]{43}$/.test(result.path || '')) {
      window.open(new URL(result.path, window.location.href).href, '_blank', 'noopener,noreferrer')
      return
    }
    if(result.type==='campus'){
      const url=new URL(result.url)
      if(!['http:','https:'].includes(url.protocol))throw new Error('The event link is unavailable. Open it from Calendar instead.')
      window.open(url.href,'_blank','noopener,noreferrer');return
    }
    if(selectedPDF&&!(result.type==='documents'&&result.id===selectedPDF&&!result.trashed)){
      const closed=await closeEditorForNavigation(selectedPDF);if(!closed)return
    }
    setAssistantOpen(false);setSelectedTask(null)
    if (result.type === 'actions') {
      if (result.id === 'new-task' && available('tasks')) openTaskEntry()
      if (result.id === 'upload-document' && available('documents')) openDocumentUpload()
      return
    }
    if(result.type==='tasks'){
      const response=await fetch(`/api/search/tasks/${result.id}`,{headers:{Authorization:`Bearer ${token}`},cache:'no-store'}),task=await readApiJson(response)
      if(!response.ok)throw new Error(task.message||'Could not open this task.')
      setSelectedFolder('all');pendingLibraryTask.current=page==='tasks'?null:task;navigate('tasks');setSelectedTask(task)
    }else if(result.type==='sharedDocuments'){navigate('document-discussion/' + result.id, event)}
    else if(result.type==='documents'){
      if(result.trashed){setSelectedPDFFolder('trash');setSearchLibraryTarget({fileId:result.id});navigate('documents')}else setSelectedPDF(result.id)
    }else if(result.type==='events'){setAssistantCalendarId(result.id);setSearchCategoryId(null);navigate('calendar')}
    else if(result.type==='jobs'){setSearchJobId(result.id);navigate('jobs')}
    else if(result.type==='taskFolders'){setSelectedFolder(result.id);navigate('tasks')}
    else if(result.type==='documentFolders'){setSelectedPDFFolder(result.id);setSearchLibraryTarget({folderId:result.id});navigate('documents')}
    else if(result.type==='categories'){setAssistantCalendarId(null);setSearchCategoryId(result.id);navigate('calendar')}
    else if(result.type==='study'){window.location.hash=`/study/${result.id}`;setPage('study')}
    else if(result.type==='chats'){setAssistantRouteId(result.id);window.location.hash=`/assistant/${result.id}`;setPage('assistant');window.scrollTo({top:0})}
    else if(result.type==='shortcuts'){setSearchShortcutsQuery(result.title);navigate('shortcuts')}
    else {if(result.route==='shortcuts')setSearchShortcutsQuery('');navigate(result.route||'home')}
  }

  if (authLoading) {
    return (
      <LoadingStatus className="min-h-screen" label="Opening workspace…" />
    )
  }

  if(page==='roadmap'&&!isAuthenticated)return <div className="platform-viewport"><div className="app-shell"><SiteRoadmapPage signedIn={false}/></div></div>
  if(page==='privacy')return <PrivacyPage signedIn={isAuthenticated}/>
  if(page==='terms')return <TermsPage signedIn={isAuthenticated}/>

  if (!isAuthenticated) {
    if (sessionUnavailable) return <main className="platform-viewport min-h-screen grid place-items-center p-4">
      <section className="app-shell w-full max-w-lg p-6" aria-labelledby="session-reconnect-title">
        <h1 id="session-reconnect-title" className="text-xl font-semibold">Reconnecting to your workspace</h1>
        <p role="status" className="mt-2">The server couldn’t verify your session. We’ll retry automatically.</p>
        <button type="button" className="mt-4 rounded-lg border px-3 py-2" onClick={retrySession}>Try again now</button>
      </section>
    </main>
    const publicHome = !currentHash || /^#\/?(?:home|welcome)?\/?$/.test(currentHash)
    if (publicHome) return <LandingPage />
    const [authPath, authQuery] = (currentHash || '').split('?', 2)
    const signingUp = /^#\/signup\/?$/.test(authPath)
    const referralCode = signingUp ? new URLSearchParams(authQuery).get('ref') || '' : ''
    return <Auth key={signingUp ? 'signup:' + referralCode : 'signin'} initialMode={signingUp ? 'signup' : 'signin'} referralCode={referralCode} />
  }

  const calendarPage = page === 'calendar' && (
    <CalendarPage key={calendarViewDate || 'calendar'} gridOnly={!!calendarViewDate} initialDate={calendarViewDate} onSimplifyFile={simplifyFile} sharingEnabled={available('calendar-sharing')} tasksEnabled={available('tasks')} canvasEnabled={available('canvas')} documentsEnabled={available('documents')} onTaskCreated={task=>setTodos(previous=>[...previous.filter(item=>item._id!==task._id),task])} focusCategoryId={searchCategoryId} onCategoryFocused={()=>setSearchCategoryId(null)} focusEntryId={assistantCalendarId} onEntryFocused={()=>setAssistantCalendarId(null)} documents={pdfs} documentFolders={pdfFolders} onDocumentsChange={setPdfs} onOpenDocument={openDocument} tasks={todos.filter(task=>task.canvasType==='calendar_event' ? available('canvas') : available('tasks'))} token={token} keyboardEnabled={!selectedPDF&&!assistantOpen} onOpenTask={task=>{pendingLibraryTask.current=task;setSelectedFolder('all');navigate('tasks')}} onRefreshTasks={fetchTodos} onSyncCanvas={syncCanvas} onCanvasSettings={()=>navigate('canvas')} canvasStatus={canvasStatus} syncing={syncing} />
  )
  if (calendarViewDate && page === 'calendar') {
    return <main className="platform-viewport calendar-standalone-shell">
      <SectionLock key={token} section="calendar" token={token} renderNavigation={()=>null}>
        {calendarPage}
      </SectionLock>
    </main>
  }

  const documentUploadPanel = available('documents') && showPDFUploadModal && (
    <PDFUploadModal
      onClose={() => setShowPDFUploadModal(false)}
      token={token}
      onUploadSuccess={handlePDFUploadSuccess}
      initialFolder={typeof selectedPDFFolder === 'string' && !['all', 'trash', 'starred', 'shared'].includes(selectedPDFFolder) ? selectedPDFFolder : ''}
      pdfFolders={pdfFolders}
      onFolderCreated={folder=>setPdfFolders(previous=>previous.some(item=>item._id===folder._id)?previous:[...previous,folder])}
    />
  )

  return (
    <div className="platform-viewport min-h-screen py-8 px-4">
      <div ref={pageFindScope} className="app-shell w-full max-w-[1440px] mx-auto">
        {user?.showSetupBanner!==false&&<SetupBanner hiddenFeatures={hiddenFeatures} key={user?.id} token={token} userId={user?.id} page={page} canvasStatus={canvasStatus}/>}
        <SectionLock key={token} section={['whiteboards','detective-wall','document-activity','document-discussion'].includes(page)?'documents':page} token={token}
          renderNavigation={lockActions => <AppNavigation hiddenFeatures={hiddenFeatures} page={page} user={user} profilePins={workspaceStore.active?.pins} lockActions={lockActions} onSignOut={() => selectedPDF ? closeEditorForNavigation(selectedPDF, logout) : logout()}/>}
          fileId={selectedPDF} onLeaveFile={() => setSelectedPDF(null)}
          folderId={page === 'tasks' ? selectedFolder : page === 'documents' ? selectedPDFFolder : null}
          folders={page === 'tasks' ? folders : page === 'documents' ? pdfFolders : undefined}
          onLeaveFolder={() => {
            if (page === 'tasks') setSelectedFolder('all')
            if (page === 'documents') setSelectedPDFFolder('all')
            if (window.location.hash.startsWith(`#/${page}/folder/`)) window.history.replaceState(window.history.state, '', `#/${page}`)
          }}>
        {user?.showSetupBanner!==false && available('tutorial') && !selectedPDF &&
          <TutorialWelcomeBanner key={'tutorial-welcome:'+user?.id} userId={user?.id} createdAt={user?.createdAt} page={page}/>}
        {available('global-search') && <GlobalSearch token={token} hiddenFeatures={hiddenFeatures} onChoose={openSearchResult}/>}
        {available('page-find') && <PageFind key={page} scope={pageFindScope} disabled={!!(selectedPDF || assistantOpen)}/>}
        <OfflineWorkspaceStatus token={token}/>
        {page!=='home'&&page!=='tutorial'&&<div className={page==='account' && personalization ? 'platform-page-title personalization-page-title' : page==='documents' ? 'platform-page-title documents-page-title' : 'platform-page-title'}><div className="platform-page-title-row"><h1>{page==='tutorial'?'Platform tutorial':page==='document-activity'?'Shared-file activity':page==='document-discussion'?'Document discussion':page==='friend-invite'?'Friend invitation':page==='shared-calendar-event'?'Shared calendar event':page==='bookmarks'?'Bookmarks':page==='admin'?'Admin portal':page==='suggest-feature'?'Feature suggestions':page==='report-bug'?'Report a bug':page==='roadmap'?'Site roadmap':page==='analytics'?'Analytics':page==='handbook'?'Product handbook':page==='logbook'?'Update logbook':page==='prep'?'Prep':page==='study'?'Question bank':page==='workspace'?'Workspace':page==='tasks'?'Tasks':page==='calendar'?'Calendar':page==='detective-wall'?'Detective wall':page==='whiteboards'?'Team whiteboards':page==='slide-restyler'?'Slide Restyler':page==='documents'?'Document library':page==='jobs'?'Jobs':page==='cover-letters'?'Cover letters':page==='resumes'?'Resumes':page==='visualization'?'Task visualization':page==='canvas'?'Canvas integration':page==='account'?(personalization?'Personalization':'Account'):page==='assistant'?'AI assistant':'Keyboard shortcuts'}</h1><div className="flex flex-wrap gap-2">{sectionNewTab}
          {page==='documents' && <a className="handoff-launch" href="#/document-activity">Shared-file activity</a>}
          {available('documents') && ['tasks','documents'].includes(page) && <button className="handoff-launch" type="button" onClick={() => setHandoffPage(page)}>Create handoff</button>}
        </div></div>{page!=='documents'&&<p>{page==='tutorial'?'Guided lessons for your workspace, documents and study tools.':page==='document-activity'?'Review shares, access changes, and comments.':page==='document-discussion'?'Open the file or read and post comments.':page==='friend-invite'?'Review and accept an invitation.':page==='shared-calendar-event'?'Review the event before adding it to your calendar.':page==='bookmarks'?'Save the pages and links you use often.':page==='admin'?'Review bug reports and feature suggestions from users.':page==='suggest-feature'?'Share ideas for improving the platform and follow their progress.':page==='report-bug'?'Report section-specific issues and follow their status.':page==='roadmap'?'Explore ideas, planned improvements and features in progress.':page==='analytics'?'Storage, activity, progress and your complete account inventory.':page==='handbook'?'Feature instructions and technical reference.':page==='logbook'?'Numbered platform changes, fixes and implementation history.':page==='prep'?'Prepare your resumes, cover letters and interview answers in one place.':page==='study'?'Save questions and topics, review answers, and track what you have studied.':page==='cover-letters'?'Store cover letters for your applications and keep versions ready to edit or download.':page==='jobs'?'Save job links and details alongside your resumes.':page==='resumes'?'Upload and keep your resumes ready for your next opportunity.':page==='workspace'?'Build a personal workflow with tabs, tools, and movable windows.':page==='tasks'?'Plan your work and track progress.':page==='calendar'?'Plan deadlines, assignments, and personal events in one place.':page==='detective-wall'?'Pin ideas, collect evidence and connect the threads.':page==='whiteboards'?'Draw, brainstorm and plan together on a live shared canvas.':page==='slide-restyler'?'Give a PowerPoint presentation a new look and download an editable copy.':page==='documents'?'Organize and edit your files.':page==='visualization'?'Explore relationships, deadlines, and progress across your workspace.':page==='canvas'?'Manage your course connection and imports.':page==='account'?(personalization?'Set the platform’s appearance and AI access.':'Review your profile and workspace activity.'):page==='assistant'?'Think, write, learn, and work with your files in a dedicated conversation workspace.':'A searchable reference for navigation and actions.'}</p>}</div>}
        <InlineConfirmation {...taskConfirmation} reveal />
        {(page === 'home' || page === 'documents') && <LandingDemoImport token={token} onSaved={file => {
          setPdfs(previous => [file, ...previous.filter(item => item._id !== file._id)])
          openDocument(file._id)
        }} />}
        {page==='home'&&<HomePage libraryLoading={libraryLoading} statusLabels={columnNames} headerAction={sectionNewTab} hiddenFeatures={hiddenFeatures} user={user} token={token} tasks={available('tasks') ? todos : []} documents={available('documents') ? pdfs : []} folders={folders} loading={loading} canvasStatus={canvasStatus} onNavigate={navigate} onOpenTask={(task,event)=>{if(!openInTab(event, `tasks/${task._id}`))setSelectedTask(task)}} onOpenDocument={openDocument} onOpenCalendar={(entry,event)=>{if(openInTab(event,`calendar/?event=${encodeURIComponent(entry._id)}`))return;setAssistantCalendarId(entry._id);navigate('calendar')}} onNewTask={openTaskEntry} onUpload={openDocumentUpload} onRefresh={()=>Promise.all([fetchTodos(false),fetchPDFs()])}/>}
        {available('workspace') && (workspaceRequested || workspaceVisited) && <WorkflowWorkspace store={workspaceStore} navigationPins={user?.navigationPins} statusLabels={columnNames} canvasStatus={canvasStatus} syncing={syncing} onSyncCanvas={syncCanvas} hiddenFeatures={hiddenFeatures} key={'workspace:'+user?.id+':'+assistantGeneration} open={page==='workspace' && !sourceNote} token={token} tasks={available('tasks') ? todos : []} folders={folders} documents={available('documents') ? pdfs : []} documentFolders={pdfFolders} onTasksChange={setTodos} onOpenTask={(task,event)=>{if(!openInTab(event, `tasks/${task._id}`))setSelectedTask(task)}} onStatusChange={updateTodoStatus} onOpenDocument={openDocument} onUpload={()=>{setSelectedPDFFolder('all');setShowPDFUploadModal(true)}} onNavigate={navigate} onOpenCalendarEntry={entry=>{setAssistantCalendarId(entry._id);navigate('calendar')}} onOpenAssistant={()=>setAssistantOpen(true)} keyboardEnabled={!selectedPDF&&!assistantOpen&&!selectedTask&&!showPDFUploadModal&&!showCommandMenu}/>}
        {page==='document-activity' && <DocumentActivityInbox token={token}/>}
        {page==='document-discussion' && (() => {
          const id = /^#\/document-discussion\/([a-f\d]{24})$/i.exec(window.location.hash)?.[1]
          return id ? <DocumentDiscussion key={'document-discussion:'+id} documentId={id} token={token}/>
            : <p role="alert">This document link is unavailable.</p>
        })()}
        {page==='friend-invite' && (() => {
          const secret = /^#\/friend-invite\/([A-Za-z0-9_-]{43})$/.exec(window.location.hash)?.[1] || ''
          return <FriendInvitePage key={'friend-invite:'+secret} token={token} secret={secret} onOpenFriends={() => {
            navigate('account')
            requestAnimationFrame(() => document.getElementById('account-friends-title')?.scrollIntoView({ block: 'start' }))
          }}/>
        })()}
        {page==='shared-calendar-event' && (() => {
          const shareToken = /^#\/shared-calendar-event\/([A-Za-z0-9_-]{43})$/.exec(window.location.hash)?.[1]
          return <SharedCalendarEvent key={shareToken ?? 'invalid'} shareToken={shareToken} token={token} onOpenEvent={id => {
            setAssistantCalendarId(id)
            navigate('calendar')
            fetchPDFs()
          }}/>
        })()}
        {calendarPage}
        {canvasNotice && <div role="status" className="calendar-feedback">{canvasNotice}<button onClick={()=>setCanvasNotice('')} aria-label="Dismiss Canvas sync notice"><X size={15}/></button></div>}
        {page==='cover-letters' && <CoverLettersPage token={token} documents={pdfs} onDocumentsChange={setPdfs} onOpen={openDocument}/>}
        {page==='jobs' && <JobsPage token={token} focusJobId={searchJobId} onJobFocused={()=>setSearchJobId(null)}/>}
        {page==='admin' && <AdminPortal token={token} user={user}/>}
        {page==='suggest-feature' && <FeatureSuggestionsPage token={token} user={user} initialRoute={window.location.hash.split('/')[2]}/>}
        {page==='report-bug' && <BugReportsPage token={token} user={user} initialRoute={window.location.hash.split('/')[2]}/>}
        {page==='roadmap' && <SiteRoadmapPage token={token}/>}
        {page==='analytics' && <AnalyticsPage token={token} onOpenDocument={openDocument}/>}
        {page==='handbook' && <HandbookPage token={token}/>}
        {page==='logbook' && <UpdateLogbookPage token={token}/>}
        {page==='prep' && <PrepPage workspaceLibrary={workspaceStore.library} hiddenFeatures={hiddenFeatures} token={token} documents={pdfs} onDocumentsChange={setPdfs} onOpen={openDocument}/>}
        {page==='resumes' && <ResumesPage hiddenFeatures={hiddenFeatures} token={token} documents={pdfs} onDocumentsChange={setPdfs} onOpen={openDocument}/>}
        {page==='workspace' && sourceNote && <StudyNoteSource target={sourceNote} library={workspaceStore.library} ready={workspaceStore.ready}/>}
        {page==='study' && <StudyPage token={token} tasks={available('tasks') ? todos : []} onTaskCreated={available('tasks') ? registerPinTask : undefined} documents={available('documents') ? pdfs : []} workspaceLibrary={workspaceStore.library}/>}
        {page==='detective-wall' && <DetectiveWalls token={token} userId={user?.id} onTaskCreated={available('tasks') ? registerPinTask : undefined}/>}
        {page==='slide-restyler' && <PresentationRestyler token={token} aiEnabled={user?.aiEnabled!==false}/>}
        {page==='whiteboards' && <Whiteboards token={token} documents={pdfs} onDocumentsChange={setPdfs} onOpen={openDocument}/>}
        {page==='tutorial' && !selectedPDF && !selectedTask && <PlatformTutorial headerAction={sectionNewTab} hiddenFeatures={hiddenFeatures} key={'tutorial:'+user?.id} userId={user?.id}
          startWithPDF={window.location.hash === '#/tutorial/pdf'}/>}
        {page==='bookmarks' && <BookmarksPage token={token} showSuggestions={available('bookmark-suggestions')} key={'bookmarks:'+user?.id} userId={user?.id} tasks={available('tasks') ? todos : []} folders={available('tasks') ? folders : []} documentFolders={available('documents') ? pdfFolders : []} documents={available('documents') ? pdfs : []}/>}
        {page==='shortcuts' && <ShortcutsPage hiddenFeatures={hiddenFeatures} initialQuery={searchShortcutsQuery}/>}
        {page==='visualization' && <TaskVisualization statusLabels={columnNames} token={token} onTasksChange={setTodos} onOpenTask={task => { pendingLibraryTask.current = task; setSelectedFolder('all'); navigate('tasks') }} loading={loading} keyboardEnabled={!selectedPDF&&!assistantOpen} tasks={todos} folders={folders} documents={pdfs} onOpenDocument={openDocument} onStatusChange={updateTodoStatus} onEditTask={task=>{setSelectedFolder('all');navigate('tasks');startEditing(task)}} />}

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <div className="flex items-center justify-between">
              <p className="text-red-400 text-sm flex-1">{error}</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowErrorDetails(!showErrorDetails)}
                  className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded transition-all"
                  title="Toggle error details"
                >
                  <ChevronRight size={16} className={cn("transition-transform", showErrorDetails && "rotate-90")} />
                </button>
                <button
                  onClick={() => { setError(null); setErrorDetails(null); setShowErrorDetails(false); }}
                  className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded transition-all"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            {showErrorDetails && errorDetails && (
              <pre className="mt-3 text-red-300 text-xs bg-red-500/5 p-3 rounded overflow-auto max-h-40 font-mono">
                {errorDetails}
              </pre>
            )}
          </div>
        )}

        {page === 'documents' && <DocumentLibrary loading={libraryLoading} onSimplifyFile={simplifyFile} navigationTarget={searchLibraryTarget} onNavigationHandled={()=>setSearchLibraryTarget(null)} tasks={todos} onOpenTask={task => { setSelectedFolder('all'); if (page === 'tasks') setSelectedTask(task); else { pendingLibraryTask.current = task; navigate('tasks') } }} keyboardEnabled={!selectedPDF&&!assistantOpen} documents={pdfs} folders={pdfFolders} token={token} onOpen={openDocument} onUpload={() => setShowPDFUploadModal(true)} uploadPanel={documentUploadPanel} onDocumentsChange={setPdfs} onFoldersChange={setPdfFolders} selectedFolder={selectedPDFFolder} onSelectFolder={setSelectedPDFFolder} />}

        {page === 'tasks' && <div className="task-view-tabs" aria-label="Task views">
          <button type="button" aria-pressed={taskView==='active'} onClick={()=>setTaskView('active')}>Tasks</button>
          <button type="button" aria-pressed={taskView==='deleted'} onClick={()=>setTaskView('deleted')}>Recently deleted</button>
        </div>}
        {page === 'tasks' && taskView==='deleted' && <TaskDeletionUndo token={token} onRestored={()=>fetchTodos(false)} onRecreate={(recordId,id)=>recreateTask(id,recordId)} recreatingTask={recreatingTask}/>}
        {page === 'tasks' && taskView==='active' && <>
        {/* Folders Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-white">Folders</h2>
            <button
              onClick={() => setShowFolderModal(true)}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all flex items-center gap-2 text-sm"
            >
              <FolderPlus size={16} />
              New Folder
            </button>
          </div>

          {/* Horizontal Folders */}
          <div className="flex gap-3 overflow-x-auto pb-2">
            {/* All Tasks */}
            <button
              onClick={event => { if (!openInTab(event, `tasks/folder/all`)) setSelectedFolder('all') }}
              className={cn(
                "flex-shrink-0 px-4 py-2 rounded-xl transition-all flex items-center gap-2 group text-sm",
                selectedFolder === 'all'
                  ? "bg-slate-800   text-white shadow-lg"
                  : "bg-white/10 text-slate-400 hover:bg-white/20"
              )}
            >
              <Sparkles size={16} />
              <span className="font-medium">All Tasks</span>
              <span className={cn(
                "px-2 py-0.5 rounded-full text-xs",
                selectedFolder === 'all'
                  ? "bg-white/20 text-white"
                  : "bg-white/10 text-slate-400"
              )}>
                {todos.length}
              </span>
            </button>

            <button type="button" aria-pressed={inStarredTasks}
              onClick={event => { if (!openInTab(event, 'tasks/folder/starred')) setSelectedFolder('starred') }}
              className={cn('flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium', inStarredTasks ? 'bg-slate-800 text-white' : 'bg-white/10 text-slate-400 hover:bg-white/20')}>
              <Star size={16} fill={inStarredTasks ? 'currentColor' : 'none'} aria-hidden="true"/>
              Starred <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{todos.filter(task => task.starred).length}</span>
            </button>

            {/* Inbox */}
            <div
              onContextMenu={(e) => handleContextMenu(e, null, true)}
              className="flex-shrink-0"
            >
              <button
                onClick={event => { if (!openInTab(event, `tasks/folder/inbox`)) setSelectedFolder(null) }}
                className={cn(
                  "flex-shrink-0 px-4 py-2 rounded-xl transition-all flex items-center gap-2 group text-sm",
                  selectedFolder === null
                    ? "bg-white/20 text-white"
                    : "bg-white/10 text-slate-400"
                )}
              >
                <Folder size={16} />
                <span className="font-medium">Inbox</span>
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-xs",
                  selectedFolder === null
                    ? "bg-white/20 text-white"
                    : "bg-white/10 text-slate-400"
                )}>
                  {todos.filter(t => !t.folder).length}
                </span>
              </button>
            </div>

            {/* Custom Folders */}
            {folderTree(folders).map((folder) => (
              <div
                key={folder._id}
                onContextMenu={(e) => handleContextMenu(e, folder)}
                className="flex-shrink-0"
              >
                {editingFolder === folder._id ? (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10">
                    <Folder size={16} className="text-slate-400" />
                    <input
                      type="text"
                      value={editFolderName}
                      onChange={(e) => setEditFolderName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') updateFolder(folder._id)
                        if (e.key === 'Escape') {
                          setEditingFolder(null)
                          setEditFolderName('')
                        }
                      }}
                      onBlur={() => updateFolder(folder._id)}
                      className="flex-1 bg-transparent text-white text-sm focus:outline-none"
                      autoFocus
                    />
                  </div>
                ) : (
                  <button
                    onClick={event => { if (!openInTab(event, `tasks/folder/${folder._id}`)) setSelectedFolder(folder._id) }}
                    className={cn(
                      "flex-shrink-0 px-4 py-2 rounded-xl transition-all flex items-center gap-2 group text-sm",
                      selectedFolder === folder._id
                        ? "text-white shadow-lg"
                        : "bg-white/5 text-slate-400 hover:bg-white/10"
                    )}
                    style={{
                      backgroundColor: selectedFolder === folder._id ? '#354253' : undefined,
                      boxShadow: 'none',
                    }}
                  >
                    <Folder size={16} />
                    <span className="font-medium" title={folder.path}>{folder.path}</span>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-xs",
                      selectedFolder === folder._id
                        ? "bg-white/20 text-white"
                        : "bg-white/10 text-slate-400"
                    )}>
                      {todos.filter(t => t.folder === folder._id).length}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteFolder(folder._id)
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/20 rounded transition-all"
                    >
                      <X size={12} />
                    </button>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <FolderHierarchyControls folders={folders} selected={selectedFolder} token={token} base="/api/folders" documents={pdfs} onDocumentsChange={setPdfs} onOpenDocument={openDocument} onFoldersChange={setFolders} onSelect={setSelectedFolder} onCreate={id=>{setNewFolderParent(id);setNewFolderName('');setShowFolderModal(true)}} onDeleteContents={id=>deleteFolder(id,true)} disabled={loading}/>
        {folders.filter(folder=>folder._id===selectedFolder).map(folder=><TaskFolderSharing key={folder._id} folder={folder} token={token}/>)}
        <form onSubmit={addTodo} className="task-create-form mb-6">
          <div className="task-create-fields flex gap-3">
            <input
              ref={inputRef}
              aria-label="Add task"
              disabled={creatingTask}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Add task to ${folders.find(f => f._id === taskDestination)?.name || 'Inbox'}...`}
              className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all focus: text-sm"
            />
            <div className="task-due-input"><label htmlFor="task-scheduled-day">Do on (optional)</label><input id="task-scheduled-day" type="date" disabled={creatingTask} value={scheduledDay} onChange={event=>setScheduledDay(event.target.value)} className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white text-sm"/></div>
            <TaskDueInput disabled={creatingTask} value={dueDate} hasTime={dueHasTime} onChange={setDueDate} onModeChange={(hasTime,value)=>{setDueHasTime(hasTime);setDueDate(value)}}/>
            <button
              type="submit"
              disabled={creatingTask||!input.trim()}
              className="px-5 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-medium transition-all   flex items-center gap-2 shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 text-sm"
            >
              <Plus size={16} className="" />
              {creatingTask?'Adding…':'Add'}
            </button>
          </div>
          <ProgressCreateFields value={newProgress} onChange={value=>{setNewProgress(value);setTaskDatePrompt(null)}} disabled={creatingTask}/>
          {taskDatePrompt&&<div
            ref={taskDatePromptRef}
            className="task-date-suggestion"
            role="group"
            aria-label="Suggested due date"
            aria-describedby="task-date-keyboard-help"
            onKeyDown={event=>{
              if(event.isComposing)return
              if(event.key==='Enter'&&event.repeat){event.preventDefault();return}
              if(event.key==='Escape'){
                event.preventDefault();event.stopPropagation()
                if(!creatingTask){setTaskDatePrompt(null);inputRef.current?.focus()}
                return
              }
              if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return
              event.preventDefault();event.stopPropagation()
              const buttons=[...event.currentTarget.querySelectorAll('button:not(:disabled)')]
              if(!buttons.length)return
              const index=buttons.indexOf(document.activeElement)
              const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1)+buttons.length)%buttons.length
              buttons[next]?.focus({preventScroll:true})
            }}
          >
            <strong>Set a due date from your task?</strong>
            <p>Detected date wording in “{taskDatePrompt.text}”. Choose a date below or create the task without a deadline. Your task text stays unchanged.</p>
            <p id="task-date-keyboard-help">Press Enter to use the focused option. Arrow keys change options. Escape returns to editing. You can also click an option.</p>
            <div>
              {taskDatePrompt.suggestions.map(suggestion=><button key={suggestion.date} type="button" disabled={creatingTask} onClick={()=>createTask(taskDatePrompt,dueHasTime?suggestion.date+'T00:00':suggestion.date,dueHasTime)}>
                Use {dayLabel(suggestion.date,{weekday:'long',month:'short',day:'numeric',year:'numeric'})}{dueHasTime?' at 12 AM':''}
                <small>From “{suggestion.phrase}”</small>{suggestion.explanation&&<small>{suggestion.explanation}</small>}
              </button>)}
            </div>
            <div>
              <button type="button" disabled={creatingTask} onClick={()=>createTask(taskDatePrompt,'',false)}>Create without a due date</button>
              <button type="button" disabled={creatingTask} onClick={()=>{setTaskDatePrompt(null);inputRef.current?.focus()}}>Keep editing</button>
            </div>
          </div>}

        </form>

        <section className="task-page-search" aria-label="Find tasks">
          <label htmlFor="task-page-search">
            Search tasks
            <input
              id="task-page-search"
              ref={taskSearchRef}
              type="search"
              value={taskSearch}
              onChange={event=>setTaskSearch(event.target.value)}
              onKeyDown={event=>{
                if(event.key==='Escape'&&taskSearch){
                  event.preventDefault()
                  event.stopPropagation()
                  setTaskSearch('')
                }
              }}
              placeholder="Search names, descriptions, folders or IDs…"
            />
          </label>
          <label className="task-page-search-scope">
            Search in
            <select value={taskSearchAll?'all':'current'} onChange={event=>setTaskSearchAll(event.target.value==='all')}>
              <option value="all">All folders</option>
              <option value="current">Selected folder</option>
            </select>
          </label>
          <label className="task-page-search-scope">
            Stars
            <select value={inStarredTasks ? 'starred' : taskStarFilter} disabled={inStarredTasks} onChange={event=>setTaskStarFilter(event.target.value)}>
              <option value="all">Any star status</option>
              <option value="starred">Starred only</option>
              <option value="unstarred">Unstarred only</option>
            </select>
          </label>
          {taskSearch&&<button type="button" onClick={()=>{setTaskSearch('');taskSearchRef.current?.focus()}}>Clear search</button>}
          <p role="status">
            {loading?'Loading tasks…':taskSearchTerms.length?`${filteredTodos.length} matching ${filteredTodos.length===1?'task':'tasks'} · Includes completed tasks. Clear search to drag and reorder.`:'Search your tasks here. Press / to focus search.'}
          </p>
        </section>
        {/* Sort Controls */}
        <div className="task-sort-toolbar">
          <div className="task-sort-controls">
            <ArrowUpDown size={16} className="text-slate-400" />
            <label htmlFor="task-sort-field">Sort by</label>
            <select
              id="task-sort-field"
              value={sortBy}
              disabled={savingSort||reordering}
              onChange={e=>saveTaskSort(e.target.value,e.target.value==='dueDate'?'asc':sortOrder)}
              className="task-sort-select"
            >
              <option value="manual">Custom order</option>
              <option value="createdAt">Date created</option>
              <option value="dueDate">Due date</option>
              <option value="completedAt">Date completed</option>
              <option value="text">Name</option>
              <option value="status">Status</option>
            </select>
            <button type="button"
              disabled={sortBy==='manual'||savingSort||reordering}
              onClick={()=>saveTaskSort(sortBy,sortOrder==='asc'?'desc':'asc')}
              className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-all text-slate-400 hover:text-white"
              aria-label={sortOrder === 'asc' ? 'Switch to descending sort' : 'Switch to ascending sort'}
            >
              {sortOrder === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              {sortBy === 'manual' ? 'Manual' : sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            </button>
          </div>
          <label className="task-title-toggle"><input type="checkbox" checked={showFullTaskTitles} onChange={event=>setShowFullTaskTitles(event.target.checked)}/>Show full titles</label>
        </div>

        <p className="task-reorder-hint" role="status">{savingSort?'Saving sort preference…':reordering?'Saving task order…':'Default: earliest due date first, then newest created; tasks without dates come last. Dragging switches to Custom order and saves it to your account. Drag a task above or below another to arrange it. Scroll with your mouse wheel or trackpad, or hold near the top or bottom for automatic scrolling. Drop into another column to change its status.'}</p>
        {!loading&&filteredTodos.length>0&&<div className={cn("task-bulk-actions",filteredTodos.some(task=>selectedTaskIds.has(task._id))&&"has-selection")} role="group" aria-label="Bulk task actions"><label><input type="checkbox" disabled={bulkDeleting} checked={filteredTodos.every(task=>selectedTaskIds.has(task._id))} ref={element=>{if(element)element.indeterminate=filteredTodos.some(task=>selectedTaskIds.has(task._id))&&!filteredTodos.every(task=>selectedTaskIds.has(task._id))}} onChange={event=>setSelectedTaskIds(event.target.checked?new Set(filteredTodos.map(task=>task._id)):new Set())}/>Select all matching tasks</label><span className="task-selection-count" aria-live="polite">{filteredTodos.filter(task=>selectedTaskIds.has(task._id)).length} selected</span><div className="task-selection-actions"><button className="task-selection-delete" type="button" disabled={bulkDeleting||!filteredTodos.some(task=>selectedTaskIds.has(task._id))} onClick={deleteSelectedTasks}><Trash2 size={15}/>{bulkDeleting?'Deleting…':'Delete selected'}</button><button className="task-selection-clear" type="button" disabled={bulkDeleting||!selectedTaskIds.size} onClick={()=>setSelectedTaskIds(new Set())}><X size={14}/>Clear</button></div></div>}
        {stageFolder && <TaskStageSettings key={stageFolder._id} folder={stageFolder} token={token} labels={columnNames} onSave={folder => {
          setFolders(previous => previous.map(item => item._id === folder._id ? folder : item))
          const stages = new Map(folder.stages.map(stage => [stage.id, stage]))
          const reconcile = task => {
            if (!task?.stageId || (task.folder?._id || task.folder) !== folder._id) return task
            const stage = stages.get(task.stageId)
            if (!stage) return { ...task, stageId: null }
            const status = stage.complete ? 'completed' : 'in-progress'
            return status === task.status ? task : { ...task, status, completedAt: stage.complete ? new Date().toISOString() : null }
          }
          setTodos(previous => previous.map(reconcile))
          setSelectedTask(reconcile)
        }}/>}
        {!loading && user?.showTaskStreaks !== false && <TaskStreaks tasks={todos} showContributionGraph={user?.showTaskContributionGraph !== false}/>}
        {loading && !todos.length ? (
          <LoadingSkeleton label="Loading tasks…" />
        ) : filteredTodos.length === 0 && (!boardFolder?.stages?.length || taskSearchTerms.length > 0) ? (
          <div className="text-center py-12">
            <FileText size={34} className="mx-auto mb-4 text-slate-400"/>
            <p className="text-slate-400 text-lg">
              {taskSearchTerms.length ? 'No tasks match your search. Try fewer words, or search all folders.' : inStarredTasks ? 'No starred tasks yet.' : selectedFolder === 'all' ? 'No tasks yet. Add one above!' : selectedFolder ? 'No tasks in this folder yet' : 'No todos yet. Add one above!'}
            </p>
          </div>
        ) : (
          <div className={cn("task-board grid grid-cols-1 gap-4", showInProgressColumn ? "md:grid-cols-3" : "md:grid-cols-2")}>
            {boardStages.map(stage => {
              const stageFor = task => boardFolder && boardStages.some(column => column.id === taskStageId(task)) ? taskStageId(task) : task.status
              const tasks = filteredTodos.filter(task => stageFor(task) === stage.id ||
                (!showInProgressColumn && stage.id === 'todo' && stageFor(task) === 'in-progress'))
              const ordered = stage.complete
                ? getSortedTodos(tasks, ...(completedSort === 'main' ? [] : completedSort.split(':'))) : tasks
              const color = stage.complete ? 'bg-green-500' : stage.id === 'todo' ? 'bg-primary-500' : stage.id === 'in-progress' ? 'bg-yellow-500' : 'bg-sky-500'
              const statusColor = stage.complete ? {
                bg: 'bg-green-500/10', border: 'border border-green-500/20 hover:bg-green-500/15',
                button: 'bg-green-500 border-green-500 text-white hover:bg-green-600', icon: <Check size={16}/>, text: 'text-slate-400 line-through',
              } : stage.id === 'in-progress' ? {
                bg: 'bg-yellow-500/10', border: 'border border-yellow-500/20 hover:bg-yellow-500/15',
                button: 'border-yellow-500 hover:border-yellow-400', icon: <div className="h-3 w-3 rounded-full bg-yellow-500"/>, text: 'text-white',
              } : {
                bg: 'bg-white/10', border: 'border border-white/10 hover:bg-white/15',
                button: 'border-slate-400 hover:border-primary-500', icon: null, text: 'text-white',
              }
              return <div key={stage.id} data-task-status={stage.id} className="min-h-[150px] rounded-2xl p-3">
                <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
                  <span className={cn('h-2 w-2 rounded-full', color)}/>
                  {stage.name}{stage.id === 'todo' && !showInProgressColumn && ' & ' + columnNames['in-progress']} ({tasks.length})
                  {stage.complete && stage.id !== 'completed' && <Check size={15} aria-label="Counts as complete"/>}
                </h2>
                {stage.id === 'completed' && (
                  <label className="task-completed-sort">
                    Sort completed:
                    <select
                      value={completedSort}
                      onChange={event=>setCompletedSort(event.target.value)}
                      className="task-sort-select"
                    >
                      <option value="completedAt:desc">Recently completed · default</option>
                      <option value="main">Follow main sort</option>
                      <option value="completedAt:asc">Oldest completed</option>
                      <option value="dueDate:asc">Due date · earliest first</option>
                      <option value="dueDate:desc">Due date · latest first</option>
                      <option value="createdAt:desc">Newest created</option>
                      <option value="createdAt:asc">Oldest created</option>
                      <option value="text:asc">Name · A–Z</option>
                      <option value="text:desc">Name · Z–A</option>
                      <option value="manual:asc">Custom order</option>
                    </select>
                  </label>
                )}
                <div className="space-y-2">
                  {ordered.length ? (
                    <PaginatedList items={ordered} label={stage.name} pageSize={15}
                      resetKey={JSON.stringify([selectedFolder, taskSearch, taskSearchAll, taskStarFilter, sortBy, sortOrder, stage.complete ? completedSort : null])}>
                      {task => renderTaskCard(task, statusColor)}
                    </PaginatedList>
                  ) :
                    <div className="rounded-xl border-2 border-dashed border-slate-700 py-6 text-center text-sm text-slate-500">Drop tasks here</div>}
                </div>
              </div>
            })}
          </div>
        )}

        {filteredTodos.length > 0 && (
          <div className="mt-6 text-center text-slate-400 text-sm">
            {filteredTodos.filter(t => t.status === 'completed').length} of {filteredTodos.length} completed
          </div>
        )}

        </>}
        {/* Folder Modal */}
        {showFolderModal && (
          <div className="app-inline-panel">
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-md">
              <h3 className="text-2xl font-bold text-white mb-4">Create New Folder</h3>
              <form onSubmit={createFolder}>
                <div className="mb-4"><FolderParentSelect folders={folders} value={newFolderParent} onChange={setNewFolderParent}/></div>
                <div className="mb-4">
                  <label className="block text-slate-400 mb-2 text-sm">Folder Name</label>
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Folder name"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    autoFocus
                  />
                </div>
                <FolderDescriptionInput value={newFolderDescription} onChange={setNewFolderDescription}/>
                <div className="mb-6">
                  <label className="block text-slate-400 mb-2 text-sm">Folder Color</label>
                  <div className="flex gap-3">
                    {['#64788b', '#78808b', '#7c8980', '#978975', '#8d7c7c', '#6d7d80'].map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewFolderColor(color)}
                        className={cn(
                          "w-10 h-10 rounded-full transition-all",
                          newFolderColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowFolderModal(false)}
                    className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-all"
                  >
                    Create Folder
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Profile Modal */}
        {page === 'account' && personalization && <div className="platform-personalization">
          <a className="personalization-back" href="#/account">← Account settings</a>
          <InterfaceAppearanceSettings/>
          <NavigationPersonalization hiddenFeatures={hiddenFeatures} profilePins={workspaceStore.active?.pins} activeWorkspaceProfile={workspaceStore.active?.pins ? workspaceStore.active.name : null}/>
          {available('documents') && <PDFToolbarSettings/>}
          <AccountAIAccess token={token} compact/>
        </div>}
        {page === 'account' && !personalization && (
          <div className="account-page">
            <AccountFriends key={user?.id} token={token}/>
            <AccountSignupReferrals key={'signup-referrals:' + user?.id} token={token} />
            <section className="account-overview account-card" aria-labelledby="account-profile-title">
              <div className="account-profile-heading">
                <h2 id="account-profile-title">Your profile</h2>
                {isAdmin && <AccountAdminBadge/>}
              </div>

              {/* User Info */}
              <div className="account-identity">
                <div className="account-profile-avatar" aria-hidden="true">
                  {user?.username?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <strong>{user?.username}</strong>
                  <p>{user?.email}</p>
                </div>
              </div>

              {/* Stats */}
              <div className="account-profile-stats">
                <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
                    <Target size={16} />
                    <span>Total Tasks</span>
                  </div>
                  <p className="text-3xl font-bold text-white">{getUserStats().total}</p>
                </div>
                <div className="p-4 bg-green-500/10 rounded-xl border border-green-500/20">
                  <div className="flex items-center gap-2 text-green-400 text-sm mb-1">
                    <Trophy size={16} />
                    <span>Completed</span>
                  </div>
                  <p className="text-3xl font-bold text-green-400">{getUserStats().completed}</p>
                </div>
                <div className="p-4 bg-yellow-500/10 rounded-xl border border-yellow-500/20">
                  <div className="flex items-center gap-2 text-yellow-400 text-sm mb-1">
                    <Sparkles size={16} />
                    <span>In Progress</span>
                  </div>
                  <p className="text-3xl font-bold text-yellow-400">{getUserStats().inProgress}</p>
                </div>
                <div className="p-4 bg-primary-500/10 rounded-xl border border-primary-500/20">
                  <div className="flex items-center gap-2 text-primary-400 text-sm mb-1">
                    <Calendar size={16} />
                    <span>To Do</span>
                  </div>
                  <p className="text-3xl font-bold text-primary-400">{getUserStats().todoCount}</p>
                </div>
              </div>

              {/* Completion Rate */}
              <div className="account-completion">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400 text-sm">Completion Rate</span>
                  <span className="text-white font-bold">{getUserStats().completionRate}%</span>
                </div>
                <progress aria-label="Task completion rate" value={getUserStats().completionRate} max={100}/>
              </div>
            </section>

            <section className="account-settings-group" aria-labelledby="account-security-title">
              <h2 id="account-security-title">Security</h2>
              <ChangePasswordSettings token={token}/>
              <AccountSessionsSettings/>
            </section>
            <section className="account-settings-group" aria-labelledby="account-preferences-title">
              <h2 id="account-preferences-title">Preferences</h2>
              <AccountCustomization
                key={unavailablePage ? 'restore-visibility' : 'customization'}
                initialCategory={unavailablePage ? 'visibility' : 'appearance'}
                appearance={<section className="confirmation-settings"><h3>Personalization</h3><p>Change your wallpaper, font, colors, and AI settings for the whole platform.</p><a href="#/account/personalization">Open Personalization</a></section>}
                navigation={<><NavigationSettings hiddenFeatures={hiddenFeatures} activeWorkspaceProfile={workspaceStore.active?.pins ? workspaceStore.active.name : null}/><NavigationMenuSettings hiddenFeatures={hiddenFeatures} profilePins={workspaceStore.active?.pins}/><SectionNewTabSettings/></>}
                visibility={<>
                  {unavailablePage && <p role="status">That section is turned off. You can restore it below.</p>}
                  <FeatureVisibilitySettings isAdmin={isAdmin} onSaved={unavailablePage ? ()=>navigate('account') : undefined}/>
                  <SetupBannerSettings/>
                  <StudyPhoneSettings/>
                </>}
                tasks={<><TaskDisplaySettings/><TaskColumnSettings/></>}
                general={<><BirthdaySettings/><TimeZoneSettings/><ConfirmationSettings/></>}
              />
            </section>
            <section className="account-settings-group" aria-labelledby="account-integrations-title">
              <h2 id="account-integrations-title">Connections and AI</h2>
              <AccountConnections token={token}/>
              <AccountAISettings token={token}/>
              <AccountAIAccess token={token}/>
            </section>
            <section className="account-settings-group" aria-labelledby="account-data-title">
              <h2 id="account-data-title">Data management</h2>
              <SectionLockSettings isAdmin={isAdmin}/>
              <TaskCleanupSettings/>
              <AccountDataExport token={token}/>
              <AccountReset token={token} disabled={syncing || testing || !!selectedPDF} onReset={() => {
                try { localStorage.removeItem('platform-bookmarks:' + user?.id) } catch {}
                window.dispatchEvent(new CustomEvent('workspace-reset',{detail:user?.id}));setAssistantOpen(false);setAssistantStarter(null);setAssistantGeneration(previous=>previous+1);setAssistantCalendarId(null)
                try { pdfs.forEach(file => sessionStorage.removeItem(`document-draft:${file._id}`)) } catch { /* Storage may be unavailable. */ }
                setScheduledDay('');setTaskSearch('');setTaskSearchAll(true);setSortBy('dueDate');setSortOrder('asc');updatePreferences({taskSortBy:'dueDate',taskSortOrder:'asc'});setTodos([]); setFolders([]); setPdfs([]); setPdfFolders([])
                setSelectedFolder(null); setSelectedPDFFolder('all'); setSelectedTask(null); setSelectedPDF(null)
                setExpandedTodos(new Set()); setEditingTodos(new Set()); setEditData({}); editRefs.current = {}
                setInput(''); setDueDate(''); setSortBy('createdAt'); setSortOrder('desc')
                setCanvasNotice(''); setCanvasUrl(''); setCanvasToken(''); setCanvasStatus({ hasCredentials: false, canvasUrl: null, lastCanvasSync: null }); setIcsFile(null)
                setContextMenu(null); setError(null); setErrorDetails(null); setShowErrorDetails(false); setShowPDFUploadModal(false)
                setShowFolderModal(false); setEditingFolder(null); setEditFolderName(''); setNewFolderName(''); setNewFolderColor('#64788b')
                setCommandInput(''); setShowCommandMenu(false); pendingLibraryTask.current = null
              }} />

            </section>
          </div>
        )}

        {/* Canvas Integration Modal */}
        {page === 'canvas' && (
          <div className="app-inline-panel space-y-6" data-canvas-import>
            <section className="rounded-2xl border border-white/10 bg-slate-900 p-6" aria-labelledby="canvas-connection-title">
              <h2 id="canvas-connection-title" className="text-xl font-semibold">Connect to Canvas</h2>
              <p className="my-3 text-sm text-slate-300">Enter your school’s Canvas URL and a personal access token from Canvas Account → Settings, if your school allows tokens. Sync Canvas to import assignments and estimate your workload.</p>
              <form className="space-y-3" onSubmit={saveCanvasCredentials}>
                <label className="block">School Canvas URL
                  <input className="mt-1 block w-full max-w-lg rounded-lg border border-white/10 bg-white/5 p-2" type="url" value={canvasUrl} onChange={event => setCanvasUrl(event.target.value)} placeholder="https://your-school.instructure.com" required disabled={syncing || testing}/>
                </label>
                <label className="block">Canvas access token
                  <input className="mt-1 block w-full max-w-lg rounded-lg border border-white/10 bg-white/5 p-2" type="password" autoComplete="off" value={canvasToken} onChange={event => setCanvasToken(event.target.value)} required disabled={syncing || testing}/>
                </label>
                <div className="flex flex-wrap gap-3">
                  <button type="submit" className="rounded-lg bg-purple-700 px-4 py-2 disabled:opacity-50" disabled={syncing || testing}>Save connection</button>
                  <button type="button" className="rounded-lg border border-white/10 px-4 py-2 disabled:opacity-50" disabled={syncing || testing || !canvasUrl || !canvasToken} onClick={testCanvasConnection}>{testing ? 'Testing…' : 'Test connection'}</button>
                  <button type="button" className="rounded-lg border border-white/10 px-4 py-2 disabled:opacity-50" disabled={syncing || testing || !canvasStatus?.hasCredentials} onClick={syncCanvas}>Sync Canvas</button>
                </div>
              </form>
              {canvasStatus?.hasCredentials && <p className="mt-3 text-sm text-slate-300">Saved connection: {canvasStatus.canvasUrl}{canvasStatus.lastCanvasSync && ' · Last sync ' + new Date(canvasStatus.lastCanvasSync).toLocaleString()}</p>}
              {canvasStatus?.hasCredentials && <button type="button" className="mt-3 rounded-lg border border-white/10 px-4 py-2 disabled:opacity-50" disabled={syncing || testing} onClick={disconnectCanvas}>Disconnect Canvas</button>}
            </section>
            <CanvasWorkload tasks={todos} onOpenTask={setSelectedTask}/>
            <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white">Import Calendar</h3>
                <button
                  onClick={() => navigate('tasks')}
                  className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <form data-ics-import onSubmit={importCalendar} className="space-y-4">
                <div>
                  <label className="block text-slate-400 text-sm mb-2">ICS Calendar File</label>
                  <input
                    type="file"
                    accept=".ics"
                    onChange={(e) => setIcsFile(e.target.files[0])}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                  <p className="text-slate-500 text-xs mt-1">
                    Export your Canvas calendar as an ICS file from Canvas → Calendar → Export
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={syncing}
                  className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-xl transition-all font-medium flex items-center justify-center gap-2"
                >
                  {syncing ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      Importing...
                    </>
                  ) : (
                    <>
                      <RefreshCw size={18} />
                      Import Calendar
                    </>
                  )}
                </button>
              </form>

              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-slate-400 text-xs text-center">
                  To export your Canvas calendar: Go to Canvas → Calendar → Export Calendar
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Command Menu */}
        {available('commands') && showCommandMenu && (
          <div className="app-inline-panel">
            <div role="region" aria-label="Command Menu" className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-md max-h-[85dvh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-white">Command Menu</h3>
                  <kbd className="text-xs text-slate-400">{SHORTCUTS.find(shortcut => shortcut.id === 'commands')?.keys}</kbd>
                </div>
                <button
                  aria-label="Close Command Menu"
                  onClick={() => setShowCommandMenu(false)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              {commandNotice&&<p role="status" className="mb-4 text-sm text-slate-300">{commandNotice}</p>}
              <nav aria-label="Quick navigation" className="mb-4 flex flex-wrap gap-2">
                {[['tasks', 'Tasks'], ['calendar', 'Calendar'], ['documents', 'Documents'], ['workspace', 'Workspace']]
                  .filter(([route]) => available(route))
                  .map(([route, label]) => <a key={route} href={`#/${route}`} onClick={() => setShowCommandMenu(false)}
                    className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/10">{label}</a>)}
              </nav>
              <section aria-label="Hidden pages" className="mb-5 space-y-2"><h4 className="text-sm font-medium text-slate-300">Hidden pages</h4>{hiddenPages.map(item=><button key={item.route} type="button" onClick={()=>executeCommand(`open ${item.route}`)} className="w-full rounded-lg border border-white/10 bg-white/5 p-3 text-left text-slate-200 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-400"><strong className="block text-sm">{item.label}</strong><span className="block text-xs text-slate-400">{item.description}</span><code className="mt-1 block text-xs">open {item.route} · /#/{item.route}</code></button>)}</section>
              <form onSubmit={handleCommandSubmit} className="space-y-4">
                <div>
                  <label htmlFor="workspace-command" className="block text-slate-400 text-sm mb-2">Enter Command</label>
                  <input
                    ref={commandInputRef}
                    id="workspace-command"
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    placeholder="Try search essay, open logbook, or help"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-500"
                    autoComplete="off"
                  />
                </div>

                {commandTaskSearch&&<section aria-label="Task search results" className="rounded-xl border border-white/10 bg-white/5 p-3"><p role="status" className="mb-2 text-xs text-slate-400">{loading?'Loading tasks…':!commandTaskQuery?'Enter a task name, description, folder or ID.':`${commandTaskResults.length} matching tasks across all folders, including completed tasks.`}</p>{!loading&&commandTaskQuery&&<div className="max-h-64 space-y-2 overflow-y-auto">{commandTaskResults.slice(0,50).map(task=>{const folder=folders.find(folder=>folder._id===(task.folder?._id||task.folder));return <button key={task._id} type="button" onClick={()=>openCommandTask(task)} className="block w-full rounded-lg border border-white/10 p-3 text-left hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-400"><strong className="block break-words text-sm text-slate-200">{task.text}</strong><span className="mt-1 block text-xs text-slate-400">{folder?.name||'Inbox'} · {taskStageLabel(task, folders, columnNames)} · {taskDueLabel(task)}</span></button>})}{!commandTaskResults.length&&<p className="text-sm text-slate-300">No tasks match. Try fewer words or a different name.</p>}{commandTaskResults.length>50&&<p className="text-xs text-slate-400">Showing the first 50 matches. Refine your search to find a specific task.</p>}</div>}</section>}
                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-slate-400 text-xs mb-2 font-medium">Available Commands:</p>
                  <ul className="text-slate-300 text-xs space-y-1">
                    <li><code className="text-slate-200">search [text]</code> - Find and open a task (also: find, task)</li>
                    {isAdmin && <li><code className="text-slate-200">admin stats</code> - Open advanced statistics (also: admin-stats)</li>}
                    <li><code className="text-slate-200">help</code> - Show all commands</li>
                    <li><code className="text-slate-200">pages / hidden</code> - List hidden pages</li>
                    <li><code className="text-slate-200">open [page]</code> - Open a hidden page</li>
                    <li><code className="text-slate-200">clear</code> - Clear error messages</li>
                    <li><code className="text-slate-200">sort [date/due/name/status]</code> - Sort tasks</li>
                    <li><code className="text-slate-200">folder [name]</code> - Switch to folder</li>
                    <li><code className="text-slate-200">all</code> - Show all tasks</li>
                    <li><code className="text-slate-200">inbox</code> - Show inbox</li>
                    <li><code className="text-slate-200">del [x]</code> - Delete last x tasks</li>
                  </ul>
                </div>

                <button
                  type="submit"
                  className="w-full px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-all font-medium"
                >
                  Execute
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Task Detail Modal */}
        {available('tasks') && selectedTask && (
          <div className="app-inline-panel">
            <div className="task-detail-modal bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white">Task Details</h3>
                <button
                  onClick={() => setSelectedTask(null)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Task Title */}
              <div className="mb-6">
                <label className="block text-slate-400 text-sm mb-2">Task Name</label>
                <p className="text-xl text-white font-medium">{selectedTask.text}</p>
              </div>

              {/* Status */}
              <div className="mb-6">
                <label className="block text-sm text-slate-400">
                  Stage
                  <select className="mt-2 block w-full rounded-lg border border-white/10 bg-slate-800 p-2 text-white"
                    value={taskStageId(selectedTask)} disabled={updatingStatusIds.has(selectedTask._id)}
                    onChange={event => updateTodoStatus(selectedTask._id, event.target.value)}>
                    {taskStages(taskFolder(selectedTask, folders), columnNames).map(stage =>
                      <option key={stage.id} value={stage.id}>{stage.name}{stage.complete && stage.id !== 'completed' ? ' (counts as complete)' : ''}</option>
                    )}
                  </select>
                </label>
              </div>

              <TaskProgress key={`progress:${selectedTask._id}`} task={todos.find(task=>task._id===selectedTask._id)||selectedTask} token={token} onSaved={saveProgressTask}/>
              {/* Description */}
              <div className="mb-6">
                <label className="block text-slate-400 text-sm mb-2">Description</label>
                <TaskDescription text={selectedTask.description || 'No description'} documents={pdfs} onOpen={openDocument} />
                <TaskDependencies key={`dependencies:${selectedTask._id}`} taskId={selectedTask._id} tasks={todos} token={token} onTasksChange={setTodos} onOpenTask={setSelectedTask} />
                <TaskAttachments onSimplifyFile={simplifyFile} key={selectedTask._id} taskId={selectedTask._id} links={selectedTask.links} onLinksChange={links=>updateTaskLinks(selectedTask._id, links)} documents={pdfs} folders={pdfFolders} token={token} onDocumentsChange={setPdfs} onOpen={openDocument} onLibrary={() => { setSelectedPDFFolder('all'); navigate('documents') }} />
              </div>

              {selectedTask.canvasType === 'assignment' && <section className="mb-6" aria-label="Canvas assignment details">
                <h3 className="mb-2 font-semibold">Canvas assignment</h3>
                <p className="text-sm text-slate-300">{selectedTask.canvasEstimate
                  ? canvasEstimateLabel(selectedTask.canvasEstimate) + ' estimated. ' + selectedTask.canvasEstimate.reason
                  : selectedTask.canvasInstructions === undefined ? 'Sync Canvas to check for an estimate.' : 'No time estimate available.'}</p>
                {selectedTask.canvasInstructions && <details className="mt-2">
                  <summary>Latest instructions from Canvas</summary>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm">{selectedTask.canvasInstructions}</p>
                </details>}
              </section>}
              {selectedTask.canvasType!=='calendar_event'&&<TaskSchedule task={selectedTask} token={token} onSaved={updated=>{setTodos(previous=>previous.map(task=>task._id===updated._id?updated:task));setSelectedTask(updated)}}/>}
              {/* Due Date */}
              <div className="mb-6">
                <label className="block text-slate-400 text-sm mb-2">Due Date</label>
                <p className="text-slate-300 text-sm">
                  {selectedTask.dueDate
                    ? taskDueLabel(selectedTask,true)
                    : 'No due date'}
                </p>
                {taskStarButton(todos.find(task => task._id === selectedTask._id) || selectedTask)}
                {overdueWarning(todos.find(task => task._id === selectedTask._id) || selectedTask)}
              </div>


              {/* Created Date */}
              <div className="mb-6">
                <label className="block text-slate-400 text-sm mb-2">Created</label>
                <p className="text-slate-300 text-sm">
                  {new Date(selectedTask.createdAt).toLocaleDateString()} at {new Date(selectedTask.createdAt).toLocaleTimeString()}
                </p>
              </div>

              {/* Completed Date */}
              {selectedTask.completedAt && (
                <div className="mb-6">
                  <label className="block text-slate-400 text-sm mb-2">Completed</label>
                  <p className="text-green-400 text-sm">
                    {new Date(selectedTask.completedAt).toLocaleDateString()} at {new Date(selectedTask.completedAt).toLocaleTimeString()}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSelectedTask(null)
                    startEditing(selectedTask)
                  }}
                  className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Edit2 size={18} />
                  Edit
                </button>
                <button
                  onClick={() => {
                    deleteTodo(selectedTask._id)
                    setSelectedTask(null)
                  }}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Trash2 size={18} />
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Context Menu */}
        {contextMenu && (
          <div
            className="context-menu app-inline-panel bg-slate-800 border border-white/10 rounded-lg shadow-xl z-50 py-1 min-w-[150px]"
            style={{
              left: contextMenu.x,
              top: contextMenu.y,
              maxHeight: '80vh',
              overflowY: 'auto'
            }}
          >
            {contextMenu.isInbox ? (
              <>
                <button
                  onClick={() => clearInbox(null)}
                  className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear All
                </button>
                <button
                  onClick={() => clearInbox('todo')}
                  className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-white/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear {columnNames.todo}
                </button>
                <button
                  onClick={() => clearInbox('in-progress')}
                  className="w-full px-4 py-2 text-left text-sm text-yellow-400 hover:bg-yellow-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear {columnNames['in-progress']}
                </button>
                <button
                  onClick={() => clearInbox('completed')}
                  className="w-full px-4 py-2 text-left text-sm text-green-400 hover:bg-green-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear {columnNames.completed}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => startEditingFolder(contextMenu.folder)}
                  className="w-full px-4 py-2 text-left text-sm text-white hover:bg-white/10 flex items-center gap-2 transition-colors"
                >
                  <Edit2 size={14} />
                  Rename
                </button>
                <button
                  onClick={() => deleteAllTasksInFolder(contextMenu.folder._id, null)}
                  className="w-full px-4 py-2 text-left text-sm text-orange-400 hover:bg-orange-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear All
                </button>
                <button
                  onClick={() => deleteAllTasksInFolder(contextMenu.folder._id, 'todo')}
                  className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-white/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear {columnNames.todo}
                </button>
                <button
                  onClick={() => deleteAllTasksInFolder(contextMenu.folder._id, 'in-progress')}
                  className="w-full px-4 py-2 text-left text-sm text-yellow-400 hover:bg-yellow-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear {columnNames['in-progress']}
                </button>
                <button
                  onClick={() => deleteAllTasksInFolder(contextMenu.folder._id, 'completed')}
                  className="w-full px-4 py-2 text-left text-sm text-green-400 hover:bg-green-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Clear {columnNames.completed}
                </button>
                <button
                  onClick={() => deleteFolder(contextMenu.folder._id)}
                  className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Remove folder · keep tasks
                </button>
                <button
                  onClick={() => deleteFolder(contextMenu.folder._id, true)}
                  className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={14} />
                  Delete folder and contents
                </button>
              </>
            )}
          </div>
        )}

        {/* PDF Upload Modal */}
        {available('documents') && handoffPage === page && <AssignmentHandoff token={token} tasks={available('tasks') ? todos : []}
          documents={pdfs} onClose={() => setHandoffPage(null)} onShare={file => {
            setPdfs(previous => [file, ...previous.filter(item => item._id !== file._id)])
            setHandoffPage(null)
            setHandoffFile({ file, page })
          }}/>}
        {available('documents') && handoffFile?.page === page && <DocumentShareLink file={handoffFile.file} token={token} onClose={() => setHandoffFile(null)}/>}
        {page !== 'documents' && documentUploadPanel}

        {available('assistant')&&!selectedPDF&&!assistantOpen&&page!=='assistant'&&<button data-assistant-ui type="button" className="assistant-launcher" onClick={()=>setAssistantOpen(true)} aria-expanded={false} aria-label="Open workspace assistant"><span>Ask assistant</span><kbd>Alt + J</kbd></button>}
        {available('assistant') && (assistantRequested || assistantVisited) && <AssistantChat starter={assistantStarter} onStarterHandled={starter => setAssistantStarter(previous => previous === starter ? null : previous)} portalTarget={editorAssistantHost} key={`${user?.id}:${assistantGeneration}`} open={assistantOpen||(page==='assistant'&&!selectedPDF)} mode={page==='assistant'&&!selectedPDF?'page':'panel'} routeConversationId={assistantRouteId} onConversationChange={id=>{if(page!=='assistant')return;const hash=id?'#/assistant/'+id:'#/assistant';window.history.replaceState(null,'',hash);setAssistantRouteId(id)}} onOpenPage={()=>{setAssistantOpen(false);navigate('assistant')}} documents={pdfs} onDocumentsChange={setPdfs} onClose={()=>setAssistantOpen(false)} token={token} section={page} documentId={selectedPDF} documentName={pdfs.find(file=>file._id===selectedPDF)?.name} onOpenSource={openAssistantSource}/>}

        <footer className="platform-legal-footer"><a href="#/landing" target="_blank" rel="noopener noreferrer">Landing page (new tab)</a><span aria-hidden="true"> · </span><a href="#/brochure">Feature brochure</a><span aria-hidden="true"> · </span><a href={`#/suggest-feature/${encodeURIComponent(page)}`}>Suggest a feature</a><span aria-hidden="true"> · </span><a href={`#/report-bug/${encodeURIComponent(page)}`}>Report a bug</a><span aria-hidden="true"> · </span><a href="#/terms">Terms and Conditions</a><span aria-hidden="true"> · </span><a href="#/privacy">Privacy Policy</a></footer>
        <StudyPhone key={'phone:'+user?.id+':'+assistantGeneration} userId={user?.id} token={token} tasks={todos} enabled={user?.studyPhoneEnabled!==false}/>
        {available('calendar') && available('calendar-reminders') && <CalendarReminderNotifications key={'calendar-reminders:'+user?.id} userId={user?.id} token={token} onOpen={selectedPDF?undefined:id=>{setAssistantCalendarId(id);navigate('calendar')}}/>}
        {/* PDF Editor */}
        {available('documents') && selectedPDF && (() => {
          const focusPin = available('whiteboards') && pinRoute?.boardId === selectedPDF && pinRoute.page === 'documents' ? pinRoute.noteId : null
          const editor = <DocumentEditor
            documentSummary={pdfs.find(file => file._id === selectedPDF)}
            openingRequest={pdfOpeningRequest.current?.id === selectedPDF && pdfOpeningRequest.current.token === token
              ? pdfOpeningRequest.current.request : null}
            onTaskCreated={task=>setTodos(previous=>[task,...previous.filter(item=>item._id!==task._id)])}
            assistantOpen={assistantOpen}
            onToggleAssistant={available('assistant') ? ()=>setAssistantOpen(previous=>!previous) : undefined}
            hiddenFeatures={hiddenFeatures}
            onAssistantHost={setEditorAssistantHost}
            onOpenTutorial={() => {
              setSelectedPDF(null)
              setAssistantOpen(false)
              navigate('tutorial/pdf')
              fetchPDFs()
            }}
            key={selectedPDF}
            onMetadataSaved={metadata => setPdfs(previous => previous.map(file =>
              file._id === metadata._id ? { ...file, ...metadata } : file
            ))}
            onCleanCopy={(copy, originalUpdatedAt) => {
              setPdfs(previous => [copy, ...previous.map(file =>
                originalUpdatedAt && file._id === selectedPDF ? { ...file, updatedAt: originalUpdatedAt } : file
              )])
              setSelectedPDF(copy._id)
            }}
            renderFolderNavigation={(leave, disabled) => (
              <DocumentFolderNavigation
                documentId={selectedPDF}
                documents={pdfs}
                folders={pdfFolders}
                disabled={disabled}
                onOpenDocument={(id, event) => {
                  if (!openInTab(event, documentRoute(id))) return leave(() => setSelectedPDF(id))
                }}
                token={token}
                onFileCreated={file => setPdfs(previous => [file, ...previous.filter(item => item._id !== file._id)])}
                onOpenFolder={(id,event) => {
                  if (openInTab(event, `documents/folder/${id || 'inbox'}`)) return
                  return leave(() => {
                  setSelectedPDFFolder(id)
                  setSelectedPDF(null)
                  navigate('documents')
                  fetchPDFs()
                  })
                }}
              />
            )}
            pdfId={selectedPDF}
            focusPin={focusPin}
            focusPage={sourcePdf?.documentId === selectedPDF ? sourcePdf.page : null}
            onClose={() => { setSelectedPDF(null); fetchPDFs() }}
            token={token}
          />
          return focusPin ? <BoardPinWhiteboard key={selectedPDF} boardId={selectedPDF} focusPin={focusPin} token={token}
            hiddenFeatures={hiddenFeatures} onTaskCreated={registerPinTask} onClose={() => setSelectedPDF(null)}>{editor}</BoardPinWhiteboard> : editor
        })()}

        </SectionLock>
      </div>
    </div>
  )
}

export default App


