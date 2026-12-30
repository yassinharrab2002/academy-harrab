import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,copyFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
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
 const db={prepare(sql){calls.push(sql);return {async first(){return {enabled:false,revision:0}},async all(){return {results:sql.startsWith('SELECT p.profile_key')?[{profile_key:'free',plan_id:null,revision:0,published:false,all_tracks:false,enabled_features:0,daily_minutes:0,monthly_minutes:0,exam_attempts:0}]:[]}}}}};
 const state=await readAccessFoundation(db,[{id:'p',name:'<script>bad</script>',active:true}]);
 assert.equal(state.enabled,false);assert.equal(calls.length,5);assert.ok(calls.every(sql=>sql.startsWith('SELECT')));
 const html=renderAccessFoundationBody(state,'en');assert.match(html,/Legacy authorization remains active/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/<form action="\/api\/admin\/v2\/access\/draft"/);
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

test('actual owner-only service route works against a strictly read-only synthetic database',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'academy-v2-route-'));
 try{
  await mkdir(join(dir,'v2'));await mkdir(join(dir,'product'));
  for(const name of ['service.mjs','public-seo.mjs','five-axis-content.mjs','i18n.mjs','ecosystem-ui.mjs','academy-design.mjs','studio-shell.mjs','brand-motion.mjs','studio-operations.mjs','product/learner-insights.mjs','product/learner-dashboard.mjs','product/developer-profile.mjs','product/developer-profile-ui.mjs','product/ide-ui.mjs','product/ide-tutor.mjs','product/ide-packages.mjs','product/ide-runtime.mjs','product/ide-assets.mjs','product/ide-storage.mjs','product/lesson-studio.mjs','product/challenges.mjs','product/admin-intelligence.mjs','product/admin-intelligence-ui.mjs','product/curriculum-builder.mjs','product/ide-telemetry.mjs','product/study-calendar.mjs','product/reference-en.mjs','product/notices.mjs','product/notices-ui.mjs','product/security-observations.mjs','product/media-library.mjs','product/media-library-ui.mjs','product/content-schedule-ui.mjs','product/backup-status.mjs','product/auth-ui.mjs','v2/lab-runtime.mjs','v2/lesson-localization.mjs','v2/admin-access.mjs','v2/entitlements.mjs','v2/draft-policy.mjs','v2/commercial-plans.mjs','v2/commercial-ui.mjs','v2/enrollment-review.mjs','v2/owner-directory.mjs','v2/owner-ui.mjs','v2/curriculum-draft.mjs','v2/curriculum-read.mjs','v2/curriculum-ui.mjs','v2/platform-settings.mjs','v2/platform-settings-ui.mjs','v2/release-candidate.mjs','v2/release-ui.mjs','v2/curriculum-import.mjs','v2/curriculum-import-ui.mjs','v2/student-learning.mjs','v2/student-learning-ui.mjs','v2/lesson-reader.mjs','v2/lesson-reader-ui.mjs','v2/lab-ui.mjs','v2/assessment.mjs','v2/assessment-localization.mjs','v2/assessment-ui.mjs','v2/project-workspace.mjs','v2/project-ui.mjs','v2/runtime-access.mjs','v2/access-preview-ui.mjs','v2/study-lease.mjs','v2/active-learning.mjs','v2/active-tools.mjs','v2/study-tools.mjs','v2/study-tools-ui.mjs','v2/public-runtime.mjs','v2/activation.mjs','v2/subscriptions.mjs','v2/owner-step-up.mjs','v2/release-control-ui.mjs','v2/support-ui.mjs','totp.mjs'])await copyFile(new URL('../server/'+name,import.meta.url),join(dir,name));
  await writeFile(join(dir,'content.mjs'),'export default '+JSON.stringify({assets:{'index.html':'<!doctype html><html><head></head><body><a href="#home">Academy</a></body></html>','motion.js':'<div class="universe"><i></i></div>'},course:{parts:[[{id:'a'}]]}}));
  const {serve}=await import(pathToFileURL(join(dir,'service.mjs')).href);
  const executed=[];
  const db={prepare(sql){
   assert.match(sql,/^SELECT /);executed.push(sql);
   let args=[];
   return {bind(...v){args=v;return this},
    async all(){
     if(sql.startsWith('SELECT id,data FROM records WHERE kind='))return {results:args[0]==='owner'?[{id:'primary',data:JSON.stringify({uid:'owner-id'})}]:[]};
     if(sql.startsWith('SELECT p.profile_key'))return {results:[{profile_key:'free',plan_id:null,revision:0,published:false,all_tracks:false,enabled_features:0,daily_minutes:0,monthly_minutes:0,exam_attempts:0}]};
     if(sql.includes("FROM records WHERE kind='project'")||sql.includes('FROM drafts WHERE uid=')||sql.includes('FROM ide_project_workspaces WHERE uid=')||sql.includes('FROM attempts WHERE uid=')||sql.startsWith("SELECT id,data FROM records WHERE kind='exam'")||sql.startsWith('SELECT id,data::jsonb->')||sql.includes('FROM activity WHERE uid=')||sql.includes('FROM usage WHERE uid='))return {results:[]};
     if(sql.startsWith('SELECT id,title_ar,title_en FROM v2_curriculum_nodes'))return {results:[]};
     if(sql.startsWith('SELECT revision,saved_at FROM v2_platform_settings_versions'))return {results:[]};
     if(sql.startsWith('SELECT profile_key,feature_key')||sql.startsWith('SELECT profile_key,track_id')||sql.startsWith('SELECT id,name,description,currency,price_minor'))return {results:[]};
     throw Error('Unexpected all query')
    },
    async first(){
     if(sql.startsWith('SELECT revision,registration,availability,catalog,default_locale,notice_ar,notice_en'))return {revision:0,registration:'closed',availability:'maintenance',catalog:'hidden',default_locale:'ar',notice_ar:'',notice_en:''};
     if(sql.startsWith('SELECT count(*)::int attempts'))return {attempts:0,passed_units:0};
     if(sql.startsWith('SELECT * FROM usage WHERE uid='))return {spent:0,until:0};
     if(sql.startsWith('SELECT * FROM users WHERE id='))return {id:args[0],blocked:0,plan:'',expires:0,bonus:0};
     if(sql.startsWith('SELECT enabled,revision FROM v2_access_config')||sql.startsWith('SELECT enabled FROM v2_access_config'))return {enabled:false,revision:0};
     throw Error('Unexpected first query')
    }
   }
  }};
  const origin='https://academy.example.org';
  const owner={userId:'owner-id',email:'owner@example.org'},student={userId:'student-id',email:'student@example.org'};
  const guest=await serve(new Request(origin+'/admin/v2/access'),db,null);assert.equal(guest.status,302);
  const denied=await serve(new Request(origin+'/api/admin/v2/access'),db,student);assert.equal(denied.status,403);
  const allowed=await serve(new Request(origin+'/admin/v2/access?lang=en'),db,owner);assert.equal(allowed.status,200);assert.match(await allowed.text(),/Access and plan control/);
  const api=await serve(new Request(origin+'/api/admin/v2/access'),db,owner);assert.equal(api.status,200);assert.equal((await api.json()).enabled,false);
  const post=await serve(new Request(origin+'/api/admin/v2/access',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{"enabled":true}'}),db,owner);assert.equal(post.status,405);
  const deniedWrite=await serve(new Request(origin+'/api/admin/v2/access/draft',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{}'}),db,student);assert.equal(deniedWrite.status,403);
  const commercialGuest=await serve(new Request(origin+'/api/admin/v2/plans'),db,student);assert.equal(commercialGuest.status,403);
  const commercial=await serve(new Request(origin+'/admin/v2/plans?lang=en'),db,owner);assert.equal(commercial.status,200);assert.match(await commercial.text(),/Plans and pricing/);
  const deniedEnrollment=await serve(new Request(origin+'/api/admin/v2/enrollment-review',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{}'}),db,student);assert.equal(deniedEnrollment.status,403);
  const deniedDirectory=await serve(new Request(origin+'/api/admin/v2/students'),db,student);assert.equal(deniedDirectory.status,403);
  assert.equal((await serve(new Request(origin+'/admin/v2/overview'),db,null)).status,302);
  const deniedContent=await serve(new Request(origin+'/api/admin/v2/curriculum',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{}'}),db,student);assert.equal(deniedContent.status,403);
  assert.equal((await serve(new Request(origin+'/admin/v2/curriculum'),db,null)).status,302);
  assert.equal((await serve(new Request(origin+'/admin/v2/platform-settings'),db,null)).status,302);
  assert.equal((await serve(new Request(origin+'/api/admin/v2/platform-settings'),db,student)).status,403);
  const settings=await serve(new Request(origin+'/admin/v2/platform-settings?lang=en'),db,owner);
  assert.equal(settings.status,200);assert.match(await settings.text(),/Platform and access settings/);
  const settingApi=await serve(new Request(origin+'/api/admin/v2/platform-settings'),db,owner);
  assert.equal((await settingApi.json()).draft.registration,'closed');
  assert.equal((await serve(new Request(origin+'/api/admin/v2/platform-settings',{method:'POST',headers:{origin:'https://other.example','Content-Type':'application/json'},body:'{}'}),db,owner)).status,403);
  assert.equal((await serve(new Request(origin+'/admin/v2/releases'),db,null)).status,302);
  assert.equal((await serve(new Request(origin+'/api/admin/v2/releases'),db,student)).status,403);
  assert.equal((await serve(new Request(origin+'/admin/v2/curriculum-import'),db,null)).status,302);
  assert.equal((await serve(new Request(origin+'/api/admin/v2/curriculum-import'),db,student)).status,403);
  assert.equal((await serve(new Request(origin+'/dashboard'),db,null)).status,302);
  const dash=await serve(new Request(origin+'/dashboard?lang=en'),db,student);assert.equal(dash.status,200);assert.match(await dash.text(),/data-product-dashboard/);
  const roadmap=await serve(new Request(origin+'/roadmap?lang=en'),db,student);assert.equal(roadmap.status,200);assert.match(await roadmap.text(),/data-learning-roadmap/);
  assert.equal((await serve(new Request(origin+'/learn'),db,null)).status,302);
  const reader=await serve(new Request(origin+'/learn?lesson=a&lang=en'),db,student);assert.equal(reader.status,200);assert.match(await reader.text(),/data-lesson-reader/);
  assert.equal((await serve(new Request(origin+'/api/v2/lesson?id=a'),db,student)).status,402);
  assert.equal((await serve(new Request(origin+'/api/v2/learning-catalog'),db,student)).status,402);
  assert.equal((await serve(new Request(origin+'/lab'),db,null)).status,302);
  const lab=await serve(new Request(origin+'/lab?lang=en'),db,student);assert.equal(lab.status,200);assert.match(await lab.text(),/data-python-lab/);
  assert.equal((await serve(new Request(origin+'/exams'),db,null)).status,302);
  const exams=await serve(new Request(origin+'/exams?lang=en'),db,student);assert.equal(exams.status,200);assert.match(await exams.text(),/data-assessment-center/);
  assert.equal((await serve(new Request(origin+'/api/v2/assessment/start',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{\"unit\":0}'}),db,student)).status,402);
  assert.equal((await serve(new Request(origin+'/portfolio'),db,null)).status,302);
  const portfolio=await serve(new Request(origin+'/portfolio?lang=en'),db,student);assert.equal(portfolio.status,200);assert.match(await portfolio.text(),/data-project-overview/);
  assert.equal((await serve(new Request(origin+'/api/v2/drafts?id=lab'),db,student)).status,402);
  assert.equal((await serve(new Request(origin+'/admin/v2/access-preview?uid=student-id'),db,null)).status,302);
  assert.equal((await serve(new Request(origin+'/api/admin/v2/access-preview?uid=student-id'),db,student)).status,403);
  assert.equal((await serve(new Request(origin+'/study'),db,null)).status,302);
  const study=await serve(new Request(origin+'/study?lang=en'),db,student);assert.equal(study.status,200);assert.match(await study.text(),/data-study-hub/);
  const library=await serve(new Request(origin+'/library?lang=en'),db,student);assert.equal(library.status,200);assert.match(await library.text(),/Learning library/);
  const reference=await serve(new Request(origin+'/reference?id=0&lang=en'),db,student);assert.equal(reference.status,200);const translatedReference=await reference.text();assert.match(translatedReference,/Variables and types/);assert.match(translatedReference,/Check your understanding/);assert.match(translatedReference,/referenceQuiz/);
  assert.ok(executed.every(sql=>sql.startsWith('SELECT ')));
 }finally{await rm(dir,{recursive:true,force:true})}
});
