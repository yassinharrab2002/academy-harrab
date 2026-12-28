import {createHash} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
import {currentLessonInventory} from './curriculum-draft.mjs';
import {snapshotDigest} from './release-candidate.mjs';
const deny=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const boundedTitle=x=>typeof x==='string'?x.trim().slice(0,100):'';
const derive=(kind,key)=>{
 const h=createHash('sha256').update('academy-v2-legacy-import-v1:'+kind+':'+key).digest('hex').slice(0,32);
 return 'node-'+h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
};
function directory(source,edits,kind){
 if(!Array.isArray(source)||source.length>500)deny('INVALID_LEGACY_DIRECTORY');
 const out=source.map((v,i)=>{
  if(!Array.isArray(v)||!boundedTitle(v[0]))deny('INVALID_LEGACY_DIRECTORY');
  return {index:i,title:boundedTitle(v[0])};
 });
 for(const r of edits.filter(r=>r.kind===kind)){
  if(!/^(0|[1-9][0-9]*)$/.test(r.id)||!out[Number(r.id)])deny('INVALID_LEGACY_DIRECTORY_EDIT');
  let v;try{v=JSON.parse(r.data)}catch{deny('INVALID_LEGACY_DIRECTORY_EDIT')}
  if(!Array.isArray(v.fields)||!boundedTitle(v.fields[0]))deny('INVALID_LEGACY_DIRECTORY_EDIT');
  out[Number(r.id)].title=boundedTitle(v.fields[0]);
 }
 return out;
}
export function describeImport(course,records){
 if(!course||!Array.isArray(course.parts)||!Array.isArray(records)||records.length>6500)deny('INVALID_IMPORT_SOURCE');
 const units=directory(course.units,records,'unit'),tracks=directory(course.tracks,records,'track');
 if(units.length!==course.parts.length||!units.length)deny('INVALID_LEGACY_DIRECTORY');
 const edits=records.filter(r=>r.kind==='lesson').map(r=>{
  let x;try{x=JSON.parse(r.data)}catch{deny('INVALID_LEGACY_LESSON')}
  return {id:r.id,title:x.title,unit:x.unit,hidden:x.hidden};
 });
 const inventory=currentLessonInventory(course.parts,edits);
 const ordered=units.map(u=>{
  const rank=new Map(course.parts[u.index].map((l,i)=>[l.id,i]));
  const lessons=inventory.filter(l=>l.unit===u.index&&!l.hidden).sort((a,b)=>(rank.get(a.id)??1e6)-(rank.get(b.id)??1e6)||a.id.localeCompare(b.id,undefined,{numeric:true}));
  return {...u,lessons};
 }).filter(u=>u.lessons.length);
 if(!ordered.length)deny('NO_VISIBLE_LESSONS');
 const digest=snapshotDigest({source:{units:course.units,tracks:course.tracks,parts:course.parts},records:[...records].sort((a,b)=>a.kind.localeCompare(b.kind)||a.id.localeCompare(b.id))});
 return {digest,units:ordered,tracks,visible:inventory.filter(x=>!x.hidden).length,hidden:inventory.filter(x=>x.hidden).length};
}
export function buildImport(source,assignments){
 if(!Array.isArray(assignments)||assignments.length!==source.units.length||assignments.some(v=>!Number.isSafeInteger(v)||v< -1||v>=source.tracks.length))deny('INVALID_UNIT_ASSIGNMENTS',400);
 const groups=new Map();
 for(let i=0;i<source.units.length;i++){const k=assignments[i];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(source.units[i])}
 const nodes=[];
 const add=(kind,key,parent,position,titleAr,titleEn='',lesson=null)=>{
  const id=derive(kind,key);nodes.push({id,kind,parentId:parent,position,sourceLessonId:lesson,titleAr,titleEn,summaryAr:'',summaryEn:'',bodyAr:'',bodyEn:'',exampleCode:'',exerciseAr:'',exerciseEn:'',archived:false,revision:1,legacyKey:key});return id;
 };
 const root=add('course','python',null,0,'منهج بايثون الحالي','Existing Python curriculum');
 let trackPosition=0;
 for(const [k,units] of [...groups.entries()].sort(([a],[b])=>a-b)){
  const track=add('track',k===-1?'original-order':String(k),root,trackPosition++,k===-1?'مسار بايثون بالترتيب الأصلي':source.tracks[k].title,k===-1?'Python in original order':'');
  for(let i=0;i<units.length;i++){
   const unit=units[i],unitId=add('unit',String(unit.index),track,i,unit.title);
   for(let j=0;j<unit.lessons.length;j++){const lesson=unit.lessons[j];add('lesson',lesson.id,unitId,j,boundedTitle(lesson.title)||lesson.id,'',lesson.id)}
  }
 }
 if(nodes.length>2000||new Set(nodes.map(n=>n.id)).size!==nodes.length)deny('IMPORT_NODE_LIMIT');
 return {nodes,digest:snapshotDigest({sourceDigest:source.digest,assignments}),counts:{courses:1,tracks:groups.size,units:source.units.length,lessons:source.visible}};
}
export async function curriculumImport(db,actor,course,input=null){
 if(typeof actor!=='string'||!actor||actor.length>256)deny('OWNER_REQUIRED',403);
 if(input!==null&&(!input||Object.keys(input).length!==3||typeof input.sourceDigest!=='string'||!/^[a-f0-9]{64}$/.test(input.sourceDigest)||!Array.isArray(input.assignments)||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240))deny('INVALID_IMPORT_REQUEST',400);
 if(typeof db.withTransaction!=='function')deny('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!cfg||cfg.enabled!==false)deny('DRAFT_WRITES_DISABLED');
  const own=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  let uid;try{uid=JSON.parse(own?.data).uid}catch{deny('OWNER_REQUIRED',403)}
  const u=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actor).first();
  if(uid!==actor||!u||u.blocked!==0)deny('OWNER_REQUIRED',403);
  const {results}=await tx.prepare("SELECT kind,id,data FROM records WHERE kind IN ('unit','track','lesson') ORDER BY kind,id LIMIT 6501").all();
  const source=describeImport(course,results);
  const previous=await tx.prepare('SELECT digest,source_digest,counts FROM v2_curriculum_import WHERE singleton').first();
  const count=await tx.prepare('SELECT count(*)::int n FROM v2_curriculum_nodes').first();
  if(input===null)return {sourceDigest:source.digest,visible:source.visible,hidden:source.hidden,units:source.units.map(v=>({index:v.index,title:v.title,lessons:v.lessons.length})),tracks:source.tracks,previous:previous?{digest:previous.digest,counts:previous.counts}:null,empty:count?.n===0,published:false,activated:false};
  if(source.digest!==input.sourceDigest)deny('IMPORT_SOURCE_CHANGED');
  const plan=buildImport(source,input.assignments);
  if(previous){if(previous.digest===plan.digest)return {digest:plan.digest,counts:previous.counts,reused:true,published:false,activated:false};deny('IMPORT_ALREADY_PREPARED')}
  if(count?.n!==0)deny('CURRICULUM_NOT_EMPTY');
  await tx.prepare('INSERT INTO v2_curriculum_import(singleton,digest,source_digest,counts,actor) VALUES(true,?,?,?::jsonb,?)').bind(plan.digest,source.digest,JSON.stringify(plan.counts),actor).run();
  for(const n of plan.nodes){
   const result=await tx.prepare('INSERT INTO v2_curriculum_nodes(kind,parent_id,position,source_lesson_id,title_ar,title_en,summary_ar,summary_en,body_ar,body_en,example_code,exercise_ar,exercise_en,revision,actor,id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id').bind(n.kind,n.parentId,n.position,n.sourceLessonId,n.titleAr,n.titleEn,n.summaryAr,n.summaryEn,n.bodyAr,n.bodyEn,n.exampleCode,n.exerciseAr,n.exerciseEn,1,actor,n.id).first();
   if(result?.id!==n.id)deny('IMPORT_NODE_FAILED');
   const {legacyKey,...snapshot}=n;
   await tx.prepare('INSERT INTO v2_curriculum_versions(node_id,revision,snapshot,actor) VALUES(?,1,?::jsonb,?)').bind(n.id,JSON.stringify(snapshot),actor).run();
   await tx.prepare('INSERT INTO v2_curriculum_import_links(node_id,source_kind,source_key) VALUES(?,?,?)').bind(n.id,n.kind,legacyKey).run();
  }
  await tx.prepare("INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,'curriculum_import','legacy-curriculum',0,1,?)").bind(actor,input.reason.trim()).run();
  return {digest:plan.digest,counts:plan.counts,reused:false,published:false,activated:false};
 });
}
