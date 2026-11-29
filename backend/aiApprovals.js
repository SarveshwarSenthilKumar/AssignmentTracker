const { createHash } = require('node:crypto');

const validId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
const revision = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function createAIApprovals(mongoose) {
  const Approval = mongoose.model('AIApproval', new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    session: { type: mongoose.Schema.Types.ObjectId, required: true },
    kind: { type: String, required: true },
    target: String,
    revision: String,
    data: mongoose.Schema.Types.Mixed,
    expiresAt: { type: Date, expires: 0, required: true },
  }));
  const filter = (req, kind, target) => ({
    user: req.user.userId, session: req.accountSession._id, kind, target,
  });
  return {
    async issue(req, kind, target, version, data) {
      const approval = await Approval.create({
        ...filter(req, kind, target), revision: version, data, expiresAt: new Date(Date.now() + 10 * 60000),
      });
      return String(approval._id);
    },
    async consume(req, id, kind, target) {
      if (!validId(id)) return null;
      return Approval.findOneAndDelete({
        _id: id, ...filter(req, kind, target), expiresAt: { $gt: new Date() },
      }).lean();
    },
  };
}

module.exports = { createAIApprovals, revision };
