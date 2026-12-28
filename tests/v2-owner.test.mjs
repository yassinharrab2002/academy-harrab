import test from 'node:test';
import assert from 'node:assert/strict';
import {studentDirectoryQuery,encodeStudentCursor,decodeStudentCursor,readStudentDirectory,readOwnerOverview} from '../server/v2/owner-directory.mjs';
import {saveEnrollmentReview,normalizeEnrollmentReview} from '../server/v2/enrollment-review.mjs';
import {renderOwnerOverview,renderStudentDirectory,enrollmentReviewScript} from '../server/v2/owner-ui.mjs';
import {DraftPolicyError} from '../server/v2/draft-policy.mjs';
const now=1798200000,day='2026-12-28',base={action:'save',uid:'student',revision:0,reason:'Owner mapping review',profileKey:'plan:legacy',mode:'preserve_existing'};
const code=(status,message)=>e=>e instanceof DraftPolicyError&&e.status===status&&e.message===message;
test('directory bounds and canonical cursors reject malformed input',()=>{
 const c=encodeStudentCursor({joined:123,id:'student'});assert.deepEqual(decodeStudentCursor(c),{joined:123,id:'student'});
 assert.equal(studentDirectoryQuery(new URLSearchParams({limit:'50',q:' literal%_ '})).q,'literal%_');
 for(const query of ['limit=0','limit=100','q=a&q=b','unknown=x','cursor=not-valid'])assert.throws(()=>studentDirectoryQuery(new URLSearchParams(query)),DraftPolicyError);
 assert.throws(()=>encodeStudentCursor({joined:Number.MAX_SAFE_INTEGER,id:'s'}),DraftPolicyError);
});
test('student listing is bound, paginated, owner excluded and does not select secrets',async()=>{
 let sql,args;
 const db={prepare(s){sql=s;return {bind(...a){args=a;return this},async all(){return {results:[{id:'one',joined:3,email:'a@example.org'},{id:'two',joined:2,email:'b@example.org'},{id:'three',joined:1,email:'c@example.org'}]}}}}};
 const q=new URLSearchParams({q:"x%' OR 1=1",limit:'2'});const page=await readStudentDirectory(db,'owner',day,q);
 assert.equal(page.students.length,2);assert.deepEqual(decodeStudentCursor(page.nextCursor),{joined:2,id:'two'});
 assert.equal(args[1],'owner');assert.equal(args[2],q.get('q'));assert.equal(args[3],3);
 assert.match(sql,/WHERE u.id<>\?/);assert.doesNotMatch(sql,/OR 1=1|identities|secret|sessions/);
});
test('owner overview renders real metrics, zero allowed and no fake activity',async()=>{
 const db={prepare(sql){return {bind(){return this},async first(){return sql.includes('COUNT(')||sql.startsWith('SELECT count(')?{students:2,active_students:1,active_paid:0,blocked_students:1,pending_requests:1,study_seconds:120}:{commercial_drafts:0,policy_drafts:1,enrollment_drafts:0,enabled:false}}}}};
 const overview=await readOwnerOverview(db,'owner',day,now);assert.equal(overview.metrics.active_paid,0);
 assert.match(renderOwnerOverview(overview,'en'),/Owner control center/);
 assert.match(renderStudentDirectory({students:[],q:'<script>',limit:25,nextCursor:null},'en'),/&lt;script&gt;/);
});
function fixture({blocked=0,enabled=false,failAudit=false,expiry=now+1000}={}){
 const legacy={id:'student',plan:'legacy',expires:expiry,request:'pending',blocked};let state={review:null,audit:[]};
 return {legacy,snapshot:()=>structuredClone(state),async withTransaction(fn){
  const w=structuredClone(state);const tx={prepare(sql){let a=[];return {bind(...v){a=v;return this},async first(){
   if(sql.startsWith('SELECT enabled'))return {enabled};
   if(sql.startsWith('SELECT data FROM records')&&sql.includes("kind='owner'"))return {data:'{"uid":"owner"}'};
   if(sql.startsWith('SELECT id,blocked'))return {id:a[0],blocked:0};
   if(sql.startsWith('SELECT id,plan,expires'))return a[0]===legacy.id?{...legacy}:undefined;
   if(sql.startsWith('SELECT revision,state'))return w.review;
   if(sql.startsWith('SELECT profile_key,plan_id,draft_plan_id')){
    if(a[0]==='free')return {profile_key:'free',plan_id:null,draft_plan_id:null,published:false};
    if(a[0]==='plan:legacy')return {profile_key:a[0],plan_id:'legacy',draft_plan_id:null,published:false};
    if(a[0]==='plan:v2-native')return {profile_key:a[0],plan_id:null,draft_plan_id:'v2-native',published:false};
   }
   if(sql.startsWith('SELECT data FROM records')&&sql.includes("kind='plan'"))return {data:'{"active":true,"days":30}'};
   if(sql.startsWith('SELECT archived,duration_days'))return {archived:false,duration_days:45};
   if(sql.startsWith('INSERT INTO v2_enrollment_reviews')||sql.startsWith('UPDATE v2_enrollment_reviews SET profile_key')){
    const [profileKey,mode,duration,preserved,plan,expires,request,blocked,revision]=a;
    w.review={profileKey,mode,duration,preserved,plan,expires,request,blocked,revision,state:'draft'};return {revision};
   }
   if(sql.startsWith("UPDATE v2_enrollment_reviews SET state='cancelled'")){w.review.state='cancelled';w.review.revision=a[0];return {revision:a[0]}}
   throw Error('unexpected read');
  },async run(){assert.match(sql,/^INSERT INTO v2_policy_audit/);if(failAudit)throw Error('audit fail');w.audit.push(a);return {rowCount:1}}}}};
 const r=await fn(tx);state=w;return r;
 }};
}
test('preserve-existing review keeps expiry exact and legacy subscription unchanged',async()=>{
 const db=fixture(),before=structuredClone(db.legacy);
 const r=await saveEnrollmentReview(db,'owner',base,now);assert.deepEqual(r,{uid:'student',revision:1,state:'draft',activated:false});
 assert.equal(db.snapshot().review.preserved,before.expires);assert.equal(db.snapshot().review.duration,null);
 assert.deepEqual(db.legacy,before);
 await assert.rejects(saveEnrollmentReview(db,'owner',base,now),code(409,'STALE_REVISION'));
 const cancelled=await saveEnrollmentReview(db,'owner',{action:'cancel',uid:'student',revision:1,reason:'Cancel review'},now);
 assert.equal(cancelled.state,'cancelled');assert.equal(db.snapshot().audit.length,2);assert.deepEqual(db.legacy,before);
});
test('native term uses owner plan duration only at future activation; free grants nothing now',async()=>{
 const db=fixture();
 const newPlan={...base,profileKey:'plan:v2-native',mode:'start_on_activation'};
 await saveEnrollmentReview(db,'owner',newPlan,now);
 assert.equal(db.snapshot().review.duration,45);assert.equal(db.snapshot().review.preserved,null);
 await saveEnrollmentReview(db,'owner',{...base,revision:1,profileKey:'free',mode:'free_on_activation'},now);
 assert.equal(db.snapshot().review.duration,null);assert.equal(db.legacy.plan,'legacy');
});
test('ownership, blocked account, expired preserve, invalid intent and audit failure deny without state changes',async()=>{
 assert.throws(()=>normalizeEnrollmentReview({...base,mode:'free_on_activation'}),code(400,'INVALID_ENROLLMENT_TARGET'));
 assert.throws(()=>normalizeEnrollmentReview({...base,expires:now+999}),code(400,'INVALID_ENROLLMENT_REVIEW'));
 for(const [db,actor,expected] of [[fixture(),'other',code(403,'OWNER_REQUIRED')],[fixture({blocked:1}),'owner',code(409,'STUDENT_BLOCKED')],[fixture({enabled:true}),'owner',code(409,'DRAFT_WRITES_DISABLED')],[fixture({expiry:now}),'owner',code(409,'PRESERVE_REQUIRES_CURRENT_PLAN')],[fixture({failAudit:true}),'owner',/audit fail/]]){
  const before=db.snapshot();await assert.rejects(saveEnrollmentReview(db,actor,base,now),expected);assert.deepEqual(db.snapshot(),before);
 }
 assert.throws(()=>normalizeEnrollmentReview({...base,uid:'<bad>'}),DraftPolicyError);
 new Function(enrollmentReviewScript);
 assert.match(enrollmentReviewScript,/credentials:'same-origin'/);
 assert.doesNotMatch(enrollmentReviewScript,/localStorage|\/publish|\/activate/);
});
