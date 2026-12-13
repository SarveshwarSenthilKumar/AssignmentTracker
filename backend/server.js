const { callAssistantAPI, assertCurrent, testAssistantConnection } = require('./aiProvider');
const { createAIApprovals, revision: aiRevision } = require('./aiApprovals');
const {scopePayload}=require('./assistantScope');
const taskSchedule=require('./taskSchedule');
const taskDueDate=require('./taskDueDate');
const {registerAIAccess,category:aiFileCategory,restrictRequest:restrictAIRequest,restrictContext:restrictAIContext}=require('./aiAccess');
const {extractEditorActions}=require('./assistantEditor');
require('dotenv').config({path:require('node:path').join(__dirname,'.env')});
const express = require('express');
const mongoose = require('mongoose');
const { createAccountSessions, protectSessionWrites } = require('./accountSessions');
const bcrypt = require('bcryptjs');
const { findInviter, registerSignupReferrals } = require('./signupReferrals');
const multer = require('multer');
const https = require('https');
const { isIP } = require('node:net');
const { resolvePublic } = require('./publicNetwork');
const { documentAction, deleteDocumentRecords } = require('./documentActions');
const { extractPDFPages, deletePDFPage, insertPDFPages, mergePDFDocuments } = require('./pdfPages');
const {appendHistory}=require('./documentEditHistory');
const { presentationMatch } = require('./boardPresentation');
const { resetAccountWorkspace } = require('./accountReset');
const { dependencyChange } = require('./taskDependencies');
const { calendarEntry, validDay: validCalendarDay } = require('./calendarEntries');
const { choices: universityCalendars } = require('./universityCalendars');
const { registerTxstCalendar } = require('./txstCalendar');
const { createCalendarHistory } = require('./calendarHistory');
const { registerMathRecognition } = require('./mathRecognition');
const { registerGeneratedDocuments } = require('./generatedDocuments');
const { calendarLinksOwned: validateCalendarLinks } = require('./calendarLinks');
const { collectCanvasPages } = require('./canvasPagination');
const { parseCalendarICS } = require('./calendarICS');
const { canvasIdentity, canvasTaskFields } = require('./canvasTasks');
const { assignmentDetails, assignmentEstimate } = require('./canvasAssignmentEstimate');
const { assistantRequest, workspaceContext, responsePayload, responseText, responseSources } = require('./assistant');
const { diagnostic, AssistantAPIError, safeMessage } = require('./assistantDiagnostics');
const { createHash, randomUUID } = require('node:crypto');
const { createAssistantCredentials } = require('./assistantCredentials');
const { registerWorkspaceSettings, NAVIGATION_PAGES } = require('./workspaceSettings');
const { AssistantConversation, registerConversationRoutes, prepareConversation, finishConversation } = require('./assistantConversations');

const app = express();
app.disable('x-powered-by');
app.use(require('./responseProtection'));
const PORT = process.env.PORT || 5000;

// Middleware
app.use('/api', require('./requestDiagnostics'));
app.use('/api', protectSessionWrites);
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (Number.isInteger(proxyHops) && proxyHops >= 1 && proxyHops <= 5) app.set('trust proxy', proxyHops);

// File upload configuration
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 8, fieldSize: 16 * 1024, parts: 10, headerPairs: 32 } });

function databaseStartupGuidance(error) {
  const cause = error.cause ?? error;
  if (error.name === 'MongoParseError') return 'Check the format of MONGODB_URI in backend/.env.';
  if ([13, 18, 8000].includes(error.code) || [13, 18, 8000].includes(cause.code)) {
    return 'Check the database username, password, and permissions.';
  }
  if (['ENOTFOUND', 'ENODATA', 'EAI_AGAIN', 'ESERVFAIL'].includes(cause.code)) {
    return 'Check DNS resolution and confirm the cluster hostname in MONGODB_URI.';
  }
  return 'Check that MongoDB is reachable. For Atlas, check the cluster status and confirm your current public IP is allowed under Network Access.';
}

// User Schema
const TERMS_VERSION='1.15';
const PRIVACY_VERSION='1.14';
const userSchema = new mongoose.Schema({
  friendInviteHash: { type: String, select: false, index: { sparse: true } },
  friendInviteExpiresAt: { type: Date, select: false },
  friendInviteMessage: { type: String, maxlength: 300, select: false },
  signupReferralCode: { type: String, select: false, index: { unique: true, sparse: true } },
  signupReferredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', select: false, index: { sparse: true } },
  approvalPending: Boolean,
  sessionGeneration: { type: Number, default: 0 },
  deactivatedAt: { type: Date, default: null },
  deactivatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  approvedAt: Date,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  termsAcceptance:{version:String,acceptedAt:Date,method:String},
  privacyAcceptance:{version:String,acceptedAt:Date,method:String},
  socialConnections: { type: mongoose.Schema.Types.Mixed, select: false, default: ()=>({}) },
  githubTokenEncrypted: { type: String, select: false },
  socialConnectionVersions: { type: mongoose.Schema.Types.Mixed, select: false, default: ()=>({}) },
  aiAccess: { type: mongoose.Schema.Types.Mixed, default: ()=>({}) },
  aiAccessUpdatedAt: { type: Date, select: false },
  calendarColors: { type: Map, of: String, default: {} },
  calendarCategories:{type:[new mongoose.Schema({id:String,name:String,color:String},{_id:false})],default:[]},
  hiddenCalendarIds: { type: [String], default: [] },
  interestedCalendarIds: { type: [String], default: [], select: false },
  birthday: { type: String, default: '', select: false },
  calendarDayNotes: { type: Map, of: String, select: false },
  calendarHistoryRevision: { type: Number, default: 0 },
  folderHierarchyRevision:{type:Number,default:0},
  searchIndexRevision:{type:Number,default:0},
  hideTxstEvents: { type: Boolean, default: false },
  calendarUniversity: { type: String, enum: ['none', 'custom', ...universityCalendars.map(option => option.id)], default: 'none' },
  calendarFeedUrl: { type: String, default: '', maxlength: 2048, select: false },
  workflowProfiles: { type: mongoose.Schema.Types.Mixed, select: false },
  workflowLayout: { type: mongoose.Schema.Types.Mixed, select: false },
  workflowRevision: { type: Number, default: 0, select: false },
  savedSearches: { type: [new mongoose.Schema({
    id: String, name: String, query: String, scope: String, overdue: Boolean, trash: Boolean, pinned: Boolean,
  }, { _id: false })], select: false },
  annotationKits: { type: [mongoose.Schema.Types.Mixed], default: [], select: false },
  annotationKitRevision: { type: Number, default: 0, select: false },
  bookmarkLibrary: { type: mongoose.Schema.Types.Mixed, select: false },
  bookmarkRevision: { type: Number, default: 0, select: false },
  geminiApiKeyEncrypted: { type: String, select: false },
  geminiApiKeyLastFour: { type: String, select: false },
  geminiApiKeyUpdatedAt: { type: Date, select: false },
  timeZone: { type: String, default: '' },
  themeMode: { type: String, enum: ['dark','light','system'], default: 'dark' },
  appearance: {
    type: new mongoose.Schema({
      accent: String, textSize: String, density: String, corners: String, contrast: String, motion: String, loadingAnimations: String,
      fontFamily: String, wallpaper: String, wallpaperImage: String,
    }, { _id: false }),
    default: undefined,
  },
  confirmTaskDeletion: { type: Boolean, default: true },
  completedTaskRetentionDays: { type: Number, default: 0 },
  deletedTaskRetentionDays: { type: Number, default: 7 },
  confirmOtherActions: { type: Boolean, default: true },
  taskColumnNames: {
    type: new mongoose.Schema({ todo: String, 'in-progress': String, completed: String }, { _id: false }),
    default: undefined,
  },
  showInProgressColumn: { type: Boolean, default: true },
  showTaskStreaks: { type: Boolean, default: true },
  lockedSections: { type: [String], default: [] },
  sectionLockPasswordHash: { type: String, default: '', select: false },
  showTaskContributionGraph: { type: Boolean, default: true },
  taskSortBy:{type:String,enum:['dueDate','manual','createdAt','completedAt','text','status'],default:'dueDate'},
  taskSortOrder:{type:String,enum:['asc','desc'],default:'asc'},
  studyPhoneEnabled: { type: Boolean, default: true },
  showSetupBanner: { type: Boolean, default: true },
  hiddenFeatures: { type: [String], default: [] },
  navigationPins: { type: [String], default: undefined },
  navigationMenus: { type: mongoose.Schema.Types.Mixed, default: undefined },
  navigationNewTabs: { type: [String], default: undefined },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  canvasUrl: {
    type: String,
    default: null,
  },
  canvasToken: { type: String, select: false }, // Legacy migration only.
  canvasTokenEncrypted: { type: String, select: false },
  lastCanvasSync: {
    type: Date,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const User = mongoose.model('User', userSchema);
const accountSessions = createAccountSessions(mongoose, User);
const resourceLimits = require('./resourceLimits').createResourceLimits(mongoose, accountSessions);
app.use('/api', resourceLimits.protect);
const assistantCredentials = createAssistantCredentials(User);

// Folder Schema
const { stageUpdate, registerTaskStages } = require('./taskStages');
const folderSchema = new mongoose.Schema({
  stages: { type: [new mongoose.Schema({ id: String, name: String, complete: Boolean }, { _id: false })], default: [] },
  stageRevision: { type: Number, default: 0 },
  taskShareHash: { type:String,select:false,index:{sparse:true} },
  taskShareExpiresAt: { type:Date,select:false },
  taskShareRecipient: { type:mongoose.Schema.Types.ObjectId,select:false },
  taskShareSecret: { type:String,select:false },
  attachmentIds:[{type:mongoose.Schema.Types.ObjectId,ref:'PDF'}],
  description:{type:String,default:'',maxlength:2000},
  parentId:{type:mongoose.Schema.Types.ObjectId,ref:'Folder',default:null,index:true},
  name: {
    type: String,
    required: true,
  },
  color: {
    type: String,
    default: '#0ea5e9',
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

folderSchema.index({ user: 1, createdAt: 1 });
const Folder = mongoose.model('Folder', folderSchema);

// Todo Schema
const todoSchema = new mongoose.Schema({
  stageId: { type: String, default: null },
  starred: { type: Boolean, default: false },
  progressTarget: { type: Number, default: null },
  restoredAt: { type: Date, default: null },
  progressMilestones: { type: [new mongoose.Schema({ day: String, target: Number }, { _id: false })], default: [] },
  progressUnit: { type: String, default: '' },
  progressAutoComplete: { type: Boolean, default: false },
  progressLogs: { type: [new mongoose.Schema({ id: String, day: String, amount: Number, note: { type: String, default: '', maxlength: 1000 }, createdAt: { type: Date, default: Date.now } }, { _id: false })], default: [] },
  manualOrder: { type: Number, default: null },
  scheduledDate:{type:String,default:null},
  text: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  dependsOn: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Todo' }],
  links: {
    type: [String],
    default: [],
  },
  status: {
    type: String,
    enum: ['todo', 'in-progress', 'completed'],
    default: 'todo',
  },
  folder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Folder',
    default: null,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: {
    type: Date,
    default: null,
  },
  dueDate: {
    type: Date,
    default: null,
  },
  calendarEndDate: { type: Date, default: null },
  calendarAllDay: { type: Boolean, default: false },
  calendarDate: { type: String, default: null },
  calendarLastDate: { type: String, default: null },
  calendarLocation: { type: String, default: '' },
  calendarContext: { type: String, default: '' },
  canvasInstructions: { type: String },
  canvasSubmittedAt: { type: Date, default: undefined },
  canvasEstimate: {
    type: new mongoose.Schema({ low: Number, high: Number, reason: String }, { _id: false }),
    default: undefined,
  },
  canvasId: {
    type: String,
    default: null,
  },
  canvasType: {
    type: String,
    enum: ['assignment', 'calendar_event', null],
    default: null,
  },
});

todoSchema.index({ user: 1, createdAt: -1 });
const Todo = mongoose.model('Todo', todoSchema);

const CalendarEntry = mongoose.model('CalendarEntry', new mongoose.Schema({
  seriesId: { type: String, index: true },
  seriesRule: { type: mongoose.Schema.Types.Mixed },
  eventShareHash: { type: String, index: { sparse: true }, select: false },
  eventShareDocumentIds: { type: [mongoose.Schema.Types.ObjectId], default: undefined, select: false },
  sharedFromEventId: { type: mongoose.Schema.Types.ObjectId },
  sharedEventSync: { type: mongoose.Schema.Types.Mixed },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, maxlength: 200 },
  kind: { type: String, enum: ['appointment','marker','sports','class'], required: true },
  sports:{type:new mongoose.Schema({sport:{type:String,maxlength:120},league:{type:String,maxlength:120},team:{type:String,maxlength:120},opponent:{type:String,maxlength:120}},{_id:false}),default:null},
  externalId:{type:String,maxlength:200,index:true},
  categoryId:{type:String,default:null,maxlength:36},
  notes: { type: String, default: '', maxlength: 4000 },
  meetingNotes: { type: String, default: '', maxlength: 12000 },
  location: { type: String, default: '', maxlength: 300 },
  allDay: { type: Boolean, default: true },
  startDate: { type: String, required: true }, endDate: { type: String, required: true },
  startAt: { type: Date, default: null }, endAt: { type: Date, default: null },
  reminderMinutes: { type: Number, enum: [0, 5, 15, 30, 60, 1440], default: null },
  done: { type: Boolean, default: false },
  taskIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Todo' }],
  documentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'PDF' }],
}, { timestamps: true }));

// Document storage (legacy PDF collection remains compatible).
const pdfSchema = new mongoose.Schema({
  friendShares: {
    type:[new mongoose.Schema({
      recipient:{type:mongoose.Schema.Types.ObjectId,required:true},
      friendship:{type:mongoose.Schema.Types.ObjectId,required:true},
      message:{type:String,maxlength:300,default:''}
    },{_id:false})],
    default:[],select:false
  },
  audienceLinks: { type: [new mongoose.Schema({
    id: String, label: String, hash: String, secret: String, version: Number,
    role: { type: String, enum: ['view', 'edit'] }, expiresAt: Date, message: String,
  }, { _id: false })], select: false },
  shareLinkHash: { type: String, select: false, index: { sparse: true } },
  shareLinkSecret: { type: String, select: false },
  shareLinkMessage: { type: String, maxlength: 300, select: false },
  shareLinkExpiresAt: { type: Date, default: null, select: false },
  shareLinkRole: { type: String, enum: ['view', 'edit'], default: 'view', select: false },
  revokedCollaborators: { type: [String], default: [], select: false },
  documentAdmins: { type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [], select: false },
  editHistory: { type: Array, default: [], select: false },
  name: {
    type: String,
    required: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  deletedAt: { type: Date, default: null },
  starred: { type: Boolean, default: false },
  iconColor: { type: String, default: null, match: /^#[a-f\d]{6}$/i },
  mimeType: { type: String, default: 'application/pdf' },
  originalBackup: { type: Buffer, default: null },
  copiedFromName: { type: String, default: '' },
  documentKind: { type: String, enum: ['document','whiteboard'], default: 'document' },
  whiteboardAppearance: mongoose.Schema.Types.Mixed,
  // Saved viewport positions for whiteboard stops and PDF reading checkpoints.
  presentationStops: { type: [mongoose.Schema.Types.Mixed], default: undefined, select: false },
  presentationRevision: { type: Number, default: 0, select: false },
  pdfData: {
    type: Buffer,
    required: true,
  },
  annotations: {
    type: Array,
    default: [],
  },
  tags: {
    type: [String],
    default: [],
  },
  pdfFolder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PDFFolder',
    default: null,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  todo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Todo',
    default: null,
  },
  taskIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Todo' }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const { nameKey, sameFolder, checkNames, DuplicateNameError } = require('./uniqueNames');
async function documentNames(Model, user, folder, exclude = [], session = null) {
  return Model.find({ user, pdfFolder: folder ?? null, deletedAt: null, _id: { $nin: exclude } })
    .select('name pdfFolder').session(session).lean();
}

pdfSchema.pre('save', async function () {
  if (this.deletedAt || (!this.isNew && !this.isModified('name') && !this.isModified('pdfFolder'))) return;
  const existing = await documentNames(this.constructor, this.user, this.pdfFolder, [this._id], this.$session());
  checkNames(existing, [this], 'pdfFolder', 'document');
});
pdfSchema.index({'friendShares.recipient':1,'friendShares.friendship':1},{sparse:true});
pdfSchema.index({ 'audienceLinks.hash': 1 }, { sparse: true });
pdfSchema.index({ user: 1, createdAt: -1 });
const PDF = mongoose.model('PDF', pdfSchema);

async function copyName(source, suffix) {
  const names = new Set((await documentNames(PDF, source.user, source.pdfFolder)).map(file => nameKey(file.name)));
  for (let index = 1; ; index++) {
    const ending = ` (${suffix}${index === 1 ? '' : ` ${index}`})`;
    const candidate = source.name.slice(0, 120 - ending.length).trimEnd() + ending;
    if (!names.has(nameKey(candidate))) return candidate;
  }
}

// PDF Folder Schema
const pdfFolderSchema = new mongoose.Schema({
  sharedWith: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false, index: true },
  sharedEditors: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false },
  attachmentIds:[{type:mongoose.Schema.Types.ObjectId,ref:'PDF'}],
  parentId:{type:mongoose.Schema.Types.ObjectId,ref:'PDFFolder',default:null,index:true},
  name: {
    type: String,
    required: true,
  },
  color: {
    type: String,
    default: '#3b82f6',
  },
  description: {
    type: String,
    default: '',
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

pdfFolderSchema.index({ user: 1, createdAt: 1 });
const PDFFolder = mongoose.model('PDFFolder', pdfFolderSchema);

// Auth Middleware
const workspaceFence = require('./workspaceWriteFence')(mongoose);
const policyStatus=require('./policyStatus')({User,mongoose,termsVersion:TERMS_VERSION,privacyVersion:PRIVACY_VERSION});
const authenticateToken = async (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  try {
    const identity = await accountSessions.identify(req, { touch: true, rotateResponse: res });
    if (!identity) return res.status(401).json({ message: 'Invalid or expired token' });
    const user = { userId: String(identity.account._id), username: identity.account.username };
    req.user = user;
    req.accountSession = identity.record;
    if (!await resourceLimits.verifyAccount(req, res)) return;
    const policy=await policyStatus.check(user.userId);
    if(policy?.found===false)return res.status(401).json({message:'Account not found. Sign in again.'});
    req.policyCurrent = policy?.current;
    const policyRoute = ['/api/account/policies', '/api/account/policies/accept', '/api/account/policies/contact']
      .includes(req.originalUrl.split('?')[0]);
    if (!policyRoute && req.policyCurrent !== true) {
      if (req.policyCurrent === false) return res.status(428).json({ code: 'POLICY_ACCEPTANCE_REQUIRED', message: 'Review and accept the current Terms and Conditions and Privacy Policy.' });
      return res.status(503).json({ code: 'POLICY_VERIFICATION_UNAVAILABLE', message: 'Could not verify policy acceptance. Try again shortly.' });
    }
    const exclusiveWrite = ['/api/user/reset', '/api/folders/:id/with-contents', '/api/pdf-folders/:id/with-contents'].includes(req.route?.path);
    const dataExport = ['/api/user/export', '/api/user/export/documents'].includes(req.route?.path);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !exclusiveWrite && !dataExport) {
      if (!await workspaceFence.hold(req, res, user.userId)) {
        return res.status(409).json({ message: 'The workspace is busy or being reset. Try again shortly.' });
      }
    }
    next();
  } catch (error) { next(error); }
};

app.get('/api/account/policies',authenticateToken,(req,res)=>{
  res.set('Cache-Control','no-store');
  res.json({required:req.policyCurrent===false,verified:typeof req.policyCurrent==='boolean',termsVersion:TERMS_VERSION,privacyVersion:PRIVACY_VERSION});
});
app.post('/api/account/policies/contact',authenticateToken,async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
    const message=req.body.message;
    if(typeof message!=='string'||!message.trim()||message.length>6000)return res.status(400).json({message:'Enter a message of up to 6,000 characters.'});
    const contactEmail=require('./feedbackContactEmail')(req.body.contactEmail);
    if(typeof req.body.submissionId!=='string'||!/^[a-f\d-]{36}$/i.test(req.body.submissionId))return res.status(400).json({message:'Invalid submission identifier. Reload and try again.'});
    const Report=mongoose.models.BugReport;
    const existing=await Report.findOne({user:req.user.userId,submissionId:req.body.submissionId}).select('_id');
    if(existing)return res.json({id:existing._id});
    if(await Report.countDocuments({user:req.user.userId,createdAt:{$gte:new Date(Date.now()-3600000)}})>=10)return res.status(429).json({message:'Please wait before sending more messages.'});
    const record=await Report.create({user:req.user.userId,submissionId:req.body.submissionId,contactEmail,source:'policy-contact',section:'Account',severity:'normal',title:'Policy review question',description:message.trim()});
    res.status(201).json({id:record._id});
  }catch(error){res.status(400).json({message:error.message==='Enter a valid contact email or leave it blank.'?error.message:'Could not save your message. Please retry.'});}
});
app.post('/api/account/policies/accept',authenticateToken,async(req,res)=>{
  res.set('Cache-Control','no-store');
  if(req.body.termsVersion!==TERMS_VERSION||req.body.privacyVersion!==PRIVACY_VERSION)return res.status(409).json({message:'The policies changed again. Reload and review the latest documents.'});
  if(req.body.termsAccepted!==true||req.body.privacyAccepted!==true)return res.status(400).json({message:'Explicitly accept both documents to continue.'});
  try{
    const acceptedAt=new Date();
    const saved=await User.updateOne({_id:req.user.userId},{$set:{termsAcceptance:{version:TERMS_VERSION,acceptedAt,method:'policy-update-checkbox'},privacyAcceptance:{version:PRIVACY_VERSION,acceptedAt,method:'policy-update-checkbox'}}});
    if(!saved.matchedCount)return res.status(401).json({message:'Account not found. Sign in again.'});
    policyStatus.accepted(req.user.userId);
    res.json({required:false,verified:true,termsVersion:TERMS_VERSION,privacyVersion:PRIVACY_VERSION});
  }catch{res.status(503).json({message:'Could not save your agreement. Please try again.'});}
});

// Auth Routes
// Register
// Fail promptly rather than buffering authentication queries while MongoDB is offline.
app.use(['/api/auth/login','/api/auth/register'], (req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(mongoose.connection.readyState!==1)return res.status(503).json({message:'The account database is not connected yet. Check the backend MongoDB configuration and try again shortly.'});
  next();
});

function registrationConflict(res, fields) {
  const errors = {};
  if (fields.includes('username')) errors.username = 'This username is already taken.';
  if (fields.includes('email')) errors.email = 'This email is already registered.';
  return res.status(409).json({ message: 'Choose a different username or email.', fieldErrors: errors });
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username: rawUsername, email: rawEmail, password } = req.body || {};
    const username = typeof rawUsername === 'string' ? rawUsername.trim() : '';
    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

    const fieldErrors = {};
    if (!username || username.length > 80 || /[@\p{Cc}]/u.test(username)) {
      fieldErrors.username = 'Enter a username up to 80 characters without @ or control characters.';
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) {
      fieldErrors.email = 'Enter a valid email address up to 254 characters.';
    }
    if (typeof password !== 'string' || password.length < 8 || !password.trim() || Buffer.byteLength(password, 'utf8') > 72) {
      fieldErrors.password = 'Use at least 8 characters and at most 72 UTF-8 bytes.';
    }
    if (Object.keys(fieldErrors).length) {
      return res.status(400).json({ message: 'Check the highlighted fields.', fieldErrors });
    }

    if(req.body.termsAccepted!==true||req.body.termsReviewed!==true)return res.status(428).json({message:'Review and agree to the Terms and Conditions before creating an account.'});
    if(req.body.termsVersion!==TERMS_VERSION)return res.status(409).json({message:'The Terms and Conditions version has changed. Refresh the page, review the current version and agree again.'});

    const [emailTaken, usernameTaken] = await Promise.all([User.exists({ email }), User.exists({ username })]);
    const conflicts = [];
    if (emailTaken || adminAccess.isReservedEmail(email)) conflicts.push('email');
    if (usernameTaken) conflicts.push('username');
    if (conflicts.length) return registrationConflict(res, conflicts);

    const [hashedPassword, inviter] = await Promise.all([
      bcrypt.hash(password, 12),
      findInviter(User, req.body.referralCode),
    ]);
    const user = new User({ username, email, password: hashedPassword,
      ...(inviter && { signupReferredBy: inviter._id }),
      termsAcceptance:{version:TERMS_VERSION,acceptedAt:new Date(),method:'signup-checkbox'} });
    await user.save();
    return res.status(201).json({ message: 'Account created. Sign in to open your workspace.' });

  } catch (error) {
    if (error.code === 11000) return registrationConflict(res, Object.keys(error.keyPattern || error.keyValue || {}));
    res.status(500).json({ message: 'Error creating user' });
  }
});

const serializeSessionUser = user => ({
  id: user._id,
  username: user.username, createdAt: user.createdAt,
  email: user.email,
  timeZone: user.timeZone || '',
  studyPhoneEnabled: user.studyPhoneEnabled!==false, showSetupBanner:user.showSetupBanner!==false,hiddenFeatures:user.hiddenFeatures||[],navigationPins:user.navigationPins??null,navigationMenus:user.navigationMenus??null,navigationNewTabs:user.navigationNewTabs??null,
  themeMode: ['light','system'].includes(user.themeMode)?user.themeMode:'dark', appearance:user.appearance??null, taskColumnNames:user.taskColumnNames??null,
});
accountSessions.register(app, authenticateToken, serializeSessionUser);
registerSignupReferrals(app, authenticateToken, User);

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, email, password } = req.body || {};
    const login = identifier ?? email;

    if (typeof login !== 'string' || !login.trim() || typeof password !== 'string' || !password || password.length > 1024 || login.length > 320) {
      return res.status(400).json({ message: 'Enter your username or email and your password.' });
    }

    const value = login.trim();
    const user = await User.findOne({ email: value.toLowerCase() }) ||
      (identifier !== undefined ? await User.findOne({ username: value }) : null);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    if (user.deactivatedAt) return res.status(403).json({ code: 'ACCOUNT_DEACTIVATED', message: 'This account has been deactivated. Contact the platform operator.' });

    const sessionId = await accountSessions.create(req, res, user, { remember: req.body?.rememberMe === true });
    res.json({ sessionId, user: serializeSessionUser(user) });
  } catch (error) {
    res.status(500).json({ message: 'Error logging in' });
  }
});

