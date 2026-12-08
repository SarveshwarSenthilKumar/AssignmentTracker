const { createHash, randomUUID, randomInt, timingSafeEqual } = require('node:crypto');
const { monitorEventLoopDelay } = require('node:perf_hooks');
const express = require('express');
const ipaddr = require('ipaddr.js');
const { hashToken, linkFilter } = require('./documentLinkAccess');

const MB = 1024 * 1024;
const MINUTE = 60000;
const leaseMs = 6 * MINUTE;
const immutable = ['GET', 'HEAD', 'OPTIONS'];
const authPath = /^\/auth\/(?:login|register)\/?$/i;
const shared = /^\/shared-document\/[\w-]{43}(?:\/|$)/i;
const multipartPaths = /^\/(?:pdfs|documents\/import-onenote|calendar\/(?:import|class-schedule\/import)|jobs\/extract-file|(?:pdf-)?folders\/[^/]+\/attachments)\/?$/i;
const pdfEdit = /^\/(?:pdfs\/[^/]+|shared-document\/[\w-]{43})(?:\/(?:live|document))?\/(?:pages|annotations|content)(?:\/\d+)?\/?$|^\/(?:pdfs\/[^/]+|shared-document\/[\w-]{43})\/live\/?$/i;
const textEdit = /^\/(?:pdfs\/[^/]+|shared-document\/[\w-]{43}|shared-folders\/[^/]+\/files\/[^/]+)\/text\/?$/i;
const detectiveWall = /^\/detective-walls(?:\/[^/]+)?\/?$/i;
const storageWrite = /^\/(?:pdfs(?:\/(?:blank-notebook|[^/]+\/(?:copy|clean-copy|extract-pages|content|annotations|text|pages|live(?:\/pages)?)))?|documents\/(?:merge|create-generated)|(?:resumes|cover-letters)\/save-draft|calendar-event-shares\/[^/]+|(?:pdf-)?folders\/[^/]+\/attachments|detective-walls(?:\/[^/]+)?)\/?$/i;
const aiWork = /^\/(?:assistant\/(?:chat|test)|documents\/generate|presentations\/design|(?:cover-letters|resumes)\/(?:generate|quiz)|calculator\/recognize|(?:pdfs\/[^/]+\/(?:cleanup|recognize-number-line))|study\/(?:answer|practice(?:\/.*)?|[^/]+\/grade)|cold-emails\/generate|jobs\/extract-file|calendar\/class-schedule\/import)\/?$/i;
const syncWork = /^\/(?:canvas\/(?:test|sync)|jobs\/extract|phone\/(?:reference|compatibility)|calendar\/(?:txst-events\/refresh|sports\/(?:f1|nba|nfl)(?:\/(?:import|teams))?))\/?$/i;

const fingerprint = value => createHash('sha256').update(value).digest('hex').slice(0, 32);
const edgeSecret = process.env.API_EDGE_SECRET;
function trustedIngress(req) {
  if (!edgeSecret) return true;
  const supplied = req.get('X-AssignmentTracker-Edge') || '';
  return supplied.length === edgeSecret.length &&
    timingSafeEqual(createHash('sha256').update(supplied).digest(), createHash('sha256').update(edgeSecret).digest());
}

function source(req) {
  try {
    const address = ipaddr.process(req.ip);
    return address.kind() === 'ipv6' ? address.parts.slice(0, 4).join(':') : address.toString();
  } catch { return 'unknown'; }
}

