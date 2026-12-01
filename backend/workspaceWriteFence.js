const { randomUUID } = require('node:crypto');

module.exports = function workspaceWriteFence(mongoose) {
  const collection = () => mongoose.connection.collection('workspace_write_fences');

  async function acquire(userId, exclusive = false) {
    const _id = String(userId);
    const token = randomUUID();
    const rows = collection();
    try {
      await rows.updateOne({ _id }, { $setOnInsert: { writers: [], reset: null } }, { upsert: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
    const filter = { _id, reset: null, ...(exclusive ? { writers: { $size: 0 } } : { 'writers.127': { $exists: false } }) };
    const changes = exclusive ? { $set: { reset: token } } : { $push: { writers: token } };
    const acquired = await rows.updateOne(filter, changes);
    if (!acquired.modifiedCount) return null;
    return () => exclusive
      ? rows.updateOne({ _id, reset: token }, { $set: { reset: null } })
      : rows.updateOne({ _id }, { $pull: { writers: token } });
  }

  async function hold(req, res, userId) {
    const key = String(userId);
    if (req.workspaceWriters?.has(key)) return true;
    const release = await acquire(key);
    if (!release) return false;
    (req.workspaceWriters ||= new Set()).add(key);
    const end = res.end;
    let released = false;
    // A disconnected client does not imply its database work has stopped.
    res.end = function (...args) {
      try { return end.apply(this, args); }
      finally {
        if (!released) {
          released = true;
          release().catch(() => console.error('Could not release a workspace write fence.'));
        }
      }
    };
    return true;
  }
  return { acquire, hold };
};