// Routes
const StudyItem=require('./study')(app,authenticateToken,{mongoose,AssistantConversation,PDF});
require('./studyTables')(app, authenticateToken, mongoose);
const SavedJob=require('./jobs')(app,authenticateToken,mongoose);
const DetectiveWall=require('./detectiveWalls')(app,authenticateToken,{mongoose});
require('./globalSearch')(app,authenticateToken,{mongoose,User,Todo,PDF,Folder,PDFFolder,CalendarEntry,SavedJob,AssistantConversation,StudyItem,resourceLimits});
const aiRequests = new Map();
const aiModel = () => process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
require('./accountConnections')(app,authenticateToken,{User,mongoose,workspaceFence});
require('./changePassword')(app,authenticateToken,User,accountSessions);
require('./githubConnection')(app,authenticateToken,{User});
const requireAIAccess=registerAIAccess(app,authenticateToken,User,accountSessions);
const aiApprovals = createAIApprovals(mongoose);
require('./studyAnswers')(app,authenticateToken,{StudyItem,credentials:assistantCredentials,model:aiModel,requireAIAccess});
require('./studyPractice')(app,authenticateToken,{StudyItem,credentials:assistantCredentials,model:aiModel,requireAIAccess,aiApprovals});
require('./jobFileImport')(app,authenticateToken,{credentials:assistantCredentials,model:aiModel,requireAIAccess});
require('./coverLetterGeneration')(app,authenticateToken,{PDF,SavedJob,mongoose,credentials:assistantCredentials,model:aiModel,requireAIAccess});
require('./coverLetterGeneration')(app,authenticateToken,{PDF,SavedJob,mongoose,credentials:assistantCredentials,model:aiModel,requireAIAccess,documentType:'resume'});
require('./resumeQuiz')(app,authenticateToken,{PDF,mongoose,credentials:assistantCredentials,model:aiModel,requireAIAccess});
require('./coldEmails')(app,authenticateToken,{PDF,mongoose,credentials:assistantCredentials,model:aiModel,requireAIAccess});
require('./slideDesign')(app,authenticateToken,{credentials:assistantCredentials,model:aiModel,requireAIAccess});
require('./pdfCleanup')(app,authenticateToken,{PDF,mongoose,credentials:assistantCredentials,model:aiModel,requireAIAccess,aiApprovals,editableAIDocument});
app.use('/api/assistant/chat',authenticateToken,requireAIAccess());
app.use('/api/assistant/test',authenticateToken,requireAIAccess());
app.use('/api/calculator/recognize',authenticateToken,requireAIAccess('recognition'));
registerMathRecognition(app,authenticateToken,assistantCredentials,aiModel);
require('./classScheduleImport')(app,authenticateToken,assistantCredentials,aiModel,requireAIAccess);
registerGeneratedDocuments(app,authenticateToken,{credentials:assistantCredentials,model:aiModel,PDF,PDFFolder,User,mongoose,requireAIAccess,aiApprovals});
require('./oneNoteImport').registerOneNoteImport(app, authenticateToken, upload);
async function editableAIDocument(req, id) {
  if (!/^[a-f\d]{24}$/i.test(id || '') || !req.aiAccess.editorRead || !req.aiAccess.editorWrite) return null;
  const owner = { user: req.user.userId };
  const file = await PDF.findOne({ _id: id, ...owner, deletedAt: null }).select('name tags originalName mimeType updatedAt pdfFolder').lean();
  if (!file || !req.aiAccess[aiFileCategory(file)]) return null;
  const account = await User.findById(req.user.userId).select('lockedSections').lean();
  const locks = new Set(account?.lockedSections || []);
  if (!account || locks.has('documents') || locks.has('file:' + id.toLowerCase())) return null;
  const seen = new Set();
  for (let folder = file.pdfFolder; folder;) {
    const key = String(folder);
    if (seen.size >= 100 || seen.has(key) || locks.has('documents:' + key)) return null;
    seen.add(key);
    const parent = await PDFFolder.findOne({ _id: folder, ...owner }).select('parentId').lean();
    if (!parent) return null;
    folder = parent.parentId;
  }
  return file;
}

app.post('/api/assistant/editor-proposals/:id/confirm', authenticateToken, requireAIAccess(), async (req, res) => {
  try {
    const file = await editableAIDocument(req, req.body?.documentId);
    if (!file) return res.status(403).json({ message: 'You cannot apply AI edits to this document.' });
    const approval = await aiApprovals.consume(req, req.params.id, 'editor', String(file._id));
    if (!approval || approval.revision !== aiRevision(file.updatedAt)) {
      return res.status(409).json({ message: 'This proposal expired or the document changed. Ask for a new proposal.' });
    }
    await assertCurrent(req);
    const current = await editableAIDocument(req, req.body.documentId);
    if (!current || approval.revision !== aiRevision(current.updatedAt)) {
      return res.status(409).json({ message: 'The document or its access changed. Ask for a new proposal.' });
    }
    res.json({ actions: approval.data, documentId: String(file._id) });
  } catch (error) {
    res.status(error instanceof AssistantAPIError ? error.status : 503)
      .json({ message: error instanceof AssistantAPIError ? error.message : 'Could not verify this edit proposal.' });
  }
});

