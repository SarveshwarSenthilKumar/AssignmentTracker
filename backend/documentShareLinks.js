const { cleanPresentationStops, remapPresentationStops, presentationMatch } = require('./boardPresentation');
const { createHash, randomBytes } = require('node:crypto');
const { insertPDFPages, deletePDFPage } = require('./pdfPages');
const { mergeText } = require('./liveText');
const {appendHistory,historyPage}=require('./documentEditHistory');
const { compareRevisions } = require('./documentRevisionComparison');

function sendHistory(res, file, query) {
  res.set('Cache-Control', 'private, no-store');
  if (query.from === undefined && query.to === undefined) return res.json(historyPage(file, query));
  const validRevision = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
  if (!(query.from === 'baseline' || validRevision(query.from)) || !validRevision(query.to)) {
    return res.status(400).json({ message: 'Choose two revisions to compare.' });
  }
  const result = compareRevisions(file, query.from, query.to);
  if (!result) return res.status(404).json({ message: 'One of these revisions is no longer in history. Refresh and choose again.' });
  if (result.invalidOrder) return res.status(400).json({ message: 'Choose an earlier revision and a later revision.' });
  return res.json(result);
}
const {seal,unseal}=require('./shareLinkSecret');
const {expired}=require('./shareLinkExpiry');
const { hashToken, linkFields, findLink, linkFilter, linkExpired } = require('./documentLinkAccess');

const isPDF = file => file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.originalName);
const validId = id => /^[a-f\d]{24}$/i.test(id);
const editable = file => /\.(md|markdown|txt)$/i.test(file.originalName || '') &&
  /^(text\/plain|text\/markdown|application\/octet-stream)(;|$)/i.test(file.mimeType || '');

