const { validDay } = require('./calendarEntries');
const {Worker}=require('node:worker_threads');
const path=require('node:path');
module.exports=function registerGlobalSearch(app,auth,{mongoose,User,Todo,PDF,Folder,PDFFolder,CalendarEntry,SavedJob,AssistantConversation,StudyItem,resourceLimits}){
  const Index=mongoose.models.DocumentSearchIndex||mongoose.model('DocumentSearchIndex',new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,index:true},document:mongoose.Schema.Types.ObjectId,version:String,text:String,status:String,error:String}).index({user:1,document:1},{unique:true}));
  const states=new Map();
  let jobs=0;
  const extract=file=>new Promise(resolve=>{
    const data=Buffer.isBuffer(file.pdfData)||file.pdfData instanceof Uint8Array?file.pdfData:file.pdfData?.value?.(true)||file.pdfData?.buffer;
    const worker=new Worker(path.join(__dirname,'searchTextWorker.js'),{workerData:{name:file.originalName,data:new Uint8Array(data),annotations:file.annotations||[]},env:{},resourceLimits:{maxOldGenerationSizeMb:192,maxYoungGenerationSizeMb:24,stackSizeMb:4}});
    let finished=false;const finish=value=>{if(finished)return;finished=true;clearTimeout(timer);worker.terminate().then(()=>resolve(value),()=>resolve(value))};
    const timer=setTimeout(()=>finish({status:'failed',text:'',error:'Text extraction timed out; metadata and text annotations remain searchable.'}),30000);
    worker.once('message',finish);worker.once('error',error=>finish({status:'failed',text:'',error:error.message.slice(0,200)}));worker.once('exit',()=>finish({status:'failed',text:'',error:'Text extraction stopped.'}));
  });
  const queue=async(user,{reset=false}={})=>{
    const old=states.get(user);
    if(old?.running||!reset&&old&&Date.now()-old.at<15000||jobs>=2)return false;
    for(const [key,state]of states)if(!state.running&&Date.now()-state.at>3600000)states.delete(key);
    if(states.size>=1000&&!old)return false;
    const state={running:true,total:0,processed:0,failed:0,unsupported:0,empty:0,at:Date.now()};
    states.set(user,state);
    jobs++;
    let accountSlot, workerSlot;
    try {
      accountSlot=await resourceLimits.acquire('search-account:'+user,1);
      if(accountSlot)workerSlot=await resourceLimits.acquire('search-worker',4);
      if(!workerSlot){
        await accountSlot?.();
        states.delete(user);
        jobs--;
        return false;
      }
    } catch {
      await accountSlot?.().catch(()=>{});
      states.delete(user);
      jobs--;
      return false;
    }
    const deadline=Date.now()+120000;
    ;(async()=>{
      const files=await PDF.find({user}).select('_id updatedAt originalName').sort('_id').limit(1000).lean();
      state.total=files.length;
      if(reset) await Index.deleteMany({user});
      else if(files.length<1000)await Index.deleteMany({user,document:{$nin:files.map(file=>file._id)}});
      const cached=await Index.find({user}).select('document version status').limit(1000).lean(),known=new Map(cached.map(item=>[String(item.document),item]));
      for(const metadata of files){
        if(Date.now()>=deadline)break;
        const version=String(metadata.updatedAt),previous=known.get(String(metadata._id));let status=previous?.status;
        if(!previous||previous.version!==version){
          const file=await PDF.findOne({_id:metadata._id,user}).select('originalName pdfData annotations updatedAt').lean();
          if(!file){state.processed++;continue}
          const result=await extract(file);status=result.status;
          const session=await mongoose.startSession();
          try{await session.withTransaction(async()=>{
            const locked=await User.updateOne({_id:user},{$inc:{searchIndexRevision:1}},{session});
            if(locked.matchedCount&&await PDF.exists({_id:metadata._id,user,updatedAt:file.updatedAt}).session(session))await Index.updateOne({user,document:metadata._id},{$set:{version:String(file.updatedAt),...result}},{upsert:true,session});
          })}finally{await session.endSession()}
        }
        if(status==='failed')state.failed++;if(status==='unsupported')state.unsupported++;if(status==='empty')state.empty++;state.processed++;
      }
    })().catch(()=>{state.error='Some file contents could not be indexed. Metadata remains searchable.'}).finally(()=>{
      state.running=false;state.at=Date.now();jobs--;
      void Promise.allSettled([accountSlot(),workerSlot()]);
    });
    return true;
  };
  const escape=value=>Array.from(value,char=>'.*+?^${}()|[]'.includes(char)||char.charCodeAt(0)===92?String.fromCharCode(92)+char:char).join('');
  app.post('/api/search/reindex',auth,async(req,res)=>{
    const user=String(req.user.userId);
    if(!await queue(user,{reset:true}))return res.set('Retry-After','15').status(429).json({message:'File indexing is busy. Try again shortly.'});
    res.json({ok:true});
  });
  app.get('/api/search/tasks/:id',auth,async(req,res)=>{
    try{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid task.'});const task=await Todo.findOne({_id:req.params.id,user:req.user.userId});if(!task)return res.status(404).json({message:'This task was removed. Search again for the latest results.'});res.json(task)}catch{res.status(503).json({message:'Could not open this task.'})}
  });
  app.get('/api/search',auth,async(req,res)=>{
    try{
      const q=typeof req.query.q==='string'?req.query.q.trim():'';
      const group = req.query.group;
      if ((!q && !['tasks','documents','events','jobs'].includes(group)) || q.length === 1 || q.length > 160) {
        return res.status(400).json({ message: 'Enter 2–160 characters or choose a search scope.' });
      }
      if(q.split(/\s+/).length>12)return res.status(400).json({message:'Use up to 12 search terms for a focused search.'});
      const user=req.user.userId,terms=(q ? q.split(/\s+/) : []).map(term=>new RegExp(escape(term),'i')),owner={user},offset=Math.max(0,Math.min(100000,parseInt(req.query.offset,10)||0)),limit=15;
      const everyTerm = build => terms.length ? { $and: terms.map(build) } : {};
      const match = fields => everyTerm(term => ({ $or: fields.map(field => ({ [field]: term })) }));
      const now = new Date();
      const today = validDay(req.query.today) ? req.query.today : now.toISOString().slice(0, 10);
      const overdue = req.query.overdue === 'true' && group === 'tasks' ? {
        status: { $ne: 'completed' }, canvasType: { $ne: 'calendar_event' },
        $or: [
          { calendarAllDay: true, calendarDate: { $type: 'string', $lt: today } },
          { calendarAllDay: { $ne: true }, dueDate: { $type: 'date', $lt: now } },
          { calendarAllDay: true, calendarDate: null, dueDate: { $type: 'date', $lt: now } },
        ],
      } : {};
      const userInfo=await User.findById(user).select('calendarCategories').lean();
      const [taskFolders,documentFolders]=await Promise.all([Folder.find(owner).select('name parentId').lean(),PDFFolder.find(owner).select('name parentId').lean()]);
      const paths=folders=>{
        const known=new Map(folders.map(folder=>[String(folder._id),folder]));
        return folders.map(folder=>{const names=[],seen=new Set();let next=folder;while(next&&!seen.has(String(next._id))){seen.add(String(next._id));names.unshift(next.name);next=known.get(String(next.parentId))}return {id:folder._id,path:names.join(' / ')}});
      };
      const taskPaths=paths(taskFolders),documentPaths=paths(documentFolders);
      const searchDocuments = !group || group === 'documents';
      const versions=new Map((searchDocuments && terms.length ? await PDF.find(owner).select('_id updatedAt').lean() : []).map(file=>[String(file._id),String(file.updatedAt)]));
      const indexed=searchDocuments ? await Promise.all(terms.map(term=>Index.find({...owner,text:term}).select('document version').lean())) : [];
      const docMatch=searchDocuments ? everyTerm((term,index)=>({$or:[...['name','originalName','tags','annotations.text'].map(field=>({[field]:term})),{pdfFolder:{$in:documentPaths.filter(folder=>term.test(folder.path)).map(folder=>folder.id)}},{_id:{$in:indexed[index].filter(item=>versions.get(String(item.document))===item.version).map(item=>item.document)}}]})) : {};
      const groups={
        study:[StudyItem,{...owner,...match(['title','topic','answer','answers','notes'])},'title topic notes'],
        tasks:[Todo,{...owner,...overdue,...everyTerm(term=>({$or:[...['text','description','status','calendarLocation','calendarContext','links.url','links.title'].map(field=>({[field]:term})),{folder:{$in:taskPaths.filter(folder=>term.test(folder.path)).map(folder=>folder.id)}}]}))},'text description status dueDate canvasType folder'],
        documents:[PDF,{...owner,...(req.query.trash==='true'?{}:{deletedAt:null}),...docMatch},'name originalName tags pdfFolder deletedAt'],
        events:[CalendarEntry,{...owner,...everyTerm(term=>({$or:[...['title','notes','location','kind','startDate','endDate','sports.sport','sports.league','sports.team','sports.opponent'].map(field=>({[field]:term})),{categoryId:{$in:(userInfo?.calendarCategories||[]).filter(category=>term.test(category.name)).map(category=>category.id)}}]}))},'title notes location startAt startDate kind'],
        jobs:[SavedJob,{...owner,...match(['title','company','location','url','description','requirements','responsibilities','benefits','employmentType','salary','datePosted','validThrough','source'])},'title company location'],
        chats:[AssistantConversation,{...owner,...match(['title','messages.content','messages.attachments.name'])},'title archived'],
        taskFolders:[Folder,{...owner,...everyTerm(term=>({$or:[{description:term},{_id:{$in:taskPaths.filter(folder=>term.test(folder.path)).map(folder=>folder.id)}}]}))},'name parentId description'],
        documentFolders:[PDFFolder,{...owner,...everyTerm(term=>({$or:[{description:term},{_id:{$in:documentPaths.filter(folder=>term.test(folder.path)).map(folder=>folder.id)}}]}))},'name parentId description'],
      };
      const selected=req.query.group?Object.entries(groups).filter(([key])=>key===req.query.group):Object.entries(groups);
      const results=await Promise.all(selected.map(async([type,[Model,filter,fields]])=>{
        const [records,total]=await Promise.all([Model.find(filter).select(fields).sort({_id:-1}).skip(offset).limit(limit).lean(),Model.countDocuments(filter)]);
        return {type,total,offset,hasMore:offset+records.length<total,items:records.map(record=>({id:String(record._id),type,title:record.text||record.title||record.name||record.originalName||'Untitled',detail:(record.description||record.notes||[record.company,record.location,record.originalName,record.status].filter(Boolean).join(' · ')||'').replace(/<[^>]*>/g,'').slice(0,200),trashed:!!record.deletedAt,archived:!!record.archived,folder:record.pdfFolder?String(record.pdfFolder):null}))};
      }));
      const categories=(group ? [] : userInfo?.calendarCategories||[]).filter(item=>terms.every(term=>term.test(item.name))).map(item=>({id:item.id,type:'categories',title:item.name,detail:'Calendar category'}));
      if (searchDocuments && terms.length) void queue(String(user));
      res.set('Cache-Control','no-store').json({groups:results,categories,indexing:searchDocuments && states.get(String(user))||{running:false}});
    }catch{res.status(503).json({message:'Could not search the workspace. Retry after checking the backend connection.'})}
  });
};
