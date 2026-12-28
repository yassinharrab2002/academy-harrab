import test from 'node:test';
import assert from 'node:assert/strict';
import {describeImport,buildImport,curriculumImport} from '../server/v2/curriculum-import.mjs';
import {renderCurriculumImport,curriculumImportScript} from '../server/v2/curriculum-import-ui.mjs';
const course={units:[['وحدة 1'],['وحدة 2']],tracks:[['أساسيات'],['متقدم']],parts:[[{id:'0-2',title:'ثاني',answer:'private'},{id:'0-1',title:'أول'}],[{id:'1-0',title:'مرحبا'}]]};
const records=[{kind:'lesson',id:'0-1',data:'{"unit":0,"hidden":true,"title":"مخفي"}'},{kind:'lesson',id:'0-new',data:'{"unit":0,"title":"مخصص"}'},{kind:'unit',id:'1',data:'{"fields":["وحدة محدثة"]}'}];
test('import keeps source order, custom lessons and metadata, never raw answers or hidden lessons',()=>{
 const s=describeImport(course,records);assert.equal(s.visible,3);assert.equal(s.hidden,1);assert.equal(s.units[1].title,'وحدة محدثة');
 assert.deepEqual(s.units[0].lessons.map(x=>x.id),['0-2','0-new']);assert.doesNotMatch(JSON.stringify(s),/private/);
 const plan=buildImport(s,[0,1]);assert.deepEqual(plan.counts,{courses:1,tracks:2,units:2,lessons:3});
 assert.deepEqual(plan.nodes.filter(n=>n.kind==='lesson').map(n=>n.sourceLessonId),['0-2','0-new','1-0']);
 assert.ok(plan.nodes.every(n=>!n.bodyAr&&!n.exampleCode));assert.equal(buildImport(s,[0,1]).digest,plan.digest);
 assert.notEqual(buildImport(s,[-1,-1]).digest,plan.digest);
});
test('bad source and invalid unit assignments cannot import',()=>{
 assert.throws(()=>describeImport({...course,units:[]},records),/INVALID_LEGACY_DIRECTORY/);
 const s=describeImport(course,records);
 for(const x of [[-1],[0,9],[0,'1'],[-2,0]])assert.throws(()=>buildImport(s,x),/INVALID_UNIT_ASSIGNMENTS/);
});
function fixture({existing=0,failAudit=false,enabled=false}={}){
 let state={nodes:[],versions:[],links:[],audit:[],previous:null};
 return {get state(){return structuredClone(state)},async withTransaction(fn){
  const w=structuredClone(state),tx={prepare(sql){let args=[];return{bind(...a){args=a;return this},async first(){
   if(sql.startsWith('SELECT enabled'))return {enabled};
   if(sql.includes("kind='owner'"))return {data:'{"uid":"owner"}'};
   if(sql.startsWith('SELECT id,blocked'))return {blocked:0};
   if(sql.startsWith('SELECT digest,source_digest'))return w.previous;
   if(sql.startsWith('SELECT count(*)'))return {n:existing+w.nodes.length};
   if(sql.startsWith('INSERT INTO v2_curriculum_nodes')){w.nodes.push(args);return {id:args[15]}}
   throw Error(sql);
  },async all(){if(sql.includes('FROM records'))return {results:records};throw Error(sql)},async run(){
   if(sql.startsWith('INSERT INTO v2_curriculum_import('))w.previous={digest:args[0],source_digest:args[1],counts:JSON.parse(args[2])};
   else if(sql.startsWith('INSERT INTO v2_curriculum_versions'))w.versions.push(args);
   else if(sql.startsWith('INSERT INTO v2_curriculum_import_links'))w.links.push(args);
   else if(sql.includes('curriculum_import')){if(failAudit)throw Error('audit');w.audit.push(args)}
   else throw Error(sql);
  }}}};
  const r=await fn(tx);state=w;return r;
 }};
}
test('owner imports empty hierarchy transactionally with provenance and exact replay',async()=>{
 const db=fixture(),r=await curriculumImport(db,'owner',course);
 assert.equal(r.empty,true);assert.equal(r.units.length,2);
 const req={sourceDigest:r.sourceDigest,assignments:[0,1],reason:'Import approved'};
 const v=await curriculumImport(db,'owner',course,req);assert.equal(v.activated,false);assert.equal(v.published,false);
 assert.equal(db.state.nodes.length,8);assert.equal(db.state.versions.length,8);assert.equal(db.state.links.length,8);assert.equal(db.state.audit.length,1);
 const again=await curriculumImport(db,'owner',course,req);assert.equal(again.reused,true);assert.equal(db.state.nodes.length,8);
 await assert.rejects(curriculumImport(db,'owner',course,{...req,assignments:[-1,-1]}),/IMPORT_ALREADY_PREPARED/);
});
test('non-owner, existing drafts, changed sources and failed audit never overwrite',async()=>{
 await assert.rejects(curriculumImport(fixture(),'student',course),/OWNER_REQUIRED/);
 const r=await curriculumImport(fixture(),'owner',course),request={sourceDigest:r.sourceDigest,assignments:[-1,-1],reason:'Import approved'};
 for(const [opts,req,err] of [[{existing:1},request,/CURRICULUM_NOT_EMPTY/],[{}, {...request,sourceDigest:'b'.repeat(64)},/IMPORT_SOURCE_CHANGED/],[{failAudit:true},request,/audit/],[{enabled:true},request,/DRAFT_WRITES_DISABLED/]]){
  const db=fixture(opts);await assert.rejects(curriculumImport(db,'owner',course,req),err);assert.equal(db.state.nodes.length,0);assert.equal(db.state.previous,null);
 }
});
test('UI has explicit review and source digest, no overwrite or external network',()=>{
 const html=renderCurriculumImport({sourceDigest:'a'.repeat(64),visible:3,hidden:1,units:[{index:0,title:'<x>',lessons:3}],tracks:[],empty:true},'en');
 assert.match(html,/&lt;x&gt;/);assert.match(html,/No grouping is guessed/);assert.match(html,/name="confirm" required/);
 assert.doesNotMatch(renderCurriculumImport({visible:3,hidden:1,units:[],tracks:[],empty:false},'en'),/data-import data-source/);
 assert.match(curriculumImportScript,/credentials:'same-origin'/);new Function(curriculumImportScript);
});
