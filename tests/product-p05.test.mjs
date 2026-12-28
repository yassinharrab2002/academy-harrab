import test from 'node:test';import assert from 'node:assert/strict';
import {readAdminProduct,curriculumLocalization} from '../server/product/admin-intelligence.mjs';
import {renderAdminProduct,adminTitles} from '../server/product/admin-intelligence-ui.mjs';
import {learnerTextFingerprint} from '../server/v2/lesson-localization.mjs';
import {renderStudioDocument} from '../server/studio-shell.mjs';
const day='2026-12-28',now=1798459200,course={parts:[[{id:'a',title:'درس',info:'شرح'},{id:'b',title:'English'}]]};
test('translation coverage is source-bound and paginated',()=>{
 let m=curriculumLocalization(course);assert.equal(m.total,2);assert.equal(m.english,1);
 const l=course.parts[0][0];const translated={...course,translations:{en:{lessons:{a:{source:learnerTextFingerprint(l),text:{title:'Lesson',info:'Explanation',depth:'',tip:'',task:''}}}}}};
 assert.equal(curriculumLocalization(translated).english,2);translated.translations.en.lessons.a.source='stale';assert.equal(curriculumLocalization(translated).english,1);
});
test('admin model independently checks owner before any privileged query',async()=>{
 let n=0;const db={prepare(sql){n++;assert.match(sql,/kind='owner'.*blocked=0/);return {bind(){return this},async first(){return null}}}};
 for(const section of Object.keys(adminTitles))await assert.rejects(readAdminProduct(db,'student',{section,day,now,course}),/OWNER_REQUIRED/);
 assert.equal(n,6);
});
test('owner pages show explicit limits and no simulated execution metrics',()=>{
 const m={workspaces:1,updated:2,versions:3,legacy:4};for(const locale of ['ar','en']){
 const body=renderAdminProduct('lab',m,locale);assert.match(body,/data-owner-product="lab"/);assert.doesNotMatch(body,/\b1296\b/);
 const html='<!doctype html><html><head><title>Test</title></head><body><main>'+body+'</main></body></html>';
 assert.match(renderStudioDocument(html,'/admin/product/lab',{signedIn:true,ownerAccess:true,locale}),/aria-current="page"/);
 assert.equal(renderStudioDocument(html,'/admin/product/lab',{signedIn:true,ownerAccess:false,locale}),null);
 }
});

test('telemetry accepts only explicit consent, result and bounded duration; owner controls are explicit',async()=>{
 const {normalizeReport}=await import('../server/product/ide-telemetry.mjs');
 assert.deepEqual(normalizeReport({mode:'run',ok:true,durationMs:100,consented:true}),{runs:1,tests:0,failures:0,duration:100});
 for(const v of [{mode:'run',ok:true,durationMs:100,consented:false},{mode:'run',ok:true,durationMs:60001,consented:true},{mode:'trace',ok:true,durationMs:100,consented:true},{mode:'run',ok:true,durationMs:100,consented:true,code:'private'}])assert.throws(()=>normalizeReport(v),/INVALID_TELEMETRY/);
 const html=renderAdminProduct('lab',{workspaces:0,updated:0,versions:0,legacy:0,projects:0,project_versions:0,telemetry:{enabled:false,revision:0}},'en');
 assert.match(html,/Enable optional reporting/);assert.match(html,/data-owner-telemetry/);assert.doesNotMatch(html,/Lab executions/);
});

test('notification pages render only plain text, explicit publishing and read actions',async()=>{
 const {renderOwnerNotices,renderStudentNotices,noticesScript}=await import('../server/product/notices-ui.mjs');
 const n={id:'notice-x',titleAr:'عنوان',titleEn:'<notice>',bodyAr:'نص',bodyEn:'<script>not code</script>',state:'draft',revision:1,start:1000,end:2000,template:false,read:false};
 const owner=renderOwnerNotices([n],'en',1000);assert.match(owner,/&lt;notice&gt;/);assert.match(owner,/data-notice-action="publish"/);assert.doesNotMatch(owner,/<script>not code/);
 const student=renderStudentNotices([n],'en');assert.match(student,/data-notice-mark/);assert.doesNotMatch(student,/data-notice-action|<script>not code/);new Function(noticesScript);
});

