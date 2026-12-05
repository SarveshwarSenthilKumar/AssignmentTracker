const { randomBytes } = require('node:crypto');

const isReferralCode = code => typeof code === 'string' && /^[A-Za-z0-9_-]{32}$/.test(code);

function findInviter(User, code) {
  return isReferralCode(code)
    ? User.findOne({ signupReferralCode: code, deactivatedAt: null }).select('username').lean()
    : null;
}

function registerSignupReferrals(app, authenticate, User) {
  const accountPath = '/api/account/signup-referrals';

  app.get('/api/public/signup-referrals/:code', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const inviter = await findInviter(User, req.params.code);
      if (!inviter) return res.status(404).json({ message: 'This referral link is unavailable.' });
      return res.json({ username: inviter.username });
    } catch {
      return res.status(503).json({ message: 'Could not check the referral link.' });
    }
  });

  app.get(accountPath, authenticate, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const id = req.user.userId;
      const [user, signupCount] = await Promise.all([
        User.findById(id).select('+signupReferralCode').lean(),
        User.countDocuments({ signupReferredBy: id }),
      ]);
      if (!user) return res.status(404).json({ message: 'Account not found.' });
      return res.json({ code: user.signupReferralCode || '', signupCount });
    } catch {
      return res.status(503).json({ message: 'Could not load your referrals.' });
    }
  });

  app.post(accountPath, authenticate, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const id = req.user.userId;
      const filter = { _id: id, signupReferralCode: { $exists: false } };
      const user = await User.findOneAndUpdate(filter, {
        $set: { signupReferralCode: randomBytes(24).toString('base64url') },
      }, { new: true }).select('+signupReferralCode').lean()
        || await User.findById(id).select('+signupReferralCode').lean();
      if (!user) return res.status(404).json({ message: 'Account not found.' });
      return res.json({ code: user.signupReferralCode, signupCount: await User.countDocuments({ signupReferredBy: id }) });
    } catch {
      return res.status(503).json({ message: 'Could not create your referral link. Try again.' });
    }
  });
}

module.exports = { findInviter, registerSignupReferrals };
