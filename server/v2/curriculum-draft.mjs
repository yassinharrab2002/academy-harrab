import {randomUUID} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
const reject=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const nodeId=/^node-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const lessonId=/^[A-Za-z0-9_-]{1,90}$/;
const parents={course:null,track:'course',unit:'track',lesson:'unit'};
const lengths={titleAr:100,titleEn:100,summaryAr:500,summaryEn:500,bodyAr:12000,bodyEn:12000,exampleCode:8000,exerciseAr:3000,exerciseEn:3000};
const detailKeys=Object.keys(lengths);
const exact=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&[Object.prototype,null].includes(Object.getPrototypeOf(obj))&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
export function currentLessonInventory(parts,edits=[]){
 if(!Array.isArray(parts)||parts.length>500||!Array.isArray(edits)||edits.length>5000)reject('INVALID_CURRICULUM',409);
 const known=new Map();
 for(let i=0;i<parts.length;i++){
  if(!Array.isArray(parts[i]))reject('INVALID_UNIT',409);
  for(const l of parts[i]){
   if(!l||typeof l.id!=='string'||!lessonId.test(l.id)||known.has(l.id))reject('INVALID_LEGACY_LESSON',409);
   known.set(l.id,{id:l.id,unit:i,title:String(l.title??l.id).slice(0,160),hidden:false,source:'curriculum'});
  }
 }
 for(const edit of edits){
  if(!edit||typeof edit.id!=='string'||!lessonId.test(edit.id)||!Number.isInteger(edit.unit)||edit.unit<0||edit.unit>=parts.length)reject('INVALID_LESSON_EDIT',409);
  const orig=known.get(edit.id);
  if(orig&&orig.unit!==edit.unit)reject('INVALID_LESSON_UNIT',409);
  known.set(edit.id,{id:edit.id,unit:edit.unit,title:String(edit.title??orig?.title??edit.id).slice(0,160),hidden:edit.hidden===true,source:orig?'curriculum':'legacy_custom'});
 }
 if(known.size>6000)reject('CURRICULUM_INVENTORY_LIMIT',409);
 return [...known.values()].sort((a,b)=>a.unit-b.unit||a.id.localeCompare(b.id,undefined,{numeric:true}));
}
export function normalizeCurriculumRequest(input,knownLessons){
 const action=input?.action;if(!['create','update','archive','restore'].includes(action))reject('INVALID_CONTENT_ACTION');
 const editing=action==='create'||action==='update';
 const keys=['action','reason',...(action==='create'?[]:['id','revision']),...(editing?['kind','parentId','sourceLessonId','position',...detailKeys]:[])];
 if(!exact(input,keys)||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240)reject('INVALID_CONTENT_REQUEST');
 const result={action,reason:input.reason.trim()};
 if(action!=='create'){
  if(typeof input.id!=='string'||!nodeId.test(input.id)||!Number.isSafeInteger(input.revision)||input.revision<1||input.revision>=Number.MAX_SAFE_INTEGER)reject('INVALID_NODE_REVISION');
  result.id=input.id;result.revision=input.revision;
 }
 if(editing){
  if(!Object.hasOwn(parents,input.kind)||!Number.isInteger(input.position)||input.position<0||input.position>1000000)reject('INVALID_NODE_KIND');
  if(input.kind==='course'?input.parentId!==null:typeof input.parentId!=='string'||!nodeId.test(input.parentId))reject('INVALID_PARENT');
  if(input.sourceLessonId!==null&&(input.kind!=='lesson'||typeof input.sourceLessonId!=='string'||!lessonId.test(input.sourceLessonId)||!knownLessons.has(input.sourceLessonId)))reject('UNKNOWN_SOURCE_LESSON');
  for(const k of detailKeys)if(typeof input[k]!=='string'||input[k].length>lengths[k])reject('INVALID_CONTENT_FIELDS');
  if(!input.titleAr.trim()&&!input.titleEn.trim())reject('TITLE_REQUIRED');
  if(input.kind!=='lesson'&&['bodyAr','bodyEn','exampleCode','exerciseAr','exerciseEn'].some(k=>input[k]!=='') )reject('LESSON_FIELDS_ONLY');
  Object.assign(result,{kind:input.kind,parentId:input.parentId,sourceLessonId:input.sourceLessonId,position:input.position});
  for(const k of detailKeys)result[k]=k.startsWith('title')?input[k].trim():input[k];
 }
 return result;
}
const snapshot=(row)=>({id:row.id,kind:row.kind,parentId:row.parent_id,sourceLessonId:row.source_lesson_id,position:row.position,titleAr:row.title_ar,titleEn:row.title_en,summaryAr:row.summary_ar,summaryEn:row.summary_en,bodyAr:row.body_ar,bodyEn:row.body_en,exampleCode:row.example_code,exerciseAr:row.exercise_ar,exerciseEn:row.exercise_en,archived:row.archived,revision:Number(row.revision)});
async function parentCheck(tx,kind,parentId){
 if(kind==='course'){if(parentId!==null)reject('INVALID_PARENT');return}
 const row=await tx.prepare('SELECT kind,archived FROM v2_curriculum_nodes WHERE id=? FOR SHARE').bind(parentId).first();
 if(!row||row.kind!==parents[kind]||row.archived!==false)reject('PARENT_UNAVAILABLE',409);
}
export async function saveCurriculumDraft(db,actorUid,input,knownLessons){
 if(typeof actorUid!=='string'||!actorUid)reject('OWNER_REQUIRED',403);
 if(!(knownLessons instanceof Set))reject('INVALID_CURRICULUM',409);
 const d=normalizeCurriculumRequest(input,knownLessons);
 if(typeof db.withTransaction!=='function')reject('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!cfg||typeof cfg.enabled!=='boolean'||cfg.enabled===true&&!await tx.prepare('SELECT release_id FROM v2_active_runtime WHERE singleton').first())reject('DRAFT_WRITES_DISABLED',409);
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  let ownerId;try{ownerId=JSON.parse(owner?.data||'{}')?.uid}catch{reject('INVALID_OWNER_STATE',409)}
  if(ownerId!==actorUid)reject('OWNER_REQUIRED',403);
  const actor=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actorUid).first();
  if(!actor||actor.blocked!==0)reject('OWNER_REQUIRED',403);
  const id=d.action==='create'?'node-'+randomUUID():d.id;
  const existing=d.action==='create'?null:await tx.prepare('SELECT * FROM v2_curriculum_nodes WHERE id=? FOR UPDATE').bind(id).first();
  if(d.action!=='create'&&!existing)reject('UNKNOWN_NODE',404);
  const prior=existing?Number(existing.revision):0,next=prior+1;
  if(existing&&(!Number.isSafeInteger(prior)||prior!==d.revision))reject('STALE_REVISION',409);
  let result,version;
  if(d.action==='create'||d.action==='update'){
   if(existing&&(existing.archived||existing.kind!==d.kind))reject('NODE_NOT_EDITABLE',409);
   await parentCheck(tx,d.kind,d.parentId);
   const fields=[d.kind,d.parentId,d.position,d.sourceLessonId,...detailKeys.map(k=>d[k]),next,actorUid];
   if(existing){
    result=await tx.prepare('UPDATE v2_curriculum_nodes SET kind=?,parent_id=?,position=?,source_lesson_id=?,title_ar=?,title_en=?,summary_ar=?,summary_en=?,body_ar=?,body_en=?,example_code=?,exercise_ar=?,exercise_en=?,revision=?,actor=?,updated_at=clock_timestamp() WHERE id=? AND revision=? AND archived=false RETURNING *').bind(...fields,id,prior).first();
   }else{
    result=await tx.prepare('INSERT INTO v2_curriculum_nodes(kind,parent_id,position,source_lesson_id,title_ar,title_en,summary_ar,summary_en,body_ar,body_en,example_code,exercise_ar,exercise_en,revision,actor,id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING *').bind(...fields,id).first();
   }
  }else{
   const archived=d.action==='archive';
   if(existing.archived===archived)reject('NO_STATE_CHANGE',409);
   if(archived){
    const child=await tx.prepare('SELECT id FROM v2_curriculum_nodes WHERE parent_id=? AND archived=false LIMIT 1').bind(id).first();
    if(child)reject('ACTIVE_CHILDREN',409);
   }else{
    await parentCheck(tx,existing.kind,existing.parent_id);
    if(existing.source_lesson_id!==null&&!knownLessons.has(existing.source_lesson_id))reject('UNKNOWN_SOURCE_LESSON',409);
   }
   result=await tx.prepare('UPDATE v2_curriculum_nodes SET archived=?,revision=?,actor=?,updated_at=clock_timestamp() WHERE id=? AND revision=? RETURNING *').bind(archived,next,actorUid,id,prior).first();
  }
  if(Number(result?.revision)!==next)reject('STALE_OR_DUPLICATE_NODE',409);
  version=snapshot(result);
  await tx.prepare('INSERT INTO v2_curriculum_versions(node_id,revision,snapshot,actor) VALUES(?,?,?::jsonb,?)').bind(id,next,JSON.stringify(version),actorUid).run();
  await tx.prepare('INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,?,?,?,?,?)').bind(actorUid,'curriculum_'+d.action,id,prior,next,d.reason).run();
  return {id,kind:result.kind,revision:next,archived:result.archived,published:false,activated:false};
 });
}