function jsonLimit(path) {
  if (authPath.test(path)) return 16 * 1024;
  if (pdfEdit.test(path)) {
    if (/\/pages(?:\/\d+)?\/?$/i.test(path)) return 25 * MB;
    if (/\/content\/?$/i.test(path)) return 17 * MB;
    return 13 * MB;
  }
  // JSON needs room for escaping text in a wall that fits in MongoDB.
  if (detectiveWall.test(path)) return 20 * MB;
  // These routes accept 20 answers of 24,000 characters, or 10,000 task IDs.
  if (/^\/study(?:\/[a-f\d]{24})?\/?$/i.test(path)) return 3 * MB;
  if (/^\/study\/tables\/[a-f\d]{24}\/formula-sheet\/?$/i.test(path)) return 768 * 1024;
  if (/^\/todos\/bulk-delete\/?$/i.test(path)) return 300 * 1024;
  if (/^\/(?:calculator\/recognize|pdfs\/[^/]+\/recognize-number-line)\/?$/i.test(path)) return 6 * MB + 4096;
  if (textEdit.test(path) || /^\/shared-document\/[\w-]{43}\/(?:document\/)?text\/?$/i.test(path)) return 13 * MB;
  if (/^\/(?:account\/(?:workspace-layout|bookmarks)|(?:resumes|cover-letters)\/save-draft)\/?$/i.test(path)) return 3 * MB;
  if (/^\/account\/preferences\/?$/i.test(path)) return MB;
  return 256 * 1024;
}

function rejectBusy(res, retry = 15) {
  return res.set('Retry-After', String(retry)).status(429).json({ message: 'Too much work is running right now. Please wait and retry.' });
}

