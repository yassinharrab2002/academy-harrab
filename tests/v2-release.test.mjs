import test from 'node:test';
import assert from 'node:assert/strict';
import {examineCandidate,snapshotDigest,reviewRelease} from '../server/v2/release-candidate.mjs';
import {FEATURE_KEYS} from '../server/v2/entitlements.mjs';
import {renderReleaseReview,releaseReviewScript} from '../server/v2/release-ui.mjs';
const ids=[1,2,3,4].map(n=>'node-00000000-0000-0000-0000-00000000000'+n);
const parts=[[{id:'l1',title:'Lesson',body:'Original'}]];
const nodes=['course','track','unit','lesson'].map((kind,i)=>({id:ids[i],kind,parent_id:i?ids[i-1]:null,position:0,source_lesson_id:i===3?'l1':null,title_ar:'عنوان',title_en:'Title',body_ar:'',body_en:'',archived:false,revision:'1'}));
const settings={revision:'1',registration:'closed',availability:'available',catalog:'visible',default_locale:'ar',notice_ar:'',notice_en:''};
const profile={profile_key:'free',plan_id:null,draft_plan_id:null,revision:'1',published:false,all_tracks:false,daily_minutes:10,monthly_minutes:100,exam_attempts:1};
const feature_rows=FEATURE_KEYS.map(feature_key=>({profile_key:'free',feature_key,enabled:['catalog','lesson_read'].includes(feature_key)}));
const track_rows=[{profile_key:'free',track_id:ids[1]}];
const data={settings,nodes,plans:[],profiles:[{...profile,feature_rows,track_rows}],legacyPlans:[],inventory:[{id:'l1',hidden:false}],legacyDigest:'a'.repeat(64)};
test('complete hierarchy and full plan profile freeze a deterministic digest',()=>{
 const a=examineCandidate(data);assert.equal(a.report.ready,true);assert.match(a.digest,/^[a-f0-9]{64}$/);
 assert.equal(examineCandidate({...data,nodes:[...nodes].reverse()}).digest,a.digest);
 assert.notEqual(examineCandidate({...data,settings:{...settings,revision:'2'}}).digest,a.digest);
 assert.equal(snapshotDigest({z:1,a:2}),snapshotDigest({a:2,z:1}));
});
test('incomplete hierarchy, removed legacy lesson and obsolete track IDs block preparation',()=>{
 const r=examineCandidate({...data,nodes:nodes.slice(0,3),profiles:[{...profile,feature_rows,track_rows:[{track_id:'track-0'}]}]});
 assert.equal(r.digest,null);for(const key of ['EMPTY_CURRICULUM_BRANCH','LEGACY_LESSONS_NOT_MAPPED','TRACK_POLICY_NEEDS_V2_MAPPING'])assert.ok(r.report.blockers.includes(key));
 const newLesson={...nodes[3],source_lesson_id:null,title_en:'',body_en:''};
 const b=examineCandidate({...data,nodes:[...nodes.slice(0,3),newLesson]});
 assert.ok(b.report.blockers.includes('LESSON_CONTENT_REQUIRED'));assert.ok(b.report.blockers.includes('BILINGUAL_TITLE_REQUIRED'));
});
test('legacy translation fallback applies only to matching imported provenance',()=>{
 const n=nodes.map(x=>({...x,title_en:''}));
 assert.ok(examineCandidate({...data,nodes:n}).report.blockers.includes('BILINGUAL_TITLE_REQUIRED'));
 const links=n.map(x=>({node_id:x.id,source_kind:x.kind,source_key:x.source_lesson_id??'legacy'}));
 assert.equal(examineCandidate({...data,nodes:n,importLinks:links}).report.ready,true);
 links[3].source_key='wrong';
 assert.ok(examineCandidate({...data,nodes:n,importLinks:links}).report.blockers.includes('BILINGUAL_TITLE_REQUIRED'));
});
test('policy missing feature rows or active plan policy is denied',()=>{
 const r=examineCandidate({...data,legacyPlans:[{id:'paid',active:true}],profiles:[{...profile,feature_rows:feature_rows.slice(1),track_rows}]});
 assert.ok(r.report.blockers.includes('PLAN_POLICY_REQUIRED'));assert.ok(r.report.blockers.includes('INVALID_PLAN_POLICY'));
});
function fixture({failAudit=false,enabled=false}={}){
 let saved=null,audit=[];
 const db={get saved(){return saved},get audit(){return audit},async withTransaction(fn){
  let pending=saved,logs=[...audit];
  const tx={prepare(sql){let args=[];return {bind(...x){args=x;return this},async first(){
   if(sql.startsWith('SELECT release_id FROM v2_active_runtime'))return null;
   if(sql.startsWith('SELECT enabled'))return {enabled};
   if(sql.includes("kind='owner'"))return {data:'{"uid":"owner"}'};
   if(sql.startsWith('SELECT id,blocked'))return {blocked:0,id:args[0]};
   if(sql.startsWith('SELECT revision,registration'))return settings;
   if(sql.startsWith('INSERT INTO v2_release_candidates')){if(pending)return null;pending={id:args[0],digest:args[1],snapshot:JSON.parse(args[2])};return {id:pending.id}}
   if(sql.startsWith('SELECT id FROM v2_release_candidates'))return pending;
   throw Error(sql);
  },async all(){
   if(sql.includes('FROM v2_curriculum_import_links'))return {results:[]};
   if(sql.includes('FROM v2_curriculum_nodes'))return {results:structuredClone(nodes)};
   if(sql.includes('FROM v2_plan_drafts'))return {results:[]};
   if(sql.includes('FROM v2_entitlement_profiles'))return {results:[{...profile}]};
   if(sql.includes('FROM v2_feature_rules'))return {results:feature_rows};
   if(sql.includes('FROM v2_track_rules'))return {results:track_rows};
   if(sql.includes('FROM records'))return {results:[]};
   if(sql.includes('FROM v2_release_candidates'))return {results:[]};
   throw Error(sql);
  },async run(){if(sql.includes('release_prepare')){if(failAudit)throw Error('audit');logs.push(args)}else throw Error(sql)}}}};
  const r=await fn(tx);saved=pending;audit=logs;return r;
 }};
 return db;
}
test('owner reviews then prepares exact snapshot, repeated request is idempotent, no activation',async()=>{
 const db=fixture();const r=await reviewRelease(db,'owner',parts);assert.equal(r.ready,true);assert.equal(db.saved,null);
 await assert.rejects(reviewRelease(db,'owner',parts,{digest:'b'.repeat(64),reason:'Prepare exact'}),/STALE/);
 const x=await reviewRelease(db,'owner',parts,{digest:r.digest,reason:'Prepare exact'});
 assert.equal(x.activated,false);assert.equal(x.published,false);assert.equal(db.audit.length,1);assert.equal(snapshotDigest(db.saved.snapshot),r.digest);
 const y=await reviewRelease(db,'owner',parts,{digest:r.digest,reason:'Prepare exact'});assert.equal(y.id,x.id);assert.equal(y.reused,true);assert.equal(db.audit.length,1);
});
test('unauthorized, activation lock and transaction audit failure prevent candidate persistence',async()=>{
 await assert.rejects(reviewRelease(fixture(),'student',parts),/OWNER_REQUIRED/);
 await assert.rejects(reviewRelease(fixture({enabled:true}),'owner',parts),/DRAFT_WRITES_DISABLED/);
 const db=fixture({failAudit:true}),r=await reviewRelease(db,'owner',parts);
 await assert.rejects(reviewRelease(db,'owner',parts,{digest:r.digest,reason:'Prepare'}),/audit/);assert.equal(db.saved,null);
});
test('release UI refuses incomplete candidate and never invokes activation',()=>{
 const r=examineCandidate({...data,nodes:[]});assert.doesNotMatch(renderReleaseReview({...r.report,history:[],digest:r.digest},'en'),/data-release-prepare/);
 const ready=examineCandidate(data);assert.match(renderReleaseReview({...ready.report,history:[],digest:ready.digest},'en'),/data-release-prepare/);
 assert.match(releaseReviewScript,/\/api\/admin\/v2\/releases/);new Function(releaseReviewScript);
});
