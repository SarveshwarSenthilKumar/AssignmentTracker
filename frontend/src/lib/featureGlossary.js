import { featureVisible } from './featureVisibility'

const groups = [
  ['Tasks and teamwork', [
    ['handoff', 'Assignment handoff', 'tasks', 'Create handoff on Tasks or Documents',
      'A ZIP you can give someone when they take over or review an assignment. It contains the tasks, saved files and notes you select, plus a message for the recipient. Preview the exact contents before sharing. Separate PDF annotations are excluded.', 'package transfer recipient bundle'],
    ['task-stage', 'Task stage', 'tasks', 'Tasks → folder workflow settings',
      'A column that describes where work stands, such as In Review. Each folder can have its own stages and choose which stages count as finished.', 'custom workflow columns status completed'],
    ['prerequisite', 'Prerequisite', 'tasks', 'Open a task → linked prerequisites',
      'A task that should be finished before another task can move forward. For example, gather sources before writing the report.', 'dependency blocked depends on'],
    ['milestone', 'Progress milestone', 'tasks', 'Open a task → progress tracking',
      'A smaller target on the way to finishing a task, such as reaching five pages of a ten-page reading goal.', 'target tracker'],
    ['folder-share', 'Shared task folder', 'tasks', 'Tasks → select a folder → Share',
      'A folder someone else can open with the permissions granted by its owner. Copying a link to someone else’s folder preserves its access rules.', 'reshare invite access'],
    ['actionable-pin', 'Create task from sticky note', 'detective-wall', 'Select a sticky note on a Detective Wall or whiteboard → Create task',
      'Turns a board note into a task and adds a link back to the original note, so you can find the context later.', 'actionable pin convert board'],
    ['friend-invite', 'Friend invitation', 'account', 'Account → Friends',
      'A request to connect with someone by username, email, or invitation link. You can include a message. Connecting makes the person easier to find when sharing a file.', 'friend request invite link sharing'],
  ]],
  ['Sharing and calendar', [
    ['activity-inbox', 'Shared-file activity', 'document-activity', 'Documents → Shared-file activity',
      'An inbox for new shares, access changes, and comments. Open an item to jump to the relevant file or discussion.', 'shared file activity inbox notifications'],
    ['audience-link', 'Audience-specific document link', 'documents', 'Documents → Share → link options',
      'A separate link for a particular group. It can have its own message, permissions, and expiration. You can revoke it independently of other links.', 'sharing audience access expiration revoke'],
    ['viewer-editor', 'Viewer and Editor access', 'documents', 'Document → Share',
      'A Viewer can open the shared item. An Editor can also make supported changes. Pick the role that matches what the recipient needs to do.', 'permission read only collaborator'],
    ['event-copy', 'Shared calendar event', 'calendar', 'Open a calendar event → sharing controls',
      'A link that lets someone add their own copy of a calendar event, including the details available in the sharing preview.', 'copy appointment media attachment invite'],
    ['event-update', 'Compare event updates', 'calendar', 'Open a copied event → Check for updates',
      'Compares your copy with the original shared event. You choose which changes to apply to your copy, such as a revised time or location.', 'sync copied event original recipient'],
    ['recurrence', 'Recurrence', 'calendar', 'Calendar → Appointment',
      'How often an event repeats, such as every Monday. When editing a series, check which occurrences your change will affect.', 'repeating recurring series appointment'],
    ['meeting-notes', 'Meeting notes', 'calendar', 'Calendar → open an appointment',
      'Space on an event for an agenda, decisions, or follow-up items. Use it to keep notes alongside the time and location.', 'meeting appointment description notes'],
    ['ics', 'ICS file', 'canvas', 'Canvas integration → ICS import',
      'A calendar file used to move dates and events between apps. Use a Canvas calendar export to bring in dates when a direct school connection is unavailable.', 'ical canvas calendar import file'],
    ['sports-season', 'Sports season import', 'calendar', 'Calendar → Import a sports season',
      'A way to preview published Formula 1 sessions or an NBA or NFL team’s regular-season games and add the ones you choose. Schedule changes do not update imported events automatically.', 'espn formula one f1 nba nfl basketball football'],
  ]],
  ['Documents, boards and slides', [
    ['annotation', 'Annotation', 'documents', 'Open a PDF → annotation toolbar',
      'Something you add on top of a document, such as ink, highlights, text, or a sticky note. Use Download annotated PDF to include those marks in an exported copy.', 'markup handwriting pen highlight'],
    ['annotation-kit', 'Annotation kit', 'documents', 'PDF toolbar → Annotation kits',
      'A named set of favorite pens, highlighters, note styles, and inserts. Switch kits to reuse the same tools across documents.', 'brush preset stamp style math reference'],
    ['compact-toolbar', 'Shrink and Customize toolbar', 'documents', 'PDF toolbar → Shrink → gear icon',
      'Shrink puts your PDF tools in a compact row. Open the gear to choose which tools stay visible, then use Expand whenever you need the full toolbar.', 'collapsed compact pin tools gear restore defaults'],
    ['free-zoom', 'Free zoom', 'documents', 'PDF toolbar → View → Free zoom',
      'Zooms around the pointer or pinch gesture and lets you pan without automatically changing the page you’re editing. Select the page you want to edit.', 'pinch cursor pan fit width snap'],
    ['checkpoint', 'Reading checkpoint', 'documents', 'PDF toolbar → Reading checkpoints',
      'A named bookmark inside a PDF that remembers a page and a position. Save “Resume here” to return to the same spot later.', 'resume position page bookmark review'],
    ['revision', 'Compare revisions', 'documents', 'Open a document → History → Compare revisions',
      'Shows two saved versions side by side and highlights supported changes to text, annotations, or pages.', 'version diff compare edit history'],
    ['quick-action', 'PDF quick actions', 'documents', 'Editable PDF → Quick actions, or press N outside a text field',
      'A menu for creating a task or calendar event while you work on a PDF. It also offers shortcuts to Tasks, Calendar, and Workspace.', 'appointment create keyboard shortcut'],
    ['graph', 'Generate Graph and scientific keypad', 'documents', 'PDF toolbar → More tools → graph or calculator',
      'Plot an equation or calculate a result. Tap the scientific keys for trigonometry, roots, constants, or logarithms. Sine, cosine, and tangent use radians.', 'sin cos tan pi inverse trig radians maths symbols'],
    ['presentation-stop', 'Presentation stop', 'whiteboards', 'Open a board → Presentation stops',
      'A saved view of part of a board, including its position and zoom. Arrange several stops to guide someone through different parts of the board.', 'walkthrough zoom checkpoint detective wall'],
    ['fictional-case', 'Sample Detective Wall case', 'detective-wall', 'Detective Wall → Sample boards',
      'A prebuilt mystery you can explore and rearrange. Choose an original case or a familiar mystery, then adjust the amount of evidence and connections.', 'fake board iconic famous mystery source credits'],
    ['slide-restyler', 'Slide Restyler', 'slide-restyler', 'Tools → Slide Restyler',
      'Applies a new visual design to an uploaded PowerPoint. Pick a preset, customize it, or use an optional AI design brief. Preview the restyled deck before downloading the editable PPTX.', 'powerpoint presentation redesign template ai'],
    ['slide-transcript', 'Slide transcript', 'slide-restyler', 'Slide Restyler → Slide transcript',
      'Copies slide text and speaker notes into plain text in slide order. Include or hide the generated slide and note labels, then copy or download the transcript.', 'powerpoint extract headings speaker notes txt'],
    ['offline-copy', 'Make available offline', 'documents', 'Documents → More → Make available offline',
      'Saves a device copy of a supported file for use without internet. Reconnect to sync supported edits and check the offline panel for conflicts.', 'offline pin sync local draft'],
  ]],
  ['Study and AI', [
    ['review-queue', 'Review queue', 'study', 'Question bank → Review queue',
      'A list of questions ready to practice. Your confidence rating helps set the next review date, so difficult questions can come back sooner.', 'spaced repetition confidence flashcards due'],
    ['study-source', 'Question source', 'study', 'Question bank → edit a question → source',
      'A link from a study question to the original PDF page or note section. Use it to check the explanation after you try answering.', 'source link reference pdf page notes'],
    ['weakness-practice', 'Practice weaknesses', 'study', 'Question bank → practice tools',
      'Uses review history and weaker areas to suggest targeted questions. AI feedback can help explain mistakes or suggest what to practice next.', 'ai grading targeted questions weak topics'],
    ['simplify-file', 'Simplify with AI', 'documents', 'Documents → More → Simplify with AI',
      'Uses a prompt you write to turn a selected file into something easier to digest, such as a summary or study outline. Review the draft against the original.', 'summarize attachment digestible explain gemini'],
    ['gemini', 'Gemini key and AI access', 'account', 'Account → AI settings and AI access',
      'A Gemini key connects the AI provider. AI access settings control which AI features can run and what account content they can use.', 'api key permissions assistant provider'],
    ['cold-email', 'Cold email research level', 'prep', 'Prep → Cold email → Company research',
      'A cold email introduces you to someone you have not contacted before. The research level controls how many company pages the draft can draw from, including an option to skip research.', 'outreach company quick standard thorough'],
  ]],
  ['Workspace and settings', [
    ['workspace-profile', 'Workspace profile', 'workspace', 'Workspace → profile controls',
      'A saved workspace setup for a particular kind of work. Switch profiles to return to your layout and pinned pages for class, exam prep, or job applications.', 'layout preset pinned windows tools'],
    ['saved-search', 'Saved search', 'global-search', 'Global Search → Save search',
      'A named combination of search words and filters, such as “Overdue labs.” Pin it to repeat the same search in one click.', 'saved filter pinned lookup ctrl k'],
    ['bookmarks', 'Bookmark and bookmark folder', 'bookmarks', 'Tools → Bookmarks',
      'A saved link you can organize into folders. Bookmark suggestions surface links from your workspace, and import and export let you bring links in or take them elsewhere.', 'favorites links suggestions import export'],
    ['favicon', 'Favicon', 'account/personalization', 'Personalization → Browser tab icon, or Tools → Tab icon color',
      'The small picture in a browser tab. Set it to match the current page or change a page’s icon color to tell tabs apart.', 'browser tab icon colour'],
    ['personalization', 'Personalization preview', 'account/personalization', 'Account menu → Personalization',
      'A sample workspace that shows your appearance choices before you save. Switch between Draft and Saved to compare colors, fonts, wallpaper, and spacing.', 'theme dark light device wallpaper accent'],
    ['zen-mode', 'Zen mode', 'documents', 'PDF toolbar → View → Zen mode',
      'Hides most editor controls so the file takes center stage. Use Exit Zen or Escape to bring the controls back.', 'focus distraction fullscreen'],
  ]],
]

export const featureGlossary = groups.flatMap(([group, terms]) =>
  terms.map(([id, title, route, location, definition, aliases]) => ({ group, id, title, route, location, definition, aliases })))

const words = value => value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
const featureGates = {
  'activity-inbox': 'documents', 'event-copy': 'calendar-sharing', 'event-update': 'calendar-sharing',
  'quick-action': 'pdf-quick-actions', 'cold-email': 'cold-emails', 'actionable-pin': 'tasks',
}

export function findFeatureTerms(query, hiddenFeatures) {
  const terms = words(query)
  return featureGlossary.filter(item => featureVisible(hiddenFeatures, item.route) &&
    (!featureGates[item.id] || featureVisible(hiddenFeatures, featureGates[item.id])) &&
    terms.every(term => words(item.title + ' ' + item.aliases + ' ' + item.definition).some(word => word.startsWith(term))))
}
