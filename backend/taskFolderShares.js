const {randomBytes}=require('node:crypto');
const {hash,seal,unseal}=require('./shareLinkSecret');

module.exports=function registerTaskFolderShares(app,auth,{Folder,Todo,User,accountSessions,policyStatus}){
  const options={ 'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer' };
  const base='/api/task-folder-shares';
  const validId=value=>/^[a-f\d]{24}$/i.test(value);
  const validToken=value=>/^[\w-]{43}$/.test(value);
  const fields='name user parentId +taskShareHash +taskShareSecret +taskShareExpiresAt +taskShareRecipient';
  const lifetime=7*24*60*60*1000;
  const pageSize=100;
  const ownerFilter=req=>({_id:req.params.id,user:req.user.userId});
  const path=token=>'#/shared-task-folder/'+token;
  const unavailable=res=>res.status(404).json({message:'This task folder or sharing link is unavailable.'});
  const ownerRoute=handler=>[auth,async(req,res)=>{
    res.set(options);
    if(!validId(req.params.id))return unavailable(res);
    try{await handler(req,res);}
    catch{res.status(503).json({message:'Could not manage task folder sharing.'});}
  }];

  async function isLocked(folder){
    const owner=await User.findById(folder.user).select('lockedSections deactivatedAt').lean();
    if(!owner||owner.deactivatedAt)return true;
    const locks=new Set(owner.lockedSections);
    if(locks.has('tasks'))return true;
    const seen=new Set();
    for(let item=folder;item;){
      const id=String(item._id);
      if(seen.has(id)||locks.has('tasks:'+id))return true;
      seen.add(id);
      if(!item.parentId)return false;
      item=await Folder.findOne({_id:item.parentId,user:folder.user}).select('parentId').lean();
      if(!item)return true;
    }
    return false;
  }

  const currentPath=folder=>{
    const token=folder.taskShareSecret&&unseal(folder.taskShareSecret);
    return token&&hash(token)===folder.taskShareHash?path(token):null;
  };
  const shareInfo=folder=>{
    const active=Boolean(folder.taskShareHash&&folder.taskShareExpiresAt>new Date());
    return {active,path:active?currentPath(folder):null,expiresAt:active?folder.taskShareExpiresAt:null,restricted:active&&Boolean(folder.taskShareRecipient)};
  };

  app.get(base+'/:id',...ownerRoute(async(req,res)=>{
    const folder=await Folder.findOne(ownerFilter(req)).select(fields).lean();
    if(!folder||await isLocked(folder))return unavailable(res);
    res.json(shareInfo(folder));
  }));
  app.post(base+'/:id',...ownerRoute(async(req,res)=>{
    const filter=ownerFilter(req);
    const folder=await Folder.findOne(filter).select(fields).lean();
    if(!folder||await isLocked(folder))return unavailable(res);
    const current=shareInfo(folder);
    if(current.active)return res.json(current);
    const username=req.body?.recipientUsername ?? '';
    if(typeof username!=='string'||username.length>320)return res.status(400).json({message:'Enter a valid recipient username.'});
    const recipient=username.trim()&&await User.findOne({username:username.trim(),deactivatedAt:null}).select('_id').lean();
    if(username.trim()&&!recipient)return res.status(404).json({message:'Could not find the recipient. Check the exact username.'});
    const token=randomBytes(32).toString('base64url');
    const now=new Date(),expiresAt=new Date(+now+lifetime);
    const result=await Folder.updateOne({...filter,$or:[{taskShareHash:null},{taskShareExpiresAt:null},{taskShareExpiresAt:{$lte:now}}]},
      {$set:{taskShareHash:hash(token),taskShareSecret:seal(token),taskShareExpiresAt:expiresAt,taskShareRecipient:recipient?._id||null}});
    if(result.matchedCount)return res.status(201).json({active:true,path:path(token),expiresAt,restricted:Boolean(recipient)});
    const existing=await Folder.findOne(filter).select(fields).lean();
    if(!existing)return unavailable(res);
    res.json(shareInfo(existing));
  }));
  app.delete(base+'/:id',...ownerRoute(async(req,res)=>{
    const result=await Folder.updateOne(ownerFilter(req),{$unset:{taskShareHash:1,taskShareSecret:1,taskShareExpiresAt:1,taskShareRecipient:1}});
    if(!result.matchedCount)return unavailable(res);
    res.status(204).end();
  }));

  app.get('/api/shared-task-folder/:token',async(req,res)=>{
    res.set(options);
    if(!validToken(req.params.token))return unavailable(res);
    try{
      const after=req.query.after;
      if(after!==undefined&&(typeof after!=='string'||!validId(after)))return res.status(400).json({message:'Invalid task page.'});
      const folder=await Folder.findOne({taskShareHash:hash(req.params.token),taskShareExpiresAt:{$gt:new Date()}}).select('name user parentId +taskShareExpiresAt +taskShareRecipient').lean();
      if(!folder||await isLocked(folder))return unavailable(res);
      if(folder.taskShareRecipient){
        const session=await accountSessions.identify(req,{touch:true,rotateResponse:res});
        const id=String(session?.account._id||'');
        if((id!==String(folder.taskShareRecipient)&&id!==String(folder.user)) || (await policyStatus.check(id))?.current!==true){
          return res.status(403).json({message:'Sign in with the account this link was shared with, then reopen the link.'});
        }
      }
      const tasks=await Todo.find({folder:folder._id,user:folder.user,...(after&&{_id:{$gt:after}})})
        .select('text status completedAt dueDate calendarAllDay calendarDate')
        .sort({_id:1}).limit(pageSize+1).lean();
      const page=tasks.slice(0,pageSize);
      res.json({name:folder.name,tasks:page,expiresAt:folder.taskShareExpiresAt,restricted:Boolean(folder.taskShareRecipient),next:tasks.length>pageSize?String(page.at(-1)._id):null});
    }catch{res.status(503).json({message:'Could not load the shared task folder.'});}
  });
};