function aiState(userId) {
  const now = Date.now();
  for (const [id, state] of aiRequests) if (!state.busy && now - state.start >= 600000) aiRequests.delete(id);
  let state = aiRequests.get(userId);
  if (!state) { state = { start:now, count:0, busy:false, testStart:now, testCount:0, lastResult:null }; aiRequests.set(userId,state); }
  return state;
}
function aiFailure(res,state,status,category,message,action,extra={}) {
  const report=diagnostic(category,message,action,{model:safeMessage(aiModel()),...extra,httpStatus:status});
  if (state) state.lastResult=report;
  res.set('X-Assistant-Trace-Id',report.traceId);
  if (report.retryable && report.retryAfterSeconds) res.set('Retry-After',String(report.retryAfterSeconds));
  res.status(status).json({message:report.message,diagnostics:report});
}
assistantCredentials.registerRoutes(app,authenticateToken,userId=>{const state=aiRequests.get(userId);if(state)state.lastResult=null});
registerWorkspaceSettings(app,authenticateToken,User);
require('./bookmarks')(app,authenticateToken,User);
require('./annotationKits')(app,authenticateToken,User);
require('./savedSearches')(app,authenticateToken,User);
require('./phoneReference')(app,authenticateToken);
async function aiCredential(req,res,state,traceId){
  let credential;
  try{credential=await assistantCredentials.resolve(req.user.userId)}catch{aiFailure(res,state,503,'configuration','Could not load your saved AI settings.','Try again or review AI settings on the Account page.',{traceId,stage:'configuration'});return null}
  if(credential.accountMissing){aiFailure(res,state,404,'account_unavailable','Account not found.','Sign in again.',{traceId,stage:'configuration'});return null}
  if(!credential.apiKey){aiFailure(res,state,503,'configuration',credential.needsReplacement?'Your saved Gemini key needs to be replaced.':'The assistant is not connected yet.',credential.needsReplacement?'Replace your API key in Account → AI settings. The saved credential could not be decrypted.':'Add your Gemini API key in Account → AI settings.',{traceId,stage:'configuration'});return null}
  return credential;
}
app.get('/api/assistant/status', authenticateToken, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try{
    const state=aiState(String(req.user.userId)),credential=await assistantCredentials.resolve(req.user.userId);
    if(credential.accountMissing)return res.status(404).json({message:'Account not found.'});
    res.json({...assistantCredentials.describe(credential),model:safeMessage(aiModel(),[credential.apiKey]),lastResult:state.lastResult,limits:{used:state.count,limit:20,windowSeconds:600,resetAt:new Date(state.start+600000).toISOString(),inProgress:state.busy}});
  }catch{res.status(503).json({message:'Could not load AI connection settings.'})}
});
app.post('/api/assistant/test', async (req,res) => {
  res.set('Cache-Control','no-store');
  const state=aiState(String(req.user.userId)),traceId=randomUUID();
  const credential=await aiCredential(req,res,state,traceId);if(!credential)return;
  if (state.busy) return aiFailure(res,null,409,'request_in_progress','Another AI request is still running for this account.','Wait for it to finish or stop the request in the tab where it started.',{traceId,retryable:true,retryAfterSeconds:1,stage:'application'});
  if (Date.now()-state.testStart>=60000) { state.testStart=Date.now();state.testCount=0; }
  if (state.testCount>=5) return aiFailure(res,state,429,'test_limit','The API connection test limit was reached.','Wait for the test timer before checking again.',{traceId,retryable:true,retryAfterSeconds:Math.ceil((state.testStart+60000-Date.now())/1000),stage:'application'});
  state.testCount++;state.busy=true;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
  const disconnected=()=>{if(!res.writableEnded)controller.abort()};res.on('close',disconnected);
  try {
    const diagnostics = await testAssistantConnection(aiModel(), { apiKey: credential.apiKey, signal: controller.signal, traceId, request: req });
    state.lastResult = { ...diagnostics, httpStatus: 200 };
    res.set('X-Assistant-Trace-Id', traceId).json({ configured: true, model: diagnostics.model, diagnostics: state.lastResult });
  } catch (error) {
    if (!res.destroyed) {
      if (error instanceof AssistantAPIError) {
        const status = error.diagnostics.category === 'timeout' ? 504 : error.status;
        const { providerMessage, quotaDetails, ...diagnostics } = error.diagnostics;
        state.lastResult = { ...diagnostics, traceId, httpStatus: status };
        res.set('X-Assistant-Trace-Id', traceId).status(status).json({ message: error.message, diagnostics: state.lastResult });
      } else {
        aiFailure(res, state, 502, 'invalid_response', 'The API connection test could not finish.', 'Check the configured model and try again.', { traceId });
      }
    }
  } finally {clearTimeout(timeout);res.off('close',disconnected);state.busy=false;if(res.destroyed&&!res.writableEnded)res.end();}
});
registerConversationRoutes(app, authenticateToken);
app.post('/api/assistant/chat', authenticateToken, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const userId=String(req.user.userId),state=aiState(userId),traceId=randomUUID(),started=Date.now();
  let request,stage='validation',providerReport=null,turn=null,turnFinished=false;
  try { request = assistantRequest({...req.body,messages:[{role:'user',content:req.body.regenerate===true?'Regenerate the last answer.':req.body.question}]}); } catch (error) { return aiFailure(res,state,400,'validation',error.message,'Review the question and context options, then try again.',{traceId,stage}); }
  const credential=await aiCredential(req,res,state,traceId);if(!credential)return;
  if (state.busy) return aiFailure(res,null,409,'request_in_progress','Another AI request is still running for this account.','Wait for it to finish or stop the request in the tab where it started.',{traceId,retryable:true,retryAfterSeconds:1,stage:'application'});
  if (state.count >= 20) return aiFailure(res,state,429,'app_limit','This account reached the app’s chat request limit.','Wait until the application limit resets. This is separate from Gemini billing and rate limits.',{traceId,retryable:true,retryAfterSeconds:Math.ceil((state.start+600000-Date.now())/1000),stage:'application'});
  state.busy = true; state.count++;
  const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 60000);
  const disconnected = () => { if (!res.writableEnded) controller.abort(); };
  res.on('close', disconnected);
  try {
    stage='load_conversation';
    turn=await prepareConversation(userId,req.body);request.messages=turn.history;restrictAIRequest(request,req.aiAccess);
    stage='load_workspace';
    const user = await User.findById(userId).select('username email timeZone createdAt canvasUrl lastCanvasSync').lean();
    if (!user) { await finishConversation(turn,null,'Account not found.');turnFinished=true;return aiFailure(res,state,404,'account_unavailable','Account not found.','Sign in again and retry.',{traceId,stage}); }
    let tasks=[],entries=[],documents=[],folders=[],documentFolders=[],totals={};
    if (request.includeWorkspace) {
      const owner = { user: userId }, active = { user: userId, deletedAt: null };
      const results = await Promise.all([
        Todo.find(owner).select('text description status dueDate scheduledDate folder dependsOn links calendarDate calendarAllDay calendarEndDate calendarLastDate calendarLocation calendarContext').sort({updatedAt:-1,createdAt:-1}).limit(250).lean(),
        CalendarEntry.find(owner).sort({updatedAt:-1}).limit(250).lean(),
        PDF.find(active).select('name originalName mimeType pdfFolder taskIds todo updatedAt tags').sort({updatedAt:-1}).limit(200).lean(),
        Folder.find(owner).select('name').limit(100).lean(), PDFFolder.find(owner).select('name').limit(100).lean(),
        Todo.countDocuments(owner), CalendarEntry.countDocuments(owner), PDF.countDocuments(active)
      ]);
      [tasks,entries,documents,folders,documentFolders]=results;
      totals={tasks:results[5],calendarEntries:results[6],documents:results[7],includedTasks:tasks.length,includedCalendarEntries:entries.length,includedDocuments:documents.length};
    }
    let file=[];
    const fileIds=[...new Set([...request.documentIds,...(request.includeDocument&&request.documentId?[request.documentId]:[])])];
    if(fileIds.length){
      stage='read_document';
      file=await PDF.find({_id:{$in:fileIds},user:userId,deletedAt:null}).select('name originalName mimeType pdfData tags');
      if(file.length!==fileIds.length){await finishConversation(turn,null,'One or more attached documents are unavailable. Remove them and retry.');turnFinished=true;return aiFailure(res,state,404,'document_unavailable','An attached document is unavailable or does not belong to your account.','Remove unavailable attachments or turn off open-file context, then resend.',{traceId,stage});}
      if(file.some(item=>!req.aiAccess[aiFileCategory(item)])){
        await finishConversation(turn,null,'A selected file category is disabled in Account → AI access.');turnFinished=true;
        return res.status(403).json({message:'A selected file category is disabled in Account → AI access. Remove that file or update your access settings.'});
      }
      file.sort((a,b)=>fileIds.indexOf(String(a._id))-fileIds.indexOf(String(b._id)));
      if(file.reduce((total,item)=>total+(item.pdfData?.length||0),0)>20*1024*1024){await finishConversation(turn,null,'Attached files exceed the combined 20 MB limit. Remove a file and retry.');turnFinished=true;return aiFailure(res,state,400,'file_limit','Attached files exceed the combined 20 MB limit.','Remove a file and retry.',{traceId,stage});}
      turn.messages.at(-1).attachments=file.map(item=>({id:String(item._id),name:String(item.name||'Attached file').slice(0,200),mimeType:item.mimeType}));
    }
    if (controller.signal.aborted) { if (res.destroyed) return; throw new Error('Request timed out.'); }
    const context = restrictAIContext(workspaceContext({user,tasks,entries,documents:documents.filter(file=>req.aiAccess[aiFileCategory(file)]),folders,documentFolders,totals},request),req.aiAccess);
    const editTarget = request.editor && !request.editor.readOnly ? await editableAIDocument(req, request.documentId) : null;
    if (request.editor && !editTarget) request.editor.readOnly = true;
    const payload=await responsePayload(request,context,file,aiModel());stage='gemini';
    let result;
    try {
      result = await callAssistantAPI(payload, {
        request: req, apiKey: credential.apiKey, signal: controller.signal, traceId,
        scope: req.aiAccess.appOnly ? scopePayload(request, context, aiModel()) : null,
        metadata: { kind: 'chat' },
      });
    } catch (error) {
      if (error.diagnostics?.category !== 'safety_blocked') throw error;
      result = {
        data: { candidates: [{ content: { parts: [{ text: error.message }] }, finishReason: 'STOP' }] },
        diagnostics: { ...error.diagnostics, traceId, safetyBlocked: true },
      };
    }
    providerReport = result.diagnostics;
    stage = 'parse_answer';
    const data = result.data;
    const checkedText = responseText(data);
    const outputBlocked = !!result.diagnostics.safetyBlocked;
    const parsedEditor=extractEditorActions(checkedText,request.editor),text=parsedEditor.text;
    const editorProposal = editTarget && parsedEditor.actions.length ? {
      id: await aiApprovals.issue(req, 'editor', String(editTarget._id), aiRevision(editTarget.updatedAt), parsedEditor.actions),
      documentId: String(editTarget._id), actions: parsedEditor.actions,
    } : null;
    state.lastResult={...result.diagnostics,safetyBlocked:outputBlocked,httpStatus:200,totalElapsedMs:Date.now()-started};
    res.set('X-Assistant-Trace-Id',traceId);
    const answer={content:text,sources:responseSources(text,context).slice(0,40),context:{...(context.totals||{}),section:request.section,screenIncluded:request.includeScreen,workspaceIncluded:request.includeWorkspace,document:context.openDocument||null,documents:context.openDocuments||[],historyMessages:request.messages.length},partial:!outputBlocked&&(data.candidates?.[0]?.finishReason==='MAX_TOKENS'||text.length===12000)};
    stage='save_conversation';const conversation=await finishConversation(turn,answer);turnFinished=true;
    res.json({text,editorProposal,sources:answer.sources,diagnostics:state.lastResult,context:answer.context,partial:answer.partial,conversation});
  } catch (error) {
    if(turn&&!turnFinished){try{await finishConversation(turn,null,controller.signal.aborted?'Request stopped or timed out. Retry your question.':'The reply could not be completed. Retry your question.');turnFinished=true;}catch{}}
    if (!res.destroyed) {
      if(stage==='load_conversation')return aiFailure(res,state,error.status||500,'conversation',error.status?error.message:'Could not load the saved conversation.','Reopen the chat and try again.',{traceId,stage});
      if(stage==='save_conversation')return aiFailure(res,state,503,'conversation_save','The answer could not be saved.','Reopen the chat to check its saved state before retrying.',{traceId,stage});
      if(error instanceof AssistantAPIError){state.lastResult={...error.diagnostics,httpStatus:error.status,totalElapsedMs:Date.now()-started};res.set('X-Assistant-Trace-Id',traceId);if(error.diagnostics.retryable&&error.diagnostics.retryAfterSeconds)res.set('Retry-After',String(error.diagnostics.retryAfterSeconds));res.status(error.status).json({message:error.message,diagnostics:state.lastResult});}
      else aiFailure(res,state,502,controller.signal.aborted?'timeout':stage==='parse_answer'?'empty_response':'workspace_unavailable',controller.signal.aborted?'The AI request timed out.':stage==='parse_answer'?'Gemini returned no usable answer.':'Could not load workspace context for the assistant.',controller.signal.aborted?'Try a smaller request.':stage==='parse_answer'?'Try another question or check the model’s output token requirements.':'Check the backend database connection and try again.',{traceId,stage,totalElapsedMs:Date.now()-started,retryable:true,source:providerReport?'gemini':'application',providerStatus:providerReport?.providerStatus,providerRequestId:providerReport?.providerRequestId,inputTokens:providerReport?.inputTokens,outputTokens:providerReport?.outputTokens});
    }
  } finally { if(turn&&!turnFinished){try{await finishConversation(turn,null,'The reply was interrupted. Retry your question.');}catch{}} clearTimeout(timeout); res.off('close',disconnected); state.busy=false; if (res.destroyed && !res.writableEnded) res.end(); }
});
const sectionPasswordAttempts = new Map();
const adminAccess = require('./adminAccess');
async function describeSectionLocks(user) {
  let lockedSections = user.lockedSections;
  if (lockedSections.includes('admin') && !(await adminAccess(mongoose, user._id)).stats) {
    lockedSections = lockedSections.filter(section => section !== 'admin');
  }
  return { lockedSections, passwordMode: user.sectionLockPasswordHash ? 'custom' : 'account' };
}
app.get('/api/account/section-locks', authenticateToken, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const user = await User.findById(req.user.userId).select('lockedSections +sectionLockPasswordHash');
    if (!user) return res.sendStatus(401);
    res.json(await describeSectionLocks(user));
  } catch {
    res.status(503).json({ message: 'Could not load section locks.' });
  }
});

app.put('/api/account/section-locks', authenticateToken, async (req, res) => {
  const { section, action, password, customPassword } = req.body || {};
  const folderLock = typeof section === 'string' && /^(tasks|documents):([a-f\d]{24})$/i.exec(section);
  const fileLock = typeof section === 'string' && /^file:([a-f\d]{24})$/i.exec(section);
  if (typeof section !== 'string' || (!folderLock && !fileLock && !/^[a-z-]{1,32}$/.test(section)) ||
      !['lock', 'unlock', 'remove', 'use-account', 'use-custom'].includes(action) ||
      typeof password !== 'string' || !password || password.length > 1024) {
    return res.status(400).json({ message: 'Enter your account password to continue.' });
  }
  if (action === 'use-custom' && (typeof customPassword !== 'string' || !customPassword.trim() ||
      customPassword.length < 8 || Buffer.byteLength(customPassword, 'utf8') > 72)) {
    return res.status(400).json({ message: 'Use a custom password with at least 8 characters and at most 72 UTF-8 bytes.' });
  }
  const id = String(req.user.userId);
  let attempts = sectionPasswordAttempts.get(id);
  if (!attempts) {
    attempts = { count: 0 };
    sectionPasswordAttempts.set(id, attempts);
    setTimeout(() => sectionPasswordAttempts.delete(id), 60000).unref();
  }
  if (attempts.count >= 8) return res.status(429).json({ message: 'Too many attempts. Try again in a minute.' });
  attempts.count++;
  try {
    if (section === 'admin' && !(await adminAccess(mongoose, id)).stats) {
      return res.status(404).json({ message: 'Section not found.' });
    }
    const user = await User.findById(id).select('password lockedSections +sectionLockPasswordHash');
    const useCustom = action === 'unlock' && !!user?.sectionLockPasswordHash;
    if (!user || !await bcrypt.compare(password, useCustom ? user.sectionLockPasswordHash : user.password)) {
      return res.status(403).json({ message: useCustom ? 'Incorrect section-lock password.' : 'Incorrect account password.' });
    }
    if (folderLock && action === 'lock') {
      const FolderModel = folderLock[1] === 'tasks' ? Folder : PDFFolder;
      if (!await FolderModel.exists({ _id: folderLock[2], user: id })) {
        return res.status(404).json({ message: 'Folder not found.' });
      }
    }
    if (fileLock && action === 'lock' && !await PDF.exists({ _id: fileLock[1], user: id, deletedAt: null })) {
      return res.status(404).json({ message: 'Document not found.' });
    }
    if (action === 'unlock') return res.json(await describeSectionLocks(user));
    const update = action.startsWith('use-')
      ? { $set: { sectionLockPasswordHash: action === 'use-custom' ? await bcrypt.hash(customPassword, 12) : '' } }
      : action === 'lock' ? { $addToSet: { lockedSections: section } } : { $pull: { lockedSections: section } };
    const updated = await User.findByIdAndUpdate(id, update, { new: true }).select('lockedSections +sectionLockPasswordHash');
    if (!updated) return res.sendStatus(401);
    res.json(await describeSectionLocks(updated));
  } catch {
    res.status(503).json({ message: 'Could not update the section lock.' });
  }
});

