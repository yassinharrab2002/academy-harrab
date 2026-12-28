import {DraftPolicyError} from './draft-policy.mjs';
const deny=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const idShape=/^[A-Za-z0-9_-]{1,90}$/;
const profileShape=/^(?:free|plan:[A-Za-z0-9_-]{1,90})$/;
const exact=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&[Object.prototype,null].includes(Object.getPrototypeOf(obj))&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const modes=['preserve_existing','start_on_activation','free_on_activation'];
const durationOK=v=>Number.isSafeInteger(v)&&v>=1&&v<=3650;
function decode(value){try{return JSON.parse(value)}catch{deny('INVALID_LEGACY_PLAN',409)}}
export function normalizeEnrollmentReview(input){
 if(input?.action!=='save'&&input?.action!=='cancel')deny('INVALID_ENROLLMENT_ACTION');
 const keys=['action','uid','revision','reason',...(input.action==='save'?['profileKey','mode']:[])];
 if(!exact(input,keys)||typeof input.uid!=='string'||!idShape.test(input.uid)||!Number.isSafeInteger(input.revision)||input.revision<0||input.revision>=Number.MAX_SAFE_INTEGER||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240)deny('INVALID_ENROLLMENT_REVIEW');
 if(input.action==='save'){
  if(typeof input.profileKey!=='string'||!profileShape.test(input.profileKey)||!modes.includes(input.mode)||(input.profileKey==='free')!==(input.mode==='free_on_activation'))deny('INVALID_ENROLLMENT_TARGET');
 }
 return {...input,reason:input.reason.trim()};
}
/** This does not start, extend, revoke, pay for or assign any subscription.
 * Retain original account state for a later explicit migration review.
 */
export async function saveEnrollmentReview(db,actorUid,input,now){
 if(typeof actorUid!=='string'||!actorUid||!Number.isSafeInteger(now)||now<0)deny('OWNER_REQUIRED',403);
 const q=normalizeEnrollmentReview(input);
 if(q.uid===actorUid)deny('OWNER_IS_NOT_STUDENT',403);
 if(typeof db.withTransaction!=='function')deny('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!cfg||cfg.enabled!==false)deny('DRAFT_WRITES_DISABLED',409);
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  if(!owner||decode(owner.data)?.uid!==actorUid)deny('OWNER_REQUIRED',403);
  const actor=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actorUid).first();
  if(!actor||actor.blocked!==0)deny('OWNER_REQUIRED',403);
  const student=await tx.prepare('SELECT id,plan,expires,request,blocked FROM users WHERE id=? FOR UPDATE').bind(q.uid).first();
  if(!student)deny('UNKNOWN_STUDENT',404);
  if(typeof student.plan!=='string'||!Number.isSafeInteger(student.expires)||student.expires<0||typeof student.request!=='string'||![0,1].includes(student.blocked))deny('INVALID_STUDENT_STATE',409);
  const existing=await tx.prepare('SELECT revision,state FROM v2_enrollment_reviews WHERE uid=? FOR UPDATE').bind(q.uid).first();
  const prior=existing?Number(existing.revision):0,next=prior+1;
  if(!Number.isSafeInteger(prior)||prior!==q.revision)deny('STALE_REVISION',409);
  let updated;
  if(q.action==='cancel'){
   if(!existing||existing.state!=='draft')deny('NO_ACTIVE_REVIEW',409);
   updated=await tx.prepare("UPDATE v2_enrollment_reviews SET state='cancelled',revision=?,actor=?,reason=?,updated_at=clock_timestamp() WHERE uid=? AND revision=? AND state='draft' RETURNING revision").bind(next,actorUid,q.reason,q.uid,prior).first();
  }else{
   if(student.blocked!==0)deny('STUDENT_BLOCKED',409);
   const p=await tx.prepare('SELECT profile_key,plan_id,draft_plan_id,published FROM v2_entitlement_profiles WHERE profile_key=? FOR SHARE').bind(q.profileKey).first();
   if(!p||p.published!==false)deny('DRAFT_PROFILE_REQUIRED',409);
   let duration=null,preserved=null;
   if(q.profileKey!=='free'){
    let days;
    if(p.plan_id&&!p.draft_plan_id){
     const row=await tx.prepare("SELECT data FROM records WHERE kind='plan' AND id=? FOR SHARE").bind(p.plan_id).first();
     if(!row)deny('UNKNOWN_PLAN',404);
     const plan=decode(row.data);
     if(plan?.active!==true||!durationOK(plan.days))deny('PLAN_UNAVAILABLE',409);
     days=plan.days;
    }else if(p.draft_plan_id&&!p.plan_id){
     const native=await tx.prepare('SELECT archived,duration_days FROM v2_plan_drafts WHERE id=? FOR SHARE').bind(p.draft_plan_id).first();
     if(!native||native.archived!==false||!durationOK(native.duration_days))deny('PLAN_UNAVAILABLE',409);
     days=native.duration_days;
    }else deny('INVALID_PLAN_LINK',409);
    if(q.mode==='preserve_existing'){
     if(!p.plan_id||student.plan!==p.plan_id||student.expires<=now)deny('PRESERVE_REQUIRES_CURRENT_PLAN',409);
     preserved=student.expires;
    }else duration=days;
   }else if(p.plan_id||p.draft_plan_id)deny('INVALID_FREE_PROFILE',409);
   const fields=[q.profileKey,q.mode,duration,preserved,student.plan,student.expires,student.request,student.blocked,next,actorUid,q.reason];
   if(existing){
    updated=await tx.prepare("UPDATE v2_enrollment_reviews SET profile_key=?,mode=?,duration_days=?,preserved_expiry=?,legacy_plan=?,legacy_expires=?,legacy_request=?,legacy_blocked=?,revision=?,actor=?,reason=?,state='draft',updated_at=clock_timestamp() WHERE uid=? AND revision=? RETURNING revision").bind(...fields,q.uid,prior).first();
   }else{
    updated=await tx.prepare('INSERT INTO v2_enrollment_reviews(profile_key,mode,duration_days,preserved_expiry,legacy_plan,legacy_expires,legacy_request,legacy_blocked,revision,actor,reason,uid) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING revision').bind(...fields,q.uid).first();
   }
  }
  if(Number(updated?.revision)!==next)deny('STALE_REVISION',409);
  await tx.prepare('INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,?,?,?,?,?)').bind(actorUid,q.action==='save'?'enrollment_review':'enrollment_cancel','student:'+q.uid,prior,next,q.reason).run();
  return {uid:q.uid,revision:next,state:q.action==='save'?'draft':'cancelled',activated:false};
 });
}
