const { resolve } = require('node:path');
const mongoose = require('mongoose');
const { createCanvasCredentials } = require('../canvasCredentials');
require('dotenv').config({ path: resolve(__dirname, '..', '.env') });

const exactField = value => value === undefined ? { $exists: false } : value === null ? { $type: 'null' } : value;
const scope = { $or: [{ canvasToken: { $type: 'string' } }, { canvasTokenEncrypted: { $type: 'string' } }] };

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--apply')) {
    throw new Error('Use no arguments for a dry run, or --apply to update the database.');
  }
  const apply = args[0] === '--apply';
  const credentials = createCanvasCredentials();
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI for the intended database.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  const users = mongoose.connection.collection('users');
  const counts = { unchanged: 0, migrate: 0, rotate: 0, removeLegacy: 0, conflicts: 0, invalid: 0 };
  for await (const user of users.find(scope, { projection: { canvasUrl: 1, canvasToken: 1, canvasTokenEncrypted: 1 } })) {
    const { _id, canvasUrl, canvasToken, canvasTokenEncrypted } = user;
    let sealed, category;
    try {
      const origin = new URL(canvasUrl);
      if (origin.protocol !== 'https:' || origin.origin !== canvasUrl) throw new Error('Invalid origin');
      const saved = canvasTokenEncrypted ? credentials.decrypt(canvasTokenEncrypted, _id, canvasUrl) : null;
      const token = saved?.token ?? canvasToken;
      if (saved?.keyId === credentials.active) {
        if (typeof canvasToken !== 'string') { counts.unchanged++; continue; }
        sealed = canvasTokenEncrypted;
        category = 'removeLegacy';
      } else {
        sealed = credentials.encrypt(token, _id, canvasUrl);
        category = saved ? 'rotate' : 'migrate';
      }
      if (credentials.decrypt(sealed, _id, canvasUrl).token !== token) throw new Error('Credential verification failed');
    } catch {
      counts.invalid++;
      continue;
    }
    if (apply) {
      const result = await users.updateOne({
        _id, canvasUrl,
        canvasToken: exactField(canvasToken),
        canvasTokenEncrypted: exactField(canvasTokenEncrypted),
      }, { $set: { canvasTokenEncrypted: sealed }, $unset: { canvasToken: '' } });
      if (!result.matchedCount) { counts.conflicts++; continue; }
    }
    counts[category]++;
  }
  console.log(apply ? 'Canvas credential migration results' : 'Canvas credential dry run (no writes)');
  console.log(JSON.stringify(counts));
  if (counts.invalid || counts.conflicts) process.exitCode = 1;
}

main().catch(() => {
  console.error('Canvas credential migration could not complete. Check the arguments, database access and encryption key configuration.');
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
