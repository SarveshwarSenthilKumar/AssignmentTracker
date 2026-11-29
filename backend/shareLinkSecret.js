const { createHash, createCipheriv, createDecipheriv, randomBytes, hkdfSync } = require('node:crypto');

const hash = token => createHash('sha256').update(token).digest('hex');
const validId = /^[a-zA-Z0-9_-]{1,32}$/;
const developmentKey = randomBytes(32).toString('base64');

function keys() {
  const active = process.env.SHARE_SECRET_ACTIVE_KEY_ID || 'v1';
  const raw = process.env.SHARE_SECRET_KEYS;
  const configured = JSON.parse(raw || (process.env.NODE_ENV === 'production' ? '{}' : JSON.stringify({ v1: developmentKey })));
  return { active, configured };
}

function purposeKey(id, purpose) {
  const { configured } = keys();
  const value = Object.hasOwn(configured, id) ? configured[id] : null;
  if (!validId.test(id) || typeof value !== 'string' || !/^[a-zA-Z0-9+/]{43}=$/.test(value)) throw new Error('Sharing secrets are unavailable.');
  return Buffer.from(hkdfSync('sha256', Buffer.from(value, 'base64'), 'AssignmentTracker', purpose, 32));
}

function seal(token, purpose = 'share-link') {
  const { active } = keys();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', purposeKey(active, purpose), iv);
  cipher.setAAD(Buffer.from('v2:' + active + ':' + purpose));
  const data = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return ['v2', active, Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64')].join(':');
}

function unseal(value, purpose = 'share-link') {
  let encoded = value;
  let key, aad;
  if (value.startsWith('v2:')) {
    const [, id, data, ...extra] = value.split(':');
    if (!data || extra.length) throw new Error('Invalid sharing secret.');
    encoded = data;
    key = purposeKey(id, purpose);
    aad = Buffer.from('v2:' + id + ':' + purpose);
  } else {
    const legacy = process.env.LEGACY_SHARE_SECRET || process.env.JWT_SECRET;
    if (!legacy) throw new Error('Legacy sharing secret is unavailable.');
    key = createHash('sha256').update(legacy).digest();
  }
  const data = Buffer.from(encoded, 'base64');
  if (data.length <= 28) throw new Error('Invalid sharing secret.');
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  if (aad) decipher.setAAD(aad);
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
}

module.exports = { hash, seal, unseal };
