import test from 'node:test';
import assert from 'node:assert/strict';
import {publicReleaseModel,renderPublicRelease,registrationAllowed} from '../server/v2/public-runtime.mjs';
import {localeOf} from '../server/i18n.mjs';
const make=(settings={})=>({enabled:true,engine:{schema:2,settings:{registration:'open',availability:'available',catalog:'visible',notice_en:'<script>notice</script>',...settings},nodes:new Map([['c',{id:'c',kind:'course',title_en:'Python',summary_en:'Learn'}],['l',{id:'l',kind:'lesson',title_en:'SECRET LESSON',body_en:'SECRET BODY'}]]),tracks:[{id:'t',parent_id:'c',title_en:'Foundation',summary_en:'<b>summary</b>'}],nativePlans:new Map([['p',{name:'Owner plan',description:'Description',price_minor:1250,currency:'MAD',duration_days:30}]])}});
test('public release contains only course/track metadata and actual owner plan price',()=>{
 const model=publicReleaseModel(make(),'en'),html=renderPublicRelease(model,'',false,'en');
 assert.match(html,/Foundation/);assert.match(html,/12\.50 MAD/);assert.match(html,/href="\/register"/);
 assert.match(html,/&lt;script&gt;notice/);assert.match(html,/&lt;b&gt;summary/);assert.doesNotMatch(html,/SECRET|<script>/);
});
test('hidden catalogue and maintenance never expose course or plan metadata or registration link',()=>{
 for(const settings of [{catalog:'hidden',registration:'closed'},{availability:'maintenance'}]){
 const model=publicReleaseModel(make(settings),'en'),html=renderPublicRelease(model,'',false,'en');
 assert.deepEqual(model.courses,[]);assert.deepEqual(model.plans,[]);assert.doesNotMatch(html,/Foundation|Owner plan|href="\/register"/);assert.match(html,/href="\/login"/);
 }
});
test('legacy registration check locks runtime singleton and respects closed settings; locale preference wins',async()=>{
 const queries=[];const db={prepare(sql){queries.push(sql);return {first:async()=>sql.includes('v2_access_config')?{enabled:false,revision:0}:{data:'{"open":false}'}}}};
 assert.equal(await registrationAllowed(db,{transactional:true}),false);assert.match(queries[0],/FOR SHARE/);assert.match(queries.at(-1),/FOR SHARE/);
 assert.equal(localeOf(new Request('https://a.example/'),'en'),'en');
 assert.equal(localeOf(new Request('https://a.example/?lang=ar'),'en'),'ar');
 assert.equal(localeOf(new Request('https://a.example/',{headers:{cookie:'academy_lang=ar'}}),'en'),'ar');
});