app.get('/api/account/preferences', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('createdAt themeMode appearance timeZone confirmTaskDeletion confirmOtherActions showInProgressColumn taskColumnNames showTaskStreaks showTaskContributionGraph studyPhoneEnabled showSetupBanner hiddenFeatures navigationPins navigationMenus navigationNewTabs taskSortBy taskSortOrder completedTaskRetentionDays deletedTaskRetentionDays +birthday');
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    res.json({ createdAt:user.createdAt,themeMode:['light','system'].includes(user.themeMode)?user.themeMode:'dark',appearance:user.appearance??null,timeZone: user.timeZone || '', confirmTaskDeletion:user.confirmTaskDeletion!==false, confirmOtherActions:user.confirmOtherActions!==false, showInProgressColumn:user.showInProgressColumn!==false,taskColumnNames:user.taskColumnNames??null,showTaskStreaks:user.showTaskStreaks!==false,showTaskContributionGraph:user.showTaskContributionGraph!==false,studyPhoneEnabled:user.studyPhoneEnabled!==false,showSetupBanner:user.showSetupBanner!==false,hiddenFeatures:user.hiddenFeatures||[],navigationPins:user.navigationPins??null,navigationMenus:user.navigationMenus??null,navigationNewTabs:user.navigationNewTabs??null,taskSortBy:user.taskSortBy||'dueDate',taskSortOrder:user.taskSortOrder||'asc',birthday:user.birthday||'',completedTaskRetentionDays:user.completedTaskRetentionDays||0,deletedTaskRetentionDays:user.deletedTaskRetentionDays??7 });
  } catch { res.status(500).json({ message: 'Could not load account preferences.' }); }
});
app.put('/api/account/preferences', authenticateToken, async (req, res) => {
  const { themeMode,appearance,timeZone,confirmTaskDeletion,confirmOtherActions,showInProgressColumn,taskColumnNames,showTaskStreaks,showTaskContributionGraph,studyPhoneEnabled,showSetupBanner,hiddenFeatures,navigationPins,navigationMenus,navigationNewTabs,taskSortBy,taskSortOrder,birthday } = req.body;
  const update={};
  if (req.body.completedTaskRetentionDays !== undefined) {
    const days = req.body.completedTaskRetentionDays;
    if (!Number.isInteger(days) || days < 0 || days > 3650) return res.status(400).json({ message: 'Choose 1–3,650 days, or turn automatic deletion off.' });
    update.completedTaskRetentionDays = days;
  }
  if (req.body.deletedTaskRetentionDays !== undefined) {
    const days = req.body.deletedTaskRetentionDays;
    if (!Number.isInteger(days) || days < 0 || days > 90) return res.status(400).json({ message: 'Choose a recovery period from 1 to 90 days or turn expiry off.' });
    update.deletedTaskRetentionDays = days;
  }
  if (birthday !== undefined) {
    if (typeof birthday !== 'string' || (birthday !== '' && !validCalendarDay(`2000-${birthday}`))) return res.status(400).json({ message: 'Choose a valid birthday month and day.' });
    update.birthday = birthday;
  }
  if (navigationPins !== undefined || navigationNewTabs !== undefined || navigationMenus !== undefined) {
    const allowed = NAVIGATION_PAGES;
    const valid = (items, includeAccount = false) => Array.isArray(items) &&
      items.length <= allowed.size + Number(includeAccount) && new Set(items).size === items.length &&
      items.every(id => allowed.has(id) || (includeAccount && id === 'account'));
    if (navigationPins !== undefined) {
      if (navigationPins !== null && !valid(navigationPins)) return res.status(400).json({ message: 'Choose valid navigation pages.' });
      update.navigationPins = navigationPins;
    }
    if (navigationMenus !== undefined) {
      const { tools, career, pages, order } = navigationMenus ?? {};
      const validOrder = order === undefined || (order && typeof order === 'object' && !Array.isArray(order) &&
        Object.entries(order).every(([menu, items]) => ['tools', 'career'].includes(menu) && valid(items)));
      if (navigationMenus !== null && (
        typeof tools !== 'boolean' || typeof career !== 'boolean' || !validOrder ||
        !pages || typeof pages !== 'object' || Array.isArray(pages) ||
        Object.entries(pages).some(([id, menu]) => !allowed.has(id) || !['tools','career','none'].includes(menu))
      )) return res.status(400).json({ message: 'Choose valid navigation menus.' });
      update.navigationMenus = navigationMenus === null ? null : { tools, career, pages, ...(order !== undefined && { order }) };
    }
    if (navigationNewTabs !== undefined) {
      if (!valid(navigationNewTabs, true)) return res.status(400).json({ message: 'Choose valid pages for new-tab buttons.' });
      update.navigationNewTabs = navigationNewTabs;
    }
  }
  if (hiddenFeatures !== undefined) {
    const allowed = new Set([
      'home','workspace','tasks','calendar','visualization','canvas','documents','detective-wall','whiteboards','slide-restyler','bookmarks',
      'study','assistant','prep','interview-coach','interview-practice','cold-emails','resumes','cover-letters','jobs','tutorial','shortcuts','analytics','roadmap','report-bug',
      'suggest-feature','handbook','logbook','admin','global-search','commands','page-find','calendar-reminders',
      'pdf-quick-actions','workspace-notes','workspace-focus','home-metrics','home-quick-actions','bookmark-suggestions','calendar-sharing',
    ]);
    if (!Array.isArray(hiddenFeatures) || hiddenFeatures.length > allowed.size || hiddenFeatures.some(id => !allowed.has(id))) {
      return res.status(400).json({ message: 'Choose valid platform sections.' });
    }
    update.hiddenFeatures = [...new Set(hiddenFeatures)];
  }
  if (taskColumnNames !== undefined) {
    const keys = ['todo', 'in-progress', 'completed'];
    if (taskColumnNames !== null && (
      typeof taskColumnNames !== 'object' || Array.isArray(taskColumnNames) ||
      Object.keys(taskColumnNames).length !== keys.length ||
      keys.some(key => typeof taskColumnNames[key] !== 'string' ||
        !taskColumnNames[key].trim() || taskColumnNames[key].trim().length > 40 || /[\r\n\t]/.test(taskColumnNames[key]))
    )) return res.status(400).json({ message: 'Enter a name of 1–40 characters for each task column.' });
    update.taskColumnNames = taskColumnNames === null ? null :
      Object.fromEntries(keys.map(key => [key, taskColumnNames[key].trim()]));
  }
  if (appearance !== undefined) {
    const choices = {
      textSize: ['small','standard','large','extra-large'],
      density: ['compact','standard','comfortable'],
      corners: ['square','standard','round'],
      contrast: ['standard','high'],
      motion: ['system','reduced'],
    };
    if (appearance !== null && (
      typeof appearance !== 'object' || Array.isArray(appearance) ||
      Object.keys(appearance).some(key => !Object.hasOwn(choices, key) && !['accent','fontFamily','wallpaper','wallpaperImage','loadingAnimations'].includes(key)) ||
      (appearance.loadingAnimations !== undefined && !['on','off'].includes(appearance.loadingAnimations)) ||
      (appearance.fontFamily !== undefined && !['system','humanist','serif','mono'].includes(appearance.fontFamily)) ||
      (appearance.wallpaper !== undefined && !['none','dusk','tide','paper','custom'].includes(appearance.wallpaper)) ||
      (appearance.wallpaper === 'custom' && (typeof appearance.wallpaperImage !== 'string' ||
        appearance.wallpaperImage.length > 500000 || !/^data:image\/webp;base64,[a-z\d+/]+={0,2}$/i.test(appearance.wallpaperImage))) ||
      typeof appearance.accent !== 'string' || !/^(?:default|#[a-f\d]{6})$/i.test(appearance.accent) ||
      !Object.entries(choices).every(([key, values]) => values.includes(appearance[key]))
    )) return res.status(400).json({ message: 'Choose valid appearance settings.' });
    update.appearance = appearance === null ? null : {
      accent: appearance.accent.toLowerCase(),
      fontFamily: appearance.fontFamily ?? 'system',
      loadingAnimations: appearance.loadingAnimations ?? 'on',
      wallpaper: appearance.wallpaper ?? 'none',
      wallpaperImage: appearance.wallpaper === 'custom' ? appearance.wallpaperImage : '',
      ...Object.fromEntries(Object.keys(choices).map(key => [key, appearance[key]])),
    };
  }
  if(themeMode!==undefined){if(!['dark','light','system'].includes(themeMode))return res.status(400).json({message:'Choose light, dark, or match device mode.'});update.themeMode=themeMode;}
  if(timeZone!==undefined){
  if (typeof timeZone !== 'string' || timeZone.length > 100) return res.status(400).json({ message: 'Choose a valid time zone.' });
  try { if (timeZone) new Intl.DateTimeFormat('en', { timeZone }).format(); }
  catch { return res.status(400).json({ message: 'Choose a valid time zone.' }); }
  update.timeZone=timeZone;
  }
  for(const [key,value] of Object.entries({confirmTaskDeletion,confirmOtherActions,showInProgressColumn,showTaskStreaks,showTaskContributionGraph,studyPhoneEnabled,showSetupBanner})){
    if(value===undefined)continue;
    if(typeof value!=='boolean')return res.status(400).json({message:'Preferences must be enabled or disabled.'});
    update[key]=value;
  }
  if(taskSortBy!==undefined){if(!['dueDate','manual','createdAt','completedAt','text','status'].includes(taskSortBy))return res.status(400).json({message:'Choose a valid task sort mode.'});update.taskSortBy=taskSortBy;}
  if(taskSortOrder!==undefined){if(!['asc','desc'].includes(taskSortOrder))return res.status(400).json({message:'Choose a valid sort direction.'});update.taskSortOrder=taskSortOrder;}
  if(!Object.keys(update).length)return res.status(400).json({message:'Choose a preference to update.'});
  try {
    const user = await User.findByIdAndUpdate(req.user.userId, { $set: update }, { new: true }).select('createdAt themeMode appearance timeZone confirmTaskDeletion confirmOtherActions showInProgressColumn taskColumnNames showTaskStreaks showTaskContributionGraph studyPhoneEnabled showSetupBanner hiddenFeatures navigationPins navigationMenus navigationNewTabs taskSortBy taskSortOrder completedTaskRetentionDays deletedTaskRetentionDays +birthday');
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    res.json({ createdAt:user.createdAt,themeMode:['light','system'].includes(user.themeMode)?user.themeMode:'dark',appearance:user.appearance??null,timeZone: user.timeZone || '',confirmTaskDeletion:user.confirmTaskDeletion!==false,confirmOtherActions:user.confirmOtherActions!==false, showInProgressColumn:user.showInProgressColumn!==false,taskColumnNames:user.taskColumnNames??null,showTaskStreaks:user.showTaskStreaks!==false,showTaskContributionGraph:user.showTaskContributionGraph!==false,studyPhoneEnabled:user.studyPhoneEnabled!==false,showSetupBanner:user.showSetupBanner!==false,hiddenFeatures:user.hiddenFeatures||[],navigationPins:user.navigationPins??null,navigationMenus:user.navigationMenus??null,navigationNewTabs:user.navigationNewTabs??null,taskSortBy:user.taskSortBy||'dueDate',taskSortOrder:user.taskSortOrder||'asc',birthday:user.birthday||'',completedTaskRetentionDays:user.completedTaskRetentionDays||0,deletedTaskRetentionDays:user.deletedTaskRetentionDays??7 });
  } catch { res.status(500).json({ message: 'Could not save your account preferences.' }); }
});
require('./accountExport')(app, authenticateToken, mongoose);

app.post('/api/user/reset', authenticateToken, async (req, res) => {
  const userId = String(req.user.userId);
  let releaseReset;
  try {
    if (req.body.confirmation !== 'RESET' || typeof req.body.password !== 'string' || !req.body.password || req.body.password.length > 1024) return res.status(400).json({ message: 'Enter your password and type RESET to confirm.' });
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    if (!await bcrypt.compare(req.body.password, user.password)) return res.status(401).json({ message: 'The password is incorrect. No data was reset.' });
    releaseReset = await workspaceFence.acquire(userId, true);
    if (!releaseReset) return res.status(409).json({ message: 'Wait for uploads, saves, and imports to finish, then try the reset again.' });
    const deleted = await resetAccountWorkspace({ userId, models: { AccountConnectionState:mongoose.models.AccountConnectionState, AIApproval:mongoose.models.AIApproval, Friendship:mongoose.models.Friendship, FeatureSuggestion:mongoose.models.FeatureSuggestion, BugReport:mongoose.models.BugReport, EventAttendance:mongoose.models.EventAttendance, StudyItem, StudyTableLibrary:mongoose.models.StudyTableLibrary, SavedJob, DetectiveWall, Todo, PDF, Folder, PDFFolder, User, CalendarEntry, AssistantConversation, CalendarChange: calendarHistory.Change, TaskDeletionRecovery: taskRecovery.Recovery, ResumeDraft:mongoose.models.ResumeDraft, CoverLetterDraft:mongoose.models.CoverLetterDraft, DocumentSearchIndex:mongoose.models.DocumentSearchIndex, DocumentActivity:mongoose.models.DocumentActivity, DocumentComment:mongoose.models.DocumentComment }, startSession: () => mongoose.startSession() });
    res.json({ message: 'Account workspace reset.', deleted });
  } catch (error) {
    const unsupported = /Transaction numbers|replica set|mongos/i.test(error.message);
    res.status(503).json({ message: unsupported ? 'Reset requires a MongoDB replica set or Atlas connection. No data was reset.' : 'Reset could not be confirmed. Refresh your workspace before retrying.' });
  } finally {
    if (releaseReset) await releaseReset().catch(() => console.error('Could not release a workspace reset fence.'));
  }
});

// Get all todos
async function calendarLinksOwned(entry, userId, previous = {}) {
  return validateCalendarLinks(entry, userId, previous, { Todo, PDF });
}
const calendarHistory = createCalendarHistory({mongoose,User,CalendarEntry});
require('./calendarCategories')(app,authenticateToken,{User,CalendarEntry,history:calendarHistory});
require('./calendarColors').registerCalendarColors(app,authenticateToken,{User,Todo,CalendarEntry,history:calendarHistory});
require('./calendarSeries').registerCalendarSeries(app,authenticateToken,{CalendarEntry,history:calendarHistory,linksOwned:calendarLinksOwned});
calendarHistory.register(app,authenticateToken);
require('./calendarEventSharing')(app,authenticateToken,{User,CalendarEntry,PDF,PDFFolder,history:calendarHistory,documentNames,nameKey});
require('./f1Calendar')(app,authenticateToken,{CalendarEntry,history:calendarHistory});
registerTxstCalendar(app, authenticateToken, User, calendarHistory, resourceLimits);
require('./eventAttendance')(app,authenticateToken,mongoose);
// The hidden update-history page reads the maintained numbered change log.
app.get('/api/logbook',authenticateToken,async(req,res)=>{
  res.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Content-Type':'text/markdown; charset=utf-8'});
  try {
    let book = await require('node:fs/promises').readFile(require('node:path').join(__dirname,'..','LOGBOOK.md'), 'utf8');
    if (!(await adminAccess(mongoose, req.user.userId)).stats) {
      const hidden = new Set();
      book = book.replace(/^## Update (\d+)[^\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/gm, (entry, number) => {
        if (!/\badmins?\b|admin(?:Portal|Access|Stats|Approval)|administrator-only/i.test(entry)) return entry;
        hidden.add(Number(number));
        return '';
      });
      book = book.split(/\r?\n/).filter(line => {
        const update = line.match(/\(#update-(\d+)\)/i);
        return !update || !hidden.has(Number(update[1]));
      }).join('\n');
    }
    res.send(book);
  } catch (error) {
    res.status(error.code==='ENOENT'?404:503).type('application/json').json({message:'The update logbook is unavailable.'});
  }
});

// Unlisted, authenticated documentation. Serve only these fixed repository files.
for(const [route,filename,type]of [
  ['/api/handbook','AssignmentTracker-Product-and-Technical-Handbook.md','text/markdown; charset=utf-8'],
  ['/api/handbook/pdf','AssignmentTracker-Product-and-Technical-Handbook.pdf','application/pdf']
])app.get(route,authenticateToken,(req,res)=>{
  res.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Content-Type':type});
  const file=require('node:path').join(__dirname,'..','output','pdf',filename);
  res.sendFile(file,error=>{if(error&&!res.headersSent)res.status(error.code==='ENOENT'?404:500).type('application/json').json({message:'The handbook file is unavailable on this server. Include the output/pdf handbook files when deploying.'})});
});

app.get('/api/calendar-entries', authenticateToken, async (req, res) => {
  try { res.json(await CalendarEntry.find({ user: req.user.userId }).sort({ startDate: 1, startAt: 1 })); }
  catch { res.status(500).json({ message: 'Could not load your calendar entries.' }); }
});
app.get('/api/calendar-day-notes', authenticateToken, async (req, res) => {
  try {
    const account = await User.findById(req.user.userId).select('+calendarDayNotes').lean();
    if (!account) return res.status(404).json({ message: 'Account not found.' });
    res.json(account.calendarDayNotes || {});
  } catch { res.status(503).json({ message: 'Could not load calendar day notes.' }); }
});
app.put('/api/calendar-day-notes/:day', authenticateToken, async (req, res) => {
  const { day } = req.params;
  const { note } = req.body || {};
  if (!validCalendarDay(day) || typeof note !== 'string' || note.length > 2000) {
    return res.status(400).json({ message: 'Choose a valid date and enter up to 2,000 characters.' });
  }
  const path = `calendarDayNotes.${day}`;
  const text = note.trim();
  try {
    const filter = { _id: req.user.userId };
    if (text) filter.$or = [
      { [path]: { $exists: true } },
      { $expr: { $lt: [{ $size: { $objectToArray: { $ifNull: ['$calendarDayNotes', {}] } } }, 1000] } }
    ];
    const result = await User.updateOne(filter, text ? { $set: { [path]: text } } : { $unset: { [path]: 1 } });
    if (!result.matchedCount) return res.status(409).json({ message: 'Could not save this day note. Your account may have reached its 1,000-note limit.' });
    res.json({ note: text });
  } catch { res.status(503).json({ message: 'Could not save the calendar day note.' }); }
});
app.get('/api/calendar-interests', authenticateToken, async (req, res) => {
  try {
    const account = await User.findById(req.user.userId).select('+interestedCalendarIds').lean();
    if (!account) return res.status(404).json({ message: 'Account not found.' });
    res.json(account.interestedCalendarIds || []);
  } catch { res.status(503).json({ message: 'Could not load interested events.' }); }
});
app.put('/api/calendar-interests', authenticateToken, async (req, res) => {
  const { id, interested } = req.body || {};
  if (typeof id !== 'string' || !/^(?:txst:[\w-]{1,100}|(?:entry|task):[a-f\d]{24})$/i.test(id) || typeof interested !== 'boolean') {
    return res.status(400).json({ message: 'Choose a valid calendar event.' });
  }
  try {
    const filter = { _id: req.user.userId };
    if (interested) filter.$or = [
      { interestedCalendarIds: id },
      { 'interestedCalendarIds.9999': { $exists: false } }
    ];
    const update = interested ? { $addToSet: { interestedCalendarIds: id } } : { $pull: { interestedCalendarIds: id } };
    const account = await User.findOneAndUpdate(filter, update, { new: true }).select('+interestedCalendarIds').lean();
    if (!account) return res.status(409).json({ message: 'Could not save this event. Your interest list may be full.' });
    res.json(account.interestedCalendarIds || []);
  } catch { res.status(503).json({ message: 'Could not save your event interest.' }); }
});
app.get('/api/calendar-reminders', authenticateToken, async (req, res) => {
  try {
    const now = Date.now();
    const date = offset => new Date(now + offset * 86400000).toISOString().slice(0, 10);
    const reminders = await CalendarEntry.find({
      user: req.user.userId,
      done: { $ne: true },
      reminderMinutes: { $in: [0, 5, 15, 30, 60, 1440] },
      startDate: { $gte: date(-2), $lte: date(3) }
    }).select('title startDate startAt allDay reminderMinutes').lean();
    res.json(reminders);
  } catch { res.status(503).json({ message: 'Could not load calendar reminders.' }); }
});
app.post('/api/calendar-entries', authenticateToken, async (req, res) => {
  let entry;
  try { entry = calendarEntry(req.body); } catch (error) { return res.status(400).json({ message: error.message }); }
  try {
    if (!await calendarLinksOwned(entry, req.user.userId)) return res.status(400).json({ message: 'Choose tasks and active documents from your account.' });
    const created=await calendarHistory.mutate(req.user.userId,'create event',async session=>{
      const [document]=await CalendarEntry.create([{...entry,user:req.user.userId}],{session});
      return {value:document,kind:'entry',entryId:document._id,before:null,after:document.toObject()};
    });
    res.status(201).json(created);
  }
  catch { res.status(500).json({ message: 'Could not create the calendar entry.' }); }
});
app.put('/api/calendar-entries/:id', authenticateToken, async (req, res) => {
  let entry;
  try { entry = calendarEntry(req.body); } catch (error) { return res.status(400).json({ message: error.message }); }
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid calendar entry.' });
  try {
    const current = await CalendarEntry.findOne({ _id: req.params.id, user: req.user.userId });
    if (!current) return res.status(404).json({ message: 'Calendar entry not found.' });
    if (!await calendarLinksOwned(entry, req.user.userId, current)) return res.status(400).json({ message: 'Choose tasks and active documents from your account.' });
    const updated = await calendarHistory.mutate(req.user.userId,'edit event',async session=>{
      const before=await CalendarEntry.findOne({_id:req.params.id,user:req.user.userId}).session(session).lean();
      if(!before)throw new Error('Calendar entry not found.');
      const document=await CalendarEntry.findOneAndUpdate({_id:req.params.id,user:req.user.userId},{$set:entry},{new:true,runValidators:true,session});
      return {value:document,kind:'entry',entryId:document._id,before,after:document.toObject()};
    });
    if (!updated) return res.status(404).json({ message: 'Calendar entry not found.' });
    res.json(updated);
  } catch { res.status(500).json({ message: 'Could not update the calendar entry.' }); }
});
app.delete('/api/calendar-entries/:id', authenticateToken, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid calendar entry.' });
  try {
    const removed = await calendarHistory.mutate(req.user.userId,'delete event',async session=>{
      const document=await CalendarEntry.findOneAndDelete({_id:req.params.id,user:req.user.userId},{session});
      if(!document)throw new Error('Calendar entry not found.');
      return {value:document,kind:'entry',entryId:document._id,before:document.toObject(),after:null};
    });
    if (!removed) return res.status(404).json({ message: 'Calendar entry not found.' });
    res.json({ id: removed._id });
  } catch { res.status(500).json({ message: 'Could not delete the calendar entry.' }); }
});

const { validateProgressConfig } = require('./taskProgress');
require('./taskProgress').register({ app, Todo, authenticateToken });
app.get('/api/todos', authenticateToken, async (req, res) => {
  try {
    const todos = await Todo.find({ user: req.user.userId }).sort({ createdAt: -1 });
    res.json(todos);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching todos' });
  }
});

// Create a new todo
app.post('/api/todos', authenticateToken, async (req, res) => {
  const key = req.get('Idempotency-Key');
  const offlineId = req.body?.offlineId === undefined ? key : req.body.offlineId;
  if (key !== undefined && key !== offlineId) return res.status(400).json({ message: 'Task creation keys must match.' });
  try {
    const { text, folder } = req.body;
    if (offlineId !== undefined && (typeof offlineId !== 'string' || !/^[a-f\d]{24}$/.test(offlineId))) {
      return res.status(400).json({ message: 'Invalid offline task ID.' });
    }
    if (offlineId) {
      const existing = await Todo.findOne({ _id: offlineId, user: req.user.userId });
      if (existing) return res.json(existing);
    }
    let deadline;try{deadline=taskDueDate(req.body)}catch(error){return res.status(400).json({message:error.message})}
    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }
    let scheduledDate=null;try{if(req.body.scheduledDate!==undefined)scheduledDate=taskSchedule(req.body.scheduledDate)}catch(error){return res.status(400).json({message:error.message})}
    let progress = {};
    try { if(req.body.progressTarget!==undefined)progress=validateProgressConfig(req.body); }
    catch(error){return res.status(400).json({message:error.message});}
    const { description = '', links = [] } = req.body;
    if (typeof description !== 'string' || description.length > 6000 || !Array.isArray(links) || links.length > 10) {
      return res.status(400).json({ message: 'Invalid task description or links.' });
    }
    const addresses = [];
    for (const link of links) {
      let url;
      try { if (typeof link === 'string' && link.length <= 2048) url = new URL(link); } catch { /* Invalid URL. */ }
      if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
        return res.status(400).json({ message: 'Enter valid HTTP or HTTPS task links.' });
      }
      addresses.push(url.href);
    }
    const todo = new Todo({ description, links: [...new Set(addresses)], ...(offlineId && { _id: offlineId }), text, folder, user: req.user.userId, ...deadline,scheduledDate,...progress });
    await todo.save();
    res.status(201).json(todo);
  } catch (error) {
    if (error.code === 11000 && offlineId) {
      try {
        const existing = await Todo.findOne({ _id: offlineId, user: req.user.userId });
        if (existing) return res.json(existing);
      } catch {
        return res.status(503).json({ message: 'Could not confirm the saved task. Retry the same request.' });
      }
    }
    res.status(500).json({ message: 'Error creating todo' });
  }
});

