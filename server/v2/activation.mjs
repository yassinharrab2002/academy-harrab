import {collect,snapshotDigest} from './release-candidate.mjs';
import {verifyCandidate,readRuntimeConfig} from './runtime-access.mjs';
import {DraftPolicyError} from './draft-policy.mjs';
import {verifyOwnerStepUp,withOwnerStepUp} from './owner-step-up.mjs';
const fail=(c,s=409)=>{throw new DraftPolicyError(c,s)};
const idShape=/^release-[a-f0-9-]{36}$/;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export async function lockOwner(tx,uid){
 const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
 let id;try{id=JSON.parse(owner?.data).uid}catch{fail('OWNER_REQUIRED',403)}
 const user=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(uid).first();
 if(id!==uid||user?.blocked!==0)fail('OWNER_REQUIRED',403);
}
export function activationDecisions(engine,students,reviews,now){
 const blockers=[],assignments=[],reviewMap=new Map(reviews.map(r=>[r.uid,r]));
 for(const u of students){
  const paid=u.plan!==''&&Number(u.expires)>now;
  if(u.request!=='')blockers.push('LEGACY_REQUEST_PENDING');
  if(paid&&!engine.legacyPlans.has(u.plan))blockers.push('LEGACY_PAID_PLAN_UNAVAILABLE');
  const r=reviewMap.get(u.id);if(!r)continue;
  if(r.legacy_plan!==u.plan||Number(r.legacy_expires)!==Number(u.expires)||r.legacy_request!==u.request||r.legacy_blocked!==u.blocked||u.blocked!==0){blockers.push('STALE_ENROLLMENT_REVIEW');continue}
  const p=engine.profiles.get(r.profile_key);
  if(!p){blockers.push('REVIEW_PROFILE_UNAVAILABLE');continue}
  if(r.mode==='preserve_existing'){
   if(!paid||p.link.legacy!==u.plan||Number(r.preserved_expiry)!==Number(u.expires))blockers.push('PRESERVE_REVIEW_INVALID');
  }else if(paid)blockers.push('PAID_MEMBERSHIP_MUST_BE_PRESERVED');
  else if(r.mode==='free_on_activation'&&r.profile_key==='free')assignments.push({uid:u.id,profile:'free',mode:'free',days:0});
  else if(r.mode==='start_on_activation'&&p.link.native!==null){
   const days=Number(engine.nativePlans.get(p.link.native)?.duration_days);
   if(!integer(days)||days<1||days>3650||days!==Number(r.duration_days))blockers.push('REVIEW_DURATION_CHANGED');
   else assignments.push({uid:u.id,profile:r.profile_key,mode:'native',days});
  }else blockers.push('REVIEW_REQUIRES_NATIVE_PLAN');
 }
 const studentIds=new Set(students.map(u=>u.id));
 if(reviews.some(r=>!studentIds.has(r.uid)))blockers.push('REVIEW_STUDENT_MISSING');
 return {blockers:[...new Set(blockers)].sort(),assignments};
}
async function preview(tx,uid,course,releaseId,cfg,now){
 if(!idShape.test(releaseId||''))fail('RELEASE_REQUIRED',400);
 const row=await tx.prepare('SELECT id,digest,snapshot FROM v2_release_candidates WHERE id=?').bind(releaseId).first();
 const engine=verifyCandidate(row);
 const current=await collect(tx,course);
 const {results:students}=await tx.prepare('SELECT id,plan,expires,request,blocked FROM users WHERE id<>? ORDER BY id LIMIT 10001 FOR UPDATE').bind(uid).all();
 const {results:reviews}=await tx.prepare("SELECT uid,profile_key,mode,duration_days,preserved_expiry,legacy_plan,legacy_expires,legacy_request,legacy_blocked,revision FROM v2_enrollment_reviews WHERE state='draft' ORDER BY uid LIMIT 10001 FOR UPDATE").all();
 if(students.length>10000||reviews.length>10000)fail('ACTIVATION_INVENTORY_LIMIT');
 const {blockers,assignments}=activationDecisions(engine,students,reviews,now);
 const {results:existing}=await tx.prepare('SELECT uid,release_id,profile_key,mode,expires_at,actor FROM v2_student_assignments ORDER BY uid LIMIT 10001 FOR UPDATE').all();
 if(existing.length>10000)fail('ACTIVATION_INVENTORY_LIMIT');
 let active=null;
 if(cfg.enabled){
  active=await readRuntimeConfig(tx);
  if(active.engine.id===releaseId)blockers.push('ALREADY_ACTIVE');
  const pending=await tx.prepare("SELECT count(*)::int n FROM v2_subscription_requests WHERE state='pending'").first();
  if(Number(pending.n)>0)blockers.push('SUBSCRIPTION_REQUEST_PENDING');
  for(const a of existing){
   if(a.release_id!==active.engine.id||!['native','free'].includes(a.mode))blockers.push('ASSIGNMENT_GENERATION_INVALID');
   if(a.mode==='native'&&Number(a.expires_at)>now&&!engine.profiles.get(a.profile_key)?.link.native)blockers.push('ACTIVE_NATIVE_PLAN_MUST_BE_PRESERVED');
  }
 }else if(existing.length)blockers.push('UNEXPECTED_ASSIGNMENTS');

 const previouslyActive=cfg.enabled&&!!(await tx.prepare("SELECT event_id FROM v2_policy_audit WHERE action='activate' AND target=? LIMIT 1").bind(releaseId).first());
 const rollback=previouslyActive&&active?.engine.id!==releaseId;
 // Only a previously activated, immutable release may be selected for rollback.
 // Legacy content remains frozen; re-check its exact source digest independently
 // of current unpublished draft content and commercial settings.
 if(engine.schema!==2||(rollback?current.snapshot.legacyDigest!==row.snapshot.legacyDigest:!current.report.ready||current.digest!==engine.digest))blockers.push('RELEASE_STALE_OR_INCOMPLETE');
 // Expiry crossing changes decisions and forces a new preview; no clock value is included.
 const proof=snapshotDigest({releaseId,digest:engine.digest,revision:Number(cfg.revision),students,reviews,assignments,existing,priorRelease:active?.engine.id??null,rollback,blockers});
 return {releaseId,digest:engine.digest,revision:Number(cfg.revision),proof,blockers,assignments,existing,priorRelease:active?.engine.id??null,rollback,students:students.length,paid:students.filter(u=>u.plan&&Number(u.expires)>now).length};
}
export async function activationReview(db,uid,course,releaseId,input=null,now=Math.floor(Date.now()/1000)){
 const fn=()=>db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!cfg||!integer(Number(cfg.revision)))fail('RUNTIME_CONFIG_INVALID',503);
  await lockOwner(tx,uid);
  if(!releaseId&&!input){const {results}=await tx.prepare('SELECT id,digest,created_at FROM v2_release_candidates ORDER BY created_at DESC LIMIT 20').all();const active=cfg.enabled?await readRuntimeConfig(tx):null;return {enabled:cfg.enabled,candidates:results,releaseId:active?.engine.id??null,digest:active?.engine.digest??null}}
  const v=await preview(tx,uid,course,releaseId,cfg,now);
  if(!input)return {enabled:cfg.enabled,releaseId:v.releaseId,digest:v.digest,proof:v.proof,rollback:v.rollback,blockers:v.blockers,assignments:v.assignments.length+v.existing.length,students:v.students,paid:v.paid};
  if(Object.keys(input).sort().join(',')!=='code,confirm,password,proof,reason'||input.confirm!=='ACTIVATE'||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.length>240||input.proof!==v.proof||v.blockers.length)fail('ACTIVATION_REVIEW_STALE_OR_INCOMPLETE');
  await verifyOwnerStepUp(tx,uid,input.password,input.code);
  for(const a of v.assignments)await tx.prepare('INSERT INTO v2_student_assignments(uid,release_id,profile_key,mode,expires_at,actor) VALUES(?,?,?,?,?,?)').bind(a.uid,releaseId,a.profile,a.mode,a.days?now+a.days*86400:0,uid).run();
  for(const a of v.existing){
   const expired=a.mode==='native'&&Number(a.expires_at)<=now;
   await tx.prepare('UPDATE v2_student_assignments SET release_id=?,profile_key=?,mode=?,expires_at=?,actor=? WHERE uid=?').bind(releaseId,expired?'free':a.profile_key,expired?'free':a.mode,expired?0:Number(a.expires_at),uid,a.uid).run();
  }
  await tx.prepare("UPDATE v2_enrollment_reviews SET state='applied',updated_at=clock_timestamp() WHERE state='draft'").run();
  const next=v.revision+1;
  await tx.prepare('INSERT INTO v2_active_runtime(release_id,config_revision,actor) VALUES(?,?,?) ON CONFLICT(singleton) DO UPDATE SET release_id=EXCLUDED.release_id,config_revision=EXCLUDED.config_revision,actor=EXCLUDED.actor,activated_at=clock_timestamp()').bind(releaseId,next,uid).run();
  await tx.prepare("INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,'activate',?,?,?,?)").bind(uid,releaseId,v.revision,next,input.reason.trim()).run();
  const saved=await tx.prepare('UPDATE v2_access_config SET enabled=true,revision=?,updated_at=clock_timestamp() WHERE singleton AND revision=? RETURNING revision').bind(next,v.revision).first();
  if(Number(saved?.revision)!==next)fail('ACTIVATION_CHANGED');
  return {enabled:true,releaseId,digest:v.digest,revision:next,assignments:v.assignments.length}
 });
 return input?withOwnerStepUp(uid,fn):fn();
}
