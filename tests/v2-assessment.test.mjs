import test from 'node:test';
import assert from 'node:assert/strict';
import {examBank,visibleQuestions,assessAnswers,normalizeExamPolicy} from '../server/v2/assessment.mjs';
import {renderAssessmentCenter,assessmentScript,assessmentCSS} from '../server/v2/assessment-ui.mjs';
import {readFile} from 'node:fs/promises';
const part=[{id:'l1',title:'Title',q:'Question?',src:'print(1)',opts:['B','A','C'],answer:'A',why:'Because',solution:'SECRET'},{id:'l2',title:'Hidden',q:'Q',opts:['A','B','C'],answer:'B'}];
test('exam bank excludes hidden questions, duplicates and private solutions from visible payload',()=>{
 const bank=examBank(part,[{id:'l2',data:'{"hidden":true}'}]);assert.equal(bank.length,1);
 const visible=visibleQuestions(bank);assert.deepEqual(visible[0].options,['A','B','C']);assert.doesNotMatch(JSON.stringify(visible),/answer|why|solution|SECRET|Because/);
 const grade=assessAnswers(bank,[0]);assert.equal(grade.score,100);assert.equal(grade.review[0].answer,'A');assert.equal(assessAnswers(bank,[1]).score,0);
});
test('invalid exam policy, empty bank or incomplete answers fail closed',()=>{
 assert.deepEqual(normalizeExamPolicy({}),{enabled:true,threshold:70,tries:0});
 for(const v of [{threshold:0},{tries:-1},{enabled:'yes'}])assert.throws(()=>normalizeExamPolicy(v));
 assert.throws(()=>examBank([],[]),/NO_AVAILABLE_QUESTIONS/);
 assert.throws(()=>assessAnswers(examBank(part,[]),[1]),/ANSWER_ALL_QUESTIONS/);
});
test('assessment interface uses local DOM, explicit start, server result and private same-origin requests',()=>{
 const html=renderAssessmentCenter({passedUnits:1,totalAttempts:1,units:[{unit:0,title:'<script>',attempts:1,available:true}],recent:[{unit:0,attempt:1,score:80,threshold:70,stamp:1798000000}]},'en');
 assert.match(html,/&lt;script&gt;/);assert.match(html,/Start assessment/);assert.match(html,/data-assessment-workspace hidden/);assert.doesNotMatch(html,/<script>/);
 assert.match(assessmentScript,/\/api\/v2\/assessment\/submit/);assert.match(assessmentScript,/credentials:'same-origin'/);assert.match(assessmentScript,/visibilitychange/);assert.doesNotMatch(assessmentScript,/innerHTML|eval\(/);assert.match(assessmentCSS,/@media/);new Function(assessmentScript);
});
test('new exam paths follow legacy meter guard, challenge stores token hash instead of raw token',async()=>{
 const source=await readFile(new URL('../server/service.mjs',import.meta.url),'utf8'),migration=await readFile(new URL('../migrations/0005_v2_entitlement_foundation.sql',import.meta.url),'utf8');
 assert.ok(source.indexOf('const meter=await used()')<source.indexOf("if(['api/v2/assessment/start','api/v2/assessment/submit']"));
 assert.match(migration,/token_hash text NOT NULL UNIQUE/);assert.doesNotMatch(migration,/\btoken text/);assert.match(migration,/PRIMARY KEY\(uid,unit\)/);
});