// Update a todo
app.post('/api/task-dependencies', authenticateToken, async (req, res) => {
  let change;
  try { change = dependencyChange(req.body, req.user.userId); }
  catch (error) { return res.status(400).json({ message: error.message }); }
  try {
    if (await Todo.countDocuments(change.owner) !== 2) return res.status(404).json({ message: 'Both tasks must belong to your account and still exist.' });
    const task = await Todo.findOneAndUpdate(change.target, change.update, { new: true });
    if (!task) return res.status(404).json({ message: 'Task no longer exists.' });
    res.json(task);
  } catch (error) { res.status(500).json({ message: 'Could not update the task connection.' }); }
});

registerTaskStages({ app, auth: authenticateToken, mongoose, Folder, Todo });

app.post('/api/todos/reorder',authenticateToken,async(req,res)=>{
  const {ids,movedId,status}=req.body||{};
  if(!Array.isArray(ids)||!ids.length||ids.length>10000||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!/^[a-f\d]{24}$/i.test(id))||!ids.includes(movedId)||typeof status!=='string')return res.status(400).json({message:'Choose valid tasks and a destination column.'});
  const session=await mongoose.startSession();
  try{
    await session.withTransaction(async()=>{
      const count=await Todo.countDocuments({user:req.user.userId,_id:{$in:ids}}).session(session);
      if(count!==ids.length)throw new Error('Some tasks changed or were removed. Refresh and try again.');
      await User.updateOne({_id:req.user.userId},{$set:{taskSortBy:'manual'}},{session});
      await Todo.bulkWrite(ids.map((id,index)=>({updateOne:{filter:{_id:id,user:req.user.userId},update:{$set:{manualOrder:index}}}})),{session});
      const current=await Todo.findOne({_id:movedId,user:req.user.userId}).session(session);
      const stage = await stageUpdate(Folder, current, status, session);
      await Todo.updateOne({_id:movedId,user:req.user.userId},{$set:stage},{session});
    });
    res.json({ids,task:await Todo.findOne({_id:movedId,user:req.user.userId})});
  }catch(error){res.status(409).json({message:error.message||'Could not save task order.'});}finally{await session.endSession();}
});
app.put('/api/todos/:id/star', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const starred = req.body?.starred;
  if (!/^[a-f\d]{24}$/i.test(id) || typeof starred !== 'boolean') {
    return res.status(400).json({ message: 'A task ID and a star setting are required.' });
  }
  try {
    const task = await Todo.findOneAndUpdate(
      { _id: id, user: req.user.userId },
      { $set: { starred } },
      { new: true }
    ).select('starred');
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ starred: task.starred });
  } catch {
    res.status(500).json({ message: 'Could not update the task star.' });
  }
});

app.put('/api/todos/:id/attachment-link', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { url, linked } = req.body || {};
  if (!/^[a-f\d]{24}$/i.test(id) || typeof url !== 'string' || url.length > 2048 || typeof linked !== 'boolean') {
    return res.status(400).json({ message: 'Enter a valid web address.' });
  }
  let parsed;
  try { parsed = new URL(url.trim()); } catch { /* Existing invalid links can still be removed. */ }
  if (linked && (!parsed || !['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password)) {
    return res.status(400).json({ message: 'Enter an HTTP or HTTPS web address.' });
  }
  try {
    const update = linked ? { $addToSet: { links: parsed.href } } : { $pull: { links: url } };
    const task = await Todo.findOneAndUpdate({ _id: id, user: req.user.userId }, update, { new: true }).select('links');
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json({ links: task.links });
  } catch {
    res.status(500).json({ message: 'Could not save the task link.' });
  }
});

app.put('/api/todos/:id', authenticateToken, async (req, res) => {
  try {
    const { status, description, links, text, dueDate } = req.body;
    const updateData = {};
    if(req.body.scheduledDate!==undefined){try{updateData.scheduledDate=taskSchedule(req.body.scheduledDate)}catch(error){return res.status(400).json({message:error.message})}}
    if (description !== undefined) updateData.description = description;
    if (links !== undefined) updateData.links = links;
    if (text !== undefined) updateData.text = text;
    if (dueDate !== undefined) {
      updateData.dueDate = dueDate;
      const current = await Todo.findOne({ _id: req.params.id, user: req.user.userId });
      if (current && (current.dueDate?.getTime() ?? null) !== (dueDate ? new Date(dueDate).getTime() : null)) Object.assign(updateData, { calendarEndDate: null, calendarAllDay: false, calendarDate: null, calendarLastDate: null });
    }

    if(req.body.calendarAllDay!==undefined){try{Object.assign(updateData,taskDueDate(req.body))}catch(error){return res.status(400).json({message:error.message})}}
    const filter = { _id: req.params.id, user: req.user.userId };
    let todo;
    if (status === undefined) {
      todo = await Todo.findOneAndUpdate(filter, updateData, { new: true });
    } else {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const current = await Todo.findOne(filter).session(session);
          todo = current && await Todo.findOneAndUpdate(filter,
            { ...updateData, ...await stageUpdate(Folder, current, status, session) }, { new: true, session });
        });
      } finally { await session.endSession(); }
    }
    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }
    res.json(todo);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.status ? error.message : 'Error updating todo' });
  }
});

const taskRecovery = require('./taskDeletionRecovery')({ mongoose, User, Todo, Folder, app, authenticateToken });
require('./completedTaskCleanup')({ User, Todo, remove: taskRecovery.remove });

// Delete a todo
app.post('/api/todos/bulk-delete', authenticateToken, async (req,res)=>{
  const ids=req.body?.ids;
  if(!Array.isArray(ids)||!ids.length||ids.length>10000||ids.some(id=>typeof id!=='string'||!/^[a-f\d]{24}$/i.test(id)))return res.status(400).json({message:'Select between 1 and 10,000 valid tasks.'});
  try{
    const result=await deleteTasksAndConnections({user:req.user.userId,_id:{$in:[...new Set(ids)]}});
    res.json({message:`Deleted ${result.deletedCount} tasks.`,deletedCount:result.deletedCount,deletedIds:result.deletedIds,undoId:result.undoId});
  }catch{res.status(500).json({message:'Could not complete bulk deletion. Refresh the task list before retrying.'});}
});
app.delete('/api/todos/:id([a-fA-F0-9]{24})', authenticateToken, async (req, res) => {
  try {
    const result = await deleteTasksAndConnections({ _id: req.params.id, user: req.user.userId });
    if (!result.deletedCount) return res.status(404).json({ message: 'Todo not found' });
    res.json({ message: 'Todo deleted successfully', ...result });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting todo' });
  }
});

// Delete all todos in a folder
async function deleteTasksAndConnections(filter) {
  return taskRecovery.remove(filter);
}
app.delete('/api/todos/folder/:folderId', authenticateToken, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { folder: req.params.folderId, user: req.user.userId };
    if (status) Object.assign(filter, { status, stageId: null });

    const result = await deleteTasksAndConnections(filter);
    res.json({ message: `Deleted ${result.deletedCount} tasks from folder`, deletedCount: result.deletedCount, undoId: result.undoId });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting folder tasks' });
  }
});

// Clear inbox (delete all todos without a folder)
app.delete('/api/todos/clear-inbox', authenticateToken, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { folder: null, user: req.user.userId };
    if (status) filter.status = status;

    const result = await deleteTasksAndConnections(filter);
    res.json({ message: `Cleared ${result.deletedCount} tasks from inbox`, deletedCount: result.deletedCount, undoId: result.undoId });
  } catch (error) {
    res.status(500).json({ message: 'Error clearing inbox' });
  }
});

// Folder Routes
require('./folderHierarchy')(app,authenticateToken,{mongoose,User,Folder,PDFFolder,Todo,PDF,workspaceFence});
require('./sharedFolders')(app,authenticateToken,{User,PDF,PDFFolder,resourceLimits});
require('./taskFolderShares')(app,authenticateToken,{Folder,Todo,User,accountSessions,policyStatus});
require('./documentShareLinks')(app,authenticateToken,{User,PDF,PDFFolder,Todo,Folder,DetectiveWall,accountSessions,policyStatus,resourceLimits,workspaceFence,sendOwnerDocument});
require('./folderAttachments')(app,authenticateToken,{mongoose,User,Folder,PDFFolder,PDF,upload});
// Get all folders
app.get('/api/folders', authenticateToken, async (req, res) => {
  try {
    const folders = await Folder.find({ user: req.user.userId }).sort({ createdAt: 1 });
    res.json(folders);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching folders' });
  }
});

