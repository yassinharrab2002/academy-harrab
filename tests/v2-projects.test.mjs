import test from 'node:test';
import assert from 'node:assert/strict';
import {projectView,draftSnapshot,projectOverview} from '../server/v2/project-workspace.mjs';
import {renderProjectOverview,renderProjectSession,projectSessionScript,projectOverviewScript} from '../server/v2/project-ui.mjs';
const course={projects:{0:{desc:'Build a calculator',starter:'print(1)',solution:'SECRET',tests:'SECRET'},1:{desc:'Hidden',starter:'pass'}},units:[['Arithmetic'],['Loops']]};
test('project projection excludes solutions and tests; hidden or malformed IDs are denied',()=>{
 const p=projectView(course,'0',{});assert.equal(p.description,'Build a calculator');assert.equal(p.starter,'print(1)');assert.doesNotMatch(JSON.stringify(p),/SECRET|solution|tests/);
 assert.throws(()=>projectView(course,'1',{hidden:true}),/PROJECT_UNAVAILABLE/);assert.throws(()=>projectView(course,'../0',{}),/PROJECT_UNAVAILABLE/);
});
test('draft revision is deterministic, exact and bounded; previous code not executed',()=>{
 const one=draftSnapshot('[{"code":"print(1)","at":100}]'),empty=draftSnapshot(null);
 assert.match(one.revision,/^[a-f0-9]{64}$/);assert.notEqual(one.revision,empty.revision);assert.equal(one.versions[0].code,'print(1)');
 assert.throws(()=>draftSnapshot('[]'.repeat(3)),/INVALID_PROJECT_RECORD/);
 assert.throws(()=>draftSnapshot(JSON.stringify(Array.from({length:4},()=>({code:'a',at:1})))),/INVALID_DRAFT_RECORD/);
});
test('portfolio reads only visible project metadata and own draft counts, no code or secret answers',async()=>{
 const seen=[];const db={prepare(sql){let args=[];return {bind(...a){args=a;return this},async all(){seen.push({sql,args});if(sql.includes("kind='project'"))return {results:[{id:'1',hidden:true}]};if(sql.includes("kind='unit'"))return {results:[]};if(sql.includes('FROM drafts'))return {results:[{item:'p0',n:2,updated:1},{item:'lab',n:1,updated:1}]};if(sql.includes('FROM ide_project_workspaces'))return {results:[{project_id:'0',revision:7,updated_at:2}]};if(sql.includes('FROM activity'))return {results:[{item:'0'}]};throw Error(sql)}}}};
 const s=await projectOverview(db,course,'student');assert.equal(s.projects.length,1);assert.equal(s.projects[0].versions,2);assert.equal(s.projects[0].ideVersions,5);assert.equal(s.reviewed,1);assert.equal(s.labVersions,1);
 for(const q of seen.filter(x=>/FROM (drafts|activity|ide_project_workspaces)/.test(x.sql)))assert.equal(q.args[0],'student');
 assert.doesNotMatch(JSON.stringify(s),/SECRET|Hidden/);
});
test('project UI is responsive, explicit save/restore and same-origin only, no verified grade promise',()=>{
 const h=renderProjectOverview({reviewed:0,projects:[{id:'0',unit:0,title:'<x>',versions:1,selfReviewed:false}],labVersions:1},'en');
 assert.match(h,/&lt;x&gt;/);assert.match(h,/\/lab\?project=0/);assert.match(h,/not an automatically verified grade/);
 const session=renderProjectSession('en','0');assert.match(session,/data-draft-item="p0"/);assert.match(session,/Only Save uploads/);
 assert.match(projectSessionScript,/expectedRevision/);assert.match(projectSessionScript,/credentials:'same-origin'/);assert.match(projectSessionScript,/window.confirm/);assert.doesNotMatch(projectSessionScript,/innerHTML|eval\(/);
 new Function(projectSessionScript);new Function(projectOverviewScript);
});
