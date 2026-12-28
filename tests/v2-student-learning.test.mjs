import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLearningModel,readLearningModel} from '../server/v2/student-learning.mjs';
import {renderStudentDashboard,renderLearningRoadmap,learningRoadmapScript,studentLearningCSS} from '../server/v2/student-learning-ui.mjs';
const data={parts:[[{id:'a',title:'A <img src=x>'},{id:'b',title:'Hidden'}],[{id:'c',title:'C'}]],unitTitles:['Foundations','Practice'],edits:[{id:'b',unit:0,hidden:true,title:'Hidden'},{id:'d',unit:1,title:'Custom',hidden:false}],activity:[{kind:'done',item:'a',value:'1'},{kind:'done',item:'a',value:'1'},{kind:'done',item:'b',value:'1'},{kind:'practice',item:'d',value:'1'},{kind:'last',item:'current',value:'d'},{kind:'goal',item:'weekly',value:'30'}],days:[{day:'2026-12-28',seconds:120}],limit:900,spent:120,admin:false,plan:{name:'My plan'},assessment:{attempts:4,passed_units:1},day:'2026-12-28'};
test('learning progress counts only distinct visible lessons; preserves custom lesson and real last marker',()=>{
 const m=buildLearningModel(data);assert.equal(m.total,3);assert.equal(m.completed,1);assert.equal(m.percent,33);assert.equal(m.completeUnits,1);assert.equal(m.next.id,'d');assert.equal(m.practiced,1);assert.equal(m.daily.remainingSeconds,780);assert.equal(m.weekMinutes,2);assert.equal(m.goal,30);assert.equal(m.assessment.passedUnits,1);
 assert.deepEqual(m.units[1].lessons.map(x=>x.id),['c','d']);
 assert.doesNotMatch(JSON.stringify(m),/Hidden/);
});
test('zero or complete course, exhausted quota and unset goal are not fabricated',()=>{
 const m=buildLearningModel({...data,parts:[[]],unitTitles:[],edits:[],activity:[],days:[],limit:0,spent:0,assessment:undefined});
 assert.equal(m.total,0);assert.equal(m.percent,0);assert.equal(m.next,null);assert.equal(m.goal,null);
 const html=renderStudentDashboard(m,'en');assert.match(html,/Review study allowance/);assert.doesNotMatch(html,/Open learning workspace/);
});
test('read model binds owner identity to each private query; requests no notes, code or answers',async()=>{
 const calls=[];const db={prepare(sql){let args=[];return {bind(...a){args=a;return this},async all(){calls.push({sql,args});if(sql.includes("kind='lesson'"))return {results:data.edits};if(sql.includes("kind='unit'"))return {results:[{id:'1',title:'Edited unit'}]};if(sql.includes('FROM activity'))return {results:data.activity};if(sql.includes('FROM usage'))return {results:data.days};if(sql.includes('FROM attempts'))return {results:[{unit:1,attempts:2,passed:true}]};throw Error(sql)},async first(){calls.push({sql,args});return data.assessment}}}};
 const model=await readLearningModel(db,{id:'student1',course:{parts:data.parts,units:[['Foundations'],['Practice']]},limit:900,spent:120,admin:false,plan:null,day:'2026-12-28'});
 assert.equal(model.units[1].title,'Edited unit');assert.equal(model.week.length,7);assert.deepEqual(model.skillEvidence,[{title:'Edited unit',attempts:2,passed:true}]);
 for(const c of calls.filter(x=>/FROM (activity|usage|attempts)/.test(x.sql)))assert.equal(c.args[0],'student1');
 assert.ok(calls.every(x=>!x.sql.includes('SELECT *')&&!x.sql.includes('answer')));
});
test('responsive bilingual dashboard and roadmap escape titles, local filters add no new grants',()=>{
 const m=buildLearningModel(data),en=renderStudentDashboard(m,'en'),ar=renderStudentDashboard(m,'ar'),road=renderLearningRoadmap(m,'en');
 assert.match(en,/Suggested next lesson/);assert.match(ar,/الدرس التالي المقترح/);
 assert.match(road,/A &lt;img src=x&gt;/);assert.doesNotMatch(road,/<img src=x>/);assert.doesNotMatch(road,/Hidden/);
 assert.match(road,/data-roadmap-search/);assert.match(road,/data-roadmap-filter/);assert.match(studentLearningCSS,/@media/);
 assert.doesNotMatch(learningRoadmapScript,/fetch|XMLHttpRequest|https?:/);new Function(learningRoadmapScript);
});
