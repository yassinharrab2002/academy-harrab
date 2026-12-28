import test from 'node:test';
import assert from 'node:assert/strict';
import {priceMinorFromDecimal,priceDecimalFromMinor,normalizeCommercialRequest,saveCommercialDraft} from '../server/v2/commercial-plans.mjs';
import {renderCommercialPlans,commercialEditorScript} from '../server/v2/commercial-ui.mjs';
import {DraftPolicyError} from '../server/v2/draft-policy.mjs';
const reason='Owner review',create={action:'create',reason,name:'Python Starter',description:'Draft',currency:'MAD',price:'39.90',durationDays:30};
const code=(status,message)=>e=>e instanceof DraftPolicyError&&e.status===status&&e.message===message;
function fixture({enabled=false,auditFails=false,published=false}={}){
 let state={plans:{},audit:[]};
 return {snapshot:()=>structuredClone(state),async withTransaction(fn){
  const working=structuredClone(state);
  const tx={prepare(sql){let args=[];return {bind(...v){args=v;return this},async first(){
   if(sql.startsWith('SELECT release_id FROM v2_active_runtime'))return null;
   if(sql.startsWith('SELECT enabled'))return {enabled};
   if(sql.startsWith('SELECT data FROM records'))return {data:'{"uid":"owner"}'};
   if(sql.startsWith('SELECT id,blocked'))return {id:args[0],blocked:0};
   if(sql.startsWith('SELECT id FROM records'))return undefined;
   if(sql.startsWith('INSERT INTO v2_plan_drafts')){const [id,name,description,currency,price_minor,duration_days,created_by]=args;working.plans[id]={id,name,description,currency,price_minor,duration_days,created_by,revision:1,archived:false};return {revision:1}}
   if(sql.startsWith('SELECT revision,archived'))return working.plans[args[0]];
   if(sql.startsWith('SELECT published FROM v2_entitlement_profiles'))return {published};
   if(sql.startsWith('UPDATE v2_plan_drafts SET name')){
    const [name,description,currency,price_minor,duration_days,revision,id,prior]=args;
    assert.equal(working.plans[id].revision,prior);Object.assign(working.plans[id],{name,description,currency,price_minor,duration_days,revision});return {revision};
   }
   if(sql.startsWith('UPDATE v2_plan_drafts SET archived')){
    const [archived,revision,id,prior]=args;assert.equal(working.plans[id].revision,prior);Object.assign(working.plans[id],{archived,revision});return {revision};
   }
   throw Error('unexpected query');
  },async run(){assert.match(sql,/^INSERT INTO v2_policy_audit/);if(auditFails)throw Error('audit failure');working.audit.push(args);return {rowCount:1};}}}};
  const result=await fn(tx);state=working;return result;
 }};
}
test('prices use integer minor units and reject float ambiguity and unsupported currencies',()=>{
 assert.equal(priceMinorFromDecimal('39.90'),3990);assert.equal(priceMinorFromDecimal('0'),0);assert.equal(priceDecimalFromMinor(3990),'39.90');
 for(const value of ['-1','1.001','1e2','NaN','10000000.01',' 2','01',2])assert.throws(()=>priceMinorFromDecimal(value),code(400,'INVALID_PRICE'));
 assert.throws(()=>normalizeCommercialRequest({...create,currency:'BTC'}),code(400,'INVALID_PLAN_FIELDS'));
 assert.throws(()=>normalizeCommercialRequest({...create,active:true}),code(400,'INVALID_PLAN_REQUEST'));
 assert.throws(()=>normalizeCommercialRequest({...create,durationDays:0}),code(400,'INVALID_PLAN_FIELDS'));
});
test('owner creates, updates, archives and restores independent plan with exact CAS',async()=>{
 const db=fixture();const first=await saveCommercialDraft(db,'owner',create);assert.match(first.id,/^v2-/);assert.deepEqual(first,{id:first.id,revision:1,archived:false,activated:false});
 assert.equal(db.snapshot().plans[first.id].price_minor,3990);
 const update={...create,action:'update',id:first.id,revision:1,price:'49.00'};
 assert.equal((await saveCommercialDraft(db,'owner',update)).revision,2);
 await assert.rejects(saveCommercialDraft(db,'owner',update),code(409,'STALE_REVISION'));
 const archived=await saveCommercialDraft(db,'owner',{action:'archive',id:first.id,revision:2,reason});assert.equal(archived.archived,true);
 await assert.rejects(saveCommercialDraft(db,'owner',{...update,revision:3}),code(409,'ARCHIVED_PLAN'));
 assert.equal((await saveCommercialDraft(db,'owner',{action:'restore',id:first.id,revision:3,reason})).archived,false);
 assert.equal(db.snapshot().audit.length,4);assert.equal(db.snapshot().plans[first.id].price_minor,4900);
});
test('owner authorization disabled mode and audit failure never persist changes in transaction fixture',async()=>{
 for(const [db,actor,check] of [[fixture(),'student',code(403,'OWNER_REQUIRED')],[fixture({enabled:true}),'owner',code(409,'DRAFT_WRITES_DISABLED')],[fixture({auditFails:true}),'owner',/audit failure/]]){
  const before=db.snapshot();await assert.rejects(saveCommercialDraft(db,actor,create),check);assert.deepEqual(db.snapshot(),before);
 }
 const db=fixture({published:true}),r=await saveCommercialDraft(db,'owner',create);
 await assert.rejects(saveCommercialDraft(db,'owner',{action:'archive',id:r.id,revision:1,reason}),code(409,'PUBLISHED_PROFILE_IMMUTABLE'));
});
test('commercial editor shows blank price, owner-controlled currency and no publish action',()=>{
 const html=renderCommercialPlans({enabled:false,drafts:[],legacy:[{name:'<script>literal</script>',currency:'MAD',price:20,days:30,active:true}]},'en');
 assert.match(html,/Create draft/);assert.match(html,/name="price"[^>]+value=""/);assert.match(html,/USD/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|data-action="publish"/);
 new Function(commercialEditorScript);
 assert.match(commercialEditorScript,/credentials:'same-origin'/);
 assert.doesNotMatch(commercialEditorScript,/localStorage|\/activate|\/publish/);
});
