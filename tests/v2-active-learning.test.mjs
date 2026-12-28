import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotDigest,legacyLessonFingerprint} from '../server/v2/release-candidate.mjs';
import {defaultDraft} from '../server/v2/entitlements.mjs';
import {verifyCandidate,effectiveProfile,learningRuntimeHeld} from '../server/v2/runtime-access.mjs';
import {scopedCurriculum,activeLessonView} from '../server/v2/active-learning.mjs';
const id=n=>'node-00000000-0000-0000-0000-00000000000'+n;
const source={id:'a',title:'Legacy title',info:'Explanation',src:'print(1)',solution:'SECRET',q:'Q',answer:'SECRET'};
const rows=[
 {id:id(1),kind:'course',parent_id:null},{id:id(2),kind:'track',parent_id:id(1)},{id:id(3),kind:'unit',parent_id:id(2)},{id:id(4),kind:'lesson',parent_id:id(3),source_lesson_id:'a'},
 {id:id(5),kind:'lesson',parent_id:id(3),source_lesson_id:null,body_ar:'شرح',body_en:'New explanation',example_code:'print(2)'},
 {id:id(6),kind:'track',parent_id:id(1)},{id:id(7),kind:'unit',parent_id:id(6)},{id:id(8),kind:'lesson',parent_id:id(7),source_lesson_id:null,body_en:'Other'}
].map(n=>({...n,archived:false,revision:1,position:0,title_ar:'عنوان',title_en:'Title'}));
const draft=defaultDraft();draft.revision=1;draft.tracks=[id(2)];draft.features.catalog=true;draft.features.lesson_read=true;
const snap={schema:2,legacyFingerprints:[{id:'a',digest:legacyLessonFingerprint(source,null)}],settings:{revision:1,registration:'open',availability:'available',catalog:'visible',default_locale:'ar'},nodes:rows,legacyPlans:[],plans:[],legacyDigest:'a'.repeat(64),importLinks:[],policies:[{policy:draft,link:{legacy:null,native:null}}]};
const make=s=>verifyCandidate({id:'release-00000000-0000-0000-0000-000000000001',digest:snapshotDigest(s),snapshot:s});
test('active curriculum filters unrelated tracks, maps legacy progress to stable new IDs and includes authored content',()=>{
 const e=make(snap),a=effectiveProfile(e,{user:{id:'s',blocked:0,plan:'',expires:0},legacyPlan:null,now:1000});
 const data=scopedCurriculum(e,a,[],1000,'en',[{kind:'done',item:'a',value:'1'},{kind:'last',item:'current',value:'a'}]);
 assert.equal(data.total,2);assert.equal(data.completed,1);assert.equal(data.units.length,1);assert.equal(data.units[0].lessons[0].id,id(4));assert.equal(data.last,id(4));assert.equal(data.next.id,id(5));assert.equal(data.units[0].lessons.some(l=>l.id===id(8)),false);
 const locked=scopedCurriculum(e,a,[{feature_key:'lesson_read',denied:true,expires:null}],1000,'en');
 assert.equal(locked.total,2);assert.equal(locked.canStudy,false);assert.equal(locked.units[0].lessons.every(l=>!l.canRead),true);
});
test('legacy source must match frozen fingerprint, new authored lesson uses selected language and no answers',()=>{
 const e=make(snap),linked=activeLessonView(e,e.nodes.get(id(4)),source,null,'en');
 assert.equal(linked.info,'Explanation');assert.equal(linked.code,'print(1)');assert.doesNotMatch(JSON.stringify(linked),/SECRET|solution|answer/);
 assert.throws(()=>activeLessonView(e,e.nodes.get(id(4)),{...source,info:'Changed'},null,'en'),/LEGACY_LESSON_CHANGED/);
 assert.throws(()=>activeLessonView(e,e.nodes.get(id(4)),source,{hidden:true},'en'),/LEGACY_LESSON_CHANGED/);
 const v=activeLessonView(e,e.nodes.get(id(5)),null,null,'en');assert.equal(v.info,'New explanation');assert.equal(v.code,'print(2)');
 assert.throws(()=>make({...snap,legacyFingerprints:[]}),/RELEASE_FINGERPRINT_INVALID/);
});
test('only integrated active reader path is admitted; classic and other operations remain held',()=>{
 const e=make(snap),config={enabled:true,engine:e};
 for(const path of ['api/time','learn','dashboard','roadmap','api/v2/learning-catalog','api/v2/lesson','api/v2/learning-progress','api/v2/assessment/start','api/v2/project','api/v2/drafts','portfolio','lab','study','certificates'])assert.equal(learningRuntimeHeld(config,path,false),false);
 for(const path of ['api/lesson','api/catalog','api/exam','api/drafts','api/activity'])assert.equal(learningRuntimeHeld(config,path,false),true);
 assert.equal(learningRuntimeHeld({enabled:true,engine:{schema:1}},'api/time',false),true);
});
