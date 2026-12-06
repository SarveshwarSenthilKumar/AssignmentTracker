export const tutorialWelcomeDuration = 3 * 24 * 60 * 60 * 1000

export const tutorialTopics = [
  ['Getting started', [
    ['home', 'Start with Home', 'home', 'Home', [
      'Check the focus list and upcoming schedule to decide what needs attention. Open any task or recent document to resume work.',
      'Use Customize stats to choose the numbers you want on your dashboard. Use the new task and upload actions to start work directly from Home.'
    ], 'Choose one dashboard stat and open a task from your focus list.'],
    ['navigation', 'Navigation, search and fullscreen', 'shortcuts', 'Keyboard shortcuts', [
      'Use the main navigation for Home, Workspace, Tasks, Calendar and Documents. Open Career or Tools for the remaining pages.',
      'Press Ctrl/Cmd+K to search across the platform, including while editing. Press Ctrl/Cmd+Shift+K to open the command section. Ctrl/Cmd+F finds visible page text or opens Find inside a PDF.',
      'Ctrl-click or Cmd-click supported links to open another tab. Calendar also has its own open-in-new-tab button. Choose Tools → Fullscreen or press Alt+Shift+F to toggle fullscreen for the platform.',
      'To distinguish tabs, choose Tools → Tab icon color while on the page you want to customize. Choose a preset or custom color in the dialog. The color is saved for that page in this browser.'
    ], 'Open Keyboard shortcuts and search for fullscreen or global search.'],
    ['workspace', 'Arrange windows and tools', 'workspace', 'Workspace', [
      'Open the tool picker with Alt+N. Add a tool to your layout, then drag the window header to move it and drag its edges to resize it.',
      'Use tabs to group work. Press Alt+T to tile visible windows or Alt+F for workspace fullscreen. With a window header focused, Alt+Arrow keys moves it. Add Shift for larger steps.',
      'Outside a text field, use Ctrl/Cmd+Z to undo a layout change and Ctrl/Cmd+Shift+Z to redo it.'
    ], 'Add a second tool and tile the visible windows.'],
  ]],
  ['Planning and tracking', [
    ['tasks', 'Create, organize and link tasks', 'tasks', 'Tasks', [
      'Press N outside a text field to focus Add task. Enter the title, choose a deadline or planned work day if needed, and press Enter to submit or accept a focused date suggestion.',
      'Create folders and subfolders as needed. Open a task to add a description, link prerequisites and attach related material. Use a due date for the deadline and a planned date for when you intend to work.',
      'Move work through To Do, In Progress and Completed. Star important work, then narrow the list with search, Stars or sorting. Drag tasks to arrange them in custom order.'
    ], 'Create a task, give it a due date, and link a prerequisite from its details.'],
    ['progress', 'Track targets, milestones and streaks', 'tasks', 'Tasks', [
      'Open a task and enable progress tracking. Set a target and unit such as 10 pages, then choose whether reaching the target should complete the task automatically.',
      'Log dated amounts as you work. Add a note to explain each entry or add milestones for intermediate checkpoints.',
      'Review Task Streaks and the contribution graph to see your recorded activity. Adjust the graph range or change its visibility under Account → Task display.'
    ], 'Add a target to a task and record your first progress entry.'],
    ['task-sharing', 'Share and reshare task folders', 'tasks', 'Tasks', [
      'Select a task folder and open its sharing controls. Review the access choices before sending an invitation or copying a link.',
      'When you have access to a folder someone else owns, use Copy link on the shared folder page where available. The recipient’s access depends on the folder’s permissions. An existing public share link can be forwarded.',
      'Open a received folder or public link to review what it exposes. Ask the owner to change access when a recipient needs additional permissions.'
    ], 'Inspect a task folder’s share controls and check who can open its link.'],
    ['calendar', 'Schedule work and personal events', 'calendar', 'Calendar', [
      'Switch between Month and Agenda. Select a day to view its entries, add a task on that day, or write a day note.',
      'Choose Appointment for a timed or all-day event and Mark date for a date marker. Outside a text field, N opens Appointment and Shift+N opens Mark date. Add reminders to timed events and configure recurrence for meetings that repeat.',
      'Use categories and source filters to control what appears. Open an event to review its recurrence and attachments. When editing a recurring event, check which dates the selected change will affect.',
      'Press T to jump to today or / to search. Outside text fields, Ctrl/Cmd+Z can undo the latest supported saved calendar change.'
    ], 'Create an appointment and confirm that it appears on the expected day in Agenda.'],
    ['imports', 'Bring in courses and calendars', 'canvas', 'Canvas integration', [
      'In Canvas integration, enter your school’s Canvas URL and personal access token, save the connection and choose Sync Canvas. Review assignment instructions, effort estimates and the total in Canvas assignment workload. Use the ICS importer for calendar dates if your school does not allow tokens.',
      'In Calendar, use Class schedule to enter repeating meetings or import a schedule file with Gemini. Confirm effective dates, days, times and locations before saving.',
      'Calendar also offers university events and season imports for Formula 1, NBA, and NFL. Pick the relevant source and use calendar filters to show or hide those entries. University events start at None.'
    ], 'Open the Canvas connection or inspect an ICS file before importing it.'],
    ['visualization', 'Explore task relationships and deadlines', 'visualization', 'Task visualization', [
      'Start with a folder or status filter. Enable the overdue filter to narrow the map to work past its deadline.',
      'Select a task node to inspect its details and linked documents. Drag the background to pan, use the minimap to reposition, or press 0 to fit the graph.',
      'Compare the status chart, upcoming deadline horizon and folder distribution for the current selection.'
    ], 'Filter to one folder and inspect a task with an attachment or prerequisite.'],
  ]],
  ['Documents and boards', [
    ['documents', 'Manage the document library', 'documents', 'Documents', [
      'Select the destination folder before uploading a file or creating a document. Use folders, subfolders, tags and stars to organize and find material.',
      'Open More on a file for rename, copy, move, download and Trash. Select multiple files for bulk actions. Watch for duplicate names when moving or copying files.',
      'Select multiple PDFs and choose Merge, arrange the input order, and save the resulting file. The individual source PDFs remain in the library.'
    ], 'Select a file and inspect its actions, then locate the library’s Trash view.'],
    ['editor', 'Annotate and navigate a PDF', 'documents', 'Documents', [
      'Choose Tutorial in the PDF toolbar to open the PDF lessons on the Tutorial page. Use Pages for thumbnails and page management, View for zoom and layout, and Find to jump to matching text and notes.',
      'Choose Pen, Highlight, Text or Sticky note. Use Move to select an annotation or insert. Drag its movement handle to reposition it, corners to resize, and the rotation handle where shown to change its angle.',
      'On touch devices, one finger scrolls by default. Use the 1 finger control to switch to drawing. Lock page helps hold the page steady while you annotate.',
      'Save with Ctrl/Cmd+S. Use Download annotated PDF to create a copy for use outside the editor.'
    ], 'Read a drawing or sticky-note lesson in the PDF editor topic, then open a PDF to practice.'],
    ['pdf-advanced', 'Use PDF quick actions and reference inserts', 'documents', 'Documents', [
      'Press N in an editable PDF outside a text field. Choose New task or New calendar event and fill in the form. Quick actions also opens Tasks, Calendar or Workspace in a separate tab.',
      'Open Insert and look for Unit circle or the trigonometry reference. Use the unit circle for angles in degrees and radians and exact coordinates. The trigonometry reference includes exact sine, cosine and tangent and labeled special triangles.',
      'Use More tools → Copy region to capture part of a page. Open More tools again to paste it or save it as a PNG or one-page PDF. Review any expression recognized by the graphing, calculation or number-line tools before using it.'
    ], 'Insert a math reference on a spare page or open Quick actions and preview the event form.'],
    ['notes', 'Write notes, import notebooks and build practice packets', 'documents', 'Documents', [
      'Choose New notes for the writing studio. Start from a template or write your own content with formatting and math, then inspect the preview before creating the document.',
      'For handwritten notes, create a notebook or blank PDF and write in the editor. To bring in OneNote material, open Import OneNote or upload a .one or .onepkg file, preview the selected pages, and save them as a notes PDF.',
      'Choose Create practice packet in a study folder to generate problems and an answer key from supported files directly inside it. Review included and skipped sources and edit the draft before creating the PDF. This uses your Gemini key.'
    ], 'Preview a note template or inspect the source list for a practice packet.'],
    ['document-creation', 'Create PDFs from Markdown or AI drafts', 'documents', 'Documents', [
      'Choose Markdown to PDF, enter or paste the source text, and check the rendered preview. Review headings, tables and equations before creating the PDF.',
      'Choose Create with AI to describe a document and select supported reference material. The draft uses your Gemini key. Review the content and sources, then edit or regenerate before saving.',
      'For an imported OneNote file, compare the preview with the original. If annotation-preserving import is unavailable, export a PDF from desktop OneNote and upload it.'
    ], 'Preview a short Markdown document with a heading, list and equation.'],
    ['sharing', 'Share documents and collaborate', 'documents', 'Documents', [
      'Use Share on a document to see the available friend and link options. Choose Viewer or Editor where offered and confirm which person or link receives access. Use recent recipients to find someone you shared with before.',
      'Use Share folder to invite an existing account by email and choose Viewer or Editor. Open Shared with me to find documents and folders others sent you.',
      'Use live editing where supported for shared text and visual documents. For link sharing, review who can open or edit the file, and use the sharing panel to replace or revoke links when needed.'
    ], 'Open Share on a document and compare friend sharing, link access and available roles.'],
    ['offline', 'Keep working without a connection', 'documents', 'Documents', [
      'While online, choose More → Make available offline on an unlocked PDF or text file. Confirm the offline indicator before disconnecting.',
      'Edit pinned files or make supported task changes offline. Keep the app open when you reconnect so queued changes can sync.',
      'Review conflicts in the offline status panel and sync work before signing out, which clears local copies and unsynced changes. Gemini and live collaboration require a connection.'
    ], 'Pin a document you will need later and locate the offline status panel.'],
    ['detective-wall', 'Build a Detective wall', 'detective-wall', 'Detective wall', [
      'Create a wall and add Sticky note, Photo or Thumbtack items. Type on a note or switch to its handwriting control to draw directly on it. Adjust text size from the note’s controls.',
      'Choose Connect items, then select two items, or drag from a pin to another item. Set the string color and thickness. With Select active, drag empty space to box-select multiple items, then use the group move handle or Pack closer and Spread apart.',
      'Use Pan, the wheel or zoom buttons to navigate. Fit items brings all cards into view. On a selected item, use the move handle to reposition it, a resize handle to change its size, and the rotation handle to turn it. Hold Shift while rotating to snap to 15° increments.'
    ], 'Pin two notes, handwrite on one and connect them with a string.'],
    ['wall-appearance', 'Customize the wall and try sample mysteries', 'detective-wall', 'Detective wall', [
      'Set the board surface, surrounding area and frame colors independently. Use Wood frame to add or adjust the border. Choose Resize board, drag an edge handle, then choose Done resizing board.',
      'Fullscreen expands the wall. Zen mode hides most controls while keeping your current tool. Lock fullscreen shows only the board and holds the view in place. Press Esc to exit a locked view.',
      'Open Sample boards and browse Original mysteries or Famous mysteries. Check Source credits on inspired cases. Adjust Complexity, Evidence groups and String density, and toggle Evidence images, Timeline and Extra notes before creating the sample.',
      'Use Save to store changes in your account or Backup to download a copy of the wall.'
    ], 'Create a sample with a different complexity, fit its items, and try a different frame color.'],
    ['whiteboards', 'Draw and collaborate on whiteboards', 'whiteboards', 'Team whiteboards', [
      'Create a whiteboard and pick a background color and pattern. Open the board to draw, place text or images, and add typed or handwritten sticky notes.',
      'Use Move and object handles for placement, size and rotation. Choose Extend board in the editor or at the bottom of the canvas when you need more vertical space. Use the board appearance controls to update the background.',
      'Choose Share → Editor for teammates who should contribute or Viewer for people who should watch. Shared with you lists boards sent by others. Use Documents to rename, move or trash your board.'
    ], 'Create a board with a pattern, add a handwritten note and extend the canvas.'],
  ]],
  ['AI, study and career', [
    ['assistant', 'Use Gemini and review proposed edits', 'assistant', 'AI assistant', [
      'Add your own Gemini key in Account → AI settings and check the relevant permissions in AI access. Use the key connection test to check setup.',
      'Start a chat on the Assistant page or press Alt+J to open the floating panel. Choose which files or workspace context to include and ask for the outcome you want.',
      'Review answers, citations and proposed editor actions before applying changes. Use conversation history or search to revisit prior work. Star useful questions to save them to the Question bank.'
    ], 'Start a conversation and inspect the context controls before sending a question.'],
    ['study', 'Review with the Question bank and Study Phone', 'study', 'Question bank', [
      'Choose Add question, give it a subject, and enter one or more answers. Answers support Markdown and math. For recall practice, try answering before selecting Reveal answers.',
      'Mark an item studied or return it to review. In a draft question, select earlier answered questions and use Answer from selected Q&A to create a draft answer to review and save.',
      'Open Study Phone beside a PDF or note with Alt+P where available. Explore its study tools or adjust its availability in Account settings.'
    ], 'Save one question, reveal its answer, and mark it studied.'],
    ['study-phone', 'Use the Study Phone companion', 'documents', 'Documents', [
      'Open a supported document and toggle the Study Phone with Alt+P. Switch between its apps while keeping the document on screen.',
      'Use Flashcards to add a question and answer, then flip the card and choose Reviewed to advance. Use Quick checklist for session reminders, or use the stopwatch and unit converter alongside your work.',
      'Add website shortcuts to the phone home screen. Choose a browser tab or window if the original site needs to open outside the embedded view.'
    ], 'Make a flashcard from a line in your notes, then flip it to review.'],
    ['career', 'Prepare for interviews', 'prep', 'Prep', [
      'Open Interview coach, select resume context, and describe the interview you are preparing for. Add the role, format or project areas you expect to discuss.',
      'Use Interview practice for a structured resume quiz or project deep dive. Answer a question before reading feedback, then retry using concrete details or outcomes from your experience.'
    ], 'Start a practice session focused on one project from your resume.'],
    ['jobs', 'Save and review job postings', 'jobs', 'Jobs', [
      'Save a job link and fill in the job details you want to track. Use job-file import for a supported posting file when available.',
      'Check the extracted title, employer, location and requirements against the posting before saving. Choose the saved job as context when tailoring application materials.'
    ], 'Save a job and confirm the details you will use to tailor your resume.'],
    ['resumes', 'Build and tailor resumes', 'resumes', 'Resumes', [
      'Upload your base resume or use the template gallery to start one. Keep a base version to use for future applications.',
      'Select a resume and a job or role description for tailoring. Review every changed claim, skill, metric and date before saving or downloading your tailored version.'
    ], 'Open the resume template gallery or compare a tailored draft with your base resume.'],
    ['cover-letters', 'Write, tailor and clean up cover letters', 'cover-letters', 'Cover letters', [
      'Upload an existing letter or start a draft. In the generator, add the role, company and relevant experience, then select the source documents you want to use.',
      'Use cleanup for a draft you already wrote. Preview changes and check names, factual claims and formatting before saving or downloading.'
    ], 'Create a draft with one relevant accomplishment and review the result before exporting.'],
    ['cold-email', 'Draft cold emails with optional research', 'prep', 'Prep', [
      'Open Cold email in Prep. Add the recipient, company, purpose and background. Pick a tone and optionally select a resume or provide a writing sample to guide the voice.',
      'In Company research, choose No research, Quick (1 page), Standard (up to 3), or Thorough (up to 5). Enter the company website when research is enabled.',
      'Review the sources, edit the subject and body, then copy or download the draft. Save any edits you need before generating another draft.'
    ], 'Draft an introduction and compare the research choices before generating it.'],
  ]],
  ['Sharing, slides and study workflows', [
    ['handoff-walkthrough', 'Send an assignment handoff', 'tasks', 'Tasks', [
      'Choose Create handoff on Tasks or Documents, then select the tasks, saved files, and notes the recipient needs. Add a short message about what’s finished and what still needs attention.',
      'Choose Preview handoff to inspect the exact text and file list. Use Edit selection to remove anything the recipient does not need.',
      'Download the ZIP to send it yourself, or choose Save and open sharing to share it through Documents. The package captures saved content at the time of preview.',
    ], 'Preview a handoff with one task and one file. Check what the recipient will see before sending it.'],
    ['shared-updates', 'Review shared files and event updates', 'calendar', 'Calendar', [
      'A shared calendar link lets the recipient add an independent copy. Open the copied event and use Check for updates if the owner offers it, then select which changes to apply.',
      'In Documents, open Shared-file activity to find new shares, access changes, and comments. Follow an item into the relevant document or discussion.',
      'Use a separate sharing link for each audience if their permissions or access dates differ. Review the message, role, and expiration before copying each link.',
    ], 'Open a copied event and check whether there are changes you want to bring into your calendar.'],
    ['restyle-slides', 'Restyle a PowerPoint and extract its transcript', 'slide-restyler', 'Slide Restyler', [
      'Choose a PPTX and pick a design. Use Customize further to adjust the fonts, colors, and accents, or open Customize with AI and describe the desired look using a design brief.',
      'Apply the design, inspect the preview of your actual slides, and download the edited PPTX.',
      'Open Slide transcript to extract slide text and speaker notes. Turn the heading option off for plain text without generated slide numbers or speaker-note labels.',
    ], 'Preview a new design, then extract and copy a transcript from the same presentation.'],
    ['practice-review', 'Practice weaker topics and revisit sources', 'study', 'Question bank', [
      'Attach the PDF page or note section that answers a saved question. Try answering first, then revisit the source if your answer is uncertain.',
      'Use the Review queue for questions that are due. Rate how confidently you answered so difficult topics can return sooner.',
      'Use weakness practice for targeted questions and review the AI feedback against your own notes or answer key.',
    ], 'Review one due question and follow its source back to the reading.'],
  ]],
  ['Account and support', [
    ['account', 'Set account, display and security preferences', 'account', 'Account settings', [
      'Open Personalization from the Account menu to adjust light or dark mode, wallpaper, font, text size, spacing, contrast and motion. Compare Draft and Saved in the live preview, then save your changes. Browser tab icon choices apply in the current browser.',
      'Set your time zone in Account settings so calendar times align with your schedule.',
      'Review birthday, task display, confirmation, setup and Study Phone preferences. Under Security, update your password and set section locks as needed. Documents and folders also have lock controls.',
      'Review task cleanup and recovery settings before enabling automatic deletion. Manage GitHub and LinkedIn connections under Connected accounts if you need them.'
    ], 'Confirm your time zone and choose whether to use page-specific tab icons.'],
    ['friends', 'Manage friends and sharing recipients', 'account', 'Account settings', [
      'Open Friends and choose Username or Account email and enter the recipient’s details to send a request. Review incoming and outgoing requests, and accept requests from people you recognize.',
      'Open a document’s Share panel to select accepted friends. Check Shared with me for documents you received. Manage access from the document’s sharing controls.'
    ], 'Find Friends in Account and inspect incoming and outgoing requests.'],
    ['analytics', 'Review activity and storage', 'analytics', 'Analytics', [
      'Use Analytics to review activity, progress and storage totals across your account.',
      'Open the account inventory to locate documents and see what contributes to storage use.'
    ], 'Find one document in the inventory and open it from the report.'],
    ['help', 'Recover work and get help', 'report-bug', 'Report a bug', [
      'Open Recently deleted in Tasks or Trash in Documents to review recoverable entries. Restore items while they remain available.',
      'Use Report a bug to describe what happened, where it happened, and how to reproduce it. Open the reports page again to follow replies and status.',
      'Use Feature suggestions for requests and Site roadmap to follow planned changes. The Product handbook has reference material and the Update logbook records changes. Reopen this guide from Tools → Tutorial.'
    ], 'Open the bug report form and see which details it asks for.'],
  ]],
].map(([topic, lessons]) => ({
  topic,
  lessons: lessons.map(([id, title, route, destination, steps, practice]) => ({ id, title, route, destination, steps, practice })),
}))
