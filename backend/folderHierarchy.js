const { checkNames, sameFolder, nameKey } = require('./uniqueNames');
const { deleteDocumentRecords } = require('./documentActions');

module.exports=function registerFolderHierarchy(app,auth,{mongoose,User,Folder,PDFFolder,Todo,PDF,workspaceFence}){
  for(const [base,Model,Items,field]of [['/api/folders',Folder,Todo,'folder'],['/api/pdf-folders',PDFFolder,PDF,'pdfFolder']]){
    const write=mode=>async(req,res)=>{
      const session=await mongoose.startSession();
      try{
        let result;
        await session.withTransaction(async()=>{
          const owner=req.user.userId;
          const locked=await User.updateOne({_id:owner},{$inc:{folderHierarchyRevision:1}},{session});
          if(!locked.matchedCount)throw new Error('Account not found.');
          const folders=await Model.find({user:owner}).session(session).lean(),known=new Map(folders.map(folder=>[String(folder._id),folder]));
          const current=mode==='create'?null:known.get(req.params.id);
          if(mode!=='create'&&!current)throw new Error('Folder not found.');
          const data={};
          if(mode!=='delete'){
            if(mode==='create'||req.body.name!==undefined){if(typeof req.body.name!=='string'||!req.body.name.trim()||req.body.name.trim().length>120)throw new Error('Enter a folder name between 1 and 120 characters.');data.name=req.body.name.trim()}
            if(req.body.color!==undefined){if(typeof req.body.color!=='string'||!/^#[a-f\d]{6}$/i.test(req.body.color))throw new Error('Choose a valid folder color.');data.color=req.body.color}
            if(req.body.description!==undefined){if(typeof req.body.description!=='string'||req.body.description.length>2000)throw new Error('Folder description must be up to 2,000 characters.');data.description=req.body.description.trim()}
            const parent=req.body.parentId===undefined?(current?.parentId?String(current.parentId):null):req.body.parentId;
            if(parent!==null&&(typeof parent!=='string'||!known.has(parent)))throw new Error('Choose a parent folder from your account.');
            data.parentId=parent;
            const id=current?String(current._id):String(new mongoose.Types.ObjectId());
            if (!current || nameKey(data.name ?? current.name) !== nameKey(current.name) || !sameFolder(parent, current.parentId)) {
              checkNames(folders.filter(folder => String(folder._id) !== id), [{ name: data.name ?? current.name, parentId: parent }], 'parentId', 'folder');
            }
            known.set(id,{...current,...data,_id:id});
            for(const folder of known.values()){
              const seen=new Set();let next=String(folder._id),depth=0;
              while(next){if(seen.has(next))throw new Error('A folder cannot be inside itself or one of its subfolders.');seen.add(next);if(++depth>12)throw new Error('Folders can be nested up to 12 levels.');const entry=known.get(next);next=entry?.parentId?String(entry.parentId):null}
            }
            if(mode==='create'){const [folder]=await Model.create([{_id:id,...data,user:owner}],{session});result=folder}
            else result=await Model.findOneAndUpdate({_id:current._id,user:owner},{$set:data},{new:true,runValidators:true,session});
          }else{
            const parentId=current.parentId&&known.has(String(current.parentId))?String(current.parentId):null;
            checkNames(folders.filter(folder => !sameFolder(folder._id, current._id) && !sameFolder(folder.parentId, current._id)),
              folders.filter(folder => sameFolder(folder.parentId, current._id)).map(folder => ({ ...folder, parentId })), 'parentId', 'folder');
            if (Items === PDF) {
              const files = await PDF.find({ user: owner, deletedAt: null, pdfFolder: { $in: [current._id, parentId ? known.get(parentId)._id : null] } })
                .select('name pdfFolder').session(session).lean();
              checkNames(files.filter(file => !sameFolder(file.pdfFolder, current._id)),
                files.filter(file => sameFolder(file.pdfFolder, current._id)).map(file => ({ ...file, pdfFolder: parentId })), 'pdfFolder', 'document');
            }
            await Model.updateMany({user:owner,parentId:current._id},{$set:{parentId}},{session});
            await Items.updateMany({user:owner,[field]:current._id},{$set:{[field]:parentId,...(Items===Todo&&{stageId:null})}},{session});
            await Model.deleteOne({_id:current._id,user:owner},{session});
            result={parentId,message:'Folder removed. Its contents and subfolders were kept and moved up one level.'};
          }
        });
        res.status(mode==='create'?201:200).json(result);
      }catch(error){res.status(400).json({message:error.message||'Could not update folder hierarchy.'})}finally{await session.endSession()}
    };
    app.delete(`${base}/:id/with-contents`, auth, async (req, res) => {
      const owner = req.user.userId;
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Choose a valid folder.' });
      let release;
      try {
        release = await workspaceFence.acquire(owner, true);
        if (!release) return res.status(409).json({ message: 'The workspace is busy. Try deleting the folder again shortly.' });
        const result = await mongoose.connection.transaction(async session => {
          const folders = await Model.find({ user: owner }).select('_id parentId').session(session).lean();
          const root = folders.find(folder => String(folder._id) === req.params.id);
          if (!root) return null;

          const children = new Map();
          for (const folder of folders) {
            const parent = String(folder.parentId);
            const siblings = children.get(parent) || [];
            siblings.push(folder._id);
            children.set(parent, siblings);
          }
          const folderIds = [root._id];
          const visited = new Set([String(root._id)]);
          for (const id of folderIds) {
            for (const child of children.get(String(id)) || []) {
              if (visited.has(String(child))) continue;
              visited.add(String(child));
              folderIds.push(child);
            }
          }

          const itemFilter = { user: owner, [field]: { $in: folderIds } };
          let itemIds;
          if (Items === PDF) {
            itemIds = await deleteDocumentRecords(PDF, mongoose.models, itemFilter, session);
          } else {
            itemIds = (await Todo.find(itemFilter).select('_id').session(session).lean()).map(task => task._id);
            if (itemIds.length) {
              await Todo.deleteMany({ user: owner, _id: { $in: itemIds } }, { session });
              await Todo.updateMany({ user: owner, dependsOn: { $in: itemIds } }, { $pull: { dependsOn: { $in: itemIds } } }, { session });
            }
          }
          await Model.deleteMany({ user: owner, _id: { $in: folderIds } }, { session });
          return { folderIds, itemIds, parentId: visited.has(String(root.parentId)) ? null : root.parentId || null };
        });
        if (!result) return res.status(404).json({ message: 'Folder not found.' });
        res.json(result);
      } catch {
        res.status(503).json({ message: 'Could not delete the folder and its contents. Try again shortly.' });
      } finally {
        if (release) await release().catch(() => console.error('Could not release the folder deletion fence.'));
      }
    });
    app.post(base,auth,write('create'));app.put(`${base}/:id`,auth,write('update'));app.delete(`${base}/:id`,auth,write('delete'));
  }
};
