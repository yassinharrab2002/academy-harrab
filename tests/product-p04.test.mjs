import test from 'node:test';import assert from 'node:assert/strict';
import {renderLessonStudio,lessonStudioScript,lessonStudioCSS} from '../server/product/lesson-studio.mjs';
import {dailyChallenge,challengeFiles,renderDailyChallenge,challengeScript,recordChallengePractice} from '../server/product/challenges.mjs';
import {validWorkspace} from '../server/product/ide-runtime.mjs';
test('three-part reader preserves lease and progress, hides unavailable editor, and only loads editor on practice request',()=>{
 for(const l of ['en','ar']){const html=renderLessonStudio(l,'a',true,true);assert.match(html,/data-reader-workspace hidden/);assert.match(html,/data-reader-start/);assert.match(html,/data-reader-complete/);assert.match(html,/lesson-outline-panel/);assert.match(html,/lesson-reading-panel/);assert.match(html,/lesson-practice-panel/);assert.match(html,/data-lesson-editor hidden/);assert.match(html,/data-lesson-split/);assert.match(html,/data-lesson-fullscreen/)}
 const denied=renderLessonStudio('en','a',true,false);assert.doesNotMatch(denied,/data-lesson-editor|data-lesson-split|data-lesson-fullscreen/);
 assert.match(lessonStudioCSS,/grid-template-columns/);assert.match(lessonStudioCSS,/@media\(max-width:1180px\)/);assert.match(lessonStudioScript,/academy:ide-seed/);assert.match(lessonStudioScript,/academy:ide-activate/);new Function(lessonStudioScript);
});
test('daily challenges rotate through real bilingual prompts and visible local tests; no hidden solutions',()=>{
 const samples=Array.from({length:7},(_,i)=>dailyChallenge('2026-12-'+(21+i)));assert.equal(new Set(samples.map(x=>x.id)).size,7);
 for(const c of samples){const files=challengeFiles(c);assert.ok(validWorkspace({mode:'test',files}));assert.match(files[0].code,/pass/);assert.match(files[1].code,/self\.assertEqual/);const h=renderDailyChallenge({challenge:c,recorded:false},'en','2026-12-28');assert.match(h,/not a verified exam/);assert.match(h,/data-challenge-record disabled/);assert.match(h,/data-ide-seed-files/)}
 assert.match(challengeScript,/academy:ide-tested/);assert.match(challengeScript,/\/api\/time/);assert.match(challengeScript,/\/api\/product\/challenge-practice/);new Function(challengeScript);
});
test('challenge record cannot select another day, another actor or another challenge',async()=>{
 const context={actor:'a',day:'2026-12-28',now:1798000000,admin:false,active:false},c=dailyChallenge(context.day);
 await assert.rejects(recordChallengePractice({},context,{id:c.id,uid:'b'}),/INVALID_CHALLENGE/);await assert.rejects(recordChallengePractice({},context,{id:'not-today'}),/INVALID_CHALLENGE/);
 await assert.rejects(recordChallengePractice({},context,{id:c.id}),/ATOMIC_STORAGE_UNAVAILABLE/);
});

test('personal calendar bounds plans to 28 future days and prevents extra fields',async()=>{
 const {calendarDays,normalizeCalendarChange,renderStudyCalendar,studyCalendarScript}=await import('../server/product/study-calendar.mjs');
 const day='2026-12-28',days=calendarDays(day);assert.equal(days.length,35);assert.equal(days[7],day);assert.equal(days.at(-1),'2027-01-24');
 assert.deepEqual(normalizeCalendarChange(day,{day,minutes:30,expected:0}),{day,minutes:30,expected:0});
 for(const v of [{day:'2026-12-27',minutes:30,expected:0},{day,minutes:1441,expected:0},{day,minutes:30,expected:0,uid:'other'}])assert.throws(()=>normalizeCalendarChange(day,v),/INVALID_STUDY_PLAN/);
 const h=renderStudyCalendar(days.map((d,i)=>({day:d,planned:0,allocated:0,editable:i>=7})),'ar');assert.equal((h.match(/data-calendar-day=/g)||[]).length,28);new Function(studyCalendarScript);
});