// Create a new folder
// Canvas Integration Routes
function canvasOrigin(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Enter your school’s public HTTPS Canvas URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !url.hostname.includes('.') || isIP(url.hostname) || /\.(?:local|internal)\.?$/i.test(url.hostname)) {
    throw new Error('Enter your school’s public HTTPS Canvas URL.');
  }
  return url.origin;
}

const { createCanvasCredentials } = require('./canvasCredentials');

function canvasStatus(user, hasCredentials) {
  return { hasCredentials, canvasUrl: user.canvasUrl ?? null, lastCanvasSync: user.lastCanvasSync ?? null };
}

app.put('/api/user/canvas', authenticateToken, async (req, res) => {
  const { canvasUrl, canvasToken } = req.body || {};
  if (typeof canvasUrl !== 'string' || typeof canvasToken !== 'string' || !/^[!-~]{1,2048}$/.test(canvasToken.trim())) {
    return res.status(400).json({ message: 'Enter a Canvas URL and access token.' });
  }
  let origin;
  try { origin = canvasOrigin(canvasUrl.trim()); }
  catch (error) { return res.status(400).json({ message: error.message }); }
  try {
    const canvasTokenEncrypted = createCanvasCredentials().encrypt(canvasToken.trim(), req.user.userId, origin);
    const user = await User.findByIdAndUpdate(req.user.userId, {
      $set: { canvasUrl: origin, canvasTokenEncrypted, lastCanvasSync: null },
      $unset: { canvasToken: 1 },
    }, { new: true }).select('canvasUrl lastCanvasSync').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(canvasStatus(user, true));
  } catch {
    res.status(503).json({ message: 'Could not securely save the Canvas connection. Check that Canvas credential encryption is configured.' });
  }
});

app.get('/api/user/canvas', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('canvasUrl lastCanvasSync').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    const hasCredentials = !!user.canvasUrl && !!await User.exists({
      _id: user._id, canvasUrl: user.canvasUrl,
      $or: [{ canvasTokenEncrypted: { $type: 'string' } }, { canvasToken: { $type: 'string' } }],
    });
    res.json(canvasStatus(user, hasCredentials));
  } catch {
    res.status(503).json({ message: 'Could not load the Canvas connection.' });
  }
});

app.delete('/api/user/canvas', authenticateToken, async (req, res) => {
  try {
    const result = await User.updateOne({ _id: req.user.userId }, {
      $set: { canvasUrl: null, lastCanvasSync: null },
      $unset: { canvasToken: 1, canvasTokenEncrypted: 1 },
    });
    if (!result.matchedCount) return res.status(404).json({ message: 'User not found' });
    res.json(canvasStatus({}, false));
  } catch {
    res.status(503).json({ message: 'Could not disconnect Canvas.' });
  }
});

// Test Canvas connection
app.post('/api/canvas/test', authenticateToken, async (req, res) => {
  try {
    const { canvasUrl, canvasToken } = req.body;

    if (typeof canvasUrl !== 'string' || typeof canvasToken !== 'string' || !/^[!-~]{1,2048}$/.test(canvasToken.trim())) {

      return res.status(400).json({ success: false, error: 'Canvas credentials not provided' });
    }




    try {
      const { items: testResponse } = await fetchCanvasPage(canvasOrigin(canvasUrl), canvasToken.trim(), '/api/v1/courses?per_page=1');

      if (!Array.isArray(testResponse)) throw new Error('Canvas did not return a course list.');
      res.json({
        success: true,
        message: 'Canvas connection successful',
        response: Array.isArray(testResponse) ? `Found ${testResponse.length} courses on the first page` : 'Response received'
      });
    } catch (e) {

      res.status(400).json({
        success: false,
        message: 'Canvas connection failed',
        error: canvasRequestMessage(e)
      });
    }
  } catch (error) {

    res.status(500).json({ success: false, error: 'Could not test the Canvas connection.' });
  }
});

// Helper function to fetch from Canvas API
const fetchCanvasPage = (canvasUrl, canvasToken, endpoint, signal) => {
  return new Promise((resolve, reject) => {
    try {
      const origin = canvasOrigin(canvasUrl);
      const url = new URL(endpoint, origin);
      if (url.origin !== origin || url.username || url.password) throw new Error('Invalid Canvas destination.');

      const options = {
        agent: false,
        lookup(hostname, options, callback) {
          resolvePublic(hostname, { ipv4Only: true, signal }).then(addresses => {
            if (options.all) callback(null, addresses);
            else callback(null, addresses[0].address, 4);
          }, callback);
        },
        headers: {
          'Authorization': `Bearer ${canvasToken}`,
          'Accept': 'application/json+canvas-string-ids'
        },
        signal,
      };




      const request = https.get(url, options, (res) => {
        let data = '';
        res.on('error', reject);
        res.setEncoding('utf8');
        let bytes = 0;
        res.on('data', chunk => {
          bytes += Buffer.byteLength(chunk);
          if (bytes > 4 * 1024 * 1024) request.destroy(new Error('Canvas response exceeded the size limit.'));
          else data += chunk;
        });
        res.on('end', () => {




          if (res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Error(`Canvas API returned status ${res.statusCode}`));
            return;
          }

          if (!data || data.trim().length === 0) {
            reject(new Error('Canvas returned empty response. Your API token may not have permission to access courses. Please regenerate the token with proper scopes.'));
            return;
          }

          try {
            const parsed = JSON.parse(data);

            resolve({ items: parsed, link: res.headers.link, bytes });
          } catch (e) {
            // Check if response is HTML (authentication error)
            if (data.toLowerCase().includes('<html') || data.toLowerCase().includes('<!doctype')) {
              reject(new Error('Canvas returned HTML instead of JSON. API token may be invalid or expired.'));
            } else {
              reject(new Error(`Canvas returned invalid JSON.`));
            }
          }
        });
      }).on('error', (e) => {

        reject(new Error(`Canvas API request failed: ${e.message}`));
      });
      const timeout = setTimeout(() => request.destroy(new Error('Canvas request timed out.')), 20_000);
      request.once('close', () => clearTimeout(timeout));
    } catch (e) {

      reject(new Error(`Invalid Canvas URL: ${e.message}`));
    }
  });
};

function canvasRequestMessage(error) {
  if (/^Canvas API returned status [1-5]\d{2}$/.test(error?.message)) return error.message;
  return 'Check the Canvas URL, token permissions, and connection.';
}

// Sync Canvas data
app.post('/api/canvas/sync', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('canvasUrl +canvasTokenEncrypted').lean();
    if (!user?.canvasUrl) return res.status(400).json({ message: 'Canvas credentials not configured' });
    if (!user.canvasTokenEncrypted) {
      return res.status(409).json({ message: 'Save a Canvas access token again to upgrade this connection.' });
    }
    let canvasToken;
    try { canvasToken = createCanvasCredentials().decrypt(user.canvasTokenEncrypted, user._id, user.canvasUrl).token; }
    catch { return res.status(503).json({ message: 'The saved Canvas credential is unavailable. Check the encryption configuration or save a replacement token.' }); }
    const connection = { _id: user._id, canvasUrl: user.canvasUrl, canvasTokenEncrypted: user.canvasTokenEncrypted };
    const signal = AbortSignal.timeout(120000);
    let pagesFetched = 0;
    let bytesFetched = 0;
    const exhausted = () => signal.aborted || pagesFetched >= 200 || bytesFetched >= 24 * 1024 * 1024;
    const fetchCurrentPage = async (origin, token, endpoint) => {
      if (exhausted()) throw new Error('Canvas sync reached its work limit.');
      pagesFetched++;
      if (!await User.exists(connection)) throw new Error('The Canvas connection changed.');
      const page = await fetchCanvasPage(origin, token, endpoint, signal);
      bytesFetched += page.bytes;
      if (bytesFetched > 24 * 1024 * 1024) throw new Error('Canvas sync exceeded its response limit.');
      return page;
    };
    const fetchFromCanvas = endpoint => collectCanvasPages(user.canvasUrl, canvasToken, endpoint, fetchCurrentPage);

    let syncedCount = 0;
    let errors = [];
    let courseContexts = [];

    // Fetch courses first
    try {

      const courses = await fetchFromCanvas('/api/v1/courses?per_page=100');
      courseContexts = courses.map(course => `course_${course.id}`);


      for (const course of courses) {
        if (exhausted()) break;
        try {

          // Fetch assignments for this course
          const courseAssignments = await fetchFromCanvas(
            `/api/v1/courses/${course.id}/assignments?per_page=100&include%5B%5D=submission`
          );



          for (const assignment of courseAssignments) {
            if (signal.aborted) break;
            const existingTodo = await Todo.findOne(canvasIdentity(req.user.userId, assignment, 'assignment'));

            const instructions = assignmentDetails(assignment.description);
            const assignmentFields = {
              ...canvasTaskFields(assignment, 'assignment', course.name),
              canvasInstructions: instructions,
              canvasSubmittedAt: Number.isFinite(Date.parse(assignment.submission?.submitted_at))
                ? new Date(assignment.submission.submitted_at) : null,
              canvasEstimate: assignmentEstimate(assignment.name, instructions),
            };
            if (!existingTodo) {
              const todo = new Todo({
                ...assignmentFields,
                description: instructions,
                links: assignment.html_url ? [assignment.html_url] : [],
                status: 'todo',
                user: req.user.userId,
                canvasId: String(assignment.id),
                canvasType: 'assignment'
              });
              await todo.save();
              syncedCount++;

            } else {
              Object.assign(existingTodo, assignmentFields);
              await existingTodo.save(); syncedCount++;
            }
          }
        } catch (e) {

          errors.push('Could not finish importing assignments for one course.');
        }
      }
    } catch (e) {

      errors.push(`Courses: ${canvasRequestMessage(e)}`);
    }

    // Fetch calendar events
    try {

      const calendarEvents = await fetchFromCanvas(
        '/api/v1/calendar_events?type=event&all_events=true&per_page=100'
      );
      for (let index = 0; index < courseContexts.length; index += 10) {
        if (exhausted()) break;
        const query = new URLSearchParams({ type: 'event', all_events: 'true', per_page: '100' });
        courseContexts.slice(index, index + 10).forEach(context => query.append('context_codes[]', context));
        try { calendarEvents.push(...await fetchFromCanvas(`/api/v1/calendar_events?${query}`)); }
        catch (error) { errors.push(`Course calendar events: ${canvasRequestMessage(error)}`); }
      }
      const seenEvents = new Set();
      for (const event of calendarEvents) {
        if (signal.aborted) break;
        if (!event.start_at || event.hidden || event.workflow_state === 'deleted' || seenEvents.has(String(event.id))) continue;
        seenEvents.add(String(event.id));

        const existingTodo = await Todo.findOne(canvasIdentity(req.user.userId, event, 'calendar_event'));

        if (!existingTodo) {
          const todo = new Todo({
            ...canvasTaskFields(event, 'calendar_event'),
            description: event.description || '',
            links: event.html_url ? [event.html_url] : [],
            status: 'todo',
            user: req.user.userId,
            canvasId: String(event.id),
            canvasType: 'calendar_event'
          });
          await todo.save();
          syncedCount++;

        } else {
          Object.assign(existingTodo, canvasTaskFields(event, 'calendar_event'));
          await existingTodo.save(); syncedCount++;
        }
      }
    } catch (e) {

      errors.push(`Calendar events: ${canvasRequestMessage(e)}`);
    }

    if (exhausted()) errors.push('Canvas sync reached its work limit. Items imported before the limit were kept.');
    // Update last sync time
    const result = await User.updateOne(connection, { $set: { lastCanvasSync: new Date() } });
    if (!result.matchedCount) return res.status(409).json({ message: 'The Canvas connection changed during sync.' });



    res.json({
      message: `Synced ${syncedCount} items from Canvas`,
      syncedCount,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {

    res.status(500).json({ message: 'Error syncing Canvas data.' });
  }
});

// PDF Routes
app.post('/api/documents/merge', authenticateToken, async (req, res) => {
  const { ids, name, folderId = null } = req.body || {};
  const validId = id => typeof id === 'string' && /^[a-f\d]{24}$/.test(id);
  if (!Array.isArray(ids) || ids.length < 2 || ids.length > 10 || ids.some(id => !validId(id)) ||
      new Set(ids).size !== ids.length || (folderId !== null && !validId(folderId)) ||
      typeof name !== 'string' || !name.trim() || name.trim().length > 120) {
    return res.status(400).json({ message: 'Select 2–10 PDFs and enter a name for the merged document.' });
  }
  try {
    const user = req.user.userId;
    const account = await User.findById(user).select('lockedSections').lean();
    if (!account) return res.sendStatus(401);
    const locks = new Set(account.lockedSections);
    const folders = await PDFFolder.find({ user }).select('parentId').lean();
    const parents = new Map(folders.map(folder => [String(folder._id), folder.parentId]));
    const lockedFolder = id => {
      const seen = new Set();
      for (; id; id = parents.get(String(id))) {
        const key = String(id);
        if (!parents.has(key) || seen.has(key) || locks.has(`documents:${key}`)) return true;
        seen.add(key);
      }
      return false;
    };
    const filter = { _id: { $in: ids }, user, deletedAt: null };
    const sources = await PDF.find(filter).select('name originalName mimeType pdfFolder').lean();
    if (sources.length !== ids.length) return res.status(404).json({ message: 'One or more selected documents are unavailable.' });
    if (sources.some(file => file.mimeType !== 'application/pdf' && !/\.pdf$/i.test(file.originalName || ''))) {
      return res.status(400).json({ message: 'Only PDFs can be merged.' });
    }
    if (locks.has('documents') || lockedFolder(folderId) ||
        sources.some(file => locks.has(`file:${file._id}`) || lockedFolder(file.pdfFolder))) {
      return res.status(403).json({ message: 'Remove the applicable file or folder lock before merging.' });
    }
    checkNames(await documentNames(PDF, user, folderId), [{ name, pdfFolder: folderId }], 'pdfFolder', 'document');
    const files = new Map();
    let inputSize = 0;
    for (const id of ids) {
      const source = sources.find(file => String(file._id) === id);
      const file = await PDF.findOne({ _id: id, user, deletedAt: null, pdfFolder: source.pdfFolder ?? null })
        .select('name pdfData annotations');
      if (!file) return res.status(409).json({ message: 'A source changed folders. Refresh and try again.' });
      inputSize += file.pdfData.length + Buffer.byteLength(JSON.stringify(file.annotations));
      if (inputSize > 12 * 1024 * 1024) return res.status(413).json({ message: 'Selected PDFs and annotations exceed the 12 MB merge limit.' });
      files.set(id, file);
    }
    let merged;
    try { merged = await mergePDFDocuments(ids.map(id => files.get(id))); }
    catch (error) { return res.status(422).json({ message: error.message }); }
    if (merged.bytes.length + Buffer.byteLength(JSON.stringify(merged.annotations)) > 12 * 1024 * 1024) {
      return res.status(413).json({ message: 'The merged PDF and annotations exceed the 12 MB storage limit.' });
    }
    const title = name.trim();
    const filename = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/\.pdf$/i, '') || 'Merged PDF';
    const file = await PDF.create({ user, name: title, originalName: `${filename}.pdf`, mimeType: 'application/pdf',
      pdfFolder: folderId, pdfData: merged.bytes, annotations: merged.annotations });
    const metadata = file.toObject();
    delete metadata.pdfData;
    delete metadata.originalBackup;
    res.status(201).json(metadata);
  } catch (error) {
    if (error instanceof DuplicateNameError) return res.status(409).json({ message: error.message });
    res.status(500).json({ message: 'Could not merge the selected PDFs.' });
  }
});

app.post('/api/documents/actions', authenticateToken, async (req, res) => {
  try {
    let operation;
    try { operation = documentAction(req.body); }
    catch (error) { return res.status(400).json({ message: error.message }); }
    const { action, ids, folderId, update } = operation;
    if (action === 'move' && folderId !== null && !await PDFFolder.exists({ _id: folderId, user: req.user.userId })) return res.status(404).json({ message: 'The destination folder no longer exists.' });
    const query = { _id: { $in: ids }, user: req.user.userId, deletedAt: action === 'restore' ? { $ne: null } : null };
    if (await PDF.countDocuments(query) !== ids.length) return res.status(409).json({ message: 'Some selected documents are unavailable. Refresh the library and try again.' });
    if (action === 'move' || action === 'restore') {
      const files = await PDF.find(query).select('name pdfFolder').lean();
      const incoming = action === 'move'
        ? files.filter(file => !sameFolder(file.pdfFolder, folderId)).map(file => ({ ...file, pdfFolder: folderId }))
        : files;
      const destinations = [...new Set(incoming.map(file => String(file.pdfFolder ?? '')))];
      for (const destination of destinations) {
        const existing = await documentNames(PDF, req.user.userId, destination || null);
        checkNames(existing, incoming.filter(file => sameFolder(file.pdfFolder, destination)), 'pdfFolder', 'document');
      }
    }
    await PDF.updateMany(query, { $set: update });
    res.json({ ids, action, folderId: folderId ?? null, deletedAt: update.deletedAt ?? null });
  } catch (error) {
    if (error instanceof DuplicateNameError) return res.status(409).json({ message: error.message });
    res.status(500).json({ message: 'Could not update the selected documents. Please try again.' });
  }
});

