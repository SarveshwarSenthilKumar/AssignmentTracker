const { randomBytes, createCipheriv, createDecipheriv } = require('node:crypto');

const keyIdPattern = /^[A-Za-z0-9_-]{1,32}$/;
const validToken = token => typeof token === 'string' && /^[!-~]{1,2048}$/.test(token);
const aad = (accountId, origin, keyId) => Buffer.from(JSON.stringify(['AssignmentTracker', 'canvas', 'v1', String(accountId), origin, keyId]));

function createCanvasCredentials(env = process.env) {
  const active = env.CANVAS_TOKEN_ACTIVE_KEY_ID || 'v1';
  let configured;
  try { configured = JSON.parse(env.CANVAS_TOKEN_ENCRYPTION_KEYS || '{}'); }
  catch { throw new Error('Canvas credential key configuration is invalid.'); }
  if (!configured || Array.isArray(configured) || typeof configured !== 'object' || !keyIdPattern.test(active)) {
    throw new Error('Canvas credential key configuration is invalid.');
  }
  const keys = new Map();
  for (const [id, value] of Object.entries(configured)) {
    if (!keyIdPattern.test(id) || typeof value !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(value)) {
      throw new Error('Canvas credential key configuration is invalid.');
    }
    const key = Buffer.from(value, 'base64');
    if (key.length !== 32 || key.toString('base64') !== value) throw new Error('Canvas credential key configuration is invalid.');
    keys.set(id, key);
  }
  if (!keys.has(active)) throw new Error('Canvas credential encryption is not configured.');

  function encrypt(token, accountId, origin) {
    if (!validToken(token)) throw new Error('Canvas credential is invalid.');
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', keys.get(active), iv);
    cipher.setAAD(aad(accountId, origin, active));
    const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
    return ['v1', active, iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join(':');
  }

  function decrypt(value, accountId, origin) {
    const [version, keyId, iv, tag, encrypted, ...extra] = value.split(':');
    if (version !== 'v1' || !keys.has(keyId) || !/^[\w-]{16}$/.test(iv || '') ||
        !/^[\w-]{22}$/.test(tag || '') || !/^[\w-]{1,2731}$/.test(encrypted || '') || extra.length) {
      throw new Error('Stored Canvas credential is unavailable.');
    }
    const decipher = createDecipheriv('aes-256-gcm', keys.get(keyId), Buffer.from(iv, 'base64url'), { authTagLength: 16 });
    decipher.setAAD(aad(accountId, origin, keyId));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    const token = Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64url')), decipher.final()]).toString('utf8');
    if (!validToken(token)) throw new Error('Stored Canvas credential is invalid.');
    return { token, keyId };
  }

  return { active, encrypt, decrypt };
}

module.exports = { createCanvasCredentials };
