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
   await tx.prepare('UPDATE v2_student_assignments SET release_id=?,profile_key=?,mode=?,expires_at=?,actor=?,payment_order_id=NULL WHERE uid=?').bind(releaseId,expired?'free':a.profile_key,expired?'free':a.mode,expired?0:Number(a.expires_at),uid,a.uid).run();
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

// Scheduled editorial publication is deliberately narrower than manual activation.
// All non-editorial data and every node's security identity/parent remain identical.
export function contentOnlyCompatible(before,after){
 if(before?.schema!==2||after?.schema!==2||!Array.isArray(before.nodes)||!Array.isArray(after.nodes))return false;
 const editorial=new Set(['position','title_ar','title_en','summary_ar','summary_en','body_ar','body_en','example_code','exercise_ar','exercise_en','revision']);
 const structure=s=>({...s,nodes:s.nodes.map(n=>Object.fromEntries(Object.entries(n).filter(([k])=>!editorial.has(k)))).sort((a,b)=>a.id.localeCompare(b.id))});
 return snapshotDigest(structure(before))===snapshotDigest(structure(after));
}
const scheduleKey="kind='v2_content_schedule' AND id='primary'";
async function scheduleAccountFingerprint(tx,uid){
 const identity=await tx.prepare('SELECT secret FROM identities WHERE uid=? FOR SHARE').bind(uid).first();
 const factor=await tx.prepare("SELECT data FROM records WHERE kind='totp' AND id=? FOR SHARE").bind(uid).first();
 if(!identity?.secret)fail('OWNER_REQUIRED',403);
 const state=factor?JSON.parse(factor.data):{};
 return snapshotDigest({secret:identity.secret,factorEnabled:state.enabled===true,factorSecret:state.enabled===true?state.secret:null});
}
async function compatibleRelease(tx,v){
 if(!v.priorRelease||v.rollback||v.assignments.length||v.blockers.length)fail('SCHEDULE_CONTENT_ONLY');
 const drafts=await tx.prepare("SELECT count(*)::int n FROM v2_enrollment_reviews WHERE state='draft'").first();if(Number(drafts.n)>0)fail('SCHEDULE_ENROLLMENT_PENDING');
 const prior=await tx.prepare('SELECT id,digest,snapshot FROM v2_release_candidates WHERE id=?').bind(v.priorRelease).first(),next=await tx.prepare('SELECT id,digest,snapshot FROM v2_release_candidates WHERE id=?').bind(v.releaseId).first();
 verifyCandidate(prior);verifyCandidate(next);
 if(!contentOnlyCompatible(prior.snapshot,next.snapshot))fail('SCHEDULE_CONTENT_ONLY');
}
const displaySchedule=s=>s?{state:s.state,releaseId:s.releaseId,scheduledAt:s.scheduledAt,expiresAt:s.expiresAt,reason:s.reason,revision:s.revision,result:s.result??null}:null;
export async function contentScheduleView(db,uid){
 return db.withTransaction(async tx=>{await lockOwner(tx,uid);const r=await tx.prepare('SELECT data FROM records WHERE '+scheduleKey).first();return displaySchedule(r?JSON.parse(r.data):null)})
}
export async function contentSchedulePreview(db,uid,course,releaseId,now){
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR UPDATE').first();await lockOwner(tx,uid);
  if(cfg?.enabled!==true)return {enabled:false,releaseId,proof:'',rollback:false,blockers:['SCHEDULE_REQUIRES_ACTIVE_RELEASE']};
  const v=await preview(tx,uid,course,releaseId,cfg,now);const blockers=[...v.blockers];
  try{await compatibleRelease(tx,v)}catch(e){if(e instanceof DraftPolicyError)blockers.push(e.message);else throw e}
  return {enabled:true,releaseId:v.releaseId,proof:v.proof,rollback:v.rollback,blockers:[...new Set(blockers)]};
 })
}
export async function scheduleContentRelease(db,uid,course,input,now){
 if(!input||Object.keys(input).sort().join(',')!=='code,confirm,password,proof,reason,releaseId,scheduledAt'||input.confirm!=='SCHEDULE_CONTENT'||!idShape.test(input.releaseId)||typeof input.proof!=='string'||!/^[a-f0-9]{64}$/.test(input.proof)||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.length>240||!integer(input.scheduledAt)||input.scheduledAt<now+60||input.scheduledAt>now+30*86400)fail('INVALID_SCHEDULE',400);
 return withOwnerStepUp(uid,()=>db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR UPDATE').first();if(cfg?.enabled!==true)fail('SCHEDULE_REQUIRES_ACTIVE_RELEASE');
  await lockOwner(tx,uid);
  const old=await tx.prepare('SELECT data FROM records WHERE '+scheduleKey+' FOR UPDATE').first(),previous=old?JSON.parse(old.data):null;if(previous?.state==='queued')fail('SCHEDULE_ALREADY_QUEUED');
  const v=await preview(tx,uid,course,input.releaseId,cfg,now);
  if(v.proof!==input.proof)fail('ACTIVATION_REVIEW_STALE_OR_INCOMPLETE');
  await compatibleRelease(tx,v);await verifyOwnerStepUp(tx,uid,input.password,input.code);
  const fingerprint=await scheduleAccountFingerprint(tx,uid);
  const s={state:'queued',owner:uid,releaseId:v.releaseId,proof:v.proof,priorRelease:v.priorRelease,fingerprint,scheduledAt:input.scheduledAt,expiresAt:input.scheduledAt+900,reason:input.reason.trim(),revision:Number(previous?.revision||0)+1};
  await tx.prepare("INSERT INTO records(kind,id,data) VALUES('v2_content_schedule','primary',?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data").bind(JSON.stringify(s)).run();
  await tx.prepare('INSERT INTO journal(stamp,actor,action,target,details) VALUES(?,?,?,?,?)').bind(now,uid,'content_schedule_approved',v.releaseId,'revision '+s.revision).run();
  return displaySchedule(s);
 }))
}
export async function cancelContentSchedule(db,uid,input,now){
 if(!input||Object.keys(input).length!==1||!integer(input.revision)||input.revision<1)fail('INVALID_SCHEDULE',400);
 return db.withTransaction(async tx=>{
  await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();await lockOwner(tx,uid);
  const row=await tx.prepare('SELECT data FROM records WHERE '+scheduleKey+' FOR UPDATE').first(),s=row?JSON.parse(row.data):null;
  if(!s||s.state!=='queued'||s.revision!==input.revision)fail('SCHEDULE_CHANGED');
  s.state='cancelled';delete s.fingerprint;delete s.proof;s.revision++;
  await tx.prepare('UPDATE records SET data=? WHERE '+scheduleKey).bind(JSON.stringify(s)).run();
  await tx.prepare('INSERT INTO journal(stamp,actor,action,target,details) VALUES(?,?,?,?,?)').bind(now,uid,'content_schedule_cancelled',s.releaseId,'revision '+s.revision).run();
  return displaySchedule(s)
 })
}
// One transaction only when due; no stored password or TOTP code, no automated
// change to membership/expiry, no initial activation, no execution after expiry.
// A changed account credential, configuration, proof or content structure holds
// the job rather than attempting an implicit reapproval.
export async function executeDueContentSchedule(db,course,now){
 const seen=await db.prepare('SELECT data FROM records WHERE '+scheduleKey).first();if(!seen)return null;
 const observed=JSON.parse(seen.data);if(observed.state!=='queued'||observed.scheduledAt>now)return null;
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR UPDATE').first();
  const row=await tx.prepare('SELECT data FROM records WHERE '+scheduleKey+' FOR UPDATE').first();const s=row?JSON.parse(row.data):null;if(!s||s.state!=='queued'||s.scheduledAt>now)return null;
  let v,hold=null;
  try{
   if(now>=s.expiresAt)fail('SCHEDULE_EXPIRED');
   if(cfg?.enabled!==true)fail('SCHEDULE_REQUIRES_ACTIVE_RELEASE');
   await lockOwner(tx,s.owner);
   if(await scheduleAccountFingerprint(tx,s.owner)!==s.fingerprint)fail('SCHEDULE_OWNER_CHANGED');
   v=await preview(tx,s.owner,course,s.releaseId,cfg,now);
   if(v.proof!==s.proof||v.priorRelease!==s.priorRelease)fail('SCHEDULE_PROOF_CHANGED');
   await compatibleRelease(tx,v);
  }catch(e){if(e instanceof DraftPolicyError)hold=e.message;else throw e}
  if(hold){s.state='held';s.result=hold}
  else{
   const next=v.revision+1;
   // Keep each assignment's profile, mode and expiry exactly; only move the release pointer.
   const moved=await tx.prepare('UPDATE v2_student_assignments SET release_id=?,actor=?,payment_order_id=NULL WHERE release_id=? RETURNING uid').bind(s.releaseId,s.owner,s.priorRelease).all();if(moved.results.length!==v.existing.length)fail('ACTIVATION_CHANGED');
   const pointer=await tx.prepare('UPDATE v2_active_runtime SET release_id=?,config_revision=?,actor=?,activated_at=clock_timestamp() WHERE singleton AND release_id=? RETURNING release_id').bind(s.releaseId,next,s.owner,s.priorRelease).first();if(pointer?.release_id!==s.releaseId)fail('ACTIVATION_CHANGED');
   const saved=await tx.prepare('UPDATE v2_access_config SET revision=?,updated_at=clock_timestamp() WHERE singleton AND revision=? AND enabled=true RETURNING revision').bind(next,v.revision).first();if(Number(saved?.revision)!==next)fail('ACTIVATION_CHANGED');
   await tx.prepare("INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,'activate',?,?,?,?)").bind(s.owner,s.releaseId,v.revision,next,('Scheduled content: '+s.reason).slice(0,240)).run();
   s.state='applied';s.result='CONTENT_PUBLISHED';
  }
  delete s.fingerprint;delete s.proof;s.revision++;
  await tx.prepare('UPDATE records SET data=? WHERE '+scheduleKey).bind(JSON.stringify(s)).run();
  await tx.prepare('INSERT INTO journal(stamp,actor,action,target,details) VALUES(?,?,?,?,?)').bind(now,s.owner,'content_schedule_'+s.state,s.releaseId,s.result).run();
  return displaySchedule(s)
 })
}
