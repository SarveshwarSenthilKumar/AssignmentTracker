const { createHash, randomBytes } = require('node:crypto');

const IDLE_MS = 30 * 60 * 1000;
const SESSION_MS = 12 * 60 * 60 * 1000;
const REMEMBERED_IDLE_MS = 7 * 24 * 60 * 60 * 1000;
const REMEMBERED_SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const TOUCH_MS = 5 * 60 * 1000;
const ROTATE_MS = 30 * 60 * 1000;
const ROTATION_GRACE_MS = 60 * 1000;
const secure = process.env.NODE_ENV === 'production';
const cookieName = secure ? '__Host-at_session' : 'at_session';
const cookieOptions = { httpOnly: true, secure, sameSite: 'strict', path: '/' };
const digest = value => createHash('sha256').update(value).digest('hex');
const cookieSecret = req => {
  const cookies = (req.headers.cookie || '').split(';').map(value => value.trim());
  const value = cookies.find(entry => entry.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(value || '') ? value : null;
};

function protectSessionWrites(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!cookieSecret(req) && !/^\/auth\/(?:login|register)\/?$/i.test(req.path)) return next();
  const site = req.get('Sec-Fetch-Site');
  const origin = req.get('Origin');
  if (site === 'same-origin' || (!site && origin && [`https://${req.get('Host')}`, ...(!secure ? [`http://${req.get('Host')}`] : [])].includes(origin))) return next();
  res.status(403).json({ message: 'This request must come from Assignment Tracker.' });
}

