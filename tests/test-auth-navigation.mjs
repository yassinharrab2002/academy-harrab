import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,scryptSync} from 'node:crypto'
import {auth,identity} from '../server/auth.mjs'
import {safeReturnPath,returnDestination,loginLocation} from '../server/session-navigation.mjs'
const origin='https://academy.example'
const token='a'.repeat(64),cookie='__Host-academy='+token
const digest=createHash('sha256').update(token).digest('hex')
const actor={userId:'academy-fixture',email:'student@example.invalid'}
const makeReq=(path,headers={},method='GET',body)=>new Request(origin+path,{method,headers,...(body===undefined?{}:{body})})
function sessionDb(state='active'){
 let calls=0
 return {get calls(){return calls},async query(sql,args){
  calls++
  assert.match(sql,/JOIN users u ON u.id=i.uid/)
  assert.match(sql,/s.expires>extract\(epoch from now\(\)\)/)
  assert.match(sql,/u.blocked=0/)
  assert.deepEqual(args,[digest])
  return {rows:state==='active'?[actor]:[]}
 }}
}
const post=(path,headers={},body='')=>makeReq(path,{'content-type':'application/x-www-form-urlencoded',origin,...headers},'POST',body)
const redirected=(res,to)=>{assert.equal(res.status,303);assert.equal(res.headers.get('location'),to);assert.match(res.headers.get('cache-control'),/no-store/);assert.equal(res.headers.get('set-cookie'),null)}

test('strict local return allowlist rejects external, encoded traversal, and auth endpoints',()=>{
 for(const value of ['https://evil.invalid','//evil.invalid','/\\evil.invalid','/%2Fevil.invalid','/x/../dashboard','/login','/register','/logout','/api/me','/password/recover','/security/totp','/admin/password-reset','/certificates/pdf','/dashboard\r\nheader:bad']){
  assert.equal(safeReturnPath(value,origin),null,value)
 }
 assert.equal(safeReturnPath('/reference?id=4&lang=en&next=https%3A%2F%2Fevil.invalid',origin),'/reference?id=4&lang=en')
 assert.equal(safeReturnPath('/library?q=HTTP+requests&unknown=data',origin),'/library?q=HTTP+requests')
 assert.equal(safeReturnPath('/learn#home',origin),'/learn#home')
 assert.equal(safeReturnPath('/library?q=%0a',origin),'/library')
 assert.equal(returnDestination(makeReq('/login?next=%2Flearn&next=%2Faccount')), '/dashboard')
 const r=new URL(loginLocation(makeReq('/reference?id=2&lang=en')),origin)
 assert.equal(r.searchParams.get('next'),'/reference?id=2&lang=en')
})
test('active login and registration redirect instead of reissuing a session',async()=>{
 for(const kind of ['login','register']){
  const db=sessionDb()
  redirected(await auth(db,makeReq('/'+kind,{cookie}),kind),'/dashboard')
  redirected(await auth(db,makeReq('/'+kind+'?next=%2Flibrary%3Fq%3DJSON',{cookie}),kind),'/library?q=JSON')
  redirected(await auth(db,makeReq('/'+kind,{cookie,referer:origin+'/study'}),kind),'/study')
  redirected(await auth(db,makeReq('/'+kind,{cookie,referer:'https://evil.invalid/study'}),kind),'/dashboard')
  redirected(await auth(db,makeReq('/'+kind,{cookie,referer:origin+'/login'}),kind),'/dashboard')
  redirected(await auth(db,makeReq('/'+kind+'?next=%2F%2Fevil.invalid',{cookie,referer:origin+'/study'}),kind),'/dashboard')
  redirected(await auth(db,makeReq('/'+kind,{cookie},'HEAD'),kind),'/dashboard')
  redirected(await auth(db,post('/'+kind+'?next=%2Faccount',{cookie},'email=not-used'),kind),'/account')
  assert.equal(db.calls,8)
 }
})
test('identity requires a valid academy token, unexpired session and nonblocked user',async()=>{
 for(const invalid of ['', 'academy_lang=en', '__Host-academy=invalid', cookie+'; '+cookie, '__Host-harrab='+token]){
  const db=sessionDb()
  assert.equal(await identity(db,makeReq('/',{cookie:invalid})),null)
  assert.equal(db.calls,0)
 }
 for(const state of ['expired','blocked','revoked']){
  const db=sessionDb(state)
  const res=await auth(db,makeReq('/login?next=%2Fstudy',{cookie}),'login')
  assert.equal(res.status,200)
  assert.equal(res.headers.get('location'),null)
  assert.match(await res.text(),/name="password"/)
  assert.equal(db.calls,1)
 }
})
test('logged in POST still requires exact origin, logout remains explicit',async()=>{
 const db=sessionDb()
 assert.equal((await auth(db,post('/login',{cookie,origin:'https://evil.invalid'}),'login')).status,403)
 assert.equal((await auth(db,post('/register',{cookie,origin:'https://harrab-cloud.space'}),'register')).status,403)
 assert.equal(db.calls,0)
 const res=await auth(db,makeReq('/logout',{cookie}),'logout')
 assert.equal(res.status,200)
 assert.match(await res.text(),/action="\/logout"/)
})
test('guest auth forms preserve only the validated return path and locale',async()=>{
 const db={query(){throw Error('Unexpected anonymous session lookup')}}
 const path='/login?next=%2Freference%3Fid%3D4&lang=en'
 const res=await auth(db,makeReq(path),'login')
 assert.equal(res.status,200)
 let html=await res.text()
 assert.match(html,/lang="en"/)
 assert.match(html,/action="\/login\?next=%2Freference%3Fid%3D4&amp;lang=en"/)
 assert.match(html,/href="\/register\?next=%2Freference%3Fid%3D4&amp;lang=en"/)
 const wrong=await auth(db,post(path,{},'email=bad&password=short'),'login')
 assert.equal(wrong.status,400)
 html=await wrong.text()
 assert.match(html,/action="\/login\?next=%2Freference%3Fid%3D4&amp;lang=en"/)
 const unsafe=await auth(db,makeReq('/register?next=https%3A%2F%2Fevil.invalid&lang=en'),'register')
 assert.match(await unsafe.text(),/action="\/register\?next=%2Fdashboard&amp;lang=en"/)
})
test('successful ordinary login creates one secure session and resumes intent',async()=>{
 const password='fixture-only-long-pass',salt='0'.repeat(32)
 const secret=salt+':'+scryptSync(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex')
 let created=0
 const db={async query(sql,args){
  if(sql==='SELECT * FROM identities WHERE email=$1'){
   assert.deepEqual(args,[actor.email])
   return {rows:[{uid:actor.userId,secret}]}
  }
  if(sql.includes("kind='totp'"))return {rows:[]}
  if(sql==='SELECT blocked FROM users WHERE id=$1')return {rows:[{blocked:0}]}
  if(sql.startsWith('DELETE FROM sessions'))return {rowCount:0}
  if(sql.startsWith('INSERT INTO sessions')){created++;assert.equal(args[1],actor.userId);return {rowCount:1}}
  throw Error('Unexpected SQL')
 }}
 const res=await auth(db,post('/login?next=%2Fstudy',{},new URLSearchParams({email:actor.email,password}).toString()),'login')
 assert.equal(res.status,303)
 assert.equal(res.headers.get('location'),'/study')
 assert.match(res.headers.get('set-cookie'),/^__Host-academy=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200$/)
 assert.equal(created,1)
})
