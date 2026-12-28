import test from 'node:test';
import assert from 'node:assert/strict';
import {noteSnapshot,certificateScope} from '../server/v2/study-tools.mjs';
import {renderStudyHub,renderReferenceLibrary,renderCertificatePage,studyHubScript} from '../server/v2/study-tools-ui.mjs';
test('note revisions are deterministic and change with text or timestamp',()=>{
 const a=noteSnapshot({value:'<script>',stamp:1}),b=noteSnapshot({value:'<script>',stamp:2});
 assert.notEqual(a.revision,b.revision);assert.equal(a.text,'<script>');assert.equal(noteSnapshot(null).text,'');
 assert.throws(()=>noteSnapshot({value:'x'.repeat(2501),stamp:1}),/INVALID_NOTE_RECORD/);
});
test('certificate needs full existing curriculum scope, not just one permitted track or UI state',()=>{
 const node={id:'unit',kind:'unit'},track={id:'track'},ctx={runtime:{engine:{settings:{availability:'available'},units:new Map([['0',node]]),trackFor:()=>track}},account:{key:'free',profile:{features:{catalog:true,exams:true,certificates:true},allTracks:true,tracks:[]}},restrictions:[]};
 assert.equal(certificateScope(ctx,1,1000),true);assert.equal(certificateScope(ctx,2,1000),false);ctx.account.profile.features.certificates=false;assert.equal(certificateScope(ctx,1,1000),false);
});
test('study and library show actual scope, locked notes or unavailable certificates; local scripts use explicit actions',()=>{
 const m={weekMinutes:10,goal:30,units:[{lessons:[{id:'a',title:'<img>',done:false,canRead:true}]}]};
 assert.match(renderStudyHub(m,{notes:true},'en'),/data-note-session/);assert.doesNotMatch(renderStudyHub(m,{notes:false},'en'),/data-note-session/);
 assert.match(renderReferenceLibrary(m.units[0].lessons,[],[],'','en',false),/&lt;img&gt;/);
 assert.doesNotMatch(renderCertificatePage({passed:1,total:1,scope:false,eligible:false,certificate:null},'en'),/id="issueCertificate"/);
 assert.match(renderCertificatePage({passed:1,total:1,scope:true,eligible:true,certificate:null},'en'),/id="issueCertificate"/);
 assert.match(studyHubScript,/expectedRevision/);assert.match(studyHubScript,/credentials:'same-origin'/);assert.match(studyHubScript,/visibilitychange/);assert.doesNotMatch(studyHubScript,/innerHTML|eval\(/);new Function(studyHubScript);
});