function createAccountSessions(mongoose, User) {
  const schema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    secretHash: { type: String, required: true, unique: true },
    previousHash: { type: String, index: true, sparse: true },
    previousUntil: Date,
    rotatedAt: Date,
    generation: { type: Number, required: true },
    createdAt: { type: Date, required: true },
    lastSeen: { type: Date, required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
    remembered: { type: Boolean, default: false },
    device: String,
  });
  const Session = mongoose.model('AccountSession', schema);
  const active = now => ({
    expiresAt: { $gt: now },
    $and: [{ $or: [
      { remembered: true, lastSeen: { $gt: new Date(+now - REMEMBERED_IDLE_MS) } },
      { remembered: { $ne: true }, lastSeen: { $gt: new Date(+now - IDLE_MS) } },
    ] }],
  });
  const bySecret = req => {
    const value = cookieSecret(req);
    if (!value) return null;
    const secretHash = digest(value);
    return { $or: [{ secretHash }, { previousHash: secretHash, previousUntil: { $gt: new Date() } }] };
  };
  const clear = res => res.clearCookie(cookieName, cookieOptions);
  // Existing clients send an account-bound request marker in this header.
  // Only the HttpOnly cookie can authenticate it.
  const expected = req => /^Bearer ([a-f\d]{24})$/i.exec(req.get('Authorization') || '')?.[1];

  async function create(req, res, user, { remember = false } = {}) {
    const previous = bySecret(req);
    if (previous) await Session.deleteOne(previous);
    const secret = randomBytes(32).toString('base64url');
    const now = new Date();
    const lifetime = remember ? REMEMBERED_SESSION_MS : SESSION_MS;
    const record = await Session.create({
      user: user._id, secretHash: digest(secret), generation: user.sessionGeneration ?? 0,
      createdAt: now, lastSeen: now, rotatedAt: now, expiresAt: new Date(+now + lifetime), remembered: remember,
      device: (req.get('User-Agent') || 'Unknown browser').slice(0, 300),
    });
    res.cookie(cookieName, secret, { ...cookieOptions, maxAge: lifetime });
    return String(record._id);
  }

  async function validate(filter) {
    const now = new Date();
    const record = await Session.findOne({ ...filter, ...active(now) }).select('-previousHash').lean();
    if (!record) return null;
    const account = await User.findById(record.user).select('username deactivatedAt sessionGeneration').lean();
    if (!account || account.deactivatedAt || (account.sessionGeneration ?? 0) !== record.generation) return null;
    return { record, account };
  }

  async function identify(req, { touch = false, rotateResponse } = {}) {
    const filter = bySecret(req);
    if (!filter) return null;
    const result = await validate(filter);
    if (!result || (req.get('Authorization') && expected(req) !== String(result.record._id))) return null;
    const { record } = result;
    const now = new Date();
    if (rotateResponse && +now - +(record.rotatedAt || record.createdAt) >= ROTATE_MS && digest(cookieSecret(req)) === record.secretHash) {
      const nextSecret = randomBytes(32).toString('base64url');
      const rotated = await Session.updateOne({ _id: record._id, secretHash: record.secretHash, ...active(now) }, {
        $set: {
          secretHash: digest(nextSecret),
          previousHash: record.secretHash,
          previousUntil: new Date(+now + ROTATION_GRACE_MS),
          rotatedAt: now,
        },
        $max: { lastSeen: now },
      });
      if (rotated.matchedCount) rotateResponse.cookie(cookieName, nextSecret, { ...cookieOptions, maxAge: +record.expiresAt - +now });
      else if (!await Session.exists({ _id: record._id, ...filter, ...active(now) })) return null;
    } else if (touch && +now - +record.lastSeen > TOUCH_MS) {
      const updated = await Session.updateOne({ _id: record._id, ...filter, ...active(now) }, { $max: { lastSeen: now } });
      if (!updated.matchedCount) return null;
    }
    delete record.secretHash;
    return result;
  }

  function register(app, auth, serializeUser) {
    app.use('/api/auth/session', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
    app.get('/api/auth/session', async (req, res) => {
      try {
        const identity = await identify(req);
        if (!identity) return res.status(401).json({ message: 'Invalid or expired token' });
        const user = await User.findById(identity.account._id);
        if (!user || user.deactivatedAt || (user.sessionGeneration ?? 0) !== identity.record.generation) return res.status(401).end();
        res.json({ sessionId: String(identity.record._id), user: serializeUser(user) });
      } catch { res.status(503).json({ message: 'Could not verify the session.' }); }
    });
    app.post('/api/auth/session/logout', async (req, res) => {
      try {
        const filter = bySecret(req);
        const sessionId = expected(req);
        if (!filter) return res.status(204).end();
        if (!sessionId) return res.status(400).json({ message: 'Choose the session to sign out.' });
        const matching = await Session.deleteOne({ ...filter, _id: sessionId });
        if (matching.deletedCount) clear(res);
        res.status(204).end();
      } catch { res.status(503).json({ message: 'Could not sign out. Try again.' }); }
    });
    app.get('/api/auth/session/devices', auth, async (req, res) => {
      try {
        const records = await Session.find({ user: req.user.userId, generation: req.accountSession.generation, ...active(new Date()) })
          .select('device createdAt lastSeen').sort('-lastSeen').limit(100).lean();
        res.json(records.map(record => ({ ...record, current: String(record._id) === String(req.accountSession._id) })));
      } catch { res.status(503).json({ message: 'Could not load active sessions.' }); }
    });
    app.delete('/api/auth/session/devices/:id', auth, async (req, res) => {
      if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Choose a valid session.' });
      try {
        await Session.deleteOne({ _id: req.params.id, user: req.user.userId });
        if (req.params.id === String(req.accountSession._id)) clear(res);
        res.status(204).end();
      } catch { res.status(503).json({ message: 'Could not revoke the session.' }); }
    });
    app.delete('/api/auth/session/devices', auth, async (req, res) => {
      try {
        // Only an already-authorized generation can advance the account generation.
        const generation = req.accountSession.generation;
        const filter = generation === 0
          ? { $or: [{ sessionGeneration: 0 }, { sessionGeneration: { $exists: false } }] }
          : { sessionGeneration: generation };
        const result = await User.updateOne({ _id: req.user.userId, ...filter }, { $inc: { sessionGeneration: 1 } });
        if (!result.matchedCount) return res.status(401).json({ message: 'Invalid or expired token' });
        clear(res);
        res.status(204).end();
      } catch { res.status(503).json({ message: 'Could not revoke all sessions.' }); }
    });
  }
  return { create, identify, register, clear, isActive: async id => !!await validate({ _id: id }) };
}

module.exports = { createAccountSessions, protectSessionWrites };