function createResourceLimits(mongoose, accountSessions) {
  const counters = mongoose.model('RequestBudget', new mongoose.Schema({
    _id: String,
    count: Number,
    expiresAt: { type: Date, expires: 0 },
  }, { versionKey: false }));
  const leases = mongoose.model('WorkBudget', new mongoose.Schema({
    _id: String,
    owner: String,
    expiresAt: { type: Date, expires: 0 },
  }, { versionKey: false }));
  let incoming = 0;
  let streams = 0;
  let oneNoteWaiting = 0;
  const local = new Map();
  const parsers = new Map();
  const metrics = process.env.RESOURCE_BUDGET_LOG === '1' ? { completed: 0, limited: 0, maxLatencyMs: 0, maxQueueWaitMs: 0 } : null;
  if (metrics) {
    const lag = monitorEventLoopDelay({ resolution: 20 });
    lag.enable();
    setInterval(() => {
      const { rss, heapUsed } = process.memoryUsage();
      console.info(JSON.stringify({ event: 'resource-budget', ...metrics, incoming, streams, rss, heapUsed, eventLoopP99Ms: Math.round(lag.percentile(99) / 1e6) }));
      Object.keys(metrics).forEach(key => { metrics[key] = 0; });
      lag.reset();
    }, MINUTE).unref();
  }

  async function rate(name, key, limit, span = MINUTE) {
    const now = Date.now();
    const window = Math.floor(now / span);
    const _id = `${name}:${fingerprint(key)}:${window}`;
    let row;
    try {
      row = await counters.findOneAndUpdate({ _id }, {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date((window + 2) * span) },
      }, { new: true, upsert: true }).lean();
    } catch (error) {
      if (error.code !== 11000) throw error;
      row = await counters.findOneAndUpdate({ _id }, { $inc: { count: 1 } }, { new: true }).lean();
    }
    return !!row && row.count <= limit;
  }

  async function acquire(name, count, duration = leaseMs) {
    const owner = randomUUID();
    const start = randomInt(count);
    for (let index = 0; index < count; index++) {
      const _id = `${name}:${(start + index) % count}`;
      const now = new Date();
      try {
        const lease = await leases.findOneAndUpdate({ _id, expiresAt: { $lte: now } }, {
          $set: { owner, expiresAt: new Date(+now + duration) },
        }, { upsert: true, new: true }).lean();
        if (lease?.owner === owner) return () => leases.deleteOne({ _id, owner });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
    return null;
  }

  function hold(req, res, release) {
    let released = false;
    const finish = () => {
      if (released) return;
      released = true;
      res.removeListener('finish', finish);
      req.removeListener('aborted', finish);
      release().catch(() => {});
    };
    res.once('finish', finish);
    req.once('aborted', finish);
    (req.workReleases ||= []).push(finish);
    return finish;
  }

  async function protect(req, res, next) {
    const path = req.path;
    if (req.method === 'GET' && /^\/health\/?$/i.test(path)) return next();
    if (!trustedIngress(req)) return res.status(403).json({ message: 'This API must be accessed through its configured ingress.' });
    if (mongoose.connection.readyState !== 1) {
      res.locals.failureReason = 'database_unavailable';
      return res.status(503).json({ message: 'The database is temporarily unavailable.' });
    }
    const streaming = req.method === 'GET' && /\/live\/stream\/?$/i.test(path);
    if (incoming >= 128 || (streaming && streams >= 24)) return rejectBusy(res);
    incoming++;
    if (streaming) streams++;
    res.once('close', () => { incoming--; if (streaming) streams--; });
    if (metrics) {
      const started = Date.now();
      res.once('finish', () => {
        metrics.completed++;
        if (res.statusCode === 429) metrics.limited++;
        if (!streaming) metrics.maxLatencyMs = Math.max(metrics.maxLatencyMs, Date.now() - started);
      });
    }

    const ip = source(req);
    const now = Date.now();
    const minute = Math.floor(now / MINUTE);
    const entry = local.get(ip);
    if (entry?.minute === minute && entry.count >= 480) return rejectBusy(res, 60);
    if (entry?.minute === minute) entry.count++;
    else {
      if (local.size >= 4096) for (const [key, value] of local) if (value.minute !== minute) local.delete(key);
      if (local.size >= 4096) return rejectBusy(res, 60);
      local.set(ip, { minute, count: 1 });
    }

    const writes = !immutable.includes(req.method);
    const multipart = !!req.is('multipart/form-data');
    const parseCap = /^\/document-live-ink\//i.test(path) ? 544 * 1024 : jsonLimit(path);
    const isOneNote = multipart && /^\/documents\/import-onenote\/?$/i.test(path);
    const fatBody = writes && (multipart || parseCap >= MB);
    const kinds = [];
    if (isOneNote) kinds.push(['onenote', 1]);
    if (multipart && !isOneNote) kinds.push(['uploads', 4]);
    if (fatBody && !multipart) kinds.push(['large-json', 4]);
    if (writes && aiWork.test(path)) kinds.push(['ai', 4]);
    if (syncWork.test(path) && (writes || /^\/calendar\/sports\//i.test(path))) kinds.push(['sync', 4]);
    if (writes && req.method !== 'DELETE' && (storageWrite.test(path) || textEdit.test(path) || (shared.test(path) && pdfEdit.test(path)))) kinds.push(['documents', 6]);
    const live = /^\/document-live-ink\//i.test(path) || /\/live\/stream\/?$/i.test(path);
    const login = writes && authPath.test(path);
    try {
      const sourceRate = await rate(login ? 'auth-source' : live ? 'ink-source' : 'api-source', ip,
        login ? 20 : live ? 480 : 300);
      if (!sourceRate) return rejectBusy(res, 60);

      if (multipart && (!writes || !multipartPaths.test(path))) {
        return res.status(415).json({ message: 'This endpoint does not accept file uploads.' });
      }
      const byteLimit = multipart ? 11 * MB : parseCap;
      const limitMessage = detectiveWall.test(path)
        ? 'This wall is too large to send in one save. Use smaller photos or split it into multiple walls.'
        : 'This request exceeds its upload limit.';
      if (writes && Number(req.get('Content-Length')) > byteLimit) {
        return res.status(413).json({ message: limitMessage });
      }
      if (fatBody && !shared.test(path)) {
        const identity = await accountSessions.identify(req);
        if (!identity) return res.status(401).json({ message: 'Invalid or expired token' });
      }
      if (fatBody && shared.test(path)) {
        const token = path.split('/')[2];
        if (!await mongoose.models.PDF.exists({ deletedAt: null, ...linkFilter(hashToken(token), { edit: true }) })) {
          return res.status(404).json({ message: 'This editable document link is unavailable.' });
        }
      }
      const finishers = [];
      try {
        for (const [name, capacity] of kinds) {
          let release = await acquire(name, capacity);
          if (!release && isOneNote && oneNoteWaiting < 2) {
            oneNoteWaiting++;
            const queuedAt = Date.now();
            try {
              await new Promise(resolve => setTimeout(resolve, 2500));
              if (!res.destroyed && !req.aborted) release = await acquire(name, capacity);
            } finally {
              oneNoteWaiting--;
              if (metrics) metrics.maxQueueWaitMs = Math.max(metrics.maxQueueWaitMs, Date.now() - queuedAt);
            }
          }
          if (!release || res.destroyed || req.aborted) {
            if (release) await release();
            finishers.forEach(finish => finish());
            if (!res.destroyed) return rejectBusy(res);
            return;
          }
          finishers.push(hold(req, res, release));
        }
      } catch (error) {
        finishers.forEach(finish => finish());
        throw error;
      }

      if (!writes) return next();
      if (!parsers.has(parseCap)) parsers.set(parseCap, express.json({ limit: parseCap, inflate: false }));
      parsers.get(parseCap)(req, res, error => {
        if (error?.type === 'entity.too.large' && detectiveWall.test(path)) {
          return res.status(413).json({ message: limitMessage });
        }
        if (error) return next(error);
        if (!login) return next();
        const identifier = req.body?.identifier ?? req.body?.email ?? req.body?.username;
        if (typeof identifier !== 'string') return next();
        rate('auth-identity', identifier.trim().slice(0, 320).toLowerCase(), 12, 10 * MINUTE)
          .then(ok => ok ? next() : rejectBusy(res, 60))
          .catch(() => res.status(503).json({ message: 'Sign-in is temporarily unavailable.' }));
      });
    } catch {
      res.locals.failureReason = 'request_limits_unavailable';
      res.status(503).json({ message: 'Request capacity is temporarily unavailable. Try again shortly.' });
    }
  }

  async function verifyAccount(req, res) {
    if (req.accountBudgetChecked) return true;
    const user = String(req.user.userId);
    const path = req.originalUrl.split('?')[0].slice(4);
    if (!await rate('api-account', user, 240)) { rejectBusy(res, 60); return false; }
    if (!immutable.includes(req.method) || syncWork.test(path)) {
      const kind = aiWork.test(path) ? 'ai' : syncWork.test(path) ? 'sync' : null;
      if (kind && !await rate(kind + '-account', user, kind === 'ai' ? 16 : 8)) { rejectBusy(res, 60); return false; }
      if (kind && !await holdWork(req, res, kind + '-account:' + fingerprint(user), kind === 'sync' ? 1 : 2)) return false;
    }
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && storageWrite.test(path) && !await verifyStorage(req, res, user)) return false;
    req.accountBudgetChecked = true;
    return true;
  }

  async function holdWork(req, res, key, capacity) {
    const release = await acquire(key, capacity);
    if (!release) { rejectBusy(res); return false; }
    if (res.destroyed || req.aborted) { await release(); return false; }
    hold(req, res, release);
    return true;
  }

  async function verifyStorage(req, res, owner) {
    if (req.storageBudgetOwner === String(owner)) return true;
    if (!await holdWork(req, res, 'storage-account:' + fingerprint(String(owner)), 1)) return false;
    const ownerId = new mongoose.Types.ObjectId(String(owner));
    const models = [mongoose.models.PDF, mongoose.models.DetectiveWall].filter(Boolean);
    const usage = await Promise.all(models.map(model => model.aggregate([
      { $match: { user: ownerId } },
      { $group: { _id: null, count: { $sum: 1 }, bytes: { $sum: { $bsonSize: '$$ROOT' } } } },
    ]).option({ maxTimeMS: 3000 })));
    const totals = usage.flat().reduce((sum, item) => ({ count: sum.count + item.count, bytes: sum.bytes + item.bytes }), { count: 0, bytes: 0 });
    // Headroom covers BSON overhead, retained revisions and multi-file event copies.
    const copyingEvent = /^\/api\/calendar-event-shares\//i.test(req.originalUrl);
    const reserve = copyingEvent ? 80 * MB : 16 * MB;
    if (totals.count + (copyingEvent ? 50 : 1) > 1000 || totals.bytes + reserve > 512 * MB) {
      res.status(413).json({ message: 'Your document and board storage is full. Permanently remove unused items before saving more.' });
      return false;
    }
    req.storageBudgetOwner = String(owner);
    return true;
  }

  return { protect, verifyAccount, verifyStorage, acquire, rate };
}

module.exports = { createResourceLimits };
