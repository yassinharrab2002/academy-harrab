import {englishTranslation} from './lesson-localization.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
import {currentLessonInventory} from './curriculum-draft.mjs';
import {verifyStudyActor} from './assessment.mjs';
import {runtimeDecision,resolveResource} from './runtime-access.mjs';
import {metadataContext} from './active-learning.mjs';
import {trackAllowed,unitAllowed,activeToolMetadata} from './active-tools.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const safeId=/^[A-Za-z0-9_-]{1,90}$/;
const sha=x=>createHash('sha256').update(x).digest('hex');
const transaction=(db,fn)=>{if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);return db.withTransaction(fn)};
export function noteSnapshot(row){
 if(row&&(typeof row.value!=='string'||row.value.length>2500||!Number.isSafeInteger(Number(row.stamp))))fail('INVALID_NOTE_RECORD');
 return {text:row?.value??'',revision:sha(JSON.stringify(row?{text:row.value,stamp:Number(row.stamp)}:null))};
}
async function visibleNotes(tx,course,access,now,locale){
 if(access){
  return [...access.runtime.engine.nodes.values()].filter(n=>n.kind==='lesson'&&['catalog','notes'].every(k=>runtimeDecision(access.runtime.engine,access.account,access.restrictions,k,'lesson',n.id,now).allowed)).map(n=>({id:n.id,key:n.source_lesson_id??n.id,title:(locale==='en'?n.title_en:n.title_ar)||n.title_ar||n.title_en}));
 }
 const {results:edits}=await tx.prepare("SELECT id,data::jsonb->>'title' title,(data::jsonb->>'unit')::int unit,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='lesson' ORDER BY id LIMIT 5001").all();
 const original=new Map(course.parts.flat().map(l=>[l.id,l])),edited=new Set(edits.map(l=>l.id));
 return currentLessonInventory(course.parts,edits).filter(l=>!l.hidden).map(l=>({id:l.id,key:l.id,title:locale==='en'&&original.has(l.id)&&!edited.has(l.id)?englishTranslation(original.get(l.id),course.translations?.en?.lessons?.[l.id])?.title??l.title:l.title}));
}
export async function ownNotes(db,course,ctx,locale,id=null,input=null){
 if(id!==null&&(typeof id!=='string'||!safeId.test(id)))fail('INVALID_NOTE_ID',400);
 if(input!==null&&(!id||!input||Object.keys(input).length!==2||typeof input.text!=='string'||input.text.length>2500||typeof input.expectedRevision!=='string'||!/^[a-f0-9]{64}$/.test(input.expectedRevision)))fail('INVALID_NOTE_REQUEST',400);
 return transaction(db,async tx=>{
  const access=await verifyStudyActor(tx,ctx);
  const choices=await visibleNotes(tx,course,access,ctx.now,locale);
  if(id===null){
   if(!choices.length&&access)fail('NOTES_SCOPE_DENIED',403);
   const {results}=await tx.prepare("SELECT item FROM activity WHERE uid=? AND kind='note' ORDER BY item LIMIT 6001").bind(ctx.actor).all(),keys=new Set(results.map(r=>r.item));
   return {lessons:choices.map(({id,title,key})=>({id,title,hasNote:keys.has(key)}))};
  }
  const item=choices.find(x=>x.id===id);
  if(!item)fail('NOTE_SCOPE_DENIED',403);
  const row=await tx.prepare("SELECT value,stamp FROM activity WHERE uid=? AND kind='note' AND item=? FOR UPDATE").bind(ctx.actor,item.key).first(),current=noteSnapshot(row);
  if(input===null)return {...current,id};
  if(input.expectedRevision!==current.revision)fail('NOTE_CHANGED');
  if(input.text===current.text)return {...current,id};
  if(!input.text){
   if(row){const r=await tx.prepare("DELETE FROM activity WHERE uid=? AND kind='note' AND item=? AND value=? AND stamp=? RETURNING item").bind(ctx.actor,item.key,row.value,row.stamp).first();if(r?.item!==item.key)fail('NOTE_CHANGED')}
   return {...noteSnapshot(null),id};
  }
  const saved=await tx.prepare("INSERT INTO activity VALUES(?,'note',?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp WHERE activity.value=? AND activity.stamp=? RETURNING value,stamp").bind(ctx.actor,item.key,input.text,ctx.now,row?.value??'',row?.stamp??-1).first();
  if(!saved)fail('NOTE_CHANGED');return {...noteSnapshot(saved),id};
 });
}
export async function saveStudyGoal(db,actor,input,now){
 if(!input||Object.keys(input).length!==1||!Number.isSafeInteger(input.minutes)||input.minutes<1||input.minutes>10080)fail('INVALID_GOAL',400);
 return transaction(db,async tx=>{
  const u=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR UPDATE').bind(actor).first();if(!u||u.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
  await tx.prepare("INSERT INTO activity VALUES(?,'goal','weekly',?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp").bind(actor,String(input.minutes),now).run();
  return {minutes:input.minutes};
 });
}
export async function referenceAccess(db,uid,now){const c=await activeToolMetadata(db,uid,now);return trackAllowed(c,['catalog','lesson_read'],now)}
export async function scopedReferenceMark(db,uid,now,body){
 return transaction(db,async tx=>{
  const c=await metadataContext(tx,uid,now);if(!trackAllowed(c,['catalog','lesson_read'],now))fail('REFERENCE_SCOPE_DENIED',403);
  if(body.value)await tx.prepare('INSERT INTO activity VALUES(?,?,?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp').bind(uid,body.kind,body.item,body.value,now).run();
  else await tx.prepare('DELETE FROM activity WHERE uid=? AND kind=? AND item=?').bind(uid,body.kind,body.item).run();
  return true;
 });
}
export async function studyToolsAccess(db,uid,now){
 const c=await activeToolMetadata(db,uid,now);
 return {notes:trackAllowed(c,['catalog','notes'],now),reference:trackAllowed(c,['catalog','lesson_read'],now)};
}
export function certificateScope(ctx,total,now){
 if(!Number.isSafeInteger(total)||total<1||total>500)return false;
 return Array.from({length:total},(_,i)=>i).every(i=>unitAllowed(ctx,i,['catalog','exams','certificates'],now));
}
function parseCertificate(row){
 if(!row)return null;let v;try{v=JSON.parse(row.data)}catch{fail('INVALID_CERTIFICATE_RECORD')}
 if(!v||typeof v.token!=='string'||!/^[a-f0-9]{48}$/.test(v.token)||!Number.isSafeInteger(v.issued)||!Number.isSafeInteger(v.units))fail('INVALID_CERTIFICATE_RECORD');
 return v;
}
async function passedCount(tx,uid,total){
 const row=await tx.prepare('SELECT count(DISTINCT unit)::int n FROM attempts WHERE uid=? AND score>=threshold AND unit>=0 AND unit<?').bind(uid,total).first();return Number(row?.n??0);
}
export async function certificateState(db,uid,total,now,active){
 return transaction(db,async tx=>{
  const row=await tx.prepare("SELECT data FROM records WHERE kind='certificate' AND id=?").bind(uid).first(),certificate=parseCertificate(row),passed=await passedCount(tx,uid,total);
  let scope=true;if(active){const c=await metadataContext(tx,uid,now);scope=certificateScope(c,total,now)}
  return {certificate,passed,total,eligible:scope&&total>0&&passed===total,scope};
 });
}
export async function issueActiveCertificate(db,uid,total,now){
 return transaction(db,async tx=>{
  const c=await metadataContext(tx,uid,now);
  const previous=await tx.prepare("SELECT data FROM records WHERE kind='certificate' AND id=?").bind(uid).first();
  if(previous)return {certificate:parseCertificate(previous)};
  if(!certificateScope(c,total,now)||await passedCount(tx,uid,total)!==total)fail('CERTIFICATE_NOT_ELIGIBLE',403);
  const certificate={token:randomBytes(24).toString('hex'),issued:now,units:total,course:'Python — Academy Harrab'};
  await tx.prepare("INSERT INTO records VALUES('certificate',?,?) ON CONFLICT(kind,id) DO NOTHING").bind(uid,JSON.stringify(certificate)).run();
  const row=await tx.prepare("SELECT data FROM records WHERE kind='certificate' AND id=?").bind(uid).first();
  return {certificate:parseCertificate(row)};
 });
}
