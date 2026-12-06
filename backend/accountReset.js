async function resetAccountWorkspace({ userId, models, startSession }) {
  const session = await startSession();
  try {
    let deleted;
    await session.withTransaction(async () => {
      const owner = { user: userId };
      deleted = {};
      if (models.DocumentActivity || models.DocumentComment) {
        const document = { $in: await models.PDF.distinct('_id', owner).session(session) };
        if (models.DocumentActivity) await models.DocumentActivity.deleteMany({
          $or: [{ recipient: userId }, { actor: userId }, { document }],
        }, { session });
        if (models.DocumentComment) await models.DocumentComment.deleteMany({
          $or: [{ author: userId }, { document }],
        }, { session });
      }
      for (const [key, model] of [['tasks', models.Todo], ['documents', models.PDF], ['taskFolders', models.Folder], ['documentFolders', models.PDFFolder], ['calendarEntries', models.CalendarEntry]]) {
        const result = await model.deleteMany(owner, { session });
        deleted[key] = result.deletedCount;
      }
      if (models.AssistantConversation) {
        const result = await models.AssistantConversation.deleteMany(owner, { session });
        deleted.assistantConversations = result.deletedCount;
      }
      if (models.FeatureSuggestion) await models.FeatureSuggestion.deleteMany(owner, {session});
      if (models.BugReport) await models.BugReport.deleteMany(owner, {session});
      if (models.EventAttendance) await models.EventAttendance.deleteMany(owner, {session});
      if (models.AccountConnectionState) await models.AccountConnectionState.deleteMany(owner, {session});
      if (models.AIApproval) await models.AIApproval.deleteMany(owner, {session});
      if (models.StudyItem) await models.StudyItem.deleteMany(owner, {session});
      if (models.StudyTableLibrary) await models.StudyTableLibrary.deleteOne({_id: userId}, {session});
      if (models.SavedJob) await models.SavedJob.deleteMany(owner, {session});
      if (models.DetectiveWall) await models.DetectiveWall.deleteMany(owner, {session});
      if (models.ResumeDraft) await models.ResumeDraft.deleteMany(owner, {session});
      if (models.DocumentSearchIndex) await models.DocumentSearchIndex.deleteMany(owner, {session});
      if (models.CoverLetterDraft) await models.CoverLetterDraft.deleteMany(owner, {session});
      if (models.TaskDeletionRecovery) await models.TaskDeletionRecovery.deleteMany(owner, {session});
      if (models.CalendarChange) await models.CalendarChange.deleteMany(owner, {session});
      if (models.Friendship) {
        await models.Friendship.deleteMany({$or:[{sender:userId},{recipient:userId}]},{session});
        await models.PDF.updateMany({'friendShares.recipient':userId},{$pull:{friendShares:{recipient:userId}}},{session,timestamps:false});
      }
      const result = await models.User.updateOne({ _id: userId }, { $set: { canvasUrl: null, canvasToken: null, lastCanvasSync: null }, $unset: { canvasTokenEncrypted:1, githubTokenEncrypted:1,'socialConnections.github':1,'socialConnections.linkedin':1,geminiApiKeyEncrypted: 1, geminiApiKeyLastFour: 1, geminiApiKeyUpdatedAt: 1, workflowLayout: 1, workflowProfiles: 1, bookmarkLibrary:1, savedSearches:1, annotationKits:1, taskSortBy:1, taskSortOrder:1, hiddenCalendarIds: 1, interestedCalendarIds: 1, calendarDayNotes: 1, hideTxstEvents: 1, calendarUniversity: 1, calendarFeedUrl: 1, calendarColors: 1, calendarCategories:1 }, $inc: { workflowRevision: 1, bookmarkRevision:1,annotationKitRevision:1,'socialConnectionVersions.github':1,'socialConnectionVersions.linkedin':1 } }, { session });
      if (result.matchedCount !== 1) throw new Error('Account no longer exists.');
    });
    return deleted;
  } finally { await session.endSession(); }
}

module.exports = { resetAccountWorkspace };
