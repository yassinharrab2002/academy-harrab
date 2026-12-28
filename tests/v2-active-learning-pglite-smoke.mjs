import assert from 'node:assert/strict';
import http from 'node:http';
import {createRequire} from 'node:module';
import {cp,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {defaultDraft} from '../server/v2/entitlements.mjs';
import {snapshotDigest,legacyLessonFingerprint} from '../server/v2/release-candidate.mjs';
if(!process.env.PGLITE_MODULE)throw Error('Set PGLITE_MODULE to an isolated PGlite entry');
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href),pg=new PGlite(),dir=await mkdtemp(join(tmpdir(),'academy-active-reader-'));
const legacy={id:'a',title:'Existing title',info:'Existing explanation',src:'print(1)',answer:'SECRET'},other={id:'b',title:'Hidden by plan',info:'Private track'};
try{
 await pg.exec(`CREATE TABLE users(id text PRIMARY KEY,email text,joined integer,blocked integer NOT NULL DEFAULT 0,plan text NOT NULL DEFAULT '',expires integer NOT NULL DEFAULT 0,bonus integer NOT NULL DEFAULT 0,request text NOT NULL DEFAULT '');
 CREATE TABLE identities(uid text PRIMARY KEY,email text UNIQUE,secret text); CREATE TABLE sessions(digest text PRIMARY KEY,uid text,expires integer);
 CREATE TABLE records(kind text,id text,data text NOT NULL,PRIMARY KEY(kind,id));
 CREATE TABLE usage(uid text,day text,spent integer,until integer,PRIMARY KEY(uid,day));
 CREATE TABLE activity(uid text,kind text,item text,value text,stamp integer,PRIMARY KEY(uid,kind,item));
 CREATE TABLE attempts(uid text,unit integer,attempt integer,version text,stamp integer,score integer,threshold integer,detail text,PRIMARY KEY(uid,unit,attempt));
 INSERT INTO users(id) VALUES('owner'),('s'),('browser'); INSERT INTO records VALUES('owner','primary','{"uid":"owner"}');`);
 await pg.exec(await readFile(new URL('../migrations/0005_v2_entitlement_foundation.sql',import.meta.url),'utf8'));
 const adapter=c=>({prepare(sql){let i=0,a=[];const q=sql.replaceAll('?',()=>'$'+(++i)),run=()=>c.query(q,a);return{bind(...v){a=v;return this},run,async first(){return (await run()).rows[0]},async all(){return {results:(await run()).rows}}}}});
 const db={...adapter(pg),withTransaction:fn=>pg.transaction(t=>fn(adapter(t)))};
 const node=n=>'node-00000000-0000-0000-0000-00000000000'+n,id='release-00000000-0000-0000-0000-000000000001';
 const nodes=[
  {kind:'course',id:node(1),parent_id:null,title_en:'Python'},
  {kind:'track',id:node(2),parent_id:node(1),title_en:'Allowed path'},
  {kind:'unit',id:node(3),parent_id:node(2),title_en:'Allowed unit'},
  {kind:'lesson',id:node(4),parent_id:node(3),source_lesson_id:'a',title_en:'Allowed legacy lesson'},
  {kind:'lesson',id:node(5),parent_id:node(3),title_en:'Authored lesson',body_en:'New explanation'},
  {kind:'track',id:node(6),parent_id:node(1),title_en:'PRIVATE TRACK'},
  {kind:'unit',id:node(7),parent_id:node(6),title_en:'PRIVATE UNIT'},
  {kind:'lesson',id:node(8),parent_id:node(7),source_lesson_id:'b',title_en:'PRIVATE LESSON'}
 ].map((n,i)=>({source_lesson_id:null,archived:false,revision:1,position:i,title_ar:'عنوان',...n}));
 const d=defaultDraft();d.revision=1;d.tracks=[node(2)];d.features.catalog=true;d.features.lesson_read=true;d.limits={dailyMinutes:1,monthlyMinutes:2,examAttempts:0};
 const snap={schema:2,legacyFingerprints:[{id:'a',digest:legacyLessonFingerprint(legacy,null)},{id:'b',digest:legacyLessonFingerprint(other,null)}],settings:{revision:1,registration:'open',availability:'available',catalog:'visible',default_locale:'ar'},nodes,policies:[{policy:d,link:{native:null,legacy:null}}],legacyPlans:[],plans:[],legacyDigest:'a'.repeat(64),importLinks:[]};
 await pg.query('INSERT INTO v2_release_candidates(id,digest,snapshot,actor) VALUES($1,$2,$3,$4)',[id,snapshotDigest(snap),JSON.stringify(snap),'owner']);
 await pg.exec('UPDATE v2_access_config SET enabled=true,revision=1 WHERE singleton');
 await pg.query('INSERT INTO v2_active_runtime(release_id,config_revision,actor) VALUES($1,1,$2)',[id,'owner']);
 await cp(new URL('../server/',import.meta.url),dir,{recursive:true});
 await writeFile(join(dir,'content.mjs'),'export default '+JSON.stringify({assets:{'index.html':'<!doctype html><html><head></head><body><a href="#home">Academy</a></body></html>','motion.js':'<div class="universe"><i></i></div>'},course:{parts:[[legacy],[other]],units:[['Allowed'],['Private']],tracks:[]}}));
 const {serve}=await import(pathToFileURL(join(dir,'service.mjs')).href);
 const origin='https://academy.example',identity={userId:'s',email:'s@example.test'},now=Math.floor(Date.parse('2026-12-28T10:00:00Z')/1000);
 async function call(path,body,status=200){const req=new Request(origin+'/'+path,body===undefined?{}:{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});const res=await serve(req,db,identity,now);const txt=await res.text();assert.equal(res.status,status,path+' '+txt.slice(0,140));return res.headers.get('content-type')?.includes('application/json')?JSON.parse(txt):txt}
 const anonymous=async(path)=>{const r=await serve(new Request(origin+'/'+path),db,null,now);assert.equal(r.status,200);return r.text()};
 const publicPage=await anonymous('courses?lang=en');assert.match(publicPage,/Allowed path/);assert.doesNotMatch(publicPage,/PRIVATE LESSON|Existing explanation|SECRET/);
 const {auth}=await import('../server/auth.mjs');
 const pool={query:(...args)=>pg.query(...args),connect:async()=>({query:(...args)=>pg.query(...args),release(){}})};
 const reg=()=>new Request(origin+'/register',{method:'POST',headers:{origin,'Content-Type':'application/x-www-form-urlencoded'},body:'email=new%40example.test&password=unique-test-password'});
 const closedId=id.slice(0,-1)+'2',closed={...snap,settings:{...snap.settings,registration:'closed',catalog:'hidden',default_locale:'en',notice_en:'Closed <test>'}};
 await pg.query('INSERT INTO v2_release_candidates(id,digest,snapshot,actor) VALUES($1,$2,$3,$4)',[closedId,snapshotDigest(closed),JSON.stringify(closed),'owner']);
 await pg.exec('UPDATE v2_access_config SET revision=2 WHERE singleton');
 await pg.query('UPDATE v2_active_runtime SET release_id=$1,config_revision=2 WHERE singleton',[closedId]);
 const hidden=await anonymous('courses');assert.match(hidden,/Closed &lt;test&gt;/);assert.doesNotMatch(hidden,/Allowed path|PRIVATE TRACK|href="\/register"/);
 assert.equal((await auth(pool,new Request(origin+'/register'),'register')).status,403);
 assert.equal((await auth(pool,reg(),'register')).status,403);
 assert.equal((await pg.query("SELECT count(*)::int n FROM identities")).rows[0].n,0);
 await pg.exec('UPDATE v2_access_config SET revision=3 WHERE singleton');
 await pg.query('UPDATE v2_active_runtime SET release_id=$1,config_revision=3 WHERE singleton',[id]);
 assert.equal((await auth(pool,reg(),'register')).status,303);
 assert.equal((await pg.query("SELECT count(*)::int n FROM identities")).rows[0].n,1);
 console.log('ACTIVE_PUBLIC_REGISTRATION_SQL_HTTP_CLOSED_OPEN_AND_CATALOG_OK');
 const dash=await call('dashboard?lang=en');assert.match(dash,/Allowed legacy lesson/);assert.doesNotMatch(dash,/PRIVATE/);
 await call('api/v2/learning-catalog?lang=en',undefined,402);
 const lease=await call('api/time',{});assert.equal(lease.seconds,15);
 const catalog=await call('api/v2/learning-catalog?lang=en');assert.deepEqual(catalog.units[0].lessons.map(x=>x.id),[node(4),node(5)]);assert.doesNotMatch(JSON.stringify(catalog),/PRIVATE/);
 const linked=await call('api/v2/lesson?id='+node(4)+'&lang=en');assert.equal(linked.info,'Existing explanation');assert.doesNotMatch(JSON.stringify(linked),/SECRET/);
 assert.equal((await call('api/v2/lesson?id='+node(5)+'&lang=en')).info,'New explanation');
 await call('api/v2/lesson?id='+node(8),undefined,403);await call('api/lesson?id=a',undefined,503);await call('learn?mode=classic',undefined,403);
 await call('api/v2/learning-progress',{id:node(4),action:'complete'});
 const done=(await pg.query("SELECT item FROM activity WHERE uid='s' AND kind='done'")).rows[0];assert.equal(done.item,'a');
 const updated=await call('dashboard?lang=en');assert.match(updated,/1 \/ 2/);
 if(process.env.CHROMIUM_PATH){
  const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  let testOrigin,browser;
  const server=http.createServer(async(req,res)=>{
   try{let body;const headers=new Headers();for(const k of ['origin','content-type'])if(req.headers[k])headers.set(k,req.headers[k]);
    if(req.method==='POST'){const chunks=[];for await(const b of req)chunks.push(b);body=Buffer.concat(chunks)}
    const response=await serve(new Request(testOrigin+req.url,{method:req.method,headers,body}),db,{userId:'browser',email:'browser@example.test'},now);
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
   }catch(e){res.writeHead(500);res.end('Fixture error')}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));testOrigin='http://127.0.0.1:'+server.address().port;
  try{
   browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:process.env.LAB_TEST_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[]});
   const page=await browser.newPage();page.on('pageerror',e=>console.error('BROWSER',e.message));await page.goto(testOrigin+'/learn?lesson='+node(5)+'&lang=en');
   assert.equal(await page.locator('[data-reader-workspace]').isVisible(),false);
   await page.locator('[data-reader-start]').click();
   await page.waitForFunction(()=>document.querySelector('[data-reader-title]').textContent==='Authored lesson',{},{timeout:10000}).catch(async e=>{console.error('READER_STATE',await page.locator('[data-reader-title]').textContent(),await page.locator('[data-reader-status]').textContent());throw e});
   await page.locator('[data-reader-complete]').click();
   await page.waitForFunction(()=>document.querySelector('[data-reader-complete]').textContent==='Undo completion');
   await page.locator('[data-reader-prev]').click();
   await page.waitForFunction(()=>document.querySelector('[data-reader-title]').textContent==='Allowed legacy lesson');
   assert.match(await page.locator('[data-reader-content]').textContent(),/Existing explanation/);
   await page.locator('[data-reader-stop]').click();assert.equal(await page.locator('[data-reader-workspace]').isVisible(),false);
   assert.equal((await pg.query("SELECT count(*)::int n FROM activity WHERE uid='browser' AND kind='done' AND item=$1",[node(5)])).rows[0].n,1);
   console.log('ACTIVE_READER_CHROMIUM_LEASE_NAVIGATION_PROGRESS_OK');
  }finally{if(browser)await browser.close();server.close()}
 }
 await assert.rejects(pg.query("INSERT INTO records VALUES('lesson','a',$1)",[JSON.stringify({title:'Changed',unit:0,hidden:false})]),e=>e.code==='55000');
 await pg.exec('ALTER TABLE records DISABLE TRIGGER v2_frozen_records');
 await pg.query("INSERT INTO records VALUES('lesson','a',$1)",[JSON.stringify({title:'Changed',unit:0,hidden:false})]);
 await pg.exec('ALTER TABLE records ENABLE TRIGGER v2_frozen_records');
 await call('api/v2/lesson?id='+node(4),undefined,409);await call('api/v2/learning-progress',{id:node(4),action:'uncomplete'},409);
 assert.equal((await pg.query("SELECT count(*)::int n FROM activity WHERE uid='s' AND kind='done'")).rows[0].n,1);
 console.log('ACTIVE_READER_SQL_HTTP_SCOPE_FINGERPRINT_PROGRESS_OK');
}finally{await pg.close();await rm(dir,{recursive:true,force:true})}
