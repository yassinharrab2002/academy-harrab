import test from 'node:test';
import assert from 'node:assert/strict';
import {renderHomeBody} from '../server/academy-design.mjs';
import {renderPublicRelease} from '../server/v2/public-runtime.mjs';
import {academySearchFaq} from '../server/five-axis-content.mjs';

const visible={visible:true,registration:true,maintenance:false,notice:'',courses:[{title:'Foundation',summary:'Synthetic course',tracks:[]}],plans:[]};
test('both public home renderers visibly include the shared FAQ in both languages',()=>{
 for(const lang of ['ar','en']) {
  const legacy=renderHomeBody({minutes:30},[],false,[[{}]],lang,true);
  const release=renderPublicRelease(visible,'',false,lang);
  for(const item of academySearchFaq(lang)){
   for(const html of [legacy,release]){
    assert.ok(html.includes(item.q));
    assert.ok(html.includes(item.a));
   }
  }
  for(const html of [legacy,release]){
   assert.match(html,/href="\/courses"/);
   assert.match(html,/href="\/practice"/);
  }
 }
});
test('the release renderer omits new FAQ when the owner hides the catalogue',()=>{
 const html=renderPublicRelease({...visible,visible:false,registration:false,courses:[],plans:[]},'',false,'en');
 assert.doesNotMatch(html,/Can I learn Python from scratch at Harrab Cloud Academy/);
 assert.doesNotMatch(html,/Foundation|href="\/register"/);
});
