import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultDraft} from '../server/v2/entitlements.mjs';
import {verifyCandidate,effectiveProfile} from '../server/v2/runtime-access.mjs';
import {legacyLessonFingerprint,snapshotDigest} from '../server/v2/release-candidate.mjs';
import {unitAllowed,trackAllowed,assertActiveExam,assertActiveProject} from '../server/v2/active-tools.mjs';
const node=n=>'node-00000000-0000-0000-0000-00000000000'+n;
const course={parts:[[{id:'a',title:'A',q:'Q',opts:['1','2','3'],answer:'1'}],[{id:'b',title:'B',q:'Q',opts:['1','2','3'],answer:'2'}]],projects:{0:{desc:'A',starter:'pass'},1:{desc:'B',starter:'pass'}}};
const nodes=[{id:node(1),kind:'course',parent_id:null},{id:node(2),kind:'track',parent_id:node(1)},{id:node(3),kind:'unit',parent_id:node(2)},{id:node(4),kind:'lesson',parent_id:node(3),source_lesson_id:'a'},{id:node(5),kind:'track',parent_id:node(1)},{id:node(6),kind:'unit',parent_id:node(5)},{id:node(7),kind:'lesson',parent_id:node(6),source_lesson_id:'b'}].map(n=>({...n,archived:false,revision:1}));
function ctx(examAttempts=1){
 const p=defaultDraft();p.revision=1;p.tracks=[node(2)];for(const k of ['catalog','exams','projects','lab','drafts'])p.features[k]=true;p.limits.examAttempts=examAttempts;
 const snapshot={schema:2,settings:{revision:1,registration:'open',availability:'available',catalog:'visible',default_locale:'ar'},nodes,policies:[{policy:p,link:{legacy:null,native:null}}],legacyPlans:[],plans:[],legacyDigest:'a'.repeat(64),importLinks:[{node_id:node(3),source_kind:'unit',source_key:'0'},{node_id:node(6),source_kind:'unit',source_key:'1'}],legacyFingerprints:course.parts.flat().map(l=>({id:l.id,digest:legacyLessonFingerprint(l,null)})),projectFingerprints:Object.entries(course.projects).map(([id,v])=>({id,digest:legacyLessonFingerprint(v,null)})),examPolicyFingerprints:[0,1].map(i=>({id:String(i),digest:snapshotDigest({})}))};
 const engine=verifyCandidate({id:'release-00000000-0000-0000-0000-000000000001',digest:snapshotDigest(snapshot),snapshot});
 return {runtime:{engine},account:effectiveProfile(engine,{user:{id:'s',blocked:0,plan:'',expires:0},legacyPlan:null,now:1000}),restrictions:[]};
}
test('active assessment caps override legacy unlimited; question bank cannot cross track or change',()=>{
 const c=ctx();
 assert.equal(assertActiveExam(c,course,0,{},[],[{id:'a'}],1000),1);
 assert.throws(()=>assertActiveExam(c,course,1,{},[],[{id:'b'}],1000),/UNIT_SCOPE_DENIED/);
 assert.throws(()=>assertActiveExam(c,course,0,{threshold:90},[],[{id:'a'}],1000),/ASSESSMENT_POLICY_CHANGED/);
 assert.throws(()=>assertActiveExam(c,course,0,{},[],[{id:'b'}],1000),/ASSESSMENT_MAPPING_CHANGED/);
 assert.throws(()=>assertActiveExam(ctx(0),course,0,{},[],[{id:'a'}],1000),/ATTEMPT_LIMIT_REACHED/);
});
test('project fingerprint and combined lab/project/draft scopes fail closed',()=>{
 const c=ctx();assert.equal(unitAllowed(c,0,['catalog','projects','lab','drafts'],1000),true);assert.equal(trackAllowed(c,['catalog','lab'],1000),true);
 assert.doesNotThrow(()=>assertActiveProject(c,course,'0',null,1000));assert.throws(()=>assertActiveProject(c,course,'1',null,1000),/UNIT_SCOPE_DENIED/);
 assert.throws(()=>assertActiveProject(c,course,'0',{desc:'Changed'},1000),/PROJECT_SOURCE_CHANGED/);
 c.restrictions=[{feature_key:'lab',denied:true,expires:null}];assert.equal(trackAllowed(c,['catalog','lab'],1000),false);
});
