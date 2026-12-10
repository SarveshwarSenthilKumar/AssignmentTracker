const { cleanPresentationStops } = require('./boardPresentation');

const maxBsonDocumentBytes = 16 * 1024 * 1024;

module.exports=function registerDetectiveWalls(app,auth,{mongoose}){
  const Wall=mongoose.models.DetectiveWall||mongoose.model('DetectiveWall',new mongoose.Schema({
    user:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},
    name:{type:String,required:true,maxLength:120},
    state:{type:mongoose.Schema.Types.Mixed,default:()=>({nodes:[],strings:[]})},
    revision:{type:Number,default:0}
  },{timestamps:true}));
  const validId=id=>typeof id==='string'&&mongoose.isValidObjectId(id);
  const renderLimit=1000000; // Browser layout safety, shared with detectiveWallLimits.js.
  const color=value=>typeof value==='string'&&/^#[a-f\d]{6}$/i.test(value);
  const number=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
  function clean(state){
    if(!state||!Array.isArray(state.nodes)||!Array.isArray(state.strings)||state.nodes.length>200||state.strings.length>500)throw new Error('Use up to 200 items and 500 strings per wall.');
    const ids=new Set(),key=value=>typeof value==='string'&&/^[a-z\d_-]{1,80}$/i.test(value);
    const nodes=state.nodes.map(node=>{
      if(!node||!key(node.id)||ids.has(node.id)||!['note','photo','pin'].includes(node.type)||!number(node.x,0,renderLimit)||!number(node.y,0,renderLimit)||!number(node.width,1,renderLimit)||!number(node.height,1,renderLimit)||!number(node.rotation,-30,30)||!color(node.color)||typeof node.text!=='string'||node.text.length>3000)throw new Error('An item has invalid content or dimensions.');
      ids.add(node.id);
      const item={id:node.id,type:node.type,x:node.x,y:node.y,width:node.width,height:node.height,rotation:node.rotation,color:node.color,text:node.text};
      if (node.eventDate !== undefined) {
        const day = node.eventDate;
        const date = typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && !day.startsWith('0000') && new Date(day + 'T00:00:00Z');
        if (node.type === 'pin' || !date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) {
          throw new Error('Choose a valid date for an evidence card.');
        }
        item.eventDate = day;
      }
      if (node.eventTime !== undefined) {
        if (!item.eventDate || typeof node.eventTime !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(node.eventTime)) {
          throw new Error('Choose a valid time on a dated evidence card.');
        }
        item.eventTime = node.eventTime;
      }
      if(node.paperStyle!==undefined){if(!['sticky','paper','receipt','index','torn','photo'].includes(node.paperStyle))throw new Error('Invalid paper style.');item.paperStyle=node.paperStyle;}
      if(node.fontSize!==undefined){if(!number(node.fontSize,.1,renderLimit))throw new Error('Invalid text size.');item.fontSize=node.fontSize;}
      if(node.ink!==undefined){
        // Keep these handwriting limits in sync with stickyNoteInk.js.
        const validPoint=point=>Array.isArray(point)&&point.length===2&&point.every(value=>Number.isInteger(value)&&number(value,0,1000));
        if(node.type!=='note'||!Array.isArray(node.ink)||node.ink.length>80||
          !node.ink.every(stroke=>Array.isArray(stroke)&&stroke.length>0&&stroke.length<=1200&&stroke.every(validPoint))){
          throw new Error('A sticky note has invalid handwriting.');
        }
        item.ink=node.ink;
      }
      if(node.type==='photo'){
        if(node.imageHeight!==undefined){if(!number(node.imageHeight,1,renderLimit))throw new Error('Invalid photo height.');item.imageHeight=node.imageHeight;}
        if(typeof node.image!=='string'||node.image.length>2800000||!/^data:image\/(?:png|jpeg|webp);base64,[a-z\d+/]+=*$/i.test(node.image))throw new Error('Photos must be PNG, JPEG or WebP images smaller than 2 MB.');
        item.image=node.image;
      }
      return item;
    });
    const edges=new Set();
    const strings=state.strings.map(edge=>{
      if(!number(edge?.width??6,.1,renderLimit))throw new Error('Choose a positive, renderable string thickness.');
      if(!edge||!key(edge.id)||edges.has(edge.id)||!ids.has(edge.from)||!ids.has(edge.to)||edge.from===edge.to||!color(edge.color)||typeof edge.text!=='string'||edge.text.length>160)throw new Error('A string has invalid endpoints or content.');
      if(edge.slack!==undefined&&!number(edge.slack,-renderLimit,renderLimit))throw new Error('Invalid string curve.');
      if(edge.fontSize!==undefined&&!number(edge.fontSize,.1,renderLimit))throw new Error('Invalid string label size.');
      edges.add(edge.id);return {id:edge.id,from:edge.from,to:edge.to,color:edge.color,text:edge.text,width:edge.width??6,...(edge.slack!==undefined?{slack:edge.slack}:{}),...(edge.fontSize!==undefined?{fontSize:edge.fontSize}:{})};
    });
    const colors={};
    for(const field of ['backgroundColor','surroundColor','frameColor']){
      if(state[field]===undefined)continue;
      if(!color(state[field]))throw new Error('Choose valid wall colors.');
      colors[field]=state[field];
    }
    if(state.frameWidth!==undefined&&![0,64,128,192].includes(state.frameWidth))throw new Error('Choose a valid wall frame width.');
    const dimensions={};
    for(const [field,min] of [['boardWidth',320],['boardHeight',240]]){
      if(state[field]===undefined)continue;
      if(!Number.isInteger(state[field])||!number(state[field],min,renderLimit*2))throw new Error('Choose valid board dimensions.');
      dimensions[field]=state[field];
    }
    return {nodes,strings,
      ...(state.presentationStops !== undefined && { presentationStops: cleanPresentationStops(state.presentationStops) }),
      ...dimensions,
      ...colors,
      ...(state.frameWidth?{frameWidth:state.frameWidth}:{})
    };
  }
  function fitsStorage(user, name, state) {
    const now = new Date();
    return mongoose.mongo.BSON.calculateObjectSize({
      _id: new mongoose.Types.ObjectId(), user: new mongoose.Types.ObjectId(user),
      name: name.trim(), state, revision: Number.MAX_SAFE_INTEGER,
      createdAt: now, updatedAt: now, __v: 0,
    }) <= maxBsonDocumentBytes;
  }
  const wallTooLarge = res => res.status(413).json({
    message: 'This wall is too large for one saved wall. Use smaller photos or split it into multiple walls.',
  });
  app.get('/api/detective-walls',auth,async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    try{res.json(await Wall.find({user:req.user.userId}).select('name revision createdAt updatedAt').sort({updatedAt:-1}).lean())}catch{res.status(503).json({message:'Could not load your walls.'})}
  });
  app.post('/api/detective-walls',auth,async(req,res)=>{
    const name=req.body?.name;
    if(typeof name!=='string'||!name.trim()||name.trim().length>120)return res.status(400).json({message:'Enter a wall name up to 120 characters.'});
    let state
    if(req.body.state!==undefined){try{state=clean(req.body.state)}catch(error){return res.status(400).json({message:error.message})}}
    if(state&&!fitsStorage(req.user.userId,name,state))return wallTooLarge(res);
    try{res.status(201).json(await Wall.create({user:req.user.userId,name:name.trim(),...(state?{state}:{})}))}catch{res.status(503).json({message:'Could not create the wall.'})}
  });
  app.get('/api/detective-walls/:id',auth,async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    if(!validId(req.params.id))return res.sendStatus(404);
    try{const wall=await Wall.findOne({_id:req.params.id,user:req.user.userId}).lean();if(!wall)return res.status(404).json({message:'This wall is unavailable.'});res.json(wall)}catch{res.status(503).json({message:'Could not open the wall.'})}
  });
  app.put('/api/detective-walls/:id',auth,async(req,res)=>{
    if(!validId(req.params.id))return res.sendStatus(404);
    const {name,revision,state}=req.body||{};
    if(typeof name!=='string'||!name.trim()||name.trim().length>120||!Number.isSafeInteger(revision)||revision<0)return res.status(400).json({message:'Invalid wall name or revision.'});
    let cleaned;try{cleaned=clean(state)}catch(error){return res.status(400).json({message:error.message})}
    if(!fitsStorage(req.user.userId,name,cleaned))return wallTooLarge(res);
    try{
      const wall=await Wall.findOneAndUpdate({_id:req.params.id,user:req.user.userId,revision},{$set:{name:name.trim(),state:cleaned},$inc:{revision:1}},{new:true}).select('revision updatedAt').lean();
      if(!wall)return res.status(409).json({message:'This wall changed in another tab or was removed. Your unsaved work is still open; export a backup before reloading.'});
      res.json(wall);
    }catch{res.status(503).json({message:'Could not save the wall. Your work is still open; retry saving.'})}
  });
  app.delete('/api/detective-walls/:id',auth,async(req,res)=>{
    if(!validId(req.params.id))return res.sendStatus(404);
    try{const result=await Wall.deleteOne({_id:req.params.id,user:req.user.userId});if(!result.deletedCount)return res.status(404).json({message:'This wall is unavailable.'});res.json({deleted:true})}catch{res.status(503).json({message:'Could not delete the wall.'})}
  });
  return Wall;
};
