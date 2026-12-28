import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FEATURE_KEYS,defaultDraft,normalizeProfile,selectProfile,decideLearningAccess,checkAllowance,checkExamAttempt} from '../server/v2/entitlements.mjs';
import {readAccessFoundation,renderAccessFoundationBody} from '../server/v2/admin-access.mjs';
const now=1798200000;
const profile=(plan=null)=>({...defaultDraft(plan),revision:1,published:true,tracks:['python-basics'],features:Object.fromEntries(FEATURE_KEYS.map(k=>[k,true])),limits:{dailyMinutes:30,monthlyMinutes:600,examAttempts:3}});
const actor={uid:'student-1',kind:'student',blocked:false};
const user={id:'student-1',blocked:0,plan:'',expires:0};
const resource={trackId:'python-basics',published:true,prerequisitesMet:true};
const input=(extra={})=>({enabled:true,feature:'lesson_read',actor,user,plan:null,now,profile:profile(),platformAllowed:true,resource,...extra});
test('default drafts contain zero grants and disabled v2 always routes to legacy without authorization',()=>{
 const draft=defaultDraft();assert.equal(draft.published,false);assert.ok(Object.values(draft.features).every(v=>v===false));assert.equal(draft.limits.dailyMinutes,0);
 assert.deepEqual(decideLearningAccess(input({enabled:false})),{allowed:false,reason:'LEGACY_POLICY_REQUIRED'});
 assert.equal(decideLearningAccess(input({profile:draft})).reason,'POLICY_UNAVAILABLE');
});
test('strict full-profile normalization rejects invalid or unknown fields',()=>{
 assert.deepEqual(normalizeProfile(profile()),profile());
 for(const invalid of [{...profile(),role:'owner'},{...profile(),tracks:['python-basics','python-basics']},{...profile(),allTracks:true},{...profile(),limits:{dailyMinutes:-1,monthlyMinutes:600,examAttempts:3}},{...profile(),limits:{dailyMinutes:30,monthlyMinutes:10,examAttempts:3}},{...profile(),features:{...profile().features,admin:true}},{...profile(),features:{lesson_read:true}},{...profile(),key:'plan:<invalid>'}])assert.throws(()=>normalizeProfile(invalid),/INVALID/);
});
test('paid assignment, expiry, disabled plan and missing plan fail closed',()=>{
 const paid={...user,plan:'plan-1',expires:now+10};const active={id:'plan-1',active:true};
 assert.equal(selectProfile({user:paid,plan:active,now}),'plan:plan-1');
 assert.equal(selectProfile({user:{...paid,expires:now},plan:active,now}),'free');
 assert.equal(selectProfile({user:paid,plan:{...active,active:false},now}),null);
 assert.equal(selectProfile({user:paid,plan:null,now}),null);
 assert.equal(decideLearningAccess(input({user:paid,plan:active,profile:profile('plan-1')})).allowed,true);
 assert.equal(decideLearningAccess(input({user:paid,plan:active})).reason,'POLICY_UNAVAILABLE');
});
test('account, owner-only boundary, platform and identity validation cannot be bypassed',()=>{
 assert.equal(decideLearningAccess(input()).allowed,true);
 assert.equal(decideLearningAccess(input({actor:{...actor,kind:'owner'}})).allowed,false);
 assert.equal(decideLearningAccess(input({actor:{...actor,blocked:true}})).reason,'ACCOUNT_BLOCKED');
 assert.equal(decideLearningAccess(input({user:{...user,id:'other'}})).reason,'IDENTITY_MISMATCH_OR_BLOCKED');
 assert.equal(decideLearningAccess(input({user:{...user,blocked:1}})).allowed,false);
 assert.equal(decideLearningAccess(input({platformAllowed:false})).reason,'PLATFORM_DISABLED');
 assert.equal(decideLearningAccess(input({feature:'admin'})).allowed,false);
});
test('features, unpublished lessons, prerequisites and track boundaries are mandatory',()=>{
 assert.equal(decideLearningAccess(input({profile:{...profile(),features:{...profile().features,lesson_read:false}}})).reason,'FEATURE_DISABLED');
 assert.equal(decideLearningAccess(input({resource:{...resource,published:false}})).reason,'RESOURCE_UNAVAILABLE');
 assert.equal(decideLearningAccess(input({resource:{...resource,prerequisitesMet:false}})).reason,'PREREQUISITES_REQUIRED');
 assert.equal(decideLearningAccess(input({resource:{...resource,trackId:'private-track'}})).reason,'TRACK_NOT_GRANTED');
 assert.equal(decideLearningAccess(input({feature:'catalog',resource:null})).reason,'RESOURCE_REQUIRED');
 assert.equal(decideLearningAccess(input({profile:{...profile(),allTracks:true,tracks:[]},resource:{...resource,trackId:'published-track'}})).allowed,true);
});
test('individual restrictions never override a plan to grant more access',()=>{
 const override={uid:actor.uid,feature:'lesson_read',denied:true,expires:0};
 assert.equal(decideLearningAccess(input({override})).reason,'OWNER_RESTRICTED');
 assert.equal(decideLearningAccess(input({override:{...override,expires:now}})).allowed,true);
 assert.equal(decideLearningAccess(input({override:{...override,uid:'other'}})).reason,'INVALID_OVERRIDE');
 assert.equal(decideLearningAccess(input({override:{...override,denied:false}})).reason,'INVALID_OVERRIDE');
});
test('daily/monthly allowance and exam attempts are bounded preflight only',()=>{
 assert.equal(checkAllowance(profile(),{dailySeconds:1785,monthlySeconds:2000},15).allowed,true);
 assert.equal(checkAllowance(profile(),{dailySeconds:1799,monthlySeconds:2000},15).reason,'DAILY_LIMIT');
 assert.equal(checkAllowance(profile(),{dailySeconds:100,monthlySeconds:35990},15).reason,'MONTHLY_LIMIT');
 assert.equal(checkAllowance(profile(),{dailySeconds:100,monthlySeconds:0},15).reason,'USAGE_UNKNOWN');
 assert.equal(checkAllowance(profile(),{dailySeconds:0,monthlySeconds:0},120).allowed,false);
 assert.equal(checkAllowance({...profile(),limits:{dailyMinutes:null,monthlyMinutes:null,examAttempts:null}},{dailySeconds:60,monthlySeconds:1000},15).reason,'ALLOWANCE_PREFLIGHT_ONLY');
 assert.equal(checkExamAttempt(profile(),2).allowed,true);assert.equal(checkExamAttempt(profile(),3).reason,'EXAM_ATTEMPT_LIMIT');
});
test('owner foundation snapshot is read only and escapes plan data',async()=>{
 const calls=[];
 const db={prepare(sql){calls.push(sql);return {async first(){return {enabled:false,revision:0}},async all(){return {results:[{profile_key:'free',revision:0,published:false,enabled_features:0,daily_minutes:0}]}}}}};
 const state=await readAccessFoundation(db,[{id:'p',name:'<script>bad</script>',active:true}]);
 assert.equal(state.enabled,false);assert.equal(calls.length,2);assert.ok(calls.every(sql=>sql.startsWith('SELECT')));
 const html=renderAccessFoundationBody(state,'en');assert.match(html,/Legacy authorization remains active/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|<form/);
});
test('foundation migration is additive default-off with a closed free draft and no legacy rewrite',()=>{
 const sql=readFileSync(new URL('../migrations/0005_v2_entitlement_foundation.sql',import.meta.url),'utf8');
 assert.match(sql,/enabled boolean NOT NULL DEFAULT false/);assert.match(sql,/published boolean NOT NULL DEFAULT false/);assert.match(sql,/VALUES\('free',0,0,0\)/);
 assert.doesNotMatch(sql,/\b(?:ALTER|DROP|TRUNCATE|UPDATE)\s+(?:TABLE\s+)?(?:users|records|identities|sessions|usage|attempts)\b/i);
 const service=readFileSync(new URL('../server/service.mjs',import.meta.url),'utf8');
 assert.match(service,/path==='admin\/v2\/access'\|\|path==='api\/admin\/v2\/access'\)\{\s*if\(!admin\)fail/);
 assert.match(service,/if\(post\)fail\('الواجهة للقراءة فقط حاليًا',405\)/);
 assert.doesNotMatch(service,/decideLearningAccess\(/);
});
