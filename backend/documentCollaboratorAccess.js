const { createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } = require('node:crypto');
module.exports = function documentCollaboratorAccess({ accountSessions, policyStatus }) {
  const root = process.env.DOCUMENT_COLLABORATOR_SECRET || process.env.JWT_SECRET || randomBytes(32);
  const secret = Buffer.from(hkdfSync('sha256',root,'AssignmentTracker','document-collaborator-v2',32));
  const sign = (id,key=secret) => createHmac('sha256',key).update(id).digest('base64url');
  const legacySecret = process.env.LEGACY_DOCUMENT_COLLABORATOR_SECRET ||
    (!process.env.DOCUMENT_COLLABORATOR_SECRET && process.env.JWT_SECRET);
  const matches = (cookie,key) => timingSafeEqual(Buffer.from(cookie[2]),Buffer.from(sign(cookie[1],key)));
  const current = async id => (await policyStatus.check(id))?.current === true;
  const sessionActive = async identity => !identity.sessionId ||
    (await accountSessions.isActive(identity.sessionId) && await current(identity.accountId));
  const person = (file, identity) => createHash('sha256').update(`${file}:${identity}`).digest('hex').slice(0,24);
  async function identify(req,res,file) {
    if(req.documentCollaborator?.file===String(file._id)) return req.documentCollaborator;
    const cookie = /(?:^|;\s*)pdf_collaborator=([a-f\d]{32})\.([A-Za-z0-9_-]{43})(?:;|$)/.exec(req.headers.cookie || '');
    const signed = cookie && matches(cookie,secret);
    const legacy = !signed && cookie && legacySecret && matches(cookie,legacySecret);
    const browser = signed || legacy ? cookie[1] : randomBytes(16).toString('hex');
    if(!signed) {
      const secure=process.env.NODE_ENV==='production'||req.secure;
      res.append('Set-Cookie',`pdf_collaborator=${browser}.${sign(browser)}; Path=/api; Max-Age=31536000; HttpOnly; SameSite=Lax${secure?'; Secure':''}`);
    }
    const session = req.accountSession
      ? { record: req.accountSession, account: { _id: req.user.userId, username: req.user.username } }
      : await accountSessions.identify(req);
    const account = session?.account;
    const accountId = account ? String(account._id) : null;
    const ineligible = Boolean(accountId && !req.policyCurrent && !await current(accountId));
    const browserPerson=person(file._id,`guest:${browser}`);
    const identity={file:String(file._id),person:accountId?person(file._id,`account:${accountId}`):browserPerson,browserPerson,browserId:browser,accountId,sessionId:session?.record._id,name:accountId?account.username:null,ineligible,owner:!ineligible&&accountId===String(file.user)};
    req.documentCollaborator=identity;
    return identity;
  }
  const filter = identity => identity.ineligible?{$expr:{$eq:[1,0]}}:identity.owner?{}:{revokedCollaborators:{$nin:[identity.person,identity.browserPerson]}};
  const blocked = (file,identity) => identity.ineligible||(!identity.owner&&(file.revokedCollaborators||[]).some(id=>id===identity.person||id===identity.browserPerson));
  const forFile=(identity,file)=>({...identity,file:String(file._id),person:identity.accountId?person(file._id,`account:${identity.accountId}`):person(file._id,`guest:${identity.browserId}`),browserPerson:person(file._id,`guest:${identity.browserId}`),owner:!identity.ineligible&&identity.accountId===String(file.user)});
  return {identify,filter,blocked,forFile,sessionActive};
};
