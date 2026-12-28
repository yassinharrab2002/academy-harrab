import {createHash,randomUUID} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
import {FEATURE_KEYS,normalizeProfile,profileKeyFor} from './entitlements.mjs';
import {currentLessonInventory} from './curriculum-draft.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const idRE=/^node-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const parentType={course:null,track:'course',unit:'track',lesson:'unit'};
const order=(a,b)=>a<b?-1:a>b?1:0;
const sorted=(rows,key)=>[...rows].sort((a,b)=>order(a[key],b[key]));
function canonical(v){
 if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 if(v&&typeof v==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(v)))return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
 fail('INVALID_SNAPSHOT');
}
export const snapshotDigest=v=>createHash('sha256').update(canonical(v)).digest('hex');
export const legacyLessonFingerprint=(source,edit)=>snapshotDigest({source:source??null,edit:edit??null});
export async function nativeTrackChoices(db){
 const {results}=await db.prepare("SELECT id,title_ar,title_en FROM v2_curriculum_nodes WHERE kind='track' AND archived=false ORDER BY position,id LIMIT 501").all();
 if(results.length>500)fail('TRACK_LIMIT');
 return results.map(r=>({id:r.id,label:(r.title_ar||r.title_en).slice(0,160)+' · Academy 2.0'}));
}
export function examineCandidate({settings,nodes,plans,profiles,legacyPlans,inventory,legacyDigest,importLinks=[],legacyFingerprints=null,projectFingerprints=[],examPolicyFingerprints=[]}){
 const blockers=new Set(),note=x=>blockers.add(x);
 const active=sorted(nodes.filter(n=>n.archived===false),'id');
 const ids=new Map(active.map(n=>[n.id,n])),children=new Map(),positions=new Set(),linked=new Set();
 const imported=new Map(importLinks.map(r=>[r.node_id,r]));
 const visible=new Set(inventory.filter(l=>!l.hidden).map(l=>l.id));
 if(!settings||!Number.isSafeInteger(Number(settings.revision))||Number(settings.revision)<1)note('PLATFORM_SETTINGS_REQUIRED');
 if(active.length===0||!active.some(n=>n.kind==='course'))note('CURRICULUM_REQUIRED');
 if(ids.size!==active.length)note('DUPLICATE_NODE');
 const counts={course:0,track:0,unit:0,lesson:0};
 for(const n of active){
  if(!idRE.test(n.id)||!Object.hasOwn(parentType,n.kind)||!Number.isSafeInteger(Number(n.revision))||Number(n.revision)<1){note('INVALID_NODE');continue}
  counts[n.kind]++;
  if(n.kind==='course'?n.parent_id!==null:ids.get(n.parent_id)?.kind!==parentType[n.kind])note('PARENT_REQUIRED');
  const link=imported.get(n.id),legacyFallback=link?.source_kind===n.kind&&(n.kind!=='lesson'||link.source_key===n.source_lesson_id);
  if(legacyFallback?!n.title_ar?.trim():!n.title_ar?.trim()||!n.title_en?.trim())note('BILINGUAL_TITLE_REQUIRED');
  const position=(n.parent_id??'root')+':'+n.position;if(positions.has(position))note('DUPLICATE_SIBLING_POSITION');positions.add(position);
  if(n.parent_id)children.set(n.parent_id,(children.get(n.parent_id)||0)+1);
  if(n.kind==='lesson'){
   if(n.source_lesson_id){if(!visible.has(n.source_lesson_id)||linked.has(n.source_lesson_id))note('INVALID_LEGACY_LINK');linked.add(n.source_lesson_id)}
   else if(!n.body_ar?.trim()||!n.body_en?.trim())note('LESSON_CONTENT_REQUIRED');
  }
 }
 for(const n of active)if(n.kind!=='lesson'&&!children.get(n.id))note('EMPTY_CURRICULUM_BRANCH');
 const missing=[...visible].filter(id=>!linked.has(id)).length;if(missing)note('LEGACY_LESSONS_NOT_MAPPED');
 const native=sorted(plans.filter(p=>p.archived===false),'id'),legacy=sorted(legacyPlans.filter(p=>p.active===true),'id');
 const expected=new Map([['free',{legacy:null,native:null}]]);
 for(const p of native){const k=profileKeyFor(p.id);if(!k||expected.has(k))note('PLAN_ID_CONFLICT');else expected.set(k,{legacy:null,native:p.id})}
 for(const p of legacy){const k=profileKeyFor(p.id);if(!k||expected.has(k))note('PLAN_ID_CONFLICT');else expected.set(k,{legacy:p.id,native:null})}
 const policies=[];
 for(const [key,link] of [...expected].sort(([a],[b])=>order(a,b))){
  const row=profiles.find(p=>p.profile_key===key);
  if(!row||Number(row.revision)<1){note('PLAN_POLICY_REQUIRED');continue}
  if((row.plan_id??null)!==link.legacy||(row.draft_plan_id??null)!==link.native||row.published!==false){note('PLAN_POLICY_LINK_MISMATCH');continue}
  try{
   const featureKeys=row.feature_rows.map(r=>r.feature_key);
   if(featureKeys.length!==FEATURE_KEYS.length||new Set(featureKeys).size!==FEATURE_KEYS.length)throw Error();
   const policy=normalizeProfile({key,revision:Number(row.revision),published:false,allTracks:row.all_tracks,tracks:row.track_rows.map(r=>r.track_id),features:Object.fromEntries(row.feature_rows.map(r=>[r.feature_key,r.enabled])),limits:{dailyMinutes:row.daily_minutes,monthlyMinutes:row.monthly_minutes,examAttempts:row.exam_attempts}});
   if(policy.tracks.some(id=>ids.get(id)?.kind!=='track'))note('TRACK_POLICY_NEEDS_V2_MAPPING');
   if(Object.values(policy.features).some(Boolean)&&!policy.allTracks&&!policy.tracks.length)note('TRACK_SCOPE_REQUIRED');
   if(policy.features.lesson_read&&!policy.features.catalog)note('CATALOG_PERMISSION_REQUIRED');
   policies.push({policy,link});
  }catch{note('INVALID_PLAN_POLICY')}
 }
 if(!/^[a-f0-9]{64}$/.test(legacyDigest||''))note('LEGACY_FINGERPRINT_REQUIRED');
 const snapshot={schema:legacyFingerprints===null?1:2,settings,legacyDigest,importLinks:sorted(importLinks,'node_id'),nodes:active,plans:native,legacyPlans:legacy,policies};
 if(legacyFingerprints!==null){const fingerprints=new Map(legacyFingerprints.map(v=>[v.id,v.digest]));if(fingerprints.size!==legacyFingerprints.length||[...linked].some(id=>!(/^[a-f0-9]{64}$/.test(fingerprints.get(id)??''))))note('LEGACY_LESSON_FINGERPRINT_REQUIRED');snapshot.legacyFingerprints=sorted(legacyFingerprints,'id');snapshot.projectFingerprints=sorted(projectFingerprints,'id');snapshot.examPolicyFingerprints=sorted(examPolicyFingerprints,'id')}
 if(Buffer.byteLength(canonical(snapshot))>10*1024*1024)note('RELEASE_SIZE_LIMIT');
 const report={ready:blockers.size===0,blockers:[...blockers].sort(),counts,legacyLessons:visible.size,unmappedLegacyLessons:missing,requiredProfiles:expected.size,configuredProfiles:policies.length};
 return {report,snapshot,digest:report.ready?snapshotDigest(snapshot):null};
}
export async function collect(tx,course){
 const parts=Array.isArray(course)?course:course.parts,projects=Array.isArray(course)?{}:course.projects??{};
 const rows=async sql=>(await tx.prepare(sql).all()).results;
 const bounded=async(sql,max)=>{const r=await rows(sql+' LIMIT '+(max+1));if(r.length>max)fail('RELEASE_INVENTORY_LIMIT');return r};
 const importLinks=await bounded('SELECT node_id,source_kind,source_key FROM v2_curriculum_import_links ORDER BY node_id',2000);
 const settings=await tx.prepare('SELECT revision,registration,availability,catalog,default_locale,notice_ar,notice_en FROM v2_platform_settings WHERE singleton').first();
 const nodes=await bounded('SELECT id,kind,parent_id,position,source_lesson_id,title_ar,title_en,summary_ar,summary_en,body_ar,body_en,example_code,exercise_ar,exercise_en,archived,revision FROM v2_curriculum_nodes WHERE archived=false ORDER BY id',2000);
 const plans=await bounded('SELECT id,name,description,currency,price_minor,duration_days,archived,revision FROM v2_plan_drafts WHERE archived=false ORDER BY id',500);
 const profiles=await bounded('SELECT profile_key,plan_id,draft_plan_id,revision,published,all_tracks,daily_minutes,monthly_minutes,exam_attempts FROM v2_entitlement_profiles ORDER BY profile_key',1001);
 const features=await bounded('SELECT profile_key,feature_key,enabled FROM v2_feature_rules ORDER BY profile_key,feature_key',10010);
 const tracks=await bounded('SELECT profile_key,track_id FROM v2_track_rules ORDER BY profile_key,track_id',25000);
 const legacy=await bounded("SELECT kind,id,data FROM records WHERE kind IN ('plan','lesson','track','unit','settings','project','exam') ORDER BY kind,id",6500);
 const legacyPlans=[],edits=[],lessonEdits=new Map(),projectEdits=new Map(),examPolicies=new Map();
 for(const row of legacy){
  let j;try{j=JSON.parse(row.data)}catch{fail('INVALID_LEGACY_RECORD')}
  if(row.kind==='plan')legacyPlans.push({id:row.id,active:j.active===true});
  if(row.kind==='lesson'){edits.push({id:row.id,title:j.title,unit:j.unit,hidden:j.hidden});lessonEdits.set(row.id,j)}
  if(row.kind==='project')projectEdits.set(row.id,j);if(row.kind==='exam')examPolicies.set(row.id,j);
 }
 for(const p of profiles){p.feature_rows=features.filter(r=>r.profile_key===p.profile_key);p.track_rows=tracks.filter(r=>r.profile_key===p.profile_key)}
 const inventory=currentLessonInventory(parts,edits),legacyDigest=snapshotDigest({parts,legacy,projects}),original=new Map(parts.flat().map(l=>[l.id,l]));
 const legacyFingerprints=inventory.filter(l=>!l.hidden).map(l=>({id:l.id,digest:legacyLessonFingerprint(original.get(l.id),lessonEdits.get(l.id))}));
 const projectFingerprints=Object.keys(projects).filter(id=>/^(0|[1-9][0-9]{0,2})$/.test(id)&&projects[id]&&(projectEdits.get(id)?.hidden??projects[id].hidden)!==true).map(id=>({id,digest:legacyLessonFingerprint(projects[id],projectEdits.get(id))}));
 const examPolicyFingerprints=parts.map((_,i)=>({id:String(i),digest:snapshotDigest(examPolicies.get(String(i))??{})}));
 return examineCandidate({settings,nodes,plans,profiles,legacyPlans,inventory,legacyDigest,importLinks,legacyFingerprints,projectFingerprints,examPolicyFingerprints});
}
export async function reviewRelease(db,actor,parts,input=null){
 if(typeof actor!=='string'||!actor||actor.length>256)fail('OWNER_REQUIRED',403);
 if(input!==null&&(!input||Object.keys(input).length!==2||typeof input.digest!=='string'||!/^[a-f0-9]{64}$/.test(input.digest)||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240))fail('INVALID_RELEASE_REQUEST',400);
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const config=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!config||typeof config.enabled!=='boolean'||config.enabled===true&&!await tx.prepare('SELECT release_id FROM v2_active_runtime WHERE singleton').first())fail('DRAFT_WRITES_DISABLED');
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  let uid;try{uid=JSON.parse(owner?.data).uid}catch{fail('OWNER_REQUIRED',403)}
  const user=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actor).first();
  if(uid!==actor||!user||user.blocked!==0)fail('OWNER_REQUIRED',403);
  const {report,snapshot,digest}=await collect(tx,parts);
  if(input===null){
   const {results:history}=await tx.prepare('SELECT id,digest,created_at FROM v2_release_candidates ORDER BY created_at DESC,id LIMIT 10').all();
   return {...report,digest,history,published:false,activated:false};
  }
  if(!report.ready||digest!==input.digest)fail('RELEASE_REVIEW_STALE_OR_INCOMPLETE');
  const id='release-'+randomUUID();
  const inserted=await tx.prepare('INSERT INTO v2_release_candidates(id,digest,snapshot,actor) VALUES(?,?,?::jsonb,?) ON CONFLICT(digest) DO NOTHING RETURNING id').bind(id,digest,canonical(snapshot),actor).first();
  if(!inserted){
   const existing=await tx.prepare('SELECT id FROM v2_release_candidates WHERE digest=?').bind(digest).first();
   if(!existing)fail('RELEASE_CONFLICT');
   return {id:existing.id,digest,published:false,activated:false,reused:true};
  }
  await tx.prepare("INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,'release_prepare',?,0,1,?)").bind(actor,id,input.reason.trim()).run();
  return {id,digest,published:false,activated:false,reused:false};
 });
}