// Get all documents for user
app.get('/api/pdfs', authenticateToken, async (req, res) => {
  try {
    const pdfs = await PDF.find({ user: req.user.userId, ...(req.query.includeTrash === '1' ? {} : { deletedAt: null }) }).select(req.query.summary === '1' ? '-pdfData -originalBackup -annotations' : '-pdfData -originalBackup').sort({ createdAt: -1 });
    res.json(pdfs);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching PDFs' });
  }
});

function sendOwnerDocument(res, pdf) {
  res.json({
    ...pdf.toObject(),
    originalBackup: undefined,
    hasOriginalBackup: Boolean(pdf.originalBackup),
    pdfData: pdf.pdfData.toString('base64')
  });
}

// Get a single PDF
app.get('/api/pdfs/:id', authenticateToken, async (req, res) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, user: req.user.userId });
    if (!pdf) {
      return res.status(404).json({ message: 'PDF not found' });
    }
    sendOwnerDocument(res, pdf);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching PDF' });
  }
});

// Copies have independent storage, sharing permissions, and edit history.
app.post('/api/pdfs/:id/copy', authenticateToken, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid document ID.' });
  try {
    const includeAnnotations=req.body?.includeAnnotations??true;
    if(typeof includeAnnotations!=='boolean')return res.status(400).json({message:'Choose whether to include annotations.'});
    const user = req.user.userId;
    const account = await User.findById(user).select('lockedSections');
    if (!account) return res.sendStatus(401);
    if (account.lockedSections.includes(`file:${id.toLowerCase()}`)) {
      return res.status(403).json({ message: 'Remove the file lock before making a copy.' });
    }
    const source = await PDF.findOne({ _id: id, user, deletedAt: null });
    if (!source) return res.status(404).json({ message: 'Document not found.' });
    const copy = await PDF.create({
      user,
      name: await copyName(source, includeAnnotations?'copy':'without annotations'),
      copiedFromName: source.name,
      documentKind: source.documentKind,
      whiteboardAppearance: source.whiteboardAppearance,
      originalName: source.originalName,
      mimeType: source.mimeType,
      pdfData: source.pdfData,
      originalBackup: includeAnnotations?source.originalBackup:null,
      annotations: includeAnnotations?source.annotations:[],
      tags: source.tags,
      pdfFolder: source.pdfFolder
    });
    const metadata = copy.toObject();
    delete metadata.pdfData;
    delete metadata.originalBackup;
    res.status(201).json(metadata);
  } catch (error) {
    if (error instanceof DuplicateNameError) return res.status(409).json({ message: error.message });
    res.status(500).json({ message: 'Could not make a copy of this document.' });
  }
});

app.post('/api/pdfs/:id/extract-pages', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { firstPage, expectedPageCount, removeFromOriginal = false, contentRevision } = req.body ?? {};
  if (!mongoose.isValidObjectId(id) || !Number.isInteger(firstPage) || !Number.isInteger(expectedPageCount) ||
      firstPage < 2 || firstPage > expectedPageCount) {
    return res.status(400).json({ message: 'Choose a valid starting page after page 1.' });
  }

  if (typeof removeFromOriginal !== 'boolean' ||
      (removeFromOriginal && (typeof contentRevision !== 'string' || !/^[a-f\d]{64}$/.test(contentRevision)))) {
    return res.status(400).json({ message: 'Reopen the PDF before moving pages from it.' });
  }

  try {
    const user = req.user.userId;
    const account = await User.findById(user).select('lockedSections').lean();
    if (!account) return res.sendStatus(401);
    const locks = new Set(account.lockedSections);
    const lockMessage = 'Remove the applicable document or folder lock before extracting pages.';
    if (locks.has('documents') || locks.has(`file:${id.toLowerCase()}`)) {
      return res.status(403).json({ message: lockMessage });
    }

    const source = await PDF.findOne({ _id: id, user, deletedAt: null })
      .select('user name originalName mimeType documentKind pdfFolder tags pdfData annotations updatedAt +editHistory +presentationStops +presentationRevision');
    if (!source) return res.status(404).json({ message: 'Document not found.' });
    if (source.documentKind === 'whiteboard' ||
        (source.mimeType !== 'application/pdf' && !/\.pdf$/i.test(source.originalName || ''))) {
      return res.status(400).json({ message: 'Only PDF documents support page extraction.' });
    }

    const seen = new Set();
    for (let folderId = source.pdfFolder; folderId;) {
      const key = String(folderId);
      if (seen.size >= 100 || seen.has(key) || locks.has(`documents:${key}`)) {
        return res.status(403).json({ message: lockMessage });
      }
      seen.add(key);
      const folder = await PDFFolder.findOne({ _id: folderId, user }).select('parentId').lean();
      if (!folder) return res.status(409).json({ message: 'The source folder changed. Reopen the document and try again.' });
      folderId = folder.parentId;
    }

    const conflictMessage = 'The original PDF changed. Reopen it before moving pages.';
    if (removeFromOriginal && createHash('sha256').update(source.pdfData).digest('hex') !== contentRevision) {
      return res.status(409).json({ message: conflictMessage });
    }

    let extracted;
    try {
      extracted = await extractPDFPages(source.pdfData, { firstPage, expectedPageCount, annotations: source.annotations, removeFromOriginal });
    } catch {
      return res.status(422).json({ message: 'Could not extract these pages. Reopen the PDF and check that it is readable and has the same number of pages.' });
    }
    if (extracted.bytes.length + Buffer.byteLength(JSON.stringify(extracted.annotations)) > 12 * 1024 * 1024) {
      return res.status(413).json({ message: 'The extracted PDF and its annotations exceed the 12 MB storage limit.' });
    }

    const name = await copyName(source, `pages ${firstPage}–${expectedPageCount}`);
    const filename = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-');
    const fields = {
      user, name, originalName: `${filename}.pdf`, mimeType: 'application/pdf',
      copiedFromName: source.name, pdfFolder: source.pdfFolder, tags: source.tags,
      pdfData: extracted.bytes, annotations: extracted.annotations
    };
    let originalUpdatedAt;
    let copy;
    if (removeFromOriginal) {
      const { bytes: pdfData, annotations } = extracted.remaining;
      const revision = source.presentationRevision || 0;
      const editHistory = appendHistory(source, req.user, {
        pdfData, annotations, action: 'Moved pages to a new PDF', pages: [firstPage, expectedPageCount]
      });
      copy = await mongoose.connection.transaction(async session => {
        originalUpdatedAt = new Date();
        const updated = await PDF.updateOne({
          _id: id, user, deletedAt: null, updatedAt: source.updatedAt,
          pdfFolder: source.pdfFolder ?? null,
          ...presentationMatch(revision)
        }, { $set: {
          pdfData, annotations, editHistory, updatedAt: originalUpdatedAt,
          presentationStops: (source.presentationStops || []).filter(stop => stop.page < firstPage),
          presentationRevision: revision + 1
        } }, { session, runValidators: true });
        if (!updated.matchedCount) return null;
        const newDocument = new PDF(fields);
        await newDocument.save({ session });
        return newDocument;
      });
      if (!copy) return res.status(409).json({ message: conflictMessage });
    } else {
      copy = await PDF.create(fields);
    }
    const metadata = copy.toObject();
    if (originalUpdatedAt) metadata.originalUpdatedAt = originalUpdatedAt;
    delete metadata.pdfData;
    delete metadata.originalBackup;
    res.status(201).json(metadata);
  } catch (error) {
    if (error instanceof DuplicateNameError) return res.status(409).json({ message: error.message });
    res.status(500).json({ message: 'Could not save the extracted pages.' });
  }
});

app.post('/api/pdfs/:id/clean-copy', authenticateToken, async (req, res) => {
  try {
    const source = await PDF.findOne({ _id: req.params.id, user: req.user.userId, deletedAt: null });
    if (!source) return res.status(404).json({ message: 'Document not found' });
    const copy = await PDF.create({
      user: req.user.userId,
      name: await copyName(source, 'clean copy'),
      copiedFromName: source.name,
      documentKind: source.documentKind,
      whiteboardAppearance: source.whiteboardAppearance,
      originalName: source.originalName,
      mimeType: source.mimeType,
      pdfData: Buffer.from(source.originalBackup || source.pdfData),
      annotations: [],
      tags: source.tags,
      pdfFolder: source.pdfFolder || null
    });
    const metadata = copy.toObject(); delete metadata.pdfData; delete metadata.originalBackup;
    res.status(201).json(metadata);
  } catch (error) {
    res.status(500).json({ message: 'Could not create a clean copy. Please try again.' });
  }
});

// Upload a new PDF
function cleanWhiteboardAppearance(value) {
  if (!value || typeof value.color !== 'string' || !/^#[a-f\d]{6}$/i.test(value.color) ||
    !['blank','dots','grid','lined'].includes(value.pattern)) return null;
  return {color:value.color.toLowerCase(),pattern:value.pattern};
}

app.put('/api/pdfs/:id/whiteboard-appearance', authenticateToken, async (req, res) => {
  const appearance=cleanWhiteboardAppearance(req.body);
  if(!appearance)return res.status(400).json({message:'Choose a valid background color and pattern.'});
  if(!mongoose.isValidObjectId(req.params.id))return res.status(404).json({message:'Whiteboard not found.'});
  try{
    const board=await PDF.findOneAndUpdate(
      {_id:req.params.id,user:req.user.userId,documentKind:'whiteboard',deletedAt:null},
      {$set:{whiteboardAppearance:appearance}},
      {new:true}
    ).select('whiteboardAppearance').lean();
    if(!board)return res.status(404).json({message:'Whiteboard not found.'});
    res.json(board.whiteboardAppearance);
  }catch{
    res.status(503).json({message:'Could not save the whiteboard appearance.'});
  }
});

app.post('/api/pdfs/blank-notebook', authenticateToken, async (req, res) => {
  const { name, pageCount, pageSize, folderId, plainPdf = false, whiteboard = false, whiteboardAppearance } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || name.length > 120 ||
      !Number.isInteger(pageCount) || pageCount < 1 || pageCount > 500 ||
      !['a4', 'letter'].includes(pageSize) || typeof plainPdf !== 'boolean' || typeof whiteboard !== 'boolean' || (whiteboard && pageCount !== 1)) {
    return res.status(400).json({ message: 'Enter a notebook name, select a page size, and choose 1–500 pages.' });
  }
  const appearance=whiteboardAppearance===undefined?undefined:cleanWhiteboardAppearance(whiteboardAppearance);
  if(whiteboardAppearance!==undefined&&(!whiteboard||!appearance))return res.status(400).json({message:'Choose a valid whiteboard background color and pattern.'});
  try {
    const user = req.user.userId;
    if (folderId && (typeof folderId !== 'string' || !mongoose.isValidObjectId(folderId) || !await PDFFolder.exists({ _id: folderId, user }))) {
      return res.status(400).json({ message: 'Choose one of your document folders.' });
    }
    const { PDFDocument, PageSizes } = require('pdf-lib');
    const notebook = await PDFDocument.create();
    const size = whiteboard ? [2400,1600] : pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
    for (let index = 0; index < pageCount; index++) notebook.addPage(size);
    notebook.setTitle(name.trim());
    notebook.setCreator('Assignment Tracker');
    const file = await PDF.create({
      name: name.trim(),
      originalName: `${name.trim().replace(/[<>:"/\\|?*]/g, '-').replace(/\.pdf$/i, '') || 'Notebook'}.pdf`,
      pdfData: Buffer.from(await notebook.save()),
      mimeType: 'application/pdf',
      user,
      pdfFolder: folderId || null,
      documentKind: whiteboard ? 'whiteboard' : 'document',
      ...(appearance&&{whiteboardAppearance:appearance}),
      tags: whiteboard ? ['whiteboard'] : plainPdf ? [] : ['notes', 'handwritten-notebook']
    });
    const metadata = file.toObject();
    delete metadata.pdfData;
    delete metadata.originalBackup;
    res.status(201).json(metadata);
  } catch (error) {

    if (error instanceof DuplicateNameError) return res.status(409).json({ message: error.message });
    res.status(500).json({ message: 'The server could not create the blank notebook.' });
  }
});

app.post('/api/pdfs', authenticateToken, upload.single('pdfFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    if (!Buffer.isBuffer(req.file.buffer) || !req.file.buffer.length) {
      return res.status(400).json({ message: 'No file bytes were received. Choose a non-empty file and try again.' });
    }

    if (req.file.size > 10 * 1024 * 1024) return res.status(400).json({ message: 'Files must be smaller than 10 MB.' });
    const { name, todoId, pdfFolderId, tags } = req.body;
    let documentTags = [];
    if (tags) {
      try { documentTags = JSON.parse(tags); }
      catch { return res.status(400).json({ message: 'The document tags could not be read.' }); }
      if (!Array.isArray(documentTags) || documentTags.some(tag => typeof tag !== 'string')) {
        return res.status(400).json({ message: 'Document tags must be a list of text labels.' });
      }
    }
    if (todoId && (!mongoose.isValidObjectId(todoId) || !await Todo.exists({ _id: todoId, user: req.user.userId }))) return res.status(400).json({ message: 'Choose one of your tasks.' });
    if (pdfFolderId && (typeof pdfFolderId !== 'string' || !mongoose.isValidObjectId(pdfFolderId) || !await PDFFolder.exists({ _id: pdfFolderId, user: req.user.userId }))) return res.status(400).json({ message: 'Choose one of your document folders.' });
    const pdf = new PDF({
      name: name || req.file.originalname,
      originalName: req.file.originalname,
      pdfData: req.file.buffer,
      mimeType: req.file.mimetype || 'application/octet-stream',
      user: req.user.userId,
      todo: todoId || null,
      taskIds: todoId ? [todoId] : [],
      pdfFolder: pdfFolderId || null,
      tags: documentTags,
    });
    await pdf.save();
    const metadata = pdf.toObject(); delete metadata.pdfData; delete metadata.originalBackup;
    res.status(201).json(metadata);
  } catch (error) {
    if (error instanceof DuplicateNameError) return res.status(409).json({ message: error.message });
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: `The document could not be saved. Check the following fields: ${Object.keys(error.errors).join(', ')}.` });
    }
    if (error.name === 'MongooseServerSelectionError' || error.name === 'MongoServerSelectionError' || error.name === 'MongoNetworkError') {
      return res.status(503).json({ message: 'The document database is unavailable. Try again when the backend reconnects.' });
    }

    res.status(500).json({ message: 'The server could not save the document.' });
  }
});

// Reuse library files across tasks without duplicating their stored contents.
app.put('/api/pdfs/:id/star', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const starred = req.body?.starred;
  if (!/^[a-f\d]{24}$/i.test(id) || typeof starred !== 'boolean') {
    return res.status(400).json({ message: 'A document ID and a star setting are required.' });
  }
  try {
    const file = await PDF.findOneAndUpdate(
      { _id: id, user: req.user.userId, deletedAt: null },
      { $set: { starred } },
      { new: true }
    ).select('starred');
    if (!file) return res.status(404).json({ message: 'Document not found.' });
    res.json({ starred: file.starred });
  } catch {
    res.status(500).json({ message: 'Could not update the document star.' });
  }
});

app.put('/api/pdfs/:id/task-link', authenticateToken, async (req, res) => {
  try {
    const { taskId, linked } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(taskId) || typeof linked !== 'boolean') return res.status(400).json({ message: 'Invalid document link.' });
    if (!await Todo.exists({ _id: taskId, user: req.user.userId })) return res.status(404).json({ message: 'Task not found.' });
    const file = await PDF.findOne({ _id: req.params.id, user: req.user.userId, deletedAt: null }).select('-pdfData -originalBackup');
    if (!file) return res.status(404).json({ message: 'Document not found.' });
    const update = linked ? { $addToSet: { taskIds: taskId }, $set: { updatedAt: new Date() } } : { $pull: { taskIds: taskId }, $set: { updatedAt: new Date(), ...(String(file.todo) === taskId ? { todo: null } : {}) } };
    const updated = await PDF.findOneAndUpdate({ _id: file._id, user: req.user.userId, deletedAt: null }, update, { new: true }).select('-pdfData -originalBackup');
    if (!updated) return res.status(409).json({ message: 'Document is no longer available.' });
    res.json(updated);
  } catch (error) { res.status(500).json({ message: 'Could not update the document link.' }); }
});

