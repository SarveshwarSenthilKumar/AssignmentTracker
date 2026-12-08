const archiver = require('archiver');
const bcrypt = require('bcryptjs');
const { once } = require('node:events');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const profileFields = [
  'username email createdAt termsAcceptance privacyAcceptance timeZone themeMode appearance birthday',
  'confirmTaskDeletion confirmOtherActions completedTaskRetentionDays deletedTaskRetentionDays',
  'taskColumnNames showInProgressColumn showTaskStreaks showTaskContributionGraph taskSortBy taskSortOrder',
  'studyPhoneEnabled showSetupBanner hiddenFeatures navigationPins navigationMenus navigationNewTabs lockedSections',
  'calendarColors calendarCategories hiddenCalendarIds interestedCalendarIds calendarDayNotes hideTxstEvents calendarUniversity',
  'workflowProfiles workflowLayout savedSearches annotationKits bookmarkLibrary aiAccess lastCanvasSync',
].join(' ');

const ownedCollections = {
  tasks: 'Todo', 'task-folders': 'Folder', 'document-folders': 'PDFFolder',
  'calendar-events': 'CalendarEntry', 'calendar-history': 'CalendarChange', 'event-attendance': 'EventAttendance',
  'deleted-task-history': 'TaskDeletionRecovery', 'study-items': 'StudyItem', 'saved-jobs': 'SavedJob',
  'detective-walls': 'DetectiveWall', 'assistant-conversations': 'AssistantConversation',
  'resume-drafts': 'ResumeDraft', 'cover-letter-drafts': 'CoverLetterDraft',
  'bug-reports': 'BugReport', 'feature-suggestions': 'FeatureSuggestion',
};

function archiveFilename(name) {
  const safe = String(name || 'document').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, '-').trim().replace(/[. ]+$/, '');
  const extension = safe.match(/\.[a-z0-9]{1,12}$/i)?.[0] || '';
  const base = extension ? safe.slice(0, -extension.length) : safe;
  return 'file-' + (base.slice(0, 140) || 'document') + extension;
}

function bytes(value) {
  if (Buffer.isBuffer(value)) return value;
  if (value?._bsontype === 'Binary') return Buffer.from(value.value());
  if (value instanceof Uint8Array) return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  throw new Error('Unexpected document binary format.');
}

async function* records(query, signal) {
  const cursor = query.lean().cursor({ batchSize: 1 });
  try {
    for await (const record of cursor) {
      signal.throwIfAborted();
      yield record;
    }
  } finally {
    await cursor.close();
  }
}

async function* jsonArray(query, signal) {
  yield '[';
  let separator = '\n';
  for await (const record of records(query, signal)) {
    yield separator + JSON.stringify(record);
    separator = ',\n';
  }
  yield '\n]\n';
}

async function writeAccountArchive(archive, models, profile, user, signal) {
  const append = async (name, content) => {
    signal.throwIfAborted();
    const finished = once(archive, 'entry', { signal });
    archive.append(content, { name });
    await finished;
  };
  const json = (name, value) => append(name, JSON.stringify(value, null, 2) + '\n');
  const collection = (name, model, filter, fields) => {
    if (!model) return json(`records/${name}.json`, []);
    const query = model.find(filter);
    if (fields) query.select(fields);
    return append(`records/${name}.json`, Readable.from(jsonArray(query, signal)));
  };

  await json('manifest.json', {
    format: 'AssignmentTracker account data', version: 1, exportedAt: new Date().toISOString(),
    contents: 'Account profile and preferences, workspace records, and owned files with JSON metadata and annotations. Document folders and Trash status are recorded in metadata.',
    excluded: 'Passwords, authentication and integration credentials, private share links, system records, other accounts’ files, device-only data and unsaved edits.',
  });
  await json('account.json', profile);
  for (const [name, model] of Object.entries(ownedCollections)) {
    const fields = model === 'AssistantConversation' ? 'title pinned archived settings messages createdAt updatedAt' : undefined;
    await collection(name, models[model], { user }, fields);
  }
  await collection('study-tables', models.StudyTableLibrary, { _id: user }, 'tables');
  await collection('friends', models.Friendship, { $or: [{ sender: user }, { recipient: user }] }, 'sender recipient accepted message createdAt updatedAt');
  await collection('document-comments', models.DocumentComment, { author: user }, 'document text createdAt updatedAt');
  await collection('document-activity', models.DocumentActivity, { recipient: user }, 'document actor kind detail name readAt createdAt');

  const query = models.PDF.find({ user }).select([
    'name originalName mimeType deletedAt starred iconColor copiedFromName documentKind whiteboardAppearance',
    'originalBackup pdfData annotations tags pdfFolder todo taskIds createdAt updatedAt +editHistory +presentationStops',
  ].join(' '));
  for await (const file of records(query, signal)) {
    const { pdfData, originalBackup, ...metadata } = file;
    const folder = `documents/${file._id}`;
    const filename = archiveFilename(file.originalName || file.name);
    const filePath = `${folder}/${filename}`;
    const originalPath = originalBackup ? `${folder}/original/${filename}` : null;
    // Keep at most one stored document and its backup in memory.
    await append(filePath, bytes(pdfData));
    if (originalPath) await append(originalPath, bytes(originalBackup));
    await json(`${folder}/metadata.json`, { ...metadata, filePath, originalPath });
  }
}

module.exports = function registerAccountExport(app, auth, mongoose) {
  const active = new Set();
  app.post('/api/user/export', auth, async (req, res) => {
    const user = req.user.userId;
    const { password, lockPassword } = req.body || {};
    if (typeof password !== 'string' || !password || password.length > 1024 ||
        (lockPassword !== undefined && (typeof lockPassword !== 'string' || lockPassword.length > 1024))) {
      return res.status(400).json({ message: 'Enter your account password to export your data.' });
    }
    if (active.has(user) || active.size >= 2) return res.status(429).json({ message: 'An export is already in progress. Try again shortly.' });
    active.add(user);
    const controller = new AbortController();
    const stop = () => controller.abort();
    res.once('close', stop);
    let archive, finished;
    try {
      const { User } = mongoose.models;
      const account = await User.findById(user).select('password lockedSections +sectionLockPasswordHash').lean();
      if (!account || !await bcrypt.compare(password, account.password)) {
        return res.status(401).json({ message: 'The account password is incorrect.' });
      }
      if (account.lockedSections?.length && account.sectionLockPasswordHash &&
          (!lockPassword || !await bcrypt.compare(lockPassword, account.sectionLockPasswordHash))) {
        return res.status(403).json({ code: 'EXPORT_LOCK_PASSWORD_REQUIRED', message: 'Enter the custom lock password to include your locked data.' });
      }
      const profile = await User.findById(user).select(profileFields).lean();
      if (!profile) return res.status(404).json({ message: 'Account not found.' });
      controller.signal.throwIfAborted();
      archive = archiver('zip', { zlib: { level: 1 } });
      const date = new Date().toISOString().slice(0, 10);
      res.set({
        'Cache-Control': 'private, no-store',
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="AssignmentTracker-data-${date}.zip"`,
      });
      finished = pipeline(archive, res).catch(error => { stop(); return error; });
      await writeAccountArchive(archive, mongoose.models, profile, user, controller.signal);
      await archive.finalize();
      const streamError = await finished;
      if (streamError) throw streamError;
    } catch (error) {
      if (archive) {
        archive.destroy(error);
        await finished;
      }
      if (!res.headersSent && !res.destroyed) res.status(503).json({ message: 'Could not prepare your account export. Try again shortly.' });
    } finally {
      res.off('close', stop);
      active.delete(user);
    }
  });
};
