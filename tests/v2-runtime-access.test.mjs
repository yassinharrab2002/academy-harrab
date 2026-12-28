import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotDigest} from '../server/v2/release-candidate.mjs';
import {defaultDraft} from '../server/v2/entitlements.mjs';
import {verifyCandidate,effectiveProfile,runtimeDecision,readRuntimeConfig,learningRuntimeHeld,readAccessPreview} from '../server/v2/runtime-access.mjs';
import {renderAccessPreview} from '../server/v2/access-preview-ui.mjs';
const node=n=>'node-00000000-0000-0000-0000-00000000000'+n;
const releaseId='release-00000000-0000-0000-0000-000000000001',native='v2-00000000-0000-0000-0000-000000000001';
const nodes=[
 {id:node(1),kind:'course',parent_id:null},{id:node(2),kind:'track',parent_id:node(1)},{id:node(3),kind:'unit',parent_id:node(2)},{id:node(4),kind:'lesson',parent_id:node(3),source_lesson_id:'0-0'},{id:node(5),kind:'track',parent_id:node(1)},{id:node(6),kind:'unit',parent_id:node(5)},{id:node(7),kind:'lesson',parent_id:node(6),source_lesson_id:null}
].map(n=>({...n,archived:false,revision:1,title_ar:'عنوان',title_en:'Title'}));
const features={...defaultDraft().features,catalog:true,lesson_read:true};
const profile=(plan,tracks)=>({...defaultDraft(plan),revision:1,tracks,features,limits:{dailyMinutes:15,monthlyMinutes:200,examAttempts:3}});
const snapshot={schema:1,settings:{revision:1,registration:'open',availability:'available',catalog:'visible',default_locale:'ar'},nodes,legacyPlans:[{id:'paid',active:true}],plans:[{id:native,archived:false}],legacyDigest:'a'.repeat(64),importLinks:[{node_id:node(3),source_kind:'unit',source_key:'0'}],policies:[{policy:profile(null,[node(2)]),link:{legacy:null,native:null}},{policy:profile('paid',[node(5)]),link:{legacy:'paid',native:null}},{policy:profile(native,[node(2),node(5)]),link:{legacy:null,native}}]};
const row=s=>({id:releaseId,digest:snapshotDigest(s),snapshot:s});
const user={id:'student',blocked:0,plan:'paid',expires:2000};
test('immutable candidate validates digest, hierarchy and exact profile link before use',()=>{
 const engine=verifyCandidate(row(snapshot));assert.equal(engine.profiles.get('free').policy.published,true);assert.equal(snapshot.policies[0].policy.published,false);
 assert.throws(()=>verifyCandidate({...row(snapshot),digest:'b'.repeat(64)}),/INTEGRITY_FAILED/);
 const invalid={...snapshot,nodes:nodes.map(n=>n.id===node(3)?{...n,parent_id:node(1)}:n)};
 assert.throws(()=>verifyCandidate(row(invalid)),/PARENT_INVALID/);
 assert.throws(()=>verifyCandidate(row({...snapshot,policies:snapshot.policies.slice(0,1)})),/POLICY_MISSING/);
});
test('legacy paid expiry preserved exactly, expired falls back free, revoked active plan denied',()=>{
 const e=verifyCandidate(row(snapshot)),legacyPlan={id:'paid',active:true};
 const active=effectiveProfile(e,{user,legacyPlan,now:1000});assert.equal(active.key,'plan:paid');assert.equal(active.expires,2000);
 assert.equal(effectiveProfile(e,{user,legacyPlan,now:2000}).key,'free');
 assert.equal(effectiveProfile(e,{user,legacyPlan:{...legacyPlan,active:false},now:1000}).reason,'LEGACY_PLAN_UNAVAILABLE');
 const explicit={uid:user.id,release_id:e.id,mode:'native',profile_key:'plan:'+native,expires_at:3000};
 assert.equal(effectiveProfile(e,{user,legacyPlan,assignment:explicit,now:1000}).key,'plan:'+native);
 assert.equal(effectiveProfile(e,{user,legacyPlan,assignment:{...explicit,release_id:'wrong'},now:1000}).reason,'ASSIGNMENT_INVALID');
});
test('feature, published track and deny-only individual restriction are enforced',()=>{
 const e=verifyCandidate(row(snapshot)),a=effectiveProfile(e,{user:{...user,plan:'',expires:0},legacyPlan:null,now:1000});
 assert.equal(runtimeDecision(e,a,[],'lesson_read','lesson','0-0',1000).allowed,true);
 assert.equal(runtimeDecision(e,a,[],'lesson_read','lesson',node(7),1000).reason,'TRACK_NOT_GRANTED');
 assert.equal(runtimeDecision(e,a,[],'exams','legacy_unit','0',1000).reason,'FEATURE_DISABLED');
 assert.equal(runtimeDecision(e,a,[{feature_key:'lesson_read',denied:true,expires:null}],'lesson_read','lesson','0-0',1000).reason,'OWNER_RESTRICTED');
 assert.equal(runtimeDecision(e,a,[{feature_key:'lesson_read',denied:true,expires:999}],'lesson_read','lesson','0-0',1000).allowed,true);
 assert.equal(runtimeDecision(e,a,[],'lesson_read','lesson','missing',1000).reason,'RESOURCE_UNAVAILABLE');
});
function fixture({enabled=false,pointer=true,revision=1}={}){
 return {prepare(sql){let a=[];return{bind(...v){a=v;return this},async first(){
  if(sql.startsWith('SELECT enabled,revision'))return {enabled,revision};
  if(sql.startsWith('SELECT release_id,config_revision'))return pointer?{release_id:releaseId,config_revision:revision}:null;
  if(sql.startsWith('SELECT id,digest,snapshot'))return row(snapshot);
  if(sql.startsWith('SELECT id,digest FROM v2_release_candidates'))return {id:releaseId,digest:row(snapshot).digest};
  if(sql.includes("kind='owner'"))return {data:'{"uid":"owner"}'};
  if(sql.startsWith('SELECT id,blocked FROM users'))return {id:a[0],blocked:0};
  if(sql.startsWith('SELECT id,blocked,plan,expires,request'))return {...user,request:''};
  if(sql.includes("kind='plan'"))return {id:'paid',data:'{"active":true}'};
  if(sql.includes('FROM v2_enrollment_reviews'))return {profile_key:'free',mode:'free_on_activation',state:'draft',legacy_plan:'paid',legacy_expires:1999,legacy_request:'',legacy_blocked:0};
  throw Error(sql)
 },async all(){if(sql.includes('FROM v2_release_candidates'))return {results:[{id:releaseId,digest:row(snapshot).digest,created_at:'2026-12-28'}]};if(sql.includes('FROM v2_user_restrictions'))return {results:[]};throw Error(sql)}}}};
}
test('default-off config is legacy; enabled without verified pointer fails closed during integration',async()=>{
 assert.deepEqual(await readRuntimeConfig(fixture()),{enabled:false,revision:1});
 await assert.rejects(readRuntimeConfig(fixture({enabled:true,pointer:false})),/RUNTIME_POINTER_INVALID/);
 const live=await readRuntimeConfig(fixture({enabled:true}));assert.equal(live.engine.id,releaseId);
 assert.equal(learningRuntimeHeld(live,'api/lesson',false),true);assert.equal(learningRuntimeHeld(live,'api/help',false),false);
 assert.equal(learningRuntimeHeld({enabled:false},'api/lesson',false),false);
});
test('owner preview shows actual expiry and stale proposal without granting access',async()=>{
 const v=await readAccessPreview(fixture(),'owner','student',releaseId,1000);
 assert.equal(v.hypothetical,true);assert.equal(v.activated,false);assert.equal(v.selected.expires,2000);assert.equal(v.selected.profile,'plan:paid');assert.equal(v.selected.review.stale,true);
 assert.deepEqual(v.selected.tracks.find(t=>t.id===node(2)).features,[]);
 assert.match(renderAccessPreview(v,'en'),/Hypothetical review/);
 await assert.rejects(readAccessPreview(fixture(),'other','student',releaseId,1000),/OWNER_REQUIRED/);
});
