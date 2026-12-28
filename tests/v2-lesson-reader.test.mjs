import test from 'node:test';
import assert from 'node:assert/strict';
import {projectLesson,readerCatalog,validateReaderProgress} from '../server/v2/lesson-reader.mjs';
import {renderLessonReader,lessonReaderScript,lessonReaderCSS} from '../server/v2/lesson-reader-ui.mjs';
import {readFile} from 'node:fs/promises';
test('lesson reader exposes only explanatory fields and never solutions, quiz answers or hidden tests',()=>{
 const lesson={id:'a',title:'Hello',info:'Explanation',src:'print(1)',out:'1',task:'Try',starter:'print()',answer:'SECRET',solution:'secret solution',q:'question',opts:['secret'],tests:'SECRET',cases:[1],why:'SECRET'};
 const a=projectLesson(lesson,'a');assert.equal(a.code,'print(1)');assert.equal(a.task,'Try');assert.doesNotMatch(JSON.stringify(a),/SECRET|secret|question|solution|cases/);
 for(const v of [{...lesson,hidden:true},{...lesson,id:'b'}])assert.throws(()=>projectLesson(v,'a'),/LESSON_UNAVAILABLE/);
 assert.throws(()=>projectLesson(lesson,'../a'),/INVALID_LESSON_ID/);
});
test('reader catalog preserves real lesson source order, excludes hidden and exposes only own completion markers',()=>{
 const parts=[[{id:'b',title:'B'},{id:'a',title:'A',answer:'secret'}]];
 const c=readerCatalog(parts,[['Unit']],[{id:'a',unit:0,title:'Hidden',hidden:true},{id:'x',unit:0,title:'Custom',hidden:false}],[],[{kind:'done',item:'b',value:'1'},{kind:'last',item:'current',value:'a'},{kind:'note',item:'b',value:'private'}]);
 assert.deepEqual(c.units[0].lessons,[{id:'b',title:'B',done:true},{id:'x',title:'Custom',done:false}]);assert.equal(c.last,null);assert.doesNotMatch(JSON.stringify(c),/secret|private|Hidden/);
});
test('progress request accepts only exact lesson and mark actions; rejects foreign identity fields',()=>{
 assert.deepEqual(validateReaderProgress({id:'a',action:'complete'}),{id:'a',action:'complete'});
 for(const x of [{id:'a',action:'exam'},{id:'a',action:'complete',uid:'student2'},{id:'../a',action:'last'}])assert.throws(()=>validateReaderProgress(x));
});
test('reader client is explicit start, same origin, pause on hidden and inactivity; DOM text only',()=>{
 const html=renderLessonReader('en','a"><script>');
 assert.match(html,/data-reader-start/);assert.match(html,/data-reader-workspace hidden/);assert.match(html,/&quot;&gt;&lt;script&gt;/);assert.match(html,/learn\?mode=classic/);
 assert.match(lessonReaderScript,/start\.addEventListener\('click'/);assert.match(lessonReaderScript,/visibilitychange/);assert.match(lessonReaderScript,/300000/);assert.match(lessonReaderScript,/credentials:'same-origin'/);
 assert.doesNotMatch(lessonReaderScript,/innerHTML|eval\(|https?:\/\//);assert.match(lessonReaderCSS,/@media/);new Function(lessonReaderScript);
});
test('protected reader API is after existing timer gate and classic runtime stays available',async()=>{
 const s=await readFile(new URL('../server/service.mjs',import.meta.url),'utf8');
 assert.ok(s.indexOf("if(!admin&&!runtime?.enabled&&(!meter||!Number.isSafeInteger(Number(meter.until))")<s.indexOf("if(['api/v2/learning-catalog','api/v2/lesson','api/v2/learning-progress']"));
 assert.match(s,/get\('mode'\)==='classic'/);assert.match(s,/DELETE FROM activity WHERE uid=\? AND kind='done'/);
});
