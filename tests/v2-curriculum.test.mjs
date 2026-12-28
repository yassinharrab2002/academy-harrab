import test from 'node:test';
import assert from 'node:assert/strict';
import {currentLessonInventory,normalizeCurriculumRequest,saveCurriculumDraft,normalizeSiblingOrder,reorderCurriculumDraft} from '../server/v2/curriculum-draft.mjs';
import {renderCurriculumBuilder,curriculumBuilderScript} from '../server/product/curriculum-builder.mjs';
import {readCurriculumOverview,parseCurriculumQuery} from '../server/v2/curriculum-read.mjs';
import {renderCurriculumOverview,curriculumEditorScript} from '../server/v2/curriculum-ui.mjs';
import {DraftPolicyError} from '../server/v2/draft-policy.mjs';
const known=new Set(['0-0','1-0']),reason='Editorial review';
const fields=(kind,parentId=null,sourceLessonId=null)=>({action:'create',reason,kind,parentId,sourceLessonId,position:0,titleAr:'عنوان',titleEn:'Title',summaryAr:'',summaryEn:'',bodyAr:'',bodyEn:'',exampleCode:'',exerciseAr:'',exerciseEn:''});
const code=(status,message)=>e=>e instanceof DraftPolicyError&&e.status===status&&e.message===message;
function fixture({enabled=false,failAudit=false}={}){
 let state={nodes:{},versions:[],audit:[]};
 return {snapshot:()=>structuredClone(state),async withTransaction(fn){
  const w=structuredClone(state);const tx={prepare(sql){let a=[];return {bind(...v){a=v;return this},async first(){
   if(sql.startsWith('SELECT release_id FROM v2_active_runtime'))return null;
   if(sql.startsWith('SELECT enabled'))return {enabled};
   if(sql.startsWith('SELECT data FROM records'))return {data:'{"uid":"owner"}'};
   if(sql.startsWith('SELECT id,blocked'))return {id:a[0],blocked:0};
   if(sql.startsWith('SELECT * FROM v2_curriculum_nodes'))return w.nodes[a[0]];
   if(sql.startsWith('SELECT kind,archived'))return w.nodes[a[0]];
   if(sql.startsWith('SELECT id FROM v2_curriculum_nodes'))return Object.values(w.nodes).find(n=>n.parent_id===a[0]&&!n.archived);
   if(sql.startsWith('INSERT INTO v2_curriculum_nodes')||sql.startsWith('UPDATE v2_curriculum_nodes SET kind')){
    const [kind,parent_id,position,source_lesson_id,title_ar,title_en,summary_ar,summary_en,body_ar,body_en,example_code,exercise_ar,exercise_en,revision,actor,id]=a;
    if(source_lesson_id&&Object.values(w.nodes).some(n=>n.id!==id&&n.source_lesson_id===source_lesson_id))return undefined;
    w.nodes[id]={id,kind,parent_id,position,source_lesson_id,title_ar,title_en,summary_ar,summary_en,body_ar,body_en,example_code,exercise_ar,exercise_en,revision,actor,archived:false};return w.nodes[id];
   }
   if(sql.startsWith('UPDATE v2_curriculum_nodes SET position')){const [position,revision,actor,id]=a;Object.assign(w.nodes[id],{position,revision,actor});return w.nodes[id];}
   if(sql.startsWith('UPDATE v2_curriculum_nodes SET archived')){
    const [archived,revision,actor,id]=a;Object.assign(w.nodes[id],{archived,revision,actor});return w.nodes[id];
   }
   throw Error('unexpected query');
  },async all(){if(sql.includes('parent_id IS NOT DISTINCT FROM'))return {results:Object.values(w.nodes).filter(n=>n.parent_id===a[0]&&!n.archived).sort((x,y)=>x.position-y.position||x.id.localeCompare(y.id))};throw Error(sql)},async run(){
   if(sql.startsWith('INSERT INTO v2_curriculum_versions'))w.versions.push(a);
   else if(sql.startsWith('INSERT INTO v2_policy_audit')){if(failAudit)throw Error('audit failure');w.audit.push(a);}
   else throw Error('unexpected write');
   return {rowCount:1};
  }}}};
  const result=await fn(tx);state=w;return result;
 }};
}
test('legacy inventory includes only real lesson metadata and preserves edits/hidden state',()=>{
 const rows=currentLessonInventory([[{id:'0-0',title:'First',answer:'private'}],[{id:'1-0',title:'Second',solution:'private'}]],[{id:'0-0',title:'Edited',unit:0,hidden:true},{id:'custom',title:'New existing',unit:1,hidden:false}]);
 assert.equal(rows.length,3);assert.equal(rows[0].title,'Edited');assert.equal(rows[0].hidden,true);assert.doesNotMatch(JSON.stringify(rows),/answer|solution|private/);
 assert.throws(()=>currentLessonInventory([[{id:'a'},{id:'a'}]]),code(409,'INVALID_LEGACY_LESSON'));
 assert.throws(()=>currentLessonInventory([[{id:'a'}]],[{id:'a',unit:1}]),DraftPolicyError);
});
test('strict content draft normalization rejects invalid kind, source and non-lesson body',()=>{
 assert.throws(()=>normalizeCurriculumRequest(fields('course','node-11111111-1111-4111-8111-111111111111'),known),code(400,'INVALID_PARENT'));
 assert.throws(()=>normalizeCurriculumRequest({...fields('course'),bodyAr:'not a lesson'},known),code(400,'LESSON_FIELDS_ONLY'));
 assert.throws(()=>normalizeCurriculumRequest(fields('lesson','node-11111111-1111-4111-8111-111111111111','missing'),known),code(400,'UNKNOWN_SOURCE_LESSON'));
 assert.throws(()=>normalizeCurriculumRequest({...fields('course'),published:true},known),code(400,'INVALID_CONTENT_REQUEST'));
});
test('owner creates a typed hierarchy and versioned lesson; no duplicate source or stale update',async()=>{
 const db=fixture();
 const c=await saveCurriculumDraft(db,'owner',fields('course'),known);
 await assert.rejects(saveCurriculumDraft(db,'owner',fields('lesson',c.id,'0-0'),known),code(409,'PARENT_UNAVAILABLE'));
 const t=await saveCurriculumDraft(db,'owner',fields('track',c.id),known);
 const u=await saveCurriculumDraft(db,'owner',fields('unit',t.id),known);
 const l=await saveCurriculumDraft(db,'owner',{...fields('lesson',u.id,'0-0'),exampleCode:'print(1)'},known);
 assert.equal(l.published,false);assert.equal(l.activated,false);
 await assert.rejects(saveCurriculumDraft(db,'owner',fields('lesson',u.id,'0-0'),known),code(409,'STALE_OR_DUPLICATE_NODE'));
 const update={...fields('lesson',u.id,'0-0'),action:'update',id:l.id,revision:1,titleAr:'عنوان جديد'};
 assert.equal((await saveCurriculumDraft(db,'owner',update,known)).revision,2);
 await assert.rejects(saveCurriculumDraft(db,'owner',update,known),code(409,'STALE_REVISION'));
 assert.equal(db.snapshot().versions.length,5);assert.equal(db.snapshot().audit.length,5);
});
test('archive cannot hide active children and restoring requires an active parent',async()=>{
 const db=fixture(),c=await saveCurriculumDraft(db,'owner',fields('course'),known),t=await saveCurriculumDraft(db,'owner',fields('track',c.id),known);
 const change=(action,id,revision)=>({action,id,revision,reason});
 await assert.rejects(saveCurriculumDraft(db,'owner',change('archive',c.id,1),known),code(409,'ACTIVE_CHILDREN'));
 await saveCurriculumDraft(db,'owner',change('archive',t.id,1),known);
 await saveCurriculumDraft(db,'owner',change('archive',c.id,1),known);
 await assert.rejects(saveCurriculumDraft(db,'owner',change('restore',t.id,2),known),code(409,'PARENT_UNAVAILABLE'));
 await saveCurriculumDraft(db,'owner',change('restore',c.id,2),known);
 assert.equal((await saveCurriculumDraft(db,'owner',change('restore',t.id,2),known)).archived,false);
});
test('non-owner, enabled state and failed audit cannot save a partial version',async()=>{
 for(const [db,actor,expected] of [[fixture(),'student',code(403,'OWNER_REQUIRED')],[fixture({enabled:true}),'owner',code(409,'DRAFT_WRITES_DISABLED')],[fixture({failAudit:true}),'owner',/audit failure/]]){
  const before=db.snapshot();await assert.rejects(saveCurriculumDraft(db,actor,fields('course'),known),expected);assert.deepEqual(db.snapshot(),before);
 }
});
test('studio uses bounded metadata search and escaped output, no execution or public API grant',async()=>{
 const db={prepare(sql){return {bind(){return this},async all(){return {results:[]}},async first(){return {enabled:false}}}}};
 const state=await readCurriculumOverview(db,[{id:'0-0',unit:0,title:'<script>x</script>',hidden:false}],new URLSearchParams({q:'script'}));
 const html=renderCurriculumOverview(state,'en');assert.match(html,/Curriculum studio/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>x/);
 assert.throws(()=>parseCurriculumQuery(new URLSearchParams('page=0')),DraftPolicyError);
 assert.throws(()=>parseCurriculumQuery(new URLSearchParams('nodePage=1000')),DraftPolicyError);
 new Function(curriculumEditorScript);assert.doesNotMatch(curriculumEditorScript,/eval\(|new Function|localStorage|\/publish|\/activate/);
});

test('visual reorder validates full sibling set, atomic revisions, owner and audit',async()=>{
 const db=fixture(),c=await saveCurriculumDraft(db,'owner',fields('course'),known);
 const a=await saveCurriculumDraft(db,'owner',fields('track',c.id),known),b=await saveCurriculumDraft(db,'owner',{...fields('track',c.id),position:10},known);
 const input={parentId:c.id,items:[{id:b.id,revision:1},{id:a.id,revision:1}],reason:'Reorder tracks'};
 assert.throws(()=>normalizeSiblingOrder({...input,items:[input.items[0],input.items[0]]}),/INVALID_SIBLING_ORDER/);
 await assert.rejects(reorderCurriculumDraft(db,'student',input),/OWNER_REQUIRED/);
 await assert.rejects(reorderCurriculumDraft(db,'owner',{...input,items:[input.items[0],{id:c.id,revision:1}]}),/STALE_REVISION/);
 const r=await reorderCurriculumDraft(db,'owner',input);assert.deepEqual(r,{changed:2,published:false,activated:false});
 assert.equal(db.snapshot().nodes[b.id].position,0);assert.equal(db.snapshot().nodes[a.id].position,10);assert.equal(db.snapshot().versions.length,5);assert.equal(db.snapshot().audit.length,5);
 await assert.rejects(reorderCurriculumDraft(db,'owner',input),/STALE_REVISION/);
 const html=renderCurriculumBuilder({node:null,rows:[{id:a.id,kind:'course',title_en:'<unsafe>',revision:2},{id:b.id,kind:'course',title_en:'Second',revision:2}],editable:true,overflow:false},'en');
 assert.match(html,/draggable="true"/);assert.match(html,/data-builder-up/);assert.match(html,/&lt;unsafe&gt;/);new Function(curriculumBuilderScript);
});
