import {DraftPolicyError} from './draft-policy.mjs';
import {FEATURE_KEYS,normalizeProfile,profileKeyFor} from './entitlements.mjs';
import {snapshotDigest} from './release-candidate.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const releaseShape=/^release-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const nodeShape=/^node-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const int=(x,min=0)=>Number.isSafeInteger(x)&&x>=min;
const parentKind={course:null,track:'course',unit:'track',lesson:'unit'};
const deny=reason=>({allowed:false,reason});
export function verifyCandidate(row){
 if(!row||!releaseShape.test(row.id)||!/^[a-f0-9]{64}$/.test(row.digest)||!row.snapshot||snapshotDigest(row.snapshot)!==row.digest)fail('RELEASE_INTEGRITY_FAILED',503);
 const s=row.snapshot;
 if(![1,2].includes(s.schema)||!s.settings||!['available','maintenance'].includes(s.settings.availability)||!['open','closed'].includes(s.settings.registration)||!['visible','hidden'].includes(s.settings.catalog)||!['ar','en'].includes(s.settings.default_locale)||!int(Number(s.settings.revision),1)||!Array.isArray(s.nodes)||!s.nodes.length||s.nodes.length>2000||!Array.isArray(s.policies)||!Array.isArray(s.legacyPlans)||!Array.isArray(s.plans)||!Array.isArray(s.importLinks??[]))fail('RELEASE_STRUCTURE_INVALID',503);
 const nodes=new Map(),source=new Map(),units=new Map(),profiles=new Map();
 for(const n of s.nodes){
  if(!n||!nodeShape.test(n.id)||nodes.has(n.id)||n.archived!==false||!Object.hasOwn(parentKind,n.kind)||!int(Number(n.revision),1))fail('RELEASE_NODE_INVALID',503);
  nodes.set(n.id,n);
  if(n.kind==='lesson'&&n.source_lesson_id!==null){
   if(typeof n.source_lesson_id!=='string'||source.has(n.source_lesson_id))fail('RELEASE_SOURCE_AMBIGUOUS',503);source.set(n.source_lesson_id,n);
  }
 }
 const trackFor=n=>{
  const seen=new Set();
  while(n){if(seen.has(n.id))fail('RELEASE_CYCLE',503);seen.add(n.id);if(n.kind==='track')return n;if(n.kind==='course')return null;n=nodes.get(n.parent_id)}
  return null;
 };
 for(const n of nodes.values()){
  if(n.kind==='course'?n.parent_id!==null:nodes.get(n.parent_id)?.kind!==parentKind[n.kind])fail('RELEASE_PARENT_INVALID',503);
  if(n.kind!=='course'&&!trackFor(n))fail('RELEASE_TRACK_INVALID',503);
 }
 const legacyPlans=new Map(s.legacyPlans.filter(p=>p?.active===true).map(p=>[p.id,p]));
 const nativePlans=new Map(s.plans.filter(p=>p?.archived===false).map(p=>[p.id,p]));
 if(legacyPlans.size!==s.legacyPlans.length||nativePlans.size!==s.plans.length||[...legacyPlans.keys()].some(id=>nativePlans.has(id)))fail('RELEASE_PLAN_LINK_INVALID',503);
 for(const r of s.policies){
  let p;try{p=normalizeProfile(r.policy)}catch{fail('RELEASE_POLICY_INVALID',503)}
  if(!r.link||p.published!==false||!int(p.revision,1)||profiles.has(p.key)||p.tracks.some(id=>nodes.get(id)?.kind!=='track'))fail('RELEASE_POLICY_INVALID',503);
  if(p.key==='free'){if(r.link.legacy!==null||r.link.native!==null)fail('RELEASE_PLAN_LINK_INVALID',503)}
  else if(r.link.legacy!==null){if(r.link.native!==null||!legacyPlans.has(r.link.legacy)||p.key!==profileKeyFor(r.link.legacy))fail('RELEASE_PLAN_LINK_INVALID',503)}
  else if(r.link.native===null||!nativePlans.has(r.link.native)||p.key!==profileKeyFor(r.link.native))fail('RELEASE_PLAN_LINK_INVALID',503);
  profiles.set(p.key,{policy:{...p,published:true},link:r.link});
 }
 if(!profiles.has('free')||[...legacyPlans.keys(),...nativePlans.keys()].some(id=>!profiles.has(profileKeyFor(id))))fail('RELEASE_POLICY_MISSING',503);
 for(const link of s.importLinks??[]){
  if(link.source_kind!=='unit')continue;
  const n=nodes.get(link.node_id);
  if(n?.kind!=='unit')continue;
  if(!/^(0|[1-9][0-9]{0,2})$/.test(link.source_key)||units.has(link.source_key))fail('RELEASE_UNIT_MAPPING_INVALID',503);
  units.set(link.source_key,n);
 }
 const tracks=[...nodes.values()].filter(n=>n.kind==='track'),legacyFingerprints=new Map();
 if(s.schema===2){if(!Array.isArray(s.legacyFingerprints)||s.legacyFingerprints.length>6000)fail('RELEASE_FINGERPRINT_INVALID',503);for(const r of s.legacyFingerprints){if(typeof r.id!=='string'||legacyFingerprints.has(r.id)||!/^[a-f0-9]{64}$/.test(r.digest))fail('RELEASE_FINGERPRINT_INVALID',503);legacyFingerprints.set(r.id,r.digest)}if([...source.keys()].some(id=>!legacyFingerprints.has(id)))fail('RELEASE_FINGERPRINT_INVALID',503)}
 const fingerprintMap=values=>{const map=new Map();if(!Array.isArray(values)||values.length>500)fail('RELEASE_FINGERPRINT_INVALID',503);for(const r of values){if(!/^(0|[1-9][0-9]{0,2})$/.test(r.id)||map.has(r.id)||!/^[a-f0-9]{64}$/.test(r.digest))fail('RELEASE_FINGERPRINT_INVALID',503);map.set(r.id,r.digest)}return map};
 const projectFingerprints=fingerprintMap(s.projectFingerprints??[]),examPolicyFingerprints=fingerprintMap(s.examPolicyFingerprints??[]);
 return {id:row.id,digest:row.digest,schema:s.schema,settings:s.settings,nodes,source,units,tracks,profiles,legacyPlans,nativePlans,legacyFingerprints,projectFingerprints,examPolicyFingerprints,trackFor};
}
export function effectiveProfile(engine,{user,legacyPlan,assignment=null,now}){
 if(!user||typeof user.id!=='string'||!user.id||user.blocked!==0||!int(now)||!int(Number(user.expires)))return {reason:'ACCOUNT_UNAVAILABLE'};
 let key,expires,mode;
 if(assignment!==null){
  if(assignment.uid!==user.id||assignment.release_id!==engine.id||!int(Number(assignment.expires_at))||!['native','free'].includes(assignment.mode))return {reason:'ASSIGNMENT_INVALID'};
  if(assignment.mode==='free'){if(assignment.profile_key!=='free'||Number(assignment.expires_at)!==0)return {reason:'ASSIGNMENT_INVALID'};key='free';expires=0;mode='explicit_free'}
  else {
   const p=engine.profiles.get(assignment.profile_key);
   if(!p||p.link.native===null||Number(assignment.expires_at)<=0)return {reason:'ASSIGNMENT_INVALID'};
   if(Number(assignment.expires_at)<=now){key='free';expires=0;mode='expired_native'}else{key=assignment.profile_key;expires=Number(assignment.expires_at);mode='native'}
  }
 }else if(typeof user.plan==='string'&&user.plan&&Number(user.expires)>now){
  if(!legacyPlan||legacyPlan.id!==user.plan||legacyPlan.active!==true||!engine.legacyPlans.has(user.plan))return {reason:'LEGACY_PLAN_UNAVAILABLE'};
  key=profileKeyFor(user.plan);expires=Number(user.expires);mode='legacy_preserved';
 }else if(typeof user.plan==='string'){key='free';expires=0;mode='free'}else return {reason:'ACCOUNT_UNAVAILABLE'};
 const entry=engine.profiles.get(key);
 if(!entry)return {reason:'POLICY_UNAVAILABLE'};
 return {profile:entry.policy,key,expires,mode};
}
export function resolveResource(engine,kind,id){
 if(typeof id!=='string')return null;
 if(kind==='legacy_unit')return engine.units.get(id)??null;
 if(kind==='lesson'){
  const direct=engine.nodes.get(id),source=engine.source.get(id);
  if(direct&&source&&direct!==source)return null;
  const res=direct??source;return res?.kind==='lesson'?res:null;
 }
 const node=engine.nodes.get(id);return node?.kind===kind?node:null;
}
export function runtimeDecision(engine,account,restrictions,feature,kind,id,now){
 if(!FEATURE_KEYS.includes(feature)||!account?.profile)return deny(account?.reason??'POLICY_UNAVAILABLE');
 if(engine.settings.availability!=='available')return deny('PLATFORM_DISABLED');
 if(!account.profile.features[feature])return deny('FEATURE_DISABLED');
 if(!Array.isArray(restrictions))return deny('RESTRICTION_STATE_INVALID');
 const matches=restrictions.filter(r=>r.feature_key===feature);
 if(matches.some(r=>r.denied!==true||r.expires!==null&&!int(r.expires)))return deny('RESTRICTION_STATE_INVALID');
 if(matches.some(r=>r.expires===null||r.expires>now))return deny('OWNER_RESTRICTED');
 const node=resolveResource(engine,kind,id),track=node&&engine.trackFor(node);
 if(!node||!track)return deny('RESOURCE_UNAVAILABLE');
 if(!account.profile.allTracks&&!account.profile.tracks.includes(track.id))return deny('TRACK_NOT_GRANTED');
 return {allowed:true,reason:'ENTITLED',profile:account.key,trackId:track.id,nodeId:node.id};
}
async function candidate(db,id){
 if(typeof id!=='string'||!releaseShape.test(id))fail('RELEASE_UNAVAILABLE',404);
 const row=await db.prepare('SELECT id,digest,snapshot FROM v2_release_candidates WHERE id=?').bind(id).first();
 if(!row)fail('RELEASE_UNAVAILABLE',404);return verifyCandidate(row);
}
const activeCache=new Map();
async function activeCandidate(db,id){
 const meta=await db.prepare('SELECT id,digest FROM v2_release_candidates WHERE id=?').bind(id).first();
 if(!meta||meta.id!==id||!/^[a-f0-9]{64}$/.test(meta.digest))fail('RELEASE_INTEGRITY_FAILED',503);
 const key=id+':'+meta.digest,now=Date.now(),cached=activeCache.get(key);
 if(cached&&cached.until>now)return cached.engine;
 const engine=await candidate(db,id);
 if(engine.digest!==meta.digest)fail('RELEASE_INTEGRITY_FAILED',503);
 activeCache.clear();activeCache.set(key,{engine,until:now+60000});
 return engine;
}
export async function readRuntimeConfig(db){
 const config=await db.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton').first();
 if(!config||typeof config.enabled!=='boolean'||!int(Number(config.revision)))fail('RUNTIME_CONFIG_INVALID',503);
 if(config.enabled===false)return {enabled:false,revision:Number(config.revision)};
 const pointer=await db.prepare('SELECT release_id,config_revision FROM v2_active_runtime WHERE singleton').first();
 if(!pointer||Number(pointer.config_revision)!==Number(config.revision))fail('RUNTIME_POINTER_INVALID',503);
 return {enabled:true,revision:Number(config.revision),engine:await activeCandidate(db,pointer.release_id)};
}
export async function readLegacyPlan(db,user){
 if(!user.plan)return null;
 const row=await db.prepare("SELECT id,data FROM records WHERE kind='plan' AND id=?").bind(user.plan).first();
 if(!row)return null;
 let data;try{data=JSON.parse(row.data)}catch{fail('LEGACY_PLAN_INVALID',503)}
 return {id:row.id,active:data.active===true};
}
export async function restrictionsFor(db,uid){
 const {results}=await db.prepare('SELECT feature_key,denied,CASE WHEN expires_at IS NULL THEN NULL ELSE floor(extract(epoch FROM expires_at))::bigint END expires FROM v2_user_restrictions WHERE uid=? ORDER BY feature_key').bind(uid).all();
 return results.map(r=>({...r,expires:r.expires===null?null:Number(r.expires)}));
}
export async function runtimeAccount(db,engine,user,now){
 const assignment=await db.prepare('SELECT uid,release_id,profile_key,mode,expires_at FROM v2_student_assignments WHERE uid=?').bind(user.id).first();
 const legacyPlan=await readLegacyPlan(db,user);
 const account=effectiveProfile(engine,{user,legacyPlan,assignment:assignment??null,now});
 const restrictions=await restrictionsFor(db,user.id);
 return {account,restrictions};
}
export async function readAccessPreview(db,ownerUid,uid,releaseId,now){
 if(!ownerUid||typeof uid!=='string'||uid.length>256||!uid||uid===ownerUid||!int(now))fail('STUDENT_UNAVAILABLE',404);
 const owner=await db.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary'").first();
 let actual;try{actual=JSON.parse(owner?.data).uid}catch{fail('OWNER_REQUIRED',403)}
 const actor=await db.prepare('SELECT id,blocked FROM users WHERE id=?').bind(ownerUid).first();
 if(actual!==ownerUid||actor?.blocked!==0)fail('OWNER_REQUIRED',403);
 const user=await db.prepare('SELECT id,blocked,plan,expires,request FROM users WHERE id=?').bind(uid).first();
 if(!user)fail('STUDENT_UNAVAILABLE',404);
 const {results:releases}=await db.prepare('SELECT id,digest,created_at FROM v2_release_candidates ORDER BY created_at DESC,id LIMIT 20').all();
 if(!releaseId)return {uid,releases,selected:null,hypothetical:true,activated:false};
 const engine=await candidate(db,releaseId),legacyPlan=await readLegacyPlan(db,user),restrictions=await restrictionsFor(db,uid);
 const account=effectiveProfile(engine,{user,legacyPlan,now});
 const review=await db.prepare('SELECT profile_key,mode,state,legacy_plan,legacy_expires,legacy_request,legacy_blocked FROM v2_enrollment_reviews WHERE uid=?').bind(uid).first();
 const stale=!!review&&(review.legacy_plan!==user.plan||Number(review.legacy_expires)!==Number(user.expires)||review.legacy_request!==user.request||review.legacy_blocked!==user.blocked);
 const tracks=engine.tracks.map(n=>({id:n.id,titleAr:n.title_ar,titleEn:n.title_en,features:FEATURE_KEYS.filter(k=>runtimeDecision(engine,account,restrictions,k,'track',n.id,now).allowed)}));
 return {uid,releases,selected:{id:engine.id,digest:engine.digest,availability:engine.settings.availability,profile:account.key??null,mode:account.mode??null,expires:account.expires??0,reason:account.reason??null,limits:account.profile?.limits??null,tracks,review:review?{mode:review.mode,profile:review.profile_key,state:review.state,stale,available:engine.profiles.has(review.profile_key)}:null},hypothetical:true,activated:false};
}
// During incremental integration no legacy learning operation may run under an enabled V2 flag.
// Explicit account/support/recovery operations are independent of learning entitlements.
const integratedLearning=new Set(['dashboard','roadmap','learn','api/time','api/v2/learning-catalog','api/v2/lesson','api/v2/learning-progress','exams','portfolio','lab','ide','challenges','api/product/challenge-practice','api/product/ide-workspace','api/product/ide-telemetry','api/v2/assessment/start','api/v2/assessment/submit','api/v2/project','api/v2/drafts','api/v2/project-review','study','study/calendar','api/product/study-calendar','library','reference','achievements','certificates','certificates/pdf','certificates/qr','certificates/print','certificates/issue','api/reference-mark','api/v2/study/goal','api/v2/study/notes','api/v2/study/note','api/v2/lesson-download']);
const nonLearning=new Set(['profile','api/product/profile','account','settings','notifications','api/product/notice-read','help','api/me','api/help','api/request','api/v2/subscription','api/v2/payments','api/v2/payments/proof','account/payment-invoice','account/paddle-invoice','account/paddle-portal','account/paddle-credit-note','account/billing-email','portal.js','gate.js']);
export function learningRuntimeHeld(config,path,admin){
 return config.enabled===true&&admin!==true&&!nonLearning.has(path)&&(config.engine?.schema!==2||!integratedLearning.has(path));
}
