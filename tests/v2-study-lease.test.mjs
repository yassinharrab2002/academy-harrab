import test from 'node:test';
import assert from 'node:assert/strict';
import {allowanceBudget,studyBounds,studyDay} from '../server/v2/study-lease.mjs';
import {lessonReaderScript} from '../server/v2/lesson-reader-ui.mjs';
import {assessmentScript} from '../server/v2/assessment-ui.mjs';
import {projectSessionScript} from '../server/v2/project-ui.mjs';
test('daily and monthly allowance intersect, unlimited does not weaken other limit',()=>{
 const p=(d,m)=>({limits:{dailyMinutes:d,monthlyMinutes:m}});
 assert.deepEqual(allowanceBudget(p(2,3),80,170),{daily:40,monthly:10,remaining:10});
 assert.deepEqual(allowanceBudget(p(null,3),80,170),{daily:null,monthly:10,remaining:10});
 assert.deepEqual(allowanceBudget(p(null,null),80,170),{daily:null,monthly:null,remaining:null});
 assert.equal(allowanceBudget(p(0,0),0,0).remaining,0);
 assert.equal(allowanceBudget(p(1,1),61,61).remaining,-1);
 assert.throws(()=>allowanceBudget(p(1,1),20,19),/STUDY_USAGE_INVALID/);
});
test('Morocco local day and month boundary clip the last lease without crossing',()=>{
 let t=Math.floor(Date.parse('2026-12-31T20:00:00Z')/1000),end=t+8*3600,old=studyDay(t),boundary;
 for(;t<end;t+=60){if(studyDay(t)!==old){for(let i=t-60;i<=t;i++)if(studyDay(i)!==old){boundary=i;break}break}}
 assert.ok(boundary);
 const before=studyBounds(boundary-1),after=studyBounds(boundary);
 assert.equal(before.maxLease,1);assert.equal(after.maxLease,15);assert.notEqual(before.day,after.day);assert.equal(before.monthEnd,after.monthStart);
});
test('clients handle unlimited as renewable, not an admin bypass',()=>{
 for(const s of [lessonReaderScript,assessmentScript,projectSessionScript]){
  assert.match(s,/x.remaining!==null/);assert.match(s,/admin\|\|remaining===null/);assert.match(s,/if\(!admin\)\w+.*setTimeout/);new Function(s);
 }
});
