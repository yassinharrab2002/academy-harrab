import {readRuntimeConfig,runtimeAccount} from './runtime-access.mjs';
import {profileKeyFor} from './entitlements.mjs';
import {priceDecimalFromMinor} from './commercial-plans.mjs';
import {lockOwner} from './activation.mjs';
import {verifyOwnerStepUp,withOwnerStepUp} from './owner-step-up.mjs';
import {DraftPolicyError} from './draft-policy.mjs';
const fail=(c,s=409)=>{throw new DraftPolicyError(c,s)};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.sort().join(',');
const rev=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER;
const uidShape=/^[A-Za-z0-9_-]{1,90}$/;
const planShape=/^v2-[a-f0-9-]{36}$/;
const planView=p=>({id:p.id,name:p.name,description:p.description,price:priceDecimalFromMinor(Number(p.price_minor)),currency:p.currency,days:Number(p.duration_days)});
async function lockRuntime(tx){
 const cfg=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR SHARE').first();
 const r=await readRuntimeConfig(tx);
 if(cfg?.enabled!==true||!r.enabled||r.engine.schema!==2||Number(cfg.revision)!==r.revision)fail('RELEASE_UNAVAILABLE',503);
 return r;
}
async function student(tx,id,{allowBlocked=false}={}){
 const u=await tx.prepare('SELECT id,plan,expires,blocked,request FROM users WHERE id=? FOR UPDATE').bind(id).first();
 if(!u||u.blocked!==0&&!allowBlocked)fail('STUDENT_UNAVAILABLE',403);
 const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
 if(JSON.parse(owner?.data||'{}').uid===id)fail('OWNER_IS_NOT_STUDENT',403);
 return u;
}
export function subscriptionExpiry(account,key,days,now){
 if(!rev(now)||!Number.isInteger(days)||days<1||days>3650||!account.profile)fail('SUBSCRIPTION_STATE_INVALID');
 if(account.expires>now&&account.key!==key)fail('ACTIVE_PLAN_MUST_BE_PRESERVED');
 const expiry=Math.max(now,account.expires||0)+days*86400;
 if(!Number.isSafeInteger(expiry)||expiry>2147483647)fail('SUBSCRIPTION_EXPIRY_INVALID');
 return expiry;
}
const requestRow=(tx,id)=>tx.prepare('SELECT uid,release_id,plan_id,revision,state FROM v2_subscription_requests WHERE uid=? FOR UPDATE').bind(id).first();
async function audit(tx,actor,action,target,prior,next,reason){
 await tx.prepare('INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,?,?,?,?,?)').bind(actor,action,'student:'+target,prior,next,reason).run();
}
export async function subscriptionState(db,id,now){
 return db.withTransaction(async tx=>{
  const r=await lockRuntime(tx),u=await student(tx,id),{account}=await runtimeAccount(tx,r.engine,u,now),q=await requestRow(tx,id);
  return {profile:account.key??null,mode:account.mode??null,expires:account.expires??0,request:q??null,plans:r.engine.settings.availability==='available'?[...r.engine.nativePlans.values()].map(planView):[],revision:q?Number(q.revision):0}
 });
}
export async function requestSubscription(db,id,input,now){
 if(!exact(input,['action','revision','planId'])||!rev(input.revision)||!['request','cancel'].includes(input.action)||(input.action==='request'?!planShape.test(input.planId):input.planId!==null))fail('INVALID_SUBSCRIPTION_REQUEST',400);
 return db.withTransaction(async tx=>{
  const r=await lockRuntime(tx),u=await student(tx,id),q=await requestRow(tx,id),prior=Number(q?.revision??0),next=prior+1;
  if(prior!==input.revision)fail('STALE_REQUEST');
  if(input.action==='cancel'){
   if(q?.state!=='pending')fail('NO_PENDING_REQUEST');
   if(await tx.prepare('SELECT id FROM v2_payment_orders WHERE uid=? AND request_revision=? FOR UPDATE').bind(id,prior).first())fail('PAYMENT_REVIEW_REQUIRED');
   await tx.prepare("UPDATE v2_subscription_requests SET state='cancelled',revision=?,actor=?,reason='',updated_at=clock_timestamp() WHERE uid=?").bind(next,id,id).run();
  }else{
   if(r.engine.settings.availability!=='available'||!r.engine.nativePlans.has(input.planId)||q?.state==='pending')fail('PLAN_UNAVAILABLE_OR_PENDING');
   const {account}=await runtimeAccount(tx,r.engine,u,now);
   subscriptionExpiry(account,profileKeyFor(input.planId),Number(r.engine.nativePlans.get(input.planId).duration_days),now);
   await tx.prepare("INSERT INTO v2_subscription_requests(uid,release_id,plan_id,revision,state,actor) VALUES(?,?,?,?,'pending',?) ON CONFLICT(uid) DO UPDATE SET release_id=EXCLUDED.release_id,plan_id=EXCLUDED.plan_id,revision=EXCLUDED.revision,state='pending',actor=EXCLUDED.actor,payment_order_id=NULL,reason='',updated_at=clock_timestamp()").bind(id,r.engine.id,input.planId,next,id).run();
  }
  await audit(tx,id,input.action==='request'?'subscription_request':'subscription_cancel',id,prior,next,input.action);
  return {revision:next,state:input.action==='request'?'pending':'cancelled'}
 });
}
export async function ownerSubscriptions(db,owner){
 return db.withTransaction(async tx=>{
  const r=await lockRuntime(tx);await lockOwner(tx,owner);
  const {results}=await tx.prepare("SELECT q.uid,q.plan_id,q.revision,q.state,u.email,u.blocked,EXISTS(SELECT 1 FROM v2_payment_orders o WHERE o.uid=q.uid AND o.request_revision=q.revision) AS payment_linked FROM v2_subscription_requests q JOIN users u ON u.id=q.uid WHERE q.release_id=? AND q.state='pending' ORDER BY q.updated_at,q.uid LIMIT 100").bind(r.engine.id).all();
  return results.map(x=>({...x,plan:planView(r.engine.nativePlans.get(x.plan_id))}))
 });
}
export async function decideSubscription(db,owner,input,now){
 if(!exact(input,['uid','revision','action','password','code','reason'])||!uidShape.test(input.uid)||input.uid===owner||!rev(input.revision)||!['approve','decline'].includes(input.action)||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.length>240)fail('INVALID_SUBSCRIPTION_DECISION',400);
 return withOwnerStepUp(owner,()=>db.withTransaction(async tx=>{
  const r=await lockRuntime(tx);await lockOwner(tx,owner);
  const u=await student(tx,input.uid,{allowBlocked:input.action==='decline'}),q=await requestRow(tx,input.uid),prior=Number(q?.revision??0),next=prior+1;
  if(!q||q.state!=='pending'||q.release_id!==r.engine.id||prior!==input.revision)fail('STALE_REQUEST');
  const plan=r.engine.nativePlans.get(q.plan_id),key=profileKeyFor(q.plan_id);if(!plan)fail('PLAN_UNAVAILABLE');
  await verifyOwnerStepUp(tx,owner,input.password,input.code);
  // This existing owner-only path is a manual grant, not proof of payment.
  // Never bypass the broker for a request that already has a payment order.
  if(await tx.prepare('SELECT id FROM v2_payment_orders WHERE uid=? AND request_revision=? FOR UPDATE').bind(input.uid,prior).first())fail('PAYMENT_REVIEW_REQUIRED');
  let expiry=null;
  if(input.action==='approve'){
   const {account}=await runtimeAccount(tx,r.engine,u,now);
   expiry=subscriptionExpiry(account,key,Number(plan.duration_days),now);
   await tx.prepare("INSERT INTO v2_student_assignments(uid,release_id,profile_key,mode,expires_at,actor) VALUES(?,?,?,'native',?,?) ON CONFLICT(uid) DO UPDATE SET release_id=EXCLUDED.release_id,profile_key=EXCLUDED.profile_key,mode='native',expires_at=EXCLUDED.expires_at,actor=EXCLUDED.actor,payment_order_id=NULL").bind(input.uid,r.engine.id,key,expiry,owner).run();
  }
  const state=input.action==='approve'?'approved':'declined';
  await tx.prepare('UPDATE v2_subscription_requests SET state=?,revision=?,actor=?,reason=?,updated_at=clock_timestamp() WHERE uid=?').bind(state,next,owner,input.reason.trim(),input.uid).run();
  await audit(tx,owner,input.action==='approve'?'subscription_approve':'subscription_decline',input.uid,prior,next,(input.action==='approve'?'Manual owner grant: '+input.reason.trim():input.reason.trim()).slice(0,240));
  return {state,revision:next,expires:expiry}
 }));
}

