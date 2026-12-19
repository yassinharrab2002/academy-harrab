import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {transaction} from './database.mjs'
const hash=async(password,salt)=>promisify(scrypt)(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
async function encode(password){
 const salt=randomBytes(16).toString('hex')
 return salt+':'+(await hash(password,salt)).toString('hex')
}
async function verify(password,stored){
 const [salt,key]=String(stored||'').split(':')
 if(!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{128}$/.test(key||''))return false
 return timingSafeEqual(await hash(password,salt),Buffer.from(key,'hex'))
}
const digest=value=>createHash('sha256').update(value).digest('hex')
const valid=(email,pw)=>email.length<=180&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)&&pw.length>=12&&pw.length<=160
async function create(client,email,secret,owner=false){
 const id=randomUUID()
 await client.query('INSERT INTO users(id,email,joined) VALUES($1,$2,extract(epoch from now())::int)',[id,email])
 await client.query('INSERT INTO identities VALUES($1,$2,$3)',[id,email,secret])
 if(owner)await client.query("INSERT INTO records VALUES('owner','primary',$1)",[JSON.stringify({uid:id})])
 return id
}
export async function setupOwner(db,email,pw){
 email=(email||'').toLowerCase().trim()
 if(!valid(email,pw||''))throw Error('Set ADMIN_EMAIL and a unique ADMIN_PASSWORD of 12–160 characters')
 await transaction(db,async c=>{
 await c.query("SELECT pg_advisory_xact_lock(hashtext('academy-owner'))")
 const owner=(await c.query("SELECT data FROM records WHERE kind='owner' AND id='primary'")).rows[0]
 if(!owner)return create(c,email,await encode(pw),true)
 const {uid}=JSON.parse(owner.data)
 const row=(await c.query('SELECT * FROM identities WHERE uid=$1',[uid])).rows[0]
 if(row?.email!==email)throw Error('ADMIN_EMAIL differs from database owner. Deployment stopped.')
 if(!await verify(pw,row.secret)){
 await c.query('UPDATE identities SET secret=$1 WHERE uid=$2',[await encode(pw),uid])
 await c.query('DELETE FROM sessions WHERE uid=$1',[uid])
 }
 })
}
const cookie='__Host-academy'
const getToken=req=>digest((req.headers.get('cookie')||'').split(/;\s*/).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1)||'')
const setCookie=(v,age)=>cookie+'='+v+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age
export async function identity(db,req){
 if(!req.headers.get('cookie'))return null
 return (await db.query('SELECT i.uid AS "userId",i.email FROM sessions s JOIN identities i ON i.uid=s.uid WHERE s.digest=$1 AND s.expires>extract(epoch from now())',[getToken(req)])).rows[0]
}
const redirect=(to,session)=>new Response(null,{status:303,headers:{Location:to,'Set-Cookie':session,'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
const forms=(kind,message='',status=200)=>{
 const signup=kind==='register',logout=kind==='logout'
 const title=logout?'تسجيل الخروج':signup?'إنشاء حساب':'تسجيل الدخول'
 return new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Academy Harrab</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/modern.css"><link rel="stylesheet" href="/portal.css"><link rel="stylesheet" href="/responsive.css"><script src="/theme.js"></script><header><div class="wrap bar"><a href="/" class="logo">Academy Harrab</a></div></header><main class="wrap portal" style="max-width:540px"><form action="/${kind}" method="post"><h2>${title}</h2>
 <p role="alert">${message}</p>
 ${logout?'':`<label>البريد الإلكتروني<input dir="ltr" type="email" name="email" required maxlength="180" autocomplete="username"></label><label>كلمة المرور · 12 حرفًا على الأقل<input dir="ltr" required type="password" name="password" minlength="12" maxlength="160" autocomplete="${signup?'new-password':'current-password'}"></label>`}
 <button class="btn primary">${title}</button> <a class="btn" href="/${logout?'account':signup?'login':'register'}">${logout?'إلغاء':signup?'لدي حساب':'حساب جديد'}</a></form></main></html>`,{status,headers:{'content-type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}})
}
export async function revokeOtherSessions(db,req){
 const user=await identity(db,req)
 if(!user)return new Response('Unauthorized',{status:401})
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin)return new Response('Forbidden',{status:403})
 await db.query('DELETE FROM sessions WHERE uid=$1 AND digest<>$2',[user.userId,getToken(req)])
 return new Response(null,{status:303,headers:{Location:'/settings','Cache-Control':'no-store'}})
}
export async function changePassword(db,req){
 const user=await identity(db,req)
 if(!user)return new Response('Unauthorized',{status:401})
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return new Response('Forbidden',{status:403})
 const data=new URLSearchParams(await req.text()),current=data.get('current')||'',next=data.get('password')||''
 if(!valid(user.email,current)||!valid(user.email,next)||next===current||next!==data.get('confirm'))return new Response('Invalid password fields',{status:400})
 const owner=(await db.query("SELECT data FROM records WHERE kind='owner' AND id='primary'")).rows[0]
 if(owner&&JSON.parse(owner.data).uid===user.userId)return new Response('Owner password is managed by deployment configuration',{status:403})
 const now=Date.now(),key='password:'+user.userId
 for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k)
 const count=attempts.get(key)||{n:0,until:now+600000}
 if(count.n>=5||active>=3||attempts.size>=2000)return new Response('Try later',{status:429})
 attempts.set(key,{n:count.n+1,until:count.until});active++
 try{
 const row=(await db.query('SELECT i.secret FROM identities i JOIN users u ON u.id=i.uid WHERE i.uid=$1 AND u.blocked=0',[user.userId])).rows[0]
 if(!row||!await verify(current,row.secret))return new Response('Invalid current password',{status:403})
 const secret=await encode(next)
 const changed=await transaction(db,async c=>{
 const result=await c.query('UPDATE identities SET secret=$1 WHERE uid=$2 AND secret=$3',[secret,user.userId,row.secret])
 if(!result.rowCount)return false
 await c.query('DELETE FROM sessions WHERE uid=$1 AND digest<>$2',[user.userId,getToken(req)])
 return true
 })
 if(!changed)return new Response('Retry password change',{status:409})
 attempts.delete(key)
 return new Response(null,{status:303,headers:{Location:'/settings?password=changed','Cache-Control':'no-store'}})
 }finally{active--}
}
let active=0
const attempts=new Map()
export async function auth(db,req,kind){
 if(req.method==='GET')return forms(kind)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return new Response('',{status:405})
 if(req.headers.get('origin')!==new URL(req.url).origin)return new Response('',{status:403,headers:{'Cache-Control':'no-store'}})
 if(kind==='logout'){
 await db.query('DELETE FROM sessions WHERE digest=$1',[getToken(req)])
 return redirect('/',setCookie('',0))
 }
 const data=new URLSearchParams(await req.text())
 const email=(data.get('email')||'').trim().toLowerCase(),pw=data.get('password')||''
 if(!valid(email,pw))return forms(kind,'راجع البريد وطول كلمة المرور.',400)
 const now=Date.now()
 for(const [key,v] of attempts)if(v.until<=now)attempts.delete(key)
 const count=attempts.get(email)||{n:0,until:now+600000}
 if(count.n>=8||active>=3||attempts.size>=2000)return forms(kind,'محاولات كثيرة. حاول لاحقًا.',429)
 attempts.set(email,{n:count.n+1,until:count.until})
 active++
 try{
 const row=(await db.query('SELECT * FROM identities WHERE email=$1',[email])).rows[0]
 let uid
 if(kind==='register'){
 const open=async()=>JSON.parse((await db.query("SELECT data FROM records WHERE kind='settings' AND id='main'")).rows[0]?.data||'{}').open!==false
 if(!await open())return forms(kind,'التسجيل مغلق مؤقتًا.',403)
 const secret=await encode(pw)
 if(row||!await open())return forms(kind,'تعذر إنشاء الحساب. جرّب تسجيل الدخول.',409)
 try{uid=await transaction(db,c=>create(c,email,secret))}catch(err){if(err.code==='23505')return forms(kind,'الحساب موجود',409);throw err}
 }else{
 const ok=await verify(pw,row?.secret||'00000000000000000000000000000000:'+'00'.repeat(64))
 if(!ok||!row)return forms(kind,'بيانات الدخول غير صحيحة.',401)
 uid=row.uid
 }
 if((await db.query('SELECT blocked FROM users WHERE id=$1',[uid])).rows[0]?.blocked)return forms(kind,'الحساب موقوف.',403)
 attempts.delete(email)
 const token=randomBytes(32).toString('hex')
 await db.query('DELETE FROM sessions WHERE expires<=extract(epoch from now()) OR digest=$1',[getToken(req)])
 await db.query('INSERT INTO sessions VALUES($1,$2,extract(epoch from now())::int+43200)',[digest(token),uid])
 return redirect('/account',setCookie(token,43200))
 }finally{active--}
}
