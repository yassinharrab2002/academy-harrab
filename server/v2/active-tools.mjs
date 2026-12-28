import {DraftPolicyError} from './draft-policy.mjs';
import {runtimeDecision} from './runtime-access.mjs';
import {metadataContext} from './active-learning.mjs';
import {snapshotDigest,legacyLessonFingerprint} from './release-candidate.mjs';
const fail=(code,status=403)=>{throw new DraftPolicyError(code,status)};
export function unitAllowed(c,unit,features,now){
 if(!c?.runtime?.engine)return false;
 return features.every(k=>runtimeDecision(c.runtime.engine,c.account,c.restrictions,k,'legacy_unit',String(unit),now).allowed);
}
export function trackAllowed(c,features,now){
 return !!c?.runtime?.engine&&c.runtime.engine.tracks.some(t=>features.every(k=>runtimeDecision(c.runtime.engine,c.account,c.restrictions,k,'track',t.id,now).allowed));
}
export function requireUnit(c,unit,features,now){if(!unitAllowed(c,unit,features,now))fail('UNIT_SCOPE_DENIED')}
export function assertActiveExam(c,course,unit,rawPolicy,edits,questions,now){
 requireUnit(c,unit,['catalog','exams'],now);
 const e=c.runtime.engine,parent=e.units.get(String(unit));
 if(e.examPolicyFingerprints.get(String(unit))!==snapshotDigest(rawPolicy??{}))fail('ASSESSMENT_POLICY_CHANGED',409);
 const orig=new Map(course.parts[unit].map(l=>[l.id,l])),overrides=new Map(edits.map(r=>[r.id,JSON.parse(r.data)]));
 // Never award an existing legacy unit pass for a partial or redistributed question bank.
 for(const q of questions){const n=e.source.get(q.id),edit=overrides.get(q.id);
  if(!n||n.parent_id!==parent.id||edit?.hidden===true||e.legacyFingerprints.get(q.id)!==legacyLessonFingerprint(orig.get(q.id),edit))fail('ASSESSMENT_MAPPING_CHANGED',409);
 }
 const cap=c.account.profile.limits.examAttempts;
 if(cap===0)fail('ATTEMPT_LIMIT_REACHED',409);
 return cap;
}
export function assertActiveProject(c,course,id,edit,now){
 requireUnit(c,Number(id),['catalog','projects','lab'],now);
 if(c.runtime.engine.projectFingerprints.get(id)!==legacyLessonFingerprint(course.projects[id],edit??null))fail('PROJECT_SOURCE_CHANGED',409);
}
export async function activeToolMetadata(db,uid,now){
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(tx=>metadataContext(tx,uid,now));
}
export async function activeLabPolicy(db,uid,project,now){
 const c=await activeToolMetadata(db,uid,now);
 const allowed=project===null?trackAllowed(c,['catalog','lab'],now):unitAllowed(c,Number(project),['catalog','projects','lab'],now)&&c.runtime.engine.projectFingerprints.has(project);
 if(!allowed)fail('LAB_SCOPE_DENIED');
 return {canSave:project===null?trackAllowed(c,['catalog','lab','drafts'],now):unitAllowed(c,Number(project),['catalog','projects','lab','drafts'],now)};
}
