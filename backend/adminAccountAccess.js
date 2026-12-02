const bcrypt = require('bcryptjs');
const adminAccess = require('./adminAccess');

module.exports = function registerAdminAccountAccess(app, auth, mongoose, limits) {
  const User = mongoose.models.User;
  const requireAdmin = async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (!(await adminAccess(mongoose, req.user.userId)).stats) {
        return res.status(404).json({ message: 'API endpoint not found.' });
      }
      next();
    } catch {
      res.status(503).json({ message: 'Could not verify administrator access.' });
    }
  };
  const requirePassword = async (req, res, next) => {
    try {
      if (!await limits.rate('admin-step-up', String(req.user.userId), 8, 600000)) {
        return res.set('Retry-After', '60').status(429).json({ message: 'Wait before trying another admin action.' });
      }
      const password = req.body?.currentPassword;
      const actor = typeof password === 'string' && password.length <= 1024
        ? await User.findById(req.user.userId).select('password').lean() : null;
      if (!actor || !await bcrypt.compare(password, actor.password)) return res.status(403).json({ message: 'Enter your current password to confirm this action.' });
      next();
    } catch { res.status(503).json({ message: 'Could not verify your password.' }); }
  };
  app.get('/api/admin/accounts', auth, requireAdmin, async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 120) : '';
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      const filter = search ? { $or: [{ username: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }] } : {};
      const results = User.find(filter).select('username email deactivatedAt').sort({ _id: -1 });
      if (req.query.page === undefined) return res.json({ accounts: await results.limit(100).lean() });

      const requested = typeof req.query.page === 'string' && /^\d+$/.test(req.query.page) ? Number(req.query.page) : 0;
      if (!Number.isSafeInteger(requested) || requested < 1) return res.status(400).json({ message: 'Choose a valid page.' });
      const pageSize = 25;
      const total = await User.countDocuments(filter);
      const pageCount = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(requested, pageCount);
      const start = (page - 1) * pageSize;
      const accounts = await results.skip(start).limit(pageSize).lean();
      res.json({ accounts, pagination: { total, page, pageCount, start, end: start + accounts.length } });
    } catch {
      res.status(503).json({ message: 'Could not load accounts.' });
    }
  });
  app.put('/api/admin/accounts/:id/access', auth, requireAdmin, requirePassword, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id) || typeof req.body?.active !== 'boolean') {
      return res.status(400).json({ message: 'Choose an account and access setting.' });
    }
    if (String(req.params.id) === String(req.user.userId)) return res.status(400).json({ message: 'You cannot deactivate your own account.' });
    try {
      const account = await User.findByIdAndUpdate(req.params.id, { $set: {
        deactivatedAt: req.body.active ? null : new Date(),
        deactivatedBy: req.body.active ? null : req.user.userId
      }, ...(!req.body.active && { $inc: { sessionGeneration: 1 } }) }, { new: true }).select('username email deactivatedAt').lean();
      if (!account) return res.status(404).json({ message: 'Account not found.' });
      console.info(JSON.stringify({ event: req.body.active ? 'account-reactivated' : 'account-deactivated', actor: String(req.user.userId), target: String(account._id) }));
      res.json(account);
    } catch {
      res.status(503).json({ message: 'Could not update account access.' });
    }
  });
};