// Complete sibling-set reorder: a single revision-checked draft transaction.
// Existing release snapshots and source content are never modified.
export function normalizeSiblingOrder(input){
 if(!exact(input,['parentId','items','reason'])||input.parentId!==null&&(typeof input.parentId!=='string'||!nodeId.test(input.parentId))||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240||!Array.isArray(input.items)||input.items.length<2||input.items.length>100)reject('INVALID_SIBLING_ORDER');
 const ids=new Set();
 for(const item of input.items){if(!exact(item,['id','revision'])||typeof item.id!=='string'||!nodeId.test(item.id)||ids.has(item.id)||!Number.isSafeInteger(item.revision)||item.revision<1||item.revision>=Number.MAX_SAFE_INTEGER)reject('INVALID_SIBLING_ORDER');ids.add(item.id)}
 return {parentId:input.parentId,items:input.items,reason:input.reason.trim()};
}
export async function reorderCurriculumDraft(db,actorUid,input){
 if(typeof actorUid!=='string'||!actorUid)reject('OWNER_REQUIRED',403);
 const d=normalizeSiblingOrder(input);
 if(typeof db.withTransaction!=='function')reject('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!cfg||typeof cfg.enabled!=='boolean'||cfg.enabled===true&&!await tx.prepare('SELECT release_id FROM v2_active_runtime WHERE singleton').first())reject('DRAFT_WRITES_DISABLED',409);
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  if(JSON.parse(owner?.data||'{}').uid!==actorUid)reject('OWNER_REQUIRED',403);
  const actor=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actorUid).first();
  if(!actor||actor.blocked!==0)reject('OWNER_REQUIRED',403);
  if(d.parentId!==null){const parent=await tx.prepare('SELECT kind,archived FROM v2_curriculum_nodes WHERE id=? FOR SHARE').bind(d.parentId).first();if(!parent||parent.archived!==false||parent.kind==='lesson')reject('PARENT_UNAVAILABLE',409)}
  const {results}=await tx.prepare('SELECT * FROM v2_curriculum_nodes WHERE parent_id IS NOT DISTINCT FROM ?::text AND archived=false ORDER BY position,id LIMIT 101 FOR UPDATE').bind(d.parentId).all();
  if(results.length!==d.items.length||results.length>100)reject('SIBLING_SET_CHANGED',409);
  const byId=new Map(results.map(r=>[r.id,r]));
  for(const item of d.items){const r=byId.get(item.id);if(!r||Number(r.revision)!==item.revision)reject('STALE_REVISION',409)}
  let changed=0;
  for(const [i,item] of d.items.entries()){
   const old=byId.get(item.id);if(old.position===i*10)continue;
   const next=item.revision+1,r=await tx.prepare('UPDATE v2_curriculum_nodes SET position=?,revision=?,actor=?,updated_at=clock_timestamp() WHERE id=? AND revision=? AND archived=false RETURNING *').bind(i*10,next,actorUid,item.id,item.revision).first();
   if(Number(r?.revision)!==next)reject('STALE_REVISION',409);
   await tx.prepare('INSERT INTO v2_curriculum_versions(node_id,revision,snapshot,actor) VALUES(?,?,?::jsonb,?)').bind(item.id,next,JSON.stringify(snapshot(r)),actorUid).run();
   await tx.prepare('INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,?,?,?,?,?)').bind(actorUid,'curriculum_update',item.id,item.revision,next,d.reason).run();changed++;
  }
  return {changed,published:false,activated:false};
 });
}
