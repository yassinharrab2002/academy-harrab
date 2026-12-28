import {saveCurriculumDraft,reorderCurriculumDraft} from '../server/v2/curriculum-draft.mjs';
import {readAdminProduct,adminSections} from '../server/product/admin-intelligence.mjs';
import {recordChallengePractice,dailyChallenge,ownChallengeStatus} from '../server/product/challenges.mjs';
import assert from 'node:assert/strict';import {openDatabase,adapter} from '../server/database.mjs';import {serve} from '../server/service.mjs';import {ownIDEWorkspace,saveIDEWorkspace} from '../server/product/ide-storage.mjs';
const url=process.env.TEST_DATABASE_URL;if(!url||new URL(url).pathname!=='/academy_test_ide')throw Error('Refusing non-isolated Academy IDE database');
const pool=await openDatabase(url,process.env.TEST_BOOTSTRAP_URL),db=adapter(pool),now=1798000000,day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Casablanca'}).format(now*1000);
const ctx=actor=>({actor,now,day,admin:false,active:false}),body=code=>[{name:'main.py',code},{name:'utils.py',code:'def f(): return 1'}],origin='https://academy.harrab-cloud.space';
try{
 for(const id of ['test-ide-a','test-ide-b'])await pool.query('INSERT INTO users(id,email,joined) VALUES($1,$2,$3)',[id,id+'@example.invalid',now]);
 const a='test-ide-a',b='test-ide-b',identity={userId:a,email:a+'@example.invalid'};
 const request=(path,user,method='GET',payload,requestOrigin=origin)=>serve(new Request(origin+path,{method,headers:method==='POST'?{'content-type':'application/json',origin:requestOrigin}:{},...(method==='POST'?{body:JSON.stringify(payload)}:{})}),db,user,now);
 assert.equal((await request('/ide',null)).status,302);assert.equal((await request('/api/product/ide-workspace',null)).status,401);assert.equal((await request('/api/product/ide-workspace',identity,'POST',{revision:0,files:body('a')},'https://foreign.invalid')).status,403);
 await assert.rejects(saveIDEWorkspace(db,ctx(a),{revision:0,files:body('a')}),/STUDY_SESSION_REQUIRED/);
 for(const uid of [a,b])await pool.query('INSERT INTO usage(uid,day,spent,until) VALUES($1,$2,15,$3)',[uid,day,now+15]);
 assert.equal((await ownIDEWorkspace(db,ctx(a))).revision,0);
 const challenge=dailyChallenge(day);assert.equal((await ownChallengeStatus(db,a,day)).recorded,false);await assert.rejects(recordChallengePractice(db,ctx(a),{id:'wrong'}),/INVALID_CHALLENGE/);await recordChallengePractice(db,ctx(a),{id:challenge.id});assert.equal((await ownChallengeStatus(db,a,day)).recorded,true);assert.equal((await ownChallengeStatus(db,b,day)).recorded,false);
 let r=await saveIDEWorkspace(db,ctx(a),{revision:0,files:body('FIRST')});assert.equal(r.revision,1);
 assert.equal((await ownIDEWorkspace(db,ctx(b))).files,null);await assert.rejects(ownIDEWorkspace(db,ctx(b),'1'),/WORKSPACE_VERSION_NOT_FOUND/);
 await assert.rejects(saveIDEWorkspace(db,ctx(a),{revision:0,files:body('STALE')}),/WORKSPACE_CHANGED/);
 assert.equal((await saveIDEWorkspace(db,ctx(a),{revision:1,files:body('FIRST')})).revision,1);
 for(let i=2;i<=7;i++){r=await saveIDEWorkspace(db,ctx(a),{revision:i-1,files:body('VERSION'+i)});assert.equal(r.revision,i)}
 assert.deepEqual(r.history.map(x=>x.revision),[7,6,5,4,3]);await assert.rejects(ownIDEWorkspace(db,ctx(a),'1'),/WORKSPACE_VERSION_NOT_FOUND/);
 assert.equal((await ownIDEWorkspace(db,ctx(a),'3')).files.find(x=>x.name==='main.py').code,'VERSION3');
 const syntheticCourse={projects:{0:{title:'Calculator',starter:'print(1)'},1:{title:'Files',starter:'print(2)'}},units:[['One'],['Two']]};
 const p0={project:'0',course:syntheticCourse},p1={project:'1',course:syntheticCourse};
 assert.equal((await saveIDEWorkspace(db,ctx(a),{revision:0,files:body('PROJECT0')},p0)).revision,1);
 assert.equal((await ownIDEWorkspace(db,ctx(a),null,p1)).revision,0);assert.equal((await ownIDEWorkspace(db,ctx(b),null,p0)).revision,0);
 assert.equal((await saveIDEWorkspace(db,ctx(a),{revision:0,files:body('PROJECT1')},p1)).revision,1);
 assert.equal((await ownIDEWorkspace(db,ctx(a),null,p0)).files[0].code,'PROJECT0');assert.equal((await ownIDEWorkspace(db,ctx(a),null,p1)).files[0].code,'PROJECT1');
 await assert.rejects(saveIDEWorkspace(db,ctx(a),{revision:0,files:body('stale')},p0),/WORKSPACE_CHANGED/);
 await assert.rejects(ownIDEWorkspace(db,ctx(a),null,{project:'9',course:syntheticCourse}),/PROJECT_UNAVAILABLE/);
 await assert.rejects(ownIDEWorkspace(db,ctx(b),'1',p0),/WORKSPACE_VERSION_NOT_FOUND/);
 await pool.query("INSERT INTO records(kind,id,data) VALUES('project','1',$1)",[JSON.stringify({hidden:true})]);
 await assert.rejects(ownIDEWorkspace(db,ctx(a),null,p1),/PROJECT_UNAVAILABLE/);
 await pool.query("DELETE FROM records WHERE kind='project' AND id='1'");
 const restored=await saveIDEWorkspace(db,ctx(a),{revision:7,files:(await ownIDEWorkspace(db,ctx(a),'3')).files});assert.equal(restored.revision,8);
 await pool.query('UPDATE users SET blocked=1 WHERE id=$1',[a]);await assert.rejects(ownIDEWorkspace(db,ctx(a)),/ACCOUNT_UNAVAILABLE/);
 assert.equal((await ownIDEWorkspace(db,ctx(b))).revision,0);
 const owner='test-product-owner';await pool.query('INSERT INTO users(id,email,joined) VALUES($1,$2,$3)',[owner,owner+'@example.invalid',now]);await pool.query("INSERT INTO records(kind,id,data) VALUES('owner','primary',$1)",[JSON.stringify({uid:owner})]);
 const ownerIdentity={userId:owner,email:owner+'@example.invalid'};
 for(const section of adminSections){
  assert.equal((await request('/admin/product/'+section,null)).status,302);
  assert.equal((await request('/admin/product/'+section,{userId:b,email:b+'@example.invalid'})).status,403);
  const response=await request('/admin/product/'+section+'?lang=en',ownerIdentity);assert.equal(response.status,200);assert.match(await response.text(),new RegExp('data-owner-product="'+section+'"'));
 }
 const overview=await readAdminProduct(db,owner,{section:'overview',day,now,course:{parts:[]}});assert.equal(overview.students,2);assert.equal(overview.learners,1);
 const labs=await readAdminProduct(db,owner,{section:'lab',day,now,course:{parts:[]}});assert.equal(labs.workspaces,1);assert.equal(labs.versions,5);assert.equal(labs.projects,2);assert.equal(labs.project_versions,2);assert.doesNotMatch(JSON.stringify(labs),/VERSION3/);
 const create=(title,position)=>saveCurriculumDraft(db,owner,{action:'create',reason:'isolated builder test',kind:'course',parentId:null,sourceLessonId:null,position,titleAr:title,titleEn:title,summaryAr:'',summaryEn:'',bodyAr:'',bodyEn:'',exampleCode:'',exerciseAr:'',exerciseEn:''},new Set());
 const first=await create('one',0),second=await create('two',10),order={parentId:null,items:[{id:second.id,revision:1},{id:first.id,revision:1}],reason:'isolated reorder'};
 const screen=await request('/admin/product/curriculum-builder',ownerIdentity);assert.equal(screen.status,200);assert.match(await screen.text(),/data-curriculum-builder/);
 assert.equal((await request('/api/admin/product/curriculum-order',{userId:b,email:b+'@example.invalid'},'POST',order)).status,403);
 const result=await request('/api/admin/product/curriculum-order',ownerIdentity,'POST',order);assert.equal(result.status,200);assert.deepEqual((await result.json()).data,{changed:2,published:false,activated:false});
 await assert.rejects(reorderCurriculumDraft(db,owner,order),/STALE_REVISION/);
 await pool.query('UPDATE users SET blocked=1 WHERE id=$1',[owner]);assert.equal((await request('/admin/product/overview',ownerIdentity)).status,403);
 console.log('ACADEMY_PRODUCT_OWNER_REAL_POSTGRES_ROUTES_AGGREGATES_OK');
 console.log('ACADEMY_IDE_REAL_POSTGRES_ISOLATION_HISTORY_LEASE_OK');
}finally{await pool.end()}