module.exports = function registerDocumentShareLinks(app, auth, { User, PDF, PDFFolder, Todo, Folder, DetectiveWall, accountSessions, policyStatus, resourceLimits, workspaceFence, sendOwnerDocument }) {
  const collaboratorAccess = require('./documentCollaboratorAccess')({ accountSessions, policyStatus });
  const activity = require('./documentActivity')(PDF, User);
  const friends=require('./friendSharing')(app,auth,{User,PDF,collaboratorAccess,isLocked,activity});
  const received=require('./sharedWithMe')(app,auth,{PDF,User,PDFFolder,collaboratorAccess,isLocked,friends,activity});
  activity.register(app, auth, { isLocked, collaboratorAccess, friends, received, adminToken: file => expired(file) ? null : existingToken(file) });
  app.use('/api/shared-document/:token',async(req,res,next)=>{
    res.set('Cache-Control','private, no-store');
    if(!/^[A-Za-z0-9_-]{43}$/.test(req.params.token))return res.status(404).json({message:'This document link is unavailable.'});
    try {
      const hash = hashToken(req.params.token);
      const file = await PDF.findOne({ ...linkFilter(hash, { active: false }), deletedAt: null })
        .select('_id user name pdfFolder +revokedCollaborators ' + linkFields).lean();
      const link = file && findLink(file, hash);
      if (!link) return res.status(404).json({message:'This document link is unavailable.'});
      if(linkExpired(link))return res.status(410).json({code:'DOCUMENT_LINK_EXPIRED',message:'This document sharing link has expired. Ask the owner or a document admin to extend it.'});
      const identity=await collaboratorAccess.identify(req,res,file);
      if(identity.ineligible)return res.status(403).json({message:'Sign in and complete any required policy review before opening this link.'});
      if(collaboratorAccess.blocked(file,identity))return res.status(403).json({code:'DOCUMENT_ACCESS_REVOKED',message:'The owner revoked your access to this document.'});
      if (!['GET','HEAD','OPTIONS'].includes(req.method) && !await workspaceFence.hold(req,res,file.user)) {
        return res.status(409).json({message:'The owner’s workspace is busy or being reset. Try again shortly.'});
      }
      if (link.role === 'edit' && ['POST', 'PUT'].includes(req.method) && /^\/(?:document\/)?(?:live|annotations|content|pages|text)\/?$/i.test(req.path)) {
        if (await isLocked(file)) return res.status(404).json({ message: 'This editable document link is unavailable.' });
        if (!await resourceLimits.verifyStorage(req, res, file.user)) return;
      }
      if (link.legacy && !link.secret) {
        try { await PDF.updateOne({_id:file._id,shareLinkHash:hashToken(req.params.token),shareLinkSecret:{$exists:false}},{$set:{shareLinkSecret:seal(req.params.token)}}); }
        catch { /* A missing recovery key must not invalidate a valid link. */ }
      }
      if(req.method==='GET'&&req.path==='/editor'&&!(await isLocked(file)))await received.remember(identity,file,req.params.token).catch(()=>{});
      next();
    } catch {res.status(503).json({message:'Could not verify document access.'});}
  });
  const sharedAccess = (req, edit = false) => ({ ...linkFilter(hashToken(req.params.token), { edit }), ...collaboratorAccess.filter(req.documentCollaborator) });
  const liveInk = require('./liveInk')(app, auth, { PDF, User, isLocked, hashToken, validId, collaboratorAccess, activity, accountSessions, resourceLimits, workspaceFence });
  const contentRevision = file => createHash('sha256').update(file.pdfData).digest('hex');
  const editorRevision=(file,annotations,bytes=file.pdfData)=>createHash('sha256').update(bytes)
    .update(JSON.stringify(annotations)).update(file.whiteboardAppearance?JSON.stringify(file.whiteboardAppearance):'').digest('hex');
  const normalized = annotations => (annotations || []).map((item, index) => item.id ? item : { ...item, id: `legacy-${index}-${createHash('sha256').update(JSON.stringify(item)).digest('hex').slice(0, 16)}` });
  const live = (shared, bootstrap = false) => async (req, res) => {
    res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' });
    if (shared ? !/^[A-Za-z0-9_-]{43}$/.test(req.params.token) : !validId(req.params.id)) return res.status(404).json({ message: 'Document unavailable.' });
    const filter = shared ? { deletedAt: null, ...sharedAccess(req, true) } : { _id: req.params.id, user: req.user.userId, ...(!bootstrap && { deletedAt: null }) };
    try {
      for (let attempt = 0; attempt < 6; attempt++) {
        const query = PDF.findOne(filter);
        if (!bootstrap) query.select('-originalBackup');
        if (req.method === 'PUT') query.select('+editHistory');
        const file = await query;
        if (bootstrap && file && !isPDF(file)) return sendOwnerDocument(res, file);
        if (!file || file.deletedAt || await isLocked(file)) return res.status(404).json({ message: 'This document or editor link is unavailable.' });
        const content = contentRevision(file);
        let annotations = normalized(file.annotations);
        if (req.method === 'PUT') {
          const { upserts, removed, patches = [], contentRevision: base } = req.body || {};
          if (base !== content) return res.status(409).json({ message: 'The document pages changed. Synchronize before saving annotations.', contentChanged: true });
          if (!Array.isArray(upserts) || !Array.isArray(removed) || upserts.some(item => !item || typeof item.id !== 'string' || item.id.length > 200) || removed.some(id => typeof id !== 'string' || id.length > 200)) return res.status(400).json({ message: 'Invalid annotation changes.' });
          const validKey = key => typeof key === 'string' && !['id', '__proto__', 'constructor', 'prototype'].includes(key);
          if (!Array.isArray(patches) || patches.some(patch => !patch || typeof patch.id !== 'string' || !patch.set || typeof patch.set !== 'object' || Array.isArray(patch.set) || !Array.isArray(patch.unset) || !Object.keys(patch.set).every(validKey) || !patch.unset.every(validKey))) return res.status(400).json({ message: 'Invalid annotation property changes.' });
          const edits = new Map(patches.map(patch => [patch.id, patch]));
          const items = new Map(annotations.map(item => [item.id, item]));
          for (const id of removed) items.delete(id);
          for (const item of upserts) {
            const patch = edits.get(item.id);
            if (patch && items.has(item.id)) {
              const merged = { ...items.get(item.id), ...patch.set };
              for (const key of patch.unset) delete merged[key];
              items.set(item.id, merged);
            } else items.set(item.id, item);
          }
          annotations = [...items.values()];
          if (Buffer.byteLength(JSON.stringify(annotations)) > 12 * 1024 * 1024) return res.status(413).json({ message: 'Annotations exceed the 12 MB limit.' });
          const actor=await collaboratorAccess.identify(req,res,file);
          const result = await PDF.updateOne({ ...filter,...(shared?sharedAccess(req,true):{}), _id: file._id, updatedAt: file.updatedAt, pdfData: file.pdfData, annotations: file.annotations }, { $set: { annotations, editHistory:appendHistory(file,actor,{annotations}), updatedAt: new Date() } }, { runValidators: true });
          if (!result.matchedCount) continue;
          liveInk.saved(file._id);
        }
        const revision = editorRevision(file,annotations);
        res.set('X-Share-Revision', revision);
        if (bootstrap) res.set('X-PDF-Editor-Bootstrap', '1');
        if (req.method === 'GET' && req.query.revision === revision && req.query.contentRevision === content) return res.status(204).end();
        return res.json({ _id: file._id, name: file.name, documentKind:file.documentKind, copiedFromName:file.copiedFromName, originalName: file.originalName, mimeType: file.mimeType, tags: file.tags, whiteboardAppearance:file.whiteboardAppearance, annotations, contentRevision: content, revision, ...(shared ? {} : { pdfFolder: file.pdfFolder }),
          ...(bootstrap && { updatedAt: file.updatedAt }),
          ...(req.method === 'GET' && req.query.contentRevision !== content && { pdfData: file.pdfData.toString('base64') }) });
      }
      res.status(409).json({ message: 'Other edits are arriving. Retrying will merge your changes.' });
    } catch { res.status(503).json({ message: 'Live synchronization is temporarily unavailable. Your local edits are retained.' }); }
  };
  app.get('/api/pdfs/:id', (req, res, next) => {
    if (req.get('X-Document-Editor') === '1') return next();
    next('route');
  }, auth, live(false, true));
  app.get('/api/pdfs/:id/live', auth, live(false));
  app.put('/api/pdfs/:id/live', auth, live(false));
  app.get('/api/shared-document/:token/live', live(true));
  app.put('/api/shared-document/:token/live', live(true));
  async function isLocked(file) {
    const owner = await User.findById(file.user).select('lockedSections deactivatedAt').lean();
    if (!owner || owner.deactivatedAt) return true;
    const locks = new Set(owner.lockedSections);
    if (locks.has('documents') || locks.has(`file:${file._id}`)) return true;
    const seen = new Set();
    for (let id = file.pdfFolder; id;) {
      const key = String(id);
      if (seen.has(key) || locks.has(`documents:${key}`)) return true;
      seen.add(key);
      const folder = await PDFFolder.findOne({ _id: id, user: file.user }).select('parentId').lean();
      if (!folder) return true;
      id = folder.parentId;
    }
    return false;
  }

  require('./boardPinTasks')(app, auth, { DetectiveWall, PDF, Todo, isLocked, received, collaboratorAccess });
  require('./assignmentHandoff')(app, auth, { User, PDF, Todo, Folder, isLocked });

  const ownerRoute = handler => [auth, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid document ID.' });
    try {
      const filter = { _id: req.params.id, $or:[{user:req.user.userId},{documentAdmins:req.user.userId}] };
      const file = await PDF.findOne(filter).select('user pdfFolder deletedAt originalName mimeType +shareLinkHash +shareLinkSecret +shareLinkRole +shareLinkExpiresAt +shareLinkMessage +documentAdmins +revokedCollaborators +audienceLinks').lean();
      if (!file) return res.status(404).json({ message: 'Document not found.' });
      const identity=await collaboratorAccess.identify(req,res,file);
      if(collaboratorAccess.blocked(file,identity))return res.status(403).json({message:'Your document access has been revoked.'});
      await handler(res, filter, file, req);
    } catch {
      res.status(500).json({ message: 'Could not manage this share link.' });
    }
  }];

  const adminsPath='/api/pdfs/:id/document-admins';
  app.get('/api/pdfs/:id/history',...ownerRoute(async(res,filter,file,req)=>{
    if(await isLocked(file))return res.status(403).json({message:'Unlock the document to view its edit history.'});
    const document=await PDF.findOne({...filter,deletedAt:null}).select('_id +editHistory').lean();
    if(!document)return res.status(404).json({message:'Document unavailable.'});
    sendHistory(res,document,req.query);
  }));
  app.get('/api/shared-document/:token/history',async(req,res)=>{
    try{
      const file=await PDF.findOne({deletedAt:null,...sharedAccess(req,true)}).select('user pdfFolder +editHistory').lean();
      if(!file||await isLocked(file))return res.status(404).json({message:'This document history is unavailable.'});
      sendHistory(res,file,req.query);
    }catch{res.status(503).json({message:'Could not load edit history.'});}
  });
  app.get(adminsPath,...ownerRoute(async(res,filter,file,req)=>{
    if(String(file.user)!==String(req.user.userId))return res.status(403).json({message:'Only the owner can manage document admins.'});
    res.json(await User.find({_id:{$in:file.documentAdmins||[]}}).select('username').lean());
  }));
  app.put(adminsPath,...ownerRoute(async(res,filter,file,req)=>{
    if(String(file.user)!==String(req.user.userId))return res.status(403).json({message:'Only the owner can manage document admins.'});
    const {username,enabled}=req.body||{};
    if(typeof username!=='string'||!username.trim()||typeof enabled!=='boolean')return res.status(400).json({message:'Enter a username and choose an admin role.'});
    const account=await User.findOne({username:username.trim()}).collation({locale:'en',strength:2}).select('username deactivatedAt').lean();
    if(!account||account.deactivatedAt)return res.status(404).json({message:'Choose an active account.'});
    if(String(account._id)===String(file.user))return res.status(400).json({message:'The owner already has full document access.'});
    const person=createHash('sha256').update(`${file._id}:account:${account._id}`).digest('hex').slice(0,24);
    if(enabled&&(file.revokedCollaborators||[]).includes(person))return res.status(400).json({message:'This account’s document access was revoked.'});
    const update=enabled?{$addToSet:{documentAdmins:account._id}}:{$pull:{documentAdmins:account._id}};
    const result = await PDF.updateOne({_id:file._id,user:req.user.userId},update,{timestamps:false});
    if (result.modifiedCount) await activity.record([account._id], file, req.user.userId, enabled?'share':'access', enabled?'Made you a document admin':'Removed your document admin access');
    await liveInk.refreshRoles(file._id);
    res.json({username:account.username,role:enabled?'Admin':'Editor'});
  }));

  const path = '/api/pdfs/:id/share-link';
  const defaultExpiry = () => new Date(Date.now() + 7 * 86400000);
  const existingToken=async(file,provided)=>{
    if(!file.shareLinkHash)return null;
    if(file.shareLinkSecret){try{const token=unseal(file.shareLinkSecret);if(hashToken(token)===file.shareLinkHash)return token;}catch{}}
    if(typeof provided==='string'&&/^[A-Za-z0-9_-]{43}$/.test(provided)&&hashToken(provided)===file.shareLinkHash)return provided;
    return received.recoverToken(file);
  };
  app.get(path, ...ownerRoute(async(res, _filter, file) => {
    const token=await existingToken(file);
    res.json({ active: !!file.shareLinkHash, role: file.shareLinkRole || 'view',expiresAt:file.shareLinkExpiresAt||null,shareMessage:file.shareLinkMessage||'',expired:expired(file),canEdit: true,path:token?`#/shared-document/${token}`:null,requiresExistingLink:!!file.shareLinkHash&&!token });
  }));
  app.post(path, ...ownerRoute(async (res, filter, file, req) => {
    const role = req.body?.role ?? 'view';
    const message = req.body?.shareMessage;
    if (message !== undefined && (typeof message !== 'string' || message.trim().length > 300)) {
      return res.status(400).json({ message: 'Use up to 300 characters for the document share message.' });
    }
    const messageUpdate = message === undefined ? {} : { shareLinkMessage: message.trim() };
    let expiresAt=file.shareLinkHash ? file.shareLinkExpiresAt || null : defaultExpiry();
    if(Object.hasOwn(req.body||{},'expiresAt')){
      const value=req.body.expiresAt;
      if(value===null)expiresAt=null;
      else if(typeof value==='string'&&/(Z|[+-]\d{2}:\d{2})$/.test(value)&&Number.isFinite(Date.parse(value))&&Date.parse(value)>Date.now())expiresAt=new Date(value);
      else return res.status(400).json({message:'Choose an expiration date and time in the future, or turn expiration off.'});
    }
    if (!['view', 'edit'].includes(role)) {
      return res.status(400).json({ message: 'Choose Viewer or Editor.' });
    }
    if (role === 'edit' && (req.body?.confirmPublicEdit !== true || !expiresAt)) {
      return res.status(400).json({ message: 'Confirm public editing and set an expiration.' });
    }
    if (file.deletedAt || await isLocked(file)) {
      return res.status(403).json({ message: 'Remove the applicable lock or restore the document before creating a share link.' });
    }
    for(let attempt=0;attempt<4;attempt++){
      const current=attempt===0?file:await PDF.findOne({...filter,deletedAt:null}).select('user pdfFolder deletedAt +shareLinkHash +shareLinkSecret +shareLinkRole +shareLinkExpiresAt').lean();
      if(!current)return res.status(403).json({message:'Your document sharing permissions changed.'});
      if(file.shareLinkHash&&current.shareLinkHash!==file.shareLinkHash)return res.status(409).json({message:'This link was revoked or changed while saving. Reopen sharing before creating another link.'});
      const token=current.shareLinkHash?await existingToken(current,req.body?.existingToken):randomBytes(32).toString('base64url');
      if(!token)return res.status(409).json({requiresExistingLink:true,message:'The existing address has not changed. Paste that link once to recover it without replacing it.'});
      const unchanged=current.shareLinkHash?{shareLinkHash:current.shareLinkHash}:{$and:[{$or:[{shareLinkHash:{$exists:false}},{shareLinkHash:null}]}]};
      const expirationUpdate=Object.hasOwn(req.body||{},'expiresAt')||!current.shareLinkHash?{shareLinkExpiresAt:expiresAt}:{};
      const result=await PDF.findOneAndUpdate({...filter,...unchanged,deletedAt:null},{$set:{shareLinkHash:hashToken(token),shareLinkSecret:seal(token),shareLinkRole:role,...expirationUpdate,...messageUpdate}},{new:true}).select('_id +shareLinkExpiresAt +shareLinkMessage');
      if(!result)continue;
      if(current.shareLinkHash&&(current.shareLinkRole||'view')!==role)liveInk.revokeShared(file._id,current.shareLinkHash,role);
      await liveInk.refreshExpiry(file._id,hashToken(token));
      if (current.shareLinkHash && ((current.shareLinkRole || 'view') !== role || String(current.shareLinkExpiresAt || '') !== String(result.shareLinkExpiresAt || ''))) {
        try {
          await activity.record(await received.recipientsFor(file._id, current.shareLinkHash), { ...current, _id: file._id }, req.user.userId, 'access', 'Changed the share link permissions or expiration');
        } catch {}
      }
      return res.status(current.shareLinkHash?200:201).json({path:`#/shared-document/${token}`,role,expiresAt:result.shareLinkExpiresAt||null,shareMessage:result.shareLinkMessage||'',expired:expired(result)});
    }
    res.status(409).json({message:'Sharing settings changed at the same time. Please retry.'});
  }));
  app.delete(path, ...ownerRoute(async (res, filter, file, req) => {
    const result=await PDF.updateOne({...filter,shareLinkHash:file.shareLinkHash||null}, { $unset: { shareLinkHash: 1, shareLinkSecret:1,shareLinkRole: 1,shareLinkExpiresAt:1,shareLinkMessage:1 } });
    if(!result.matchedCount)return res.status(403).json({message:'Your document sharing permissions changed.'});
    if (file.shareLinkHash) liveInk.revokeShared(filter._id,file.shareLinkHash);
    try { await activity.record(file.shareLinkHash ? await received.recipientsFor(file._id, file.shareLinkHash) : [], file, req.user.userId, 'access', 'Revoked the document share link'); } catch {}
    res.status(204).end();
  }));

  const audiences = '/api/pdfs/:id/audience-links';
  const describeAudience = link => {
    let token;
    try {
      const decoded = unseal(link.secret);
      if (hashToken(decoded) === link.hash) token = decoded;
    } catch {}
    return { id: link.id, label: link.label, role: link.role, expiresAt: link.expiresAt,
      shareMessage: link.message, expired: linkExpired(link), path: token ? '#/shared-document/' + token : null };
  };
  app.get(audiences, ...ownerRoute(async (res, filter, file) => {
    if (file.deletedAt || await isLocked(file)) return res.status(403).json({ message: 'Unlock or restore the document to manage audience links.' });
    res.json((file.audienceLinks || []).map(describeAudience));
  }));

  const saveAudience = create => ownerRoute(async (res, filter, file, req) => {
    const { label, role, shareMessage = '', expiresAt = create ? defaultExpiry().toISOString() : null } = req.body || {};
    if (typeof label !== 'string' || !label.trim() || label.trim().length > 80 || !['view', 'edit'].includes(role) ||
      typeof shareMessage !== 'string' || shareMessage.trim().length > 300) {
      return res.status(400).json({ message: 'Enter an audience name, choose an access level, and use up to 300 characters for the message.' });
    }
    if (expiresAt !== null && (typeof expiresAt !== 'string' || !/(Z|[+-]\d{2}:\d{2})$/.test(expiresAt) || !(Date.parse(expiresAt) > Date.now()))) {
      return res.status(400).json({ message: 'Choose a future expiration or turn expiration off.' });
    }
    if (file.deletedAt || await isLocked(file)) return res.status(403).json({ message: 'Unlock or restore the document to manage audience links.' });
    if (role === 'edit' && (req.body?.confirmPublicEdit !== true || !expiresAt)) {
      return res.status(400).json({ message: 'Confirm public editing and set an expiration.' });
    }
    const settings = { label: label.trim(), role, message: shareMessage.trim(), expiresAt: expiresAt && new Date(expiresAt) };
    if (create) {
      const token = randomBytes(32).toString('base64url');
      const link = { ...settings, id: randomBytes(12).toString('hex'), hash: hashToken(token), secret: seal(token), version: 0 };
      const result = await PDF.updateOne({ ...filter, deletedAt: null, 'audienceLinks.23': { $exists: false } }, { $push: { audienceLinks: link } });
      if (!result.matchedCount) return res.status(409).json({ message: 'You can save up to 24 audience links per document.' });
      return res.status(201).json(describeAudience(link));
    }
    const current = file.audienceLinks?.find(link => link.id === req.params.linkId);
    if (!current) return res.status(404).json({ message: 'This audience link is unavailable.' });
    const link = { ...current, ...settings, version: current.version + 1 };
    const result = await PDF.updateOne({ ...filter, deletedAt: null, audienceLinks: { $elemMatch: { id: current.id, version: current.version } } },
      { $set: { 'audienceLinks.$[link]': link } }, { arrayFilters: [{ 'link.id': current.id, 'link.version': current.version }] });
    if (!result.matchedCount) return res.status(409).json({ message: 'This link changed. Reopen sharing and try again.' });
    if (current.role !== role) liveInk.revokeShared(file._id, current.hash, role);
    await liveInk.refreshExpiry(file._id, current.hash).catch(() => {});
    if (current.role !== role || String(current.expiresAt) !== String(link.expiresAt)) {
      try { await activity.record(await received.recipientsFor(file._id, current.hash), file, req.user.userId, 'access', 'Changed an audience link’s access or expiration'); } catch {}
    }
    res.json(describeAudience(link));
  });
  app.post(audiences, ...saveAudience(true));
  app.put(audiences + '/:linkId', ...saveAudience(false));
  app.delete(audiences + '/:linkId', ...ownerRoute(async (res, filter, file, req) => {
    const link = file.audienceLinks?.find(item => item.id === req.params.linkId);
    if (!link) return res.status(404).json({ message: 'This audience link is unavailable.' });
    const result = await PDF.updateOne({ ...filter, 'audienceLinks.id': link.id }, { $pull: { audienceLinks: { id: link.id } } });
    if (!result.matchedCount) return res.status(409).json({ message: 'This link changed. Reopen sharing and try again.' });
    liveInk.revokeShared(file._id, link.hash);
    try { await activity.record(await received.recipientsFor(file._id, link.hash), file, req.user.userId, 'access', 'Revoked an audience link'); } catch {}
    res.status(204).end();
  }));

  const publicText = (write, owner = false) => async (req, res) => {
    res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' });
    const unavailable = () => res.status(404).json({ message: 'This editor link is unavailable.' });
    if (owner ? !validId(req.params.id) : !/^[A-Za-z0-9_-]{43}$/.test(req.params.token)) return unavailable();
    try {
      const filter = owner ? { _id: req.params.id, user: req.user.userId, deletedAt: null } : { deletedAt: null, ...sharedAccess(req, true) };
      const file = await PDF.findOne(filter).select('name user pdfFolder originalName mimeType pdfData originalBackup +editHistory');
      if (!file || !editable(file) || await isLocked(file)) return unavailable();
      const text = file.pdfData.toString('utf8');
      if (file.pdfData.length > 1024 * 1024 || !Buffer.from(text).equals(file.pdfData)) {
        return res.status(422).json({ message: 'Live editing requires a UTF-8 text file up to 1 MB.' });
      }
      const revision = bytes => createHash('sha256').update(bytes).digest('hex');
      const version = revision(file.pdfData);
      if (!write) return res.json({ name: file.name, text, revision: version });
      const { text: draft, baseRevision, baseText } = req.body || {};
      if (typeof draft !== 'string' || Buffer.byteLength(draft) > 1024 * 1024 || typeof baseRevision !== 'string') {
        return res.status(400).json({ message: 'Live editing supports text up to 1 MB.' });
      }
      if (baseText !== undefined && (typeof baseText !== 'string' || Buffer.byteLength(baseText) > 1024 * 1024)) return res.status(400).json({ message: 'Invalid base text.' });
      const merged = baseRevision === version ? draft : typeof baseText === 'string' ? mergeText(baseText, draft, text) : null;
      if (merged !== null && Buffer.byteLength(merged) <= 1024 * 1024) {
        const bytes = Buffer.from(merged);
        const result = await PDF.updateOne({ ...filter,...(!owner?sharedAccess(req,true):{}), _id: file._id, pdfFolder: file.pdfFolder ?? null, pdfData: file.pdfData }, {
          $set: { pdfData: bytes, originalBackup: file.originalBackup || file.pdfData, editHistory:bytes.equals(file.pdfData)?file.editHistory:appendHistory(file,await collaboratorAccess.identify(req,res,file),{pdfData:bytes,action:'Edited text'}),updatedAt: new Date() }
        });
        if (result.matchedCount) return res.json({ text: merged, revision: revision(bytes) });
      }
      res.status(409).json({ message: 'Another editor saved changes. Your draft is still available.' });
    } catch {
      res.status(503).json({ message: 'Could not synchronize this document.' });
    }
  };
  app.get('/api/shared-document/:token/text', publicText(false));
  app.put('/api/shared-document/:token/text', publicText(true));
  app.get('/api/pdfs/:id/text', auth, publicText(false, true));
  app.put('/api/pdfs/:id/text', auth, publicText(true, true));

  // Link capabilities apply only to this document; never impersonate its owner.
  const pdfViews = ({ shared = false, write = false, checkpoints = false } = {}) => async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const unavailable = () => res.status(404).json({ message: checkpoints ? 'PDF unavailable.' : 'Whiteboard unavailable.' });
    if (!shared && !validId(req.params.id)) return unavailable();
    const filter = {
      documentKind: checkpoints ? { $ne: 'whiteboard' } : 'whiteboard', deletedAt: null,
      ...(shared ? sharedAccess(req, true)
        : { _id: req.params.id, user: req.user.userId }),
    };
    let stops, revision;
    if (write) {
      revision = req.body?.revision;
      if (!Number.isSafeInteger(revision) || revision < 0 || revision >= Number.MAX_SAFE_INTEGER) return res.status(400).json({ message: 'Reload the saved views before saving.' });
      try { stops = cleanPresentationStops(req.body?.stops, true); }
      catch (error) { return res.status(400).json({ message: error.message }); }
    }
    try {
      const board = await PDF.findOne(filter).select('user pdfFolder mimeType originalName +presentationStops +presentationRevision').lean();
      if (!board || (checkpoints && !isPDF(board)) || await isLocked(board)) return unavailable();
      if (!write) return res.json({ stops: board.presentationStops || [], revision: board.presentationRevision || 0 });
      const result = await PDF.updateOne({ ...filter, pdfFolder: board.pdfFolder ?? null, ...presentationMatch(revision) },
        { $set: { presentationStops: stops, presentationRevision: revision + 1 } }, { timestamps: false });
      if (!result.matchedCount) return res.status(409).json({ message: 'The document or its saved views changed. Reload and try again.' });
      return res.json({ stops, revision: revision + 1 });
    } catch { return res.status(503).json({ message: 'Could not access the saved views.' }); }
  };
  app.get('/api/pdfs/:id/presentation-stops', auth, pdfViews());
  app.put('/api/pdfs/:id/presentation-stops', auth, pdfViews({ write: true }));
  app.get('/api/shared-document/:token/presentation-stops', pdfViews({ shared: true }));
  app.get('/api/pdfs/:id/reading-checkpoints', auth, pdfViews({ checkpoints: true }));
  app.put('/api/pdfs/:id/reading-checkpoints', auth, pdfViews({ checkpoints: true, write: true }));

  const editor = (handler, owner = false,allowView=false) => async (req, res) => {
    res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
    if (owner ? !validId(req.params.id) : !/^[A-Za-z0-9_-]{43}$/.test(req.params.token)) return res.status(404).json({ message: 'This editor link is unavailable.' });
    try {
      const filter = owner ? { _id: req.params.id, user: req.user.userId, deletedAt: null } : { deletedAt: null, ...sharedAccess(req, !allowView) };
      const file = await PDF.findOne(filter).select(allowView ? '+editHistory ' + linkFields : '+editHistory +shareLinkRole +presentationStops +presentationRevision');
      if (!file || await isLocked(file)) return res.status(404).json({ message: 'This editor link is unavailable.' });
      const revision = editorRevision(file,normalized(file.annotations));
      const save = async (changes,details={}) => {
        if (req.get('X-Share-Revision') !== revision) {
          res.status(409).json({ message: 'This document changed. Download your draft before reopening the latest version.' });
          return false;
        }
        const actor=await collaboratorAccess.identify(req,res,file);
        const action=changes.pdfData?(req.method==='DELETE'?'Deleted a page':req.path.includes('/pages')?(req.body.mode==='reorder'?'Reordered pages':'Added pages'):'Replaced file contents'):undefined;
        const presentation = changes.pdfData && (file.documentKind === 'whiteboard' || isPDF(file))
          ? { presentationRevision: (file.presentationRevision || 0) + 1,
              presentationStops: details.pageChange ? remapPresentationStops(file.presentationStops, details.pageChange) : [] }
          : null;
        const presentationFilter = presentation ? presentationMatch(file.presentationRevision || 0) : {};
        const result = await PDF.updateOne({ ...filter,...(!owner?sharedAccess(req,true):{}),...(presentation && { $and: [presentationFilter] }), _id: file._id, updatedAt: file.updatedAt, pdfFolder: file.pdfFolder ?? null, pdfData: file.pdfData, annotations: file.annotations }, {  $set: { ...changes, ...presentation, editHistory:appendHistory(file,actor,{...changes,action,pages:req.params.pageNumber?[Number(req.params.pageNumber)]:[],...details}),updatedAt: new Date() } }, { runValidators: true });
        if (!result.matchedCount) { res.status(409).json({ message: 'This document changed or its link was revoked. Reopen the link.' }); return false; }
        liveInk.saved(file._id);
        const next = editorRevision(file,normalized(changes.annotations || file.annotations),changes.pdfData || file.pdfData);
        res.set('X-Share-Revision', next);
        return true;
      };
      res.set('X-Share-Revision', revision);
      await handler(req, res, file, save, revision);
    } catch (error) { res.status(400).json({ message: error.message || 'Could not edit this shared file.' }); }
  };
  app.get('/api/shared-document/:token/editor', editor((req, res, file, save, revision) => {
    const link = findLink(file, hashToken(req.params.token));
    res.json({ _id: file._id, name: file.name, documentKind:file.documentKind, copiedFromName:file.copiedFromName, originalName: file.originalName, mimeType: file.mimeType, revision,role:link.role,shareMessage:link.message||'',
      editor: link.role!=='edit'?'view':editable(file) && file.pdfData.length <= 1024 * 1024 && Buffer.from(file.pdfData.toString('utf8')).equals(file.pdfData) ? 'text' : file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.originalName) ? 'pdf' : 'file' });
  },false,true));
  app.get('/api/shared-document/:token/document', editor((req, res, file) => {
    res.json({ _id: file._id, name: file.name, documentKind:file.documentKind, copiedFromName:file.copiedFromName, originalName: file.originalName, mimeType: file.mimeType, pdfData: file.pdfData.toString('base64'), annotations: file.annotations, tags: file.tags, whiteboardAppearance:file.whiteboardAppearance });
  }));
  app.get('/api/shared-document/:token/document/download', editor((req, res, file) => res.attachment(file.originalName).type('application/octet-stream').send(file.pdfData)));
  app.put('/api/shared-document/:token/document/annotations', editor(async (req, res, file, save) => {
    if (!Array.isArray(req.body.annotations) || Buffer.byteLength(JSON.stringify(req.body.annotations)) > 12 * 1024 * 1024) return res.status(400).json({ message: 'Choose annotations totaling no more than 12 MB.' });
    if (await save({ annotations: req.body.annotations })) res.json({ saved: true });
  }));
  app.put('/api/shared-document/:token/document/content', editor(async (req, res, file, save) => {
    const content = req.body?.content;
    if (typeof content !== 'string' || !content.length || content.length > 16 * 1024 * 1024 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(content)) return res.status(400).json({ message: 'Choose a non-empty file up to 12 MB.' });
    const bytes = Buffer.from(content, 'base64');
    if (await save({ pdfData: bytes, originalBackup: file.originalBackup || file.pdfData, annotations: [] })) res.json({ saved: true });
  }));
  const pages = (remove, owner = false) => editor(async (req, res, file, save) => {
    if (file.mimeType !== 'application/pdf' && !/\.pdf$/i.test(file.originalName)) return res.status(400).json({ message: 'Page editing requires a PDF.' });
    const { sources = [], ...options } = req.body;
    if (!Array.isArray(sources) || sources.some(source => typeof source !== 'string') || sources.reduce((size, source) => size + source.length, 0) > 14 * 1024 * 1024) return res.status(400).json({ message: 'Choose PDFs totaling no more than 10 MB.' });
    const result = remove ? await deletePDFPage(file.pdfData, Number(req.params.pageNumber), options.annotations ?? file.annotations) : await insertPDFPages(file.pdfData, { ...options, sources: sources.map(source => Buffer.from(source, 'base64')), annotations: options.annotations ?? file.annotations });
    const context=remove?`Deleted page ${req.params.pageNumber}. The document now has ${result.numPages} pages.`:options.mode==='reorder'?`Moved page ${options.currentPage} to page ${result.firstInsertedPage}.`:options.mode==='duplicate'?`Duplicated page ${options.currentPage} at page ${result.firstInsertedPage}. The document now has ${result.numPages} pages.`:`Inserted ${result.insertedPages} ${options.mode==='blank'?'blank ':''}page${result.insertedPages===1?'':'s'} starting at page ${result.firstInsertedPage}${sources.length?` from ${sources.length} PDF file${sources.length===1?'':'s'}`:''}. The document now has ${result.numPages} pages.`;
    const mode = remove ? 'delete' : options.mode || 'files';
    const count = remove || mode === 'reorder' ? 1 : result.insertedPages;
    const pageChange = {
      mode, count, from: remove ? Number(req.params.pageNumber) : ['duplicate', 'reorder'].includes(mode) ? (options.currentPage ?? 1) : null,
      to: remove ? null : result.firstInsertedPage, beforeCount: result.numPages + (remove ? 1 : -(result.insertedPages || 0)),
      afterCount: result.numPages,
    };
    if (await save({ pdfData: result.bytes, annotations: result.annotations }, { context, pageChange, pages: [pageChange.from, pageChange.to].filter(Number.isInteger) })) res.json({ ...result, bytes: undefined, pdfData: result.bytes.toString('base64'), contentRevision: createHash('sha256').update(result.bytes).digest('hex') });
  }, owner);
  app.post('/api/shared-document/:token/document/pages', pages(false));
  app.delete('/api/shared-document/:token/document/pages/:pageNumber', pages(true));
  app.post('/api/pdfs/:id/live/pages', auth, pages(false, true));
  app.delete('/api/pdfs/:id/live/pages/:pageNumber', auth, pages(true, true));

  app.get('/api/shared-document/:token', async (req, res) => {
    res.set({ 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
    const unavailable = () => res.status(404).type('text/plain').send('This document link is unavailable.');
    if (!/^[A-Za-z0-9_-]{43}$/.test(req.params.token)) return unavailable();
    try {
      const filter = { deletedAt: null, ...sharedAccess(req) };
      const file = await PDF.findOne(filter).select('user pdfFolder').lean();
      if (!file || await isLocked(file)) return unavailable();
      const download = await PDF.findOne({ ...filter, _id: file._id, pdfFolder: file.pdfFolder ?? null }).select('originalName pdfData');
      if (!download) return unavailable();
      res.attachment(download.originalName).type('application/octet-stream').send(download.pdfData);
    } catch {
      res.status(503).type('text/plain').send('This document link could not be opened. Try again later.');
    }
  });
};