export async function ownerStudentControls(db,owner,uid,input=null,now=Math.floor(Date.now()/1000)){
 if(!uidShape.test(uid)||uid===owner)fail('STUDENT_UNAVAILABLE',404);
 const {FEATURE_KEYS}=await import('./entitlements.mjs');
 const {snapshotDigest}=await import('./release-candidate.mjs');
 const fn=()=>db.withTransaction(async tx=>{
  const r=await lockRuntime(tx);await lockOwner(tx,owner);
  const u=await tx.prepare('SELECT id,plan,expires,blocked,request FROM users WHERE id=? FOR UPDATE').bind(uid).first();
  if(!u)fail('STUDENT_UNAVAILABLE',404);
  const {account,restrictions}=await runtimeAccount(tx,r.engine,u,now);
  const accountView={blocked:u.blocked,profile:account.key??null,mode:account.mode??null,expires:account.expires??0,restrictions};
  const proof=snapshotDigest(accountView);
  if(!input)return {...accountView,proof,features:FEATURE_KEYS};
  if(!exact(input,['action','feature','proof','password','code','reason'])||input.proof!==proof||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.length>240)fail('CONTROL_REVIEW_STALE_OR_INVALID');
  const action=input.action;
  if(!['block','unblock','restrict','clear'].includes(action)||(['restrict','clear'].includes(action)?!FEATURE_KEYS.includes(input.feature):input.feature!==null))fail('INVALID_STUDENT_CONTROL',400);
  await verifyOwnerStepUp(tx,owner,input.password,input.code);
  if(action==='block'||action==='unblock'){
   const blocked=action==='block'?1:0;if(blocked===u.blocked)fail('CONTROL_UNCHANGED');
   await tx.prepare('UPDATE users SET blocked=? WHERE id=?').bind(blocked,uid).run();
   if(blocked)await tx.prepare('DELETE FROM sessions WHERE uid=?').bind(uid).run();
  }else if(action==='restrict'){
   await tx.prepare("INSERT INTO v2_user_restrictions(uid,feature_key,denied,created_by,reason) VALUES(?,?,true,?,?) ON CONFLICT(uid,feature_key) DO UPDATE SET denied=true,expires_at=NULL,created_by=EXCLUDED.created_by,reason=EXCLUDED.reason,updated_at=clock_timestamp()").bind(uid,input.feature,owner,input.reason.trim()).run();
  }else{
   const deleted=await tx.prepare('DELETE FROM v2_user_restrictions WHERE uid=? AND feature_key=? RETURNING uid').bind(uid,input.feature).first();if(!deleted)fail('CONTROL_UNCHANGED');
  }
  const target='student-control:'+uid,prior=Number((await tx.prepare('SELECT coalesce(max(next_revision),0) n FROM v2_policy_audit WHERE target=?').bind(target).first()).n);
  await tx.prepare('INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,?,?,?,?,?)').bind(owner,action==='restrict'?'restrict':action==='clear'?'clear_restriction':'student_block',target,prior,prior+1,input.reason.trim()).run();
  return {updated:true}
 });
 return input?withOwnerStepUp(owner,fn):fn()
}
