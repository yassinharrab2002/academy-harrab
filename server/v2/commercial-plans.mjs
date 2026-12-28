import {randomUUID} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
const reject=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const exact=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&[Object.prototype,null].includes(Object.getPrototypeOf(obj))&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
export const COMMERCIAL_CURRENCIES=Object.freeze(['MAD','USD','EUR','SAR']);
const idShape=/^v2-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export function priceMinorFromDecimal(value){
 if(typeof value!=='string'||! /^(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?$/.test(value))reject('INVALID_PRICE');
 const [whole,fraction='']=value.split('.');
 const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(!Number.isSafeInteger(minor)||minor<0||minor>1000000000)reject('INVALID_PRICE');
 return minor;
}
export function priceDecimalFromMinor(value){
 if(!Number.isSafeInteger(value)||value<0||value>1000000000)reject('INVALID_STORED_PRICE',409);
 return Math.floor(value/100)+'.'+String(value%100).padStart(2,'0');
}
export function normalizeCommercialRequest(input){
 const action=input?.action;if(!['create','update','archive','restore'].includes(action))reject('INVALID_PLAN_ACTION');
 const editable=action==='create'||action==='update';
 const keys=['action','reason',...(action==='create'?[]:['id','revision']),...(editable?['name','description','currency','price','durationDays']:[])];
 if(!exact(input,keys)||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240)reject('INVALID_PLAN_REQUEST');
 const o={action,reason:input.reason.trim()};
 if(action!=='create'){
  if(typeof input.id!=='string'||!idShape.test(input.id)||!Number.isSafeInteger(input.revision)||input.revision<1||input.revision>=Number.MAX_SAFE_INTEGER)reject('INVALID_PLAN_REVISION');
  o.id=input.id;o.revision=input.revision;
 }
 if(editable){
  if(typeof input.name!=='string'||input.name.trim().length<1||input.name.trim().length>80||typeof input.description!=='string'||input.description.trim().length>400||!COMMERCIAL_CURRENCIES.includes(input.currency)||!Number.isSafeInteger(input.durationDays)||input.durationDays<1||input.durationDays>3650)reject('INVALID_PLAN_FIELDS');
  Object.assign(o,{name:input.name.trim(),description:input.description.trim(),currency:input.currency,priceMinor:priceMinorFromDecimal(input.price),durationDays:input.durationDays});
 }
 return o;
}
export async function saveCommercialDraft(db,actorUid,input){
 if(typeof actorUid!=='string'||!actorUid||actorUid.length>256)reject('OWNER_REQUIRED',403);
 const p=normalizeCommercialRequest(input);
 if(typeof db.withTransaction!=='function')reject('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!cfg||typeof cfg.enabled!=='boolean'||cfg.enabled===true&&!await tx.prepare('SELECT release_id FROM v2_active_runtime WHERE singleton').first())reject('DRAFT_WRITES_DISABLED',409);
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  let ownerId;try{ownerId=JSON.parse(owner?.data||'{}')?.uid}catch{reject('INVALID_OWNER_STATE',409)}
  if(ownerId!==actorUid)reject('OWNER_REQUIRED',403);
  const actor=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actorUid).first();
  if(!actor||actor.blocked!==0)reject('OWNER_REQUIRED',403);
  const id=p.action==='create'?'v2-'+randomUUID():p.id;
  let prior=0,next=1,archived=false,updated;
  if(p.action==='create'){
   const collision=await tx.prepare("SELECT id FROM records WHERE kind='plan' AND id=? FOR SHARE").bind(id).first();
   if(collision)reject('PLAN_ID_CONFLICT',409);
   updated=await tx.prepare('INSERT INTO v2_plan_drafts(id,name,description,currency,price_minor,duration_days,revision,created_by) VALUES(?,?,?,?,?,?,1,?) ON CONFLICT DO NOTHING RETURNING revision').bind(id,p.name,p.description,p.currency,p.priceMinor,p.durationDays,actorUid).first();
  }else{
   const row=await tx.prepare('SELECT revision,archived FROM v2_plan_drafts WHERE id=? FOR UPDATE').bind(id).first();
   if(!row)reject('UNKNOWN_PLAN',404);
   prior=Number(row.revision);next=prior+1;
   if(!Number.isSafeInteger(prior)||prior!==p.revision||typeof row.archived!=='boolean')reject('STALE_REVISION',409);
   const linked=await tx.prepare('SELECT published FROM v2_entitlement_profiles WHERE draft_plan_id=? FOR SHARE').bind(id).first();
   if(linked?.published===true)reject('PUBLISHED_PROFILE_IMMUTABLE',409);
   if(p.action==='update'){
    if(row.archived)reject('ARCHIVED_PLAN',409);
    updated=await tx.prepare('UPDATE v2_plan_drafts SET name=?,description=?,currency=?,price_minor=?,duration_days=?,revision=?,updated_at=clock_timestamp() WHERE id=? AND revision=? AND archived=false RETURNING revision').bind(p.name,p.description,p.currency,p.priceMinor,p.durationDays,next,id,prior).first();
   }else{
    archived=p.action==='archive';
    if(row.archived===archived)reject('NO_STATE_CHANGE',409);
    updated=await tx.prepare('UPDATE v2_plan_drafts SET archived=?,revision=?,updated_at=clock_timestamp() WHERE id=? AND revision=? RETURNING revision').bind(archived,next,id,prior).first();
   }
  }
  if(Number(updated?.revision)!==next)reject('STALE_REVISION',409);
  await tx.prepare('INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,?,?,?,?,?)').bind(actorUid,'commercial_'+p.action,'plan:'+id,prior,next,p.reason).run();
  return {id,revision:next,archived,activated:false};
 });
}
export async function listCommercialDrafts(db){
 const {results}=await db.prepare('SELECT id,name,description,currency,price_minor,duration_days,archived,revision FROM v2_plan_drafts ORDER BY archived,name,id').all();
 return results;
}
