import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {openDatabase,migrate,folder} from '../server/database.mjs'
import {cpSync,writeFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const url=process.env.TEST_DATABASE_URL
if(!/^\/academy_test_[a-z0-9_]+$/.test(new URL(url).pathname))throw Error('Use a disposable new academy_test_ database')
const secret=randomBytes(25).toString('hex'),port=process.env.TEST_PORT||35104
const origin='https://academy.example.org'
const options={BIND_ADDRESS:'127.0.0.1',PORT:port,PUBLIC_URL:origin,ADMIN_EMAIL:'owner@example.org',ADMIN_PASSWORD:secret,DATABASE_URL:url,DB_BOOTSTRAP_URL:process.env.TEST_BOOTSTRAP_URL,COURSE_KEY:process.env.COURSE_KEY}
let child
async function start(){
 child=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,...options},stdio:['ignore','inherit','inherit']})
 for(let i=0;i<80;i++){
 if(child.exitCode!==null)throw Error('startup failed')
 try{if((await get('healthz')).ok)return}catch{}
 await new Promise(r=>setTimeout(r,150))
 }
 throw Error('health timed out')
}
async function stop(){
 if(child&&child.exitCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done}
}
const get=(p,cookie='',data,site=origin)=>fetch('http://127.0.0.1:'+port+'/'+p,{method:data?'POST':'GET',redirect:'manual',headers:{cookie,origin:site,'oai-authenticated-user-id':'spoof','oai-authenticated-user-email':'owner@example.org'},body:data})
async function login(email,kind='login'){
 const r=await get(kind,'',new URLSearchParams({email,password:secret}))
 assert.equal(r.status,303)
 return r.headers.get('set-cookie').split(';')[0]
}
try{
 await start()
 assert.equal((await get('api/me')).status,401)
 assert.equal((await get('api/catalog')).status,401)
 for(const lang of ['en','ar']){const pricing=await get('pricing?lang='+lang);assert.equal(pricing.status,200);assert.match(await pricing.text(),/pricing\?lang=/);}
 assert.equal((await get('api/v2/payments')).status,401);
 assert.equal((await get('admin/v2/payments')).status,302);
 assert.equal((await get('login','',new URLSearchParams({email:options.ADMIN_EMAIL,password:secret}),'https://other.invalid')).status,403)
 const deniedLogin=await get('login','',new URLSearchParams({email:'fake-observation@example.invalid',password:secret}));assert.equal(deniedLogin.status,401);
 const cookie=await login(options.ADMIN_EMAIL)
 const r=await get('api/admin/database',cookie)
 assert.equal(r.status,200)
 assert.equal((await r.json()).migrations,12)
 const adminPayments=await get('admin/v2/payments?lang=en',cookie);assert.equal(adminPayments.status,200);assert.match(await adminPayments.text(),/Not configured/);assert.doesNotMatch(await (await get('account/payment-invoice?orderId=academy-00000000-0000-0000-0000-000000000001')).text(),/Paid</);
 const security=await get('admin/product/security?lang=en',cookie);assert.equal(security.status,200);const securityHtml=await security.text();assert.match(securityHtml,/<td>Invalid details<\/td><td>1<\/td>/);assert.match(securityHtml,/<td>Successful sign-ins<\/td><td>1<\/td>/);assert.doesNotMatch(securityHtml,/fake-observation@example.invalid/);
 const health=await get('admin/product/health?lang=en',cookie);assert.equal(health.status,200);assert.match(await health.text(),/Database footprint/);

 const student=await login('learner@example.org','register')
 assert.equal((await get('api/admin',student)).status,403)
 assert.equal((await get('api/admin/v2/payments',student)).status,403);
 assert.equal((await get('api/me',student)).status,200)
 const upload=(c,site=origin)=>fetch('http://127.0.0.1:'+port+'/api/admin/product/media-upload?filename=fixture.txt',{method:'POST',headers:{cookie:c,origin:site,'content-type':'application/octet-stream'},body:Buffer.from('owner-only synthetic file')});
 assert.equal((await upload('')).status,401);assert.equal((await upload(student)).status,403);assert.equal((await upload(cookie,'https://other.invalid')).status,403);
 const uploaded=await upload(cookie);assert.equal(uploaded.status,200);const m=await uploaded.json();assert.equal((await get('api/admin/product/media-download?id='+m.id,student)).status,403);
 const download=await get('api/admin/product/media-download?id='+m.id,cookie);assert.equal(download.status,200);assert.equal(await download.text(),'owner-only synthetic file');
 const del=await fetch('http://127.0.0.1:'+port+'/api/admin/product/media-delete',{method:'POST',headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify({id:m.id,sha256:m.sha256})});assert.equal(del.status,200);assert.equal((await get('api/admin/product/media-download?id='+m.id,cookie)).status,404);

 assert.equal((await get('register','',new URLSearchParams({email:options.ADMIN_EMAIL,password:secret}))).status,409)
 await stop()
 delete options.DB_BOOTSTRAP_URL
 await start()
 assert.equal((await get('api/me',student)).status,200)
 assert.equal((await get('logout',student,new URLSearchParams({logout:'yes'}))).status,303)
 assert.equal((await get('api/me',student)).status,401)
 await login('learner@example.org')
 await stop()
 const pool=await openDatabase(url)
 const dir=mkdtempSync(join(tmpdir(),'academy-test-'))
 try{
 cpSync(folder,dir,{recursive:true})
 const next=String(readdirSync(dir).filter(n=>n.endsWith('.sql')).length).padStart(4,'0')
 writeFileSync(join(dir,next+'_failed.sql'),'CREATE TABLE test_rollback(id int); SELECT 1/0;')
 await assert.rejects(migrate(pool,dir),e=>e.code==='22012')
 assert.equal((await pool.query("SELECT to_regclass('academy.test_rollback') x")).rows[0].x,null)
 assert.equal((await pool.query('SELECT count(*) n FROM academy.users')).rows[0].n,2)
 assert.equal((await pool.query('SELECT count(*) n FROM academy.schema_history')).rows[0].n,12)
 }finally{await pool.end();rmSync(dir,{recursive:true,force:true})}
 console.log('Fresh install, auth, permissions, redeploy without bootstrap, persistent sessions, logout and migration rollback verified')
}finally{await stop()}