// Save directly editable documents; retain the uploaded original before the first edit.
app.put('/api/pdfs/:id/content', authenticateToken, async (req, res) => {
  try {
    const filter = { _id: req.params.id, user: req.user.userId, deletedAt: null };
    const pdf = await PDF.findOne(filter).select('+editHistory');
    if (!pdf) return res.status(404).json({ message: 'Document not found' });
    const { data, mimeType } = req.body;
    const base = req.get('X-Offline-Base');
    if (base && pdf.updatedAt?.toISOString() !== base) return res.status(409).json({ message: 'This document changed online. Review the offline draft before syncing.' });
    if (typeof data !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data)) return res.status(400).json({ message: 'Invalid document content.' });
    const bytes = Buffer.from(data, 'base64');
    const editHistory=appendHistory(pdf,req.user,{pdfData:bytes,annotations:[]});
    if (bytes.length > 10 * 1024 * 1024) return res.status(400).json({ message: 'Files must be smaller than 10 MB.' });
    if (bytes.length + (pdf.originalBackup || pdf.pdfData).length > 15 * 1024 * 1024) return res.status(400).json({ message: 'The original and edited document together exceed the 15 MB storage limit. Download the edited version instead.' });
    if (base) {
      const updatedAt = new Date();
      const result = await PDF.updateOne({ ...filter, updatedAt: pdf.updatedAt }, { $set: {
        pdfData: bytes, originalBackup: pdf.originalBackup || pdf.pdfData, annotations: [],editHistory, updatedAt,
        ...(typeof mimeType === 'string' && mimeType.length < 150 && { mimeType })
      } });
      if (!result.matchedCount) return res.status(409).json({ message: 'This document changed online. Review the offline draft before syncing.' });
      return res.json({ updatedAt, hasOriginalBackup: true });
    }
    if (!pdf.originalBackup) pdf.originalBackup = pdf.pdfData;
    pdf.editHistory=editHistory;
    pdf.pdfData = bytes;
    if (typeof mimeType === 'string' && mimeType.length < 150) pdf.mimeType = mimeType;
    pdf.annotations = [];
    pdf.updatedAt = new Date();
    await pdf.save();
    res.json({ updatedAt: pdf.updatedAt, hasOriginalBackup: true });
  } catch (error) { res.status(500).json({ message: 'Could not save this document.' }); }
});
app.get('/api/pdfs/:id/original', authenticateToken, async (req, res) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, user: req.user.userId });
    if (!pdf) return res.status(404).json({ message: 'Document not found' });
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(pdf.originalName)}`);
    res.send(pdf.originalBackup || pdf.pdfData);
  } catch (error) { res.status(500).json({ message: 'Could not download the original.' }); }
});

// Update PDF annotations
app.put('/api/pdfs/:id/annotations', authenticateToken, async (req, res) => {
  try {
    const { annotations } = req.body;
    const base = req.get('X-Offline-Base');
    if (base && !Number.isFinite(Date.parse(base))) return res.status(400).json({ message: 'Invalid offline document revision.' });
    const current=await PDF.findOne({_id:req.params.id,user:req.user.userId,deletedAt:null}).select('+editHistory');
    if(!current)return res.status(404).json({message:'Document not found.'});
    const pdf = await PDF.findOneAndUpdate(
      { _id: req.params.id, user: req.user.userId, deletedAt: null, annotations:current.annotations,updatedAt:base?new Date(base):current.updatedAt },
      { annotations, editHistory:appendHistory(current,req.user,{annotations}), updatedAt: new Date() },
      { new: true }
    );
    if (!pdf) {
      if (base) return res.status(409).json({ message: 'This document changed online or is unavailable.' });
      return res.status(409).json({ message: 'This document changed while saving. Retry to save your latest edits.' });
    }
    res.json(pdf);
  } catch (error) {
    res.status(500).json({ message: 'Error updating annotations' });
  }
});

app.post('/api/pdfs/:id/pages', authenticateToken, async (req, res) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, user: req.user.userId });
    if (!pdf) return res.status(404).json({ message: 'PDF not found' });
    let result;
    try {
      const { sources = [], ...options } = req.body;
      if (!Array.isArray(sources) || sources.some(source => typeof source !== 'string') || sources.reduce((size, source) => size + source.length, 0) > 14 * 1024 * 1024) throw new Error('Choose PDFs totaling no more than 10 MB.');
      result = await insertPDFPages(pdf.pdfData, { ...options, sources: sources.map(source => Buffer.from(source, 'base64')), annotations: options.annotations ?? pdf.annotations });
    } catch (error) { return res.status(400).json({ message: error.message || 'Could not read the PDF. Check that it is valid and not password protected.' }); }
    pdf.pdfData = result.bytes;
    pdf.annotations = result.annotations;
    pdf.updatedAt = new Date();
    await pdf.save();
    res.json({ pdfData: result.bytes.toString('base64'), annotations: result.annotations, numPages: result.numPages, insertedPages: result.insertedPages, firstInsertedPage: result.firstInsertedPage });
  } catch (error) { res.status(500).json({ message: 'Could not add pages. Please try again.' }); }
});

// Persist the modified PDF and renumbered annotations together.
app.delete('/api/pdfs/:id/pages/:pageNumber', authenticateToken, async (req, res) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, user: req.user.userId });
    if (!pdf) return res.status(404).json({ message: 'PDF not found' });
    let result;
    try {
      result = await deletePDFPage(pdf.pdfData, Number(req.params.pageNumber), req.body.annotations ?? pdf.annotations);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
    pdf.pdfData = result.bytes;
    pdf.annotations = result.annotations;
    pdf.updatedAt = new Date();
    await pdf.save();
    res.json({ pdfData: result.bytes.toString('base64'), annotations: result.annotations, numPages: result.numPages });
  } catch (error) {
    res.status(500).json({ message: 'Could not delete the page. Please try again.' });
  }
});

app.put('/api/pdfs/:id/icon-color', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { color } = req.body || {};
  if (!mongoose.isValidObjectId(id) || (color !== null && (typeof color !== 'string' || !/^#[a-f\d]{6}$/i.test(color)))) {
    return res.status(400).json({ message: 'Choose a valid document and icon color.' });
  }
  try {
    const updated = await PDF.findOneAndUpdate({ _id: id, user: req.user.userId, deletedAt: null },
      { $set: { iconColor: color?.toLowerCase() ?? null } }, { new: true, runValidators: true }).select('iconColor').lean();
    if (!updated) return res.status(404).json({ message: 'Document not found.' });
    return res.json(updated);
  } catch {
    return res.status(500).json({ message: 'Could not save the icon color.' });
  }
});

// Update PDF metadata (tags, folder, name)
app.put('/api/pdfs/:id', authenticateToken, async (req, res) => {
  try {
    const { name, tags, pdfFolder } = req.body;
    const updateData = {};
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 120) return res.status(400).json({ message: 'Enter a name between 1 and 120 characters.' });
      updateData.name = name.trim();
    }
    if (tags !== undefined) updateData.tags = tags;
    if (pdfFolder !== undefined) {
      if (pdfFolder !== null && (typeof pdfFolder !== 'string' || !mongoose.isValidObjectId(pdfFolder))) return res.status(400).json({ message: 'Choose a valid destination folder.' });
      if (pdfFolder !== null && !await PDFFolder.exists({ _id: pdfFolder, user: req.user.userId })) return res.status(400).json({ message: 'Choose one of your document folders.' });
      updateData.pdfFolder = pdfFolder;
    }
    updateData.updatedAt = new Date();
    const filter = { _id: req.params.id, user: req.user.userId };
    if (name !== undefined || pdfFolder !== undefined) {
      const current = await PDF.findOne(filter).select('name pdfFolder deletedAt').lean();
      if (!current) return res.status(404).json({ message: 'PDF not found' });
      const next = { name: updateData.name ?? current.name, pdfFolder: pdfFolder === undefined ? current.pdfFolder : pdfFolder };
      if (!current.deletedAt && (nameKey(next.name) !== nameKey(current.name) || !sameFolder(next.pdfFolder, current.pdfFolder))) {
        checkNames(await documentNames(PDF, req.user.userId, next.pdfFolder, [current._id]), [next], 'pdfFolder', 'document');
      }
    }

    const pdf = await PDF.findOneAndUpdate(
      filter,
      updateData,
      { new: true }
    );
    if (!pdf) {
      return res.status(404).json({ message: 'PDF not found' });
    }
    res.json(pdf);
  } catch (error) {
    if (error instanceof DuplicateNameError) return res.status(409).json({ message: error.message });
    res.status(500).json({ message: 'Error updating PDF' });
  }
});

// Download a PDF
app.get('/api/pdfs/:id/download', authenticateToken, async (req, res) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, user: req.user.userId });
    if (!pdf) {
      return res.status(404).json({ message: 'PDF not found' });
    }
    res.setHeader('Content-Type', pdf.mimeType || 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(pdf.originalName)}`);
    res.send(pdf.pdfData);
  } catch (error) {
    res.status(500).json({ message: 'Error downloading PDF' });
  }
});

// Delete a PDF
app.delete('/api/pdfs/:id/permanent', authenticateToken, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Choose a valid document.' });
  try {
    const removed = await mongoose.connection.transaction(session =>
      deleteDocumentRecords(PDF, mongoose.models, {
        _id: req.params.id, user: req.user.userId, deletedAt: { $type: 'date' },
      }, session));
    if (!removed.length) return res.status(404).json({ message: 'This document is unavailable in Trash.' });
    res.status(204).end();
  } catch {
    res.status(503).json({ message: 'Could not permanently delete this document. Try again shortly.' });
  }
});

app.delete('/api/pdfs/:id', authenticateToken, async (req, res) => {
  try {
    const pdf = await PDF.findOneAndUpdate({ _id: req.params.id, user: req.user.userId }, { $set: { deletedAt: new Date(), updatedAt: new Date() } }, { new: true });
    if (!pdf) {
      return res.status(404).json({ message: 'PDF not found' });
    }
    res.json({ message: 'Document moved to Trash' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting PDF' });
  }
});

// PDF Folder Routes
// Get all PDF folders
app.get('/api/pdf-folders', authenticateToken, async (req, res) => {
  try {
    const folders = await PDFFolder.find({ user: req.user.userId }).sort({ createdAt: 1 });
    res.json(folders);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching PDF folders' });
  }
});

// Create a new PDF folder
// Health check
app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable', message: ready ? 'Service is ready' : 'Database connection is unavailable' });
});

// Import ICS calendar from file
app.post('/api/calendar/import', authenticateToken, upload.single('icsFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }


    const icsContent = req.file.buffer.toString('utf-8');


    const events = parseCalendarICS(icsContent);


    let importedCount = 0;
    const courseFolders = new Map(); // Map course name to folder ID

    for (const event of events) {
      if (!event.summary || !event.startDate) {

        continue;
      }

      // Extract course name from summary or description
      const courseName = extractCourseName(event.summary, event.description);

      // Get or create folder for this course
      let folderId = null;
      if (courseName) {
        if (courseFolders.has(courseName)) {
          folderId = courseFolders.get(courseName);
        } else {
          // Create a new folder for this course
          const existingFolder = await Folder.findOne({
            user: req.user.userId,
            name: courseName
          });

          if (existingFolder) {
            folderId = existingFolder._id;
            courseFolders.set(courseName, folderId);
          } else {
            const newFolder = new Folder({
              name: courseName,
              color: generateCourseColor(courseName),
              user: req.user.userId
            });
            await newFolder.save();
            folderId = newFolder._id;
            courseFolders.set(courseName, folderId);

          }
        }
      }

      // Check if event already exists by combining summary and date
      const existingTodo = await Todo.findOne({ user: req.user.userId, ...(event.uid ? { canvasType: 'calendar_event', $or: [{ canvasId: `ics:${event.uid}` }, { canvasId: null, text: event.summary, dueDate: event.startDate }] } : { text: event.summary, dueDate: event.startDate }) });

      if (!existingTodo) {
        const todo = new Todo({
          text: event.summary,
          description: event.description || '',
          links: event.url ? [event.url] : [],
          status: new Date(event.startDate) < new Date() ? 'todo' : 'todo',
          user: req.user.userId,
          dueDate: new Date(event.startDate),
          calendarEndDate: event.endDate || null,
          calendarAllDay: !!event.allDay,
          calendarDate: event.calendarDate,
          calendarLastDate: event.calendarLastDate || null,
          canvasId: event.uid ? `ics:${event.uid}` : null,
          folder: folderId,
          canvasType: 'calendar_event'
        });
        await todo.save();
        importedCount++;
      } else {
        Object.assign(existingTodo, { text: event.summary, dueDate: event.startDate, calendarEndDate: event.endDate || null, calendarAllDay: !!event.allDay, calendarDate: event.calendarDate, calendarLastDate: event.calendarLastDate || null, ...(event.uid ? { canvasId: `ics:${event.uid}` } : {}) });
        await existingTodo.save(); importedCount++;
      }
    }


    res.json({ message: `Imported ${importedCount} events from calendar`, importedCount });
  } catch (error) {

    res.status(500).json({ message: `Error importing calendar: ${error.message}` });
  }
});

// Extract course name from event summary or description
function extractCourseName(summary, description) {
  // Try to extract from summary (common Canvas format: "Assignment: CS101 - Homework")
  const summaryMatch = summary.match(/([A-Z]{2,4}\d{3,4})/);
  if (summaryMatch) return summaryMatch[0];

  // Try to extract from description
  if (description) {
    const descMatch = description.match(/([A-Z]{2,4}\d{3,4})/);
    if (descMatch) return descMatch[0];
  }

  // Try common course patterns
  const patterns = [
    /([A-Z]{2,4}\s?\d{3,4})/,
    /([A-Z]{2,4}-\d{3,4})/,
    /Course:\s*([^\n]+)/,
    /Class:\s*([^\n]+)/
  ];

  for (const pattern of patterns) {
    const match = summary.match(pattern) || (description && description.match(pattern));
    if (match) return match[1].trim();
  }

  return null;
}

// Generate consistent color for course name
function generateCourseColor(courseName) {
  const colors = ['#64788b', '#78808b', '#7c8980', '#978975', '#8d7c7c', '#6d7d80'];
  let hash = 0;
  for (let i = 0; i < courseName.length; i++) {
    hash = courseName.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

app.use((error, req, res, next) => {
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Files must be smaller than 10 MB.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'This document and its edits are too large to save together.' });
  next(error);
});

require('./accountAnalytics')(app,authenticateToken,mongoose);
require('./siteRoadmap')(app,authenticateToken,mongoose);
require('./bugReports')(app,authenticateToken,mongoose);
require('./featureSuggestions')(app,authenticateToken,mongoose);
require('./adminPortal')(app,authenticateToken,mongoose);
require('./adminAccountAccess')(app,authenticateToken,mongoose,resourceLimits);

app.use('/api', (req,res)=>res.status(404).json({message:'API endpoint not found. Restart or redeploy the backend after updating the app.'}));
app.use(express.static(require('node:path').join(__dirname, '..', 'frontend', 'dist')));
app.use((error,req,res,next)=>{
  if(res.headersSent)return next(error);
  const status=Number(error.status||error.statusCode);
  res.status(status>=400&&status<=599?status:500).json({message:error.type==='entity.parse.failed'?'The request body is not valid JSON.':'The API could not complete this request. Try again.',requestId:res.get('X-Request-Id')});
});

async function startServer() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('MongoDB startup failed. Set MONGODB_URI in backend/.env.');
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(uri);
  } catch (error) {
    // Driver errors can contain connection details. Log only fixed guidance.
    console.error(`MongoDB startup failed. ${databaseStartupGuidance(error)}`);
    process.exitCode = 1;
    await mongoose.disconnect();
    return;
  }

  mongoose.connection.on('disconnected', () => {
    console.error('MongoDB disconnected. Requests may return 503 until the driver reconnects.');
  });
  mongoose.connection.on('reconnected', () => console.error('MongoDB reconnected.'));

  const server = app.listen(PORT, () => {
    process.stderr.write(`Backend API listening on port ${PORT}. MongoDB connected.\n`);
    if (process.connected) process.send({ type: 'api-ready' });
  }).on('error', error => {
    process.stderr.write(error.code === 'EADDRINUSE'
      ? `Backend port ${PORT} is already in use. Stop the other backend before restarting, or configure another PORT and matching API_PROXY_TARGET.\n`
      : `Backend could not listen (${error.code || 'startup error'}). Check the configured PORT.\n`);
    process.exitCode = 1;
    mongoose.disconnect().finally(() => process.exit(1));
  });

  server.requestTimeout = 60000;
  server.headersTimeout = 15000;
  server.keepAliveTimeout = 5000;
}

startServer().catch(() => {
  console.error('Backend startup failed while closing the MongoDB connection.');
  process.exit(1);
});
