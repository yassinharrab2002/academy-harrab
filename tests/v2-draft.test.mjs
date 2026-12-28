import test from 'node:test';
import assert from 'node:assert/strict';
import {FEATURE_KEYS,defaultDraft} from '../server/v2/entitlements.mjs';
import {saveDraftPolicy,curriculumTrackChoices,validateDraftRequest,DraftPolicyError} from '../server/v2/draft-policy.mjs';
import {draftEditorScript} from '../server/v2/admin-access.mjs';

const tracks=curriculumTrackChoices([['Python'],['Web']],[{id:'1',fields:['Web and API']}]);
const profile=(plan=null,revision=0)=>({...defaultDraft(plan),revision,tracks:['track-0'],features:{...defaultDraft(plan).features,lesson_read:true},limits:{dailyMinutes:30,monthlyMinutes:600,examAttempts:3}});
const request=(p=profile())=>({profile:p,reason:'Owner-approved draft review'});
function dbFixture({enabled=false,failAudit=false,published=false}={}){
 let state={profiles:{free:{revision:0,published}},features:{free:{}},tracks:{free:[]},audit:[]};
 const plans=new Set(['paid-1']);const nativePlans=new Map([['v2-11111111-1111-4111-8111-111111111111',{id:'v2-11111111-1111-4111-8111-111111111111',archived:false}],['v2-22222222-2222-4222-8222-222222222222',{id:'v2-22222222-2222-4222-8222-222222222222',archived:true}]]);
 let transactions=0;
 return {snapshot:()=>structuredClone(state),count:()=>transactions,async withTransaction(fn){
  transactions++;const working=structuredClone(state);
  const tx={prepare(sql){let args=[];return {bind(...v){args=v;return this},async first(){
   if(sql.startsWith('SELECT release_id FROM v2_active_runtime'))return null;
   if(sql.startsWith('SELECT enabled FROM'))return {enabled};
   if(sql.startsWith('SELECT data FROM records'))return {data:'{"uid":"owner"}'};
   if(sql.startsWith('SELECT id,blocked'))return {id:args[0],blocked:0};
   if(sql.startsWith("SELECT id FROM records"))return plans.has(args[0])?{id:args[0]}:undefined;
   if(sql.startsWith('SELECT id,archived FROM v2_plan_drafts'))return nativePlans.get(args[0]);
   if(sql.startsWith('SELECT revision,published'))return working.profiles[args[0]];
   if(sql.startsWith('UPDATE v2_entitlement_profiles')){
    const [revision,allTracks,dailyMinutes,monthlyMinutes,examAttempts,key,prior]=args;
    assert.equal(working.profiles[key].revision,prior);
    working.profiles[key]={...working.profiles[key],revision,published:false,allTracks,dailyMinutes,monthlyMinutes,examAttempts};return {revision};
   }
   if(sql.startsWith('INSERT INTO v2_entitlement_profiles')){
    const [key,plan,native,revision,allTracks,dailyMinutes,monthlyMinutes,examAttempts]=args;
    assert.ok(plans.has(plan)||nativePlans.has(native));working.profiles[key]={revision,published:false,allTracks,dailyMinutes,monthlyMinutes,examAttempts,plan_id:plan,draft_plan_id:native};return {revision};
   }
   throw Error('unexpected first');
  },async run(){
   if(sql.startsWith('DELETE FROM v2_feature_rules'))working.features[args[0]]={};
   else if(sql.startsWith('INSERT INTO v2_feature_rules'))working.features[args[0]][args[1]]=args[2];
   else if(sql.startsWith('DELETE FROM v2_track_rules'))working.tracks[args[0]]=[];
   else if(sql.startsWith('INSERT INTO v2_track_rules'))working.tracks[args[0]].push(args[1]);
   else if(sql.startsWith('INSERT INTO v2_policy_audit')){if(failAudit)throw Error('audit failed');working.audit.push(args);}
   else throw Error('unexpected write');
   return {rowCount:1};
  }}}};
  const result=await fn(tx);state=working;return result;
 }};
}
const code=(status,error)=>(e=>e instanceof DraftPolicyError&&e.status===status&&e.message===error);
test('actual course labels are stable IDs and draft validation rejects unknown tracks and publication',()=>{
 assert.deepEqual(tracks,[{id:'track-0',label:'Python'},{id:'track-1',label:'Web and API'}]);
 assert.throws(()=>validateDraftRequest(request({...profile(),tracks:['invented']}),tracks),code(400,'UNKNOWN_TRACK'));
 assert.throws(()=>validateDraftRequest(request({...profile(),published:true}),tracks),code(400,'DRAFT_ONLY'));
 assert.throws(()=>validateDraftRequest({profile:profile(),reason:'  '},tracks),code(400,'INVALID_DRAFT'));
});
test('owner saves an entire draft and an audited increment; no publication or activation',async()=>{
 const db=dbFixture();const result=await saveDraftPolicy(db,'owner',request(),tracks);
 assert.deepEqual(result,{key:'free',revision:1,published:false,activated:false});
 const snap=db.snapshot();assert.equal(snap.features.free.lesson_read,true);assert.equal(Object.values(snap.features.free).filter(Boolean).length,1);assert.deepEqual(snap.tracks.free,['track-0']);assert.deepEqual(snap.audit[0],['owner','free',0,1,'Owner-approved draft review']);
 await assert.rejects(saveDraftPolicy(db,'owner',request(),tracks),code(409,'STALE_REVISION'));
 assert.equal(db.snapshot().audit.length,1);
});
test('new paid draft requires an existing owner-defined plan; no invented price or plan',async()=>{
 const db=dbFixture();await assert.rejects(saveDraftPolicy(db,'owner',request(profile('unknown')),tracks),code(404,'UNKNOWN_PLAN'));
 assert.equal((await saveDraftPolicy(db,'owner',request(profile('paid-1')),tracks)).key,'plan:paid-1');
 assert.equal(db.snapshot().profiles['plan:paid-1'].published,false);
});
test('non-owner, enabled enforcement, published profile or missing transactions cannot mutate a draft',async()=>{
 for(const [db,actor,expected] of [[dbFixture(),'student',code(403,'OWNER_REQUIRED')],[dbFixture({enabled:true}),'owner',code(409,'DRAFT_WRITES_DISABLED')],[dbFixture({published:true}),'owner',code(409,'PUBLISHED_PROFILE_IMMUTABLE')]]){
  const before=db.snapshot();await assert.rejects(saveDraftPolicy(db,actor,request(),tracks),expected);assert.deepEqual(db.snapshot(),before);
 }
 await assert.rejects(saveDraftPolicy({},'owner',request(),tracks),code(503,'ATOMIC_STORAGE_UNAVAILABLE'));
});
test('audit failure rolls back all feature and track changes in the transaction fixture',async()=>{
 const db=dbFixture({failAudit:true}),before=db.snapshot();
 await assert.rejects(saveDraftPolicy(db,'owner',request(),tracks),/audit failed/);assert.deepEqual(db.snapshot(),before);
});
test('client script uses same-origin draft route only, not publish or activate',()=>{
 new Function(draftEditorScript);
 assert.match(draftEditorScript,/fetch\('\/api\/admin\/v2\/access\/draft'/);
 assert.match(draftEditorScript,/published:false/);
 assert.match(draftEditorScript,/credentials:'same-origin'/);
 assert.doesNotMatch(draftEditorScript,/localStorage|XMLHttpRequest|\/activate|\/publish/);
});

test('native commercial drafts link independently of legacy plans, archived drafts deny policy editing',async()=>{
 const db=dbFixture(),id='v2-11111111-1111-4111-8111-111111111111';
 assert.equal((await saveDraftPolicy(db,'owner',request(profile(id)),tracks)).key,'plan:'+id);
 assert.equal(db.snapshot().profiles['plan:'+id].draft_plan_id,id);
 assert.equal(db.snapshot().profiles['plan:'+id].plan_id,null);
 await assert.rejects(saveDraftPolicy(db,'owner',request(profile('v2-22222222-2222-4222-8222-222222222222')),tracks),code(409,'ARCHIVED_PLAN'));
});
