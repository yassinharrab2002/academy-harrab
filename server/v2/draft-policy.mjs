import {normalizeProfile,FEATURE_KEYS,profileKeyFor} from './entitlements.mjs';
export class DraftPolicyError extends Error{
 constructor(code,status){super(code);this.name='DraftPolicyError';this.status=status}
}
const reject=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const exact=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&[Object.prototype,null].includes(Object.getPrototypeOf(obj))&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function readJson(value){try{return JSON.parse(value)}catch{reject('INVALID_STORED_POLICY',409)}}
export function curriculumTrackChoices(tracks,edits=[]){
 if(!Array.isArray(tracks)||tracks.length>500)reject('INVALID_CURRICULUM',409);
 const names=new Map(Array.isArray(edits)?edits.filter(x=>x&&typeof x.id==='string'&&Array.isArray(x.fields)).map(x=>[x.id,x.fields[0]]):[]);
 return tracks.map((t,i)=>({id:'track-'+i,label:String(names.get(String(i))??(Array.isArray(t)?t[0]:null)??('Track '+(i+1))).slice(0,160)}));
}
export function validateDraftRequest(input,trackChoices){
 if(!exact(input,['profile','reason'])||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240)reject('INVALID_DRAFT');
 let p;try{p=normalizeProfile(input.profile)}catch{reject('INVALID_DRAFT')}
 if(p.published)reject('DRAFT_ONLY');
 if(!Array.isArray(trackChoices)||p.tracks.some(id=>!trackChoices.some(track=>track.id===id)))reject('UNKNOWN_TRACK');
 if(p.revision>=Number.MAX_SAFE_INTEGER)reject('REVISION_EXHAUSTED',409);
 return {profile:p,reason:input.reason.trim()};
}
/** All mutable draft data, revision and audit record commit in one database transaction.
 * Actor ID comes only from verified current identity. Owner lookup is repeated inside
 * the transaction. No ability to publish profiles or enable the v2 enforcement switch.
 */
export async function saveDraftPolicy(db,actorUid,input,trackChoices){
 if(typeof actorUid!=='string'||!actorUid||actorUid.length>256)reject('OWNER_REQUIRED',403);
 const {profile:p,reason}=validateDraftRequest(input,trackChoices);
 if(typeof db.withTransaction!=='function')reject('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const config=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!config||typeof config.enabled!=='boolean'||config.enabled===true&&!await tx.prepare('SELECT release_id FROM v2_active_runtime WHERE singleton').first())reject('DRAFT_WRITES_DISABLED',409);
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  if(!owner||readJson(owner.data).uid!==actorUid)reject('OWNER_REQUIRED',403);
  const actor=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actorUid).first();
  if(!actor||actor.blocked!==0)reject('OWNER_REQUIRED',403);
  const plan=p.key==='free'?null:p.key.slice(5);
  if(profileKeyFor(plan)!==p.key)reject('INVALID_PROFILE');
  let legacyPlan=null,draftPlan=null;
  if(plan!==null){
   const legacy=await tx.prepare("SELECT id FROM records WHERE kind='plan' AND id=? FOR SHARE").bind(plan).first();
   const native=await tx.prepare("SELECT id,archived FROM v2_plan_drafts WHERE id=? FOR SHARE").bind(plan).first();
   if(legacy&&native)reject('PLAN_ID_CONFLICT',409);
   if(!legacy&&!native)reject('UNKNOWN_PLAN',404);
   if(native&&native.archived!==false)reject('ARCHIVED_PLAN',409);
   legacyPlan=legacy?plan:null;draftPlan=native?plan:null;
  }
  const existing=await tx.prepare('SELECT revision,published,plan_id,draft_plan_id FROM v2_entitlement_profiles WHERE profile_key=? FOR UPDATE').bind(p.key).first();
  if(existing&&((existing.plan_id??null)!==legacyPlan||(existing.draft_plan_id??null)!==draftPlan))reject('PLAN_LINK_MISMATCH',409);
  if(existing?.published===true)reject('PUBLISHED_PROFILE_IMMUTABLE',409);
  const prior=existing?Number(existing.revision):0;
  if(!Number.isSafeInteger(prior)||prior<0||prior!==p.revision)reject('STALE_REVISION',409);
  const next=prior+1,{dailyMinutes,monthlyMinutes,examAttempts}=p.limits;
  let result;
  if(existing){
   result=await tx.prepare('UPDATE v2_entitlement_profiles SET revision=?,all_tracks=?,daily_minutes=?,monthly_minutes=?,exam_attempts=?,updated_at=clock_timestamp() WHERE profile_key=? AND revision=? AND published=false RETURNING revision').bind(next,p.allTracks,dailyMinutes,monthlyMinutes,examAttempts,p.key,prior).first();
  }else{
   result=await tx.prepare('INSERT INTO v2_entitlement_profiles(profile_key,plan_id,draft_plan_id,revision,all_tracks,daily_minutes,monthly_minutes,exam_attempts) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING revision').bind(p.key,legacyPlan,draftPlan,next,p.allTracks,dailyMinutes,monthlyMinutes,examAttempts).first();
  }
  if(Number(result?.revision)!==next)reject('STALE_REVISION',409);
  await tx.prepare('DELETE FROM v2_feature_rules WHERE profile_key=?').bind(p.key).run();
  for(const key of FEATURE_KEYS)await tx.prepare('INSERT INTO v2_feature_rules(profile_key,feature_key,enabled) VALUES(?,?,?)').bind(p.key,key,p.features[key]).run();
  await tx.prepare('DELETE FROM v2_track_rules WHERE profile_key=?').bind(p.key).run();
  for(const track of p.tracks)await tx.prepare('INSERT INTO v2_track_rules(profile_key,track_id) VALUES(?,?)').bind(p.key,track).run();
  await tx.prepare("INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,'draft_update',?,?,?,?)").bind(actorUid,p.key,prior,next,reason).run();
  return {key:p.key,revision:next,published:false,activated:false};
 });
}