test('authentication observations retain only bounded aggregate events within 24 hourly buckets',async()=>{
 const {noteAuthEvent,authObservationSummary}=await import('../server/product/security-observations.mjs');
 const base=Date.parse('2026-12-28T12:00:00Z');noteAuthEvent('login_invalid',base);noteAuthEvent('login_success',base+1000);noteAuthEvent('private@example.invalid',base);
 const old=authObservationSummary(base+1000);assert.equal(old.login_invalid,1);assert.equal(old.login_success,1);assert.doesNotMatch(JSON.stringify(old),/example.invalid/);
 const later=authObservationSummary(base+24*3600000);assert.equal(later.login_invalid,0);
});

test('media library accepts bounded safe file signatures only and downloads private files',async()=>{
 const {inspectMedia,MEDIA_LIMIT}=await import('../server/product/media-library.mjs');
 assert.equal(inspectMedia('notes.txt',Buffer.from('Hello')).mime,'text/plain');
 assert.throws(()=>inspectMedia('../notes.txt',Buffer.from('x')),/INVALID_MEDIA/);
 assert.throws(()=>inspectMedia('page.html',Buffer.from('<script>unsafe</script>')),/UNSUPPORTED_MEDIA/);
 assert.throws(()=>inspectMedia('fake.png',Buffer.from('fake')),/UNSUPPORTED_MEDIA/);
 assert.throws(()=>inspectMedia('large.txt',Buffer.alloc(MEDIA_LIMIT+1)),/INVALID_MEDIA/);
 const {renderMediaLibrary,mediaLibraryScript}=await import('../server/product/media-library-ui.mjs');
 const html=renderMediaLibrary({files:[{id:'media-a',sha256:'a'.repeat(64),filename:'notes.txt',mime:'text/plain',bytes:5}],limit:MEDIA_LIMIT,quota:2*MEDIA_LIMIT,count:1,bytes:5},'en');assert.match(html,/api\/admin\/product\/media-download/);assert.match(html,/remain owner-only/);new Function(mediaLibraryScript);
});

test('scheduled publication allows only editorial changes to the identical release structure',async()=>{
 const {contentOnlyCompatible}=await import('../server/v2/activation.mjs');
 const {renderContentSchedule,contentScheduleScript}=await import('../server/product/content-schedule-ui.mjs');
 const old={schema:2,settings:{availability:'available'},nodes:[{id:'node-a',kind:'lesson',parent_id:'unit',source_lesson_id:'a',archived:false,position:1,revision:1,title_ar:'درس'}],plans:[],policies:[{features:['catalog']}]};
 assert.equal(contentOnlyCompatible(old,{...old,nodes:[{...old.nodes[0],title_ar:'درس جديد',position:2,revision:2}]}),true);
 for(const next of [{...old,settings:{availability:'maintenance'}},{...old,nodes:[{...old.nodes[0],parent_id:'elsewhere'}]},{...old,nodes:[...old.nodes,{id:'new'}]},{...old,nodes:[{...old.nodes[0],new_permission:'grant'}]},{...old,policies:[{features:['exams']}]}])assert.equal(contentOnlyCompatible(old,next),false);
 assert.match(renderContentSchedule(null,null,[],'en',1798459200),/Scheduled content publication/);new Function(contentScheduleScript);
});

test('backup status is never invented: verified schema, freshness and explicit restore required',async()=>{
 const {validateBackupStatus,readBackupStatus}=await import('../server/product/backup-status.mjs');
 const now=1798459200,ok={schema:1,verified_at:now,migrations:11,artifact_sha256:'a'.repeat(64),encrypted_bytes:120000,restore_verified:true};
 assert.equal(validateBackupStatus(ok,now,11).state,'verified');assert.equal(validateBackupStatus(ok,now,10).state,'stale');assert.equal(validateBackupStatus(ok,now+49*3600,11).state,'stale');
 assert.equal(validateBackupStatus({...ok,restore_verified:false},now,11).state,'unverified');assert.equal(validateBackupStatus({...ok,verified_at:now+600},now,11).state,'unverified');
 assert.equal((await readBackupStatus(now,11)).state,'unverified');
});
