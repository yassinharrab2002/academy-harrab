import {noteAuthEvent} from './product/security-observations.mjs';
import {renderStudioDocument} from './studio-shell.mjs';
import {localeOf} from './i18n.mjs'
import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {transaction,adapter,queryAdapter} from './database.mjs'
import {registrationAllowed} from './v2/public-runtime.mjs'
import {readRuntimeConfig} from './v2/runtime-access.mjs'
import {DraftPolicyError} from './v2/draft-policy.mjs'
import {newSecret,sealSecret,openSecret,verifyCode,enrollmentURI} from './totp.mjs'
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
 ${kind==='login'?'<label>رمز المصادقة الثنائية (إن كانت مفعلة)<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="32"></label>':''}
 <button class="btn primary">${title}</button> <a class="btn" href="/${logout?'account':signup?'login':'register'}">${logout?'إلغاء':signup?'لدي حساب':'حساب جديد'}</a>${kind==='login'?'<p><a href="/password/recover">نسيت كلمة المرور؟</a></p>':''}</form></main></html>`,{status,headers:{'content-type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}})
}
const authMessages={"تسجيل الخروج":"Sign out","إنشاء حساب":"Create account","تسجيل الدخول":"Sign in","البريد الإلكتروني":"Email","كلمة المرور · 12 حرفًا على الأقل":"Password · at least 12 characters","رمز المصادقة الثنائية (إن كانت مفعلة)":"Authenticator or recovery code (if enabled)","إلغاء":"Cancel","لدي حساب":"I have an account","حساب جديد":"New account","نسيت كلمة المرور؟":"Forgot password?","راجع البريد وطول كلمة المرور.":"Check your email and password length.","محاولات كثيرة. حاول لاحقًا.":"Too many attempts. Try again later.","التسجيل مغلق مؤقتًا.":"Registration is temporarily closed.","تعذر إنشاء الحساب. جرّب تسجيل الدخول.":"Could not create account. Try signing in.","الحساب موجود":"Account already exists","بيانات الدخول غير صحيحة.":"Invalid sign-in details.","أدخل رمز المصادقة الثنائية الصحيح.":"Enter a valid authenticator or recovery code.","أعد المحاولة برمز جديد.":"Try again with a new code.","الحساب موقوف.":"Account suspended."}
const formsEnglish=(kind,message='',status=200)=>{
 message=authMessages[message]||message
 const signup=kind==='register',logout=kind==='logout'
 const title=logout?'Sign out':signup?'Create account':'Sign in'
 return new Response(`<!doctype html><html lang="en" dir="ltr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Academy Harrab</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/modern.css"><link rel="stylesheet" href="/portal.css"><link rel="stylesheet" href="/responsive.css"><script src="/theme.js"></script><header><div class="wrap bar"><a href="/" class="logo">Academy Harrab</a></div></header><main class="wrap portal" style="max-width:540px"><form action="/${kind}" method="post"><h2>${title}</h2>
 <p role="alert">${message}</p>
 ${logout?'':`<label>Email<input dir="ltr" type="email" name="email" required maxlength="180" autocomplete="username"></label><label>Password · at least 12 characters<input dir="ltr" required type="password" name="password" minlength="12" maxlength="160" autocomplete="${signup?'new-password':'current-password'}"></label>`}
 ${kind==='login'?'<label>Authenticator or recovery code (if enabled)<input name="code" inputmode="text" autocomplete="one-time-code" maxlength="32"></label>':''}
 <button class="btn primary">${title}</button> <a class="btn" href="/${logout?'account':signup?'login':'register'}">${logout?'Cancel':signup?'I have an account':'New account'}</a>${kind==='login'?'<p><a href="/password/recover">Forgot password?</a></p>':''}</form></main></html>`,{status,headers:{'content-type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}})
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
function closedRegistration(locale,status){
 const en=locale==='en',title=en?'Registration unavailable':'التسجيل غير متاح';
 return new Response('<!doctype html><html lang="'+(en?'en" dir="ltr':'ar" dir="rtl')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/portal.css"><main class="wrap portal"><h1>'+title+'</h1><p>'+(en?'Existing accounts can still sign in.':'يمكن لأصحاب الحسابات الحالية تسجيل الدخول.')+'</p><a class="btn primary" href="/login">'+(en?'Sign in':'تسجيل الدخول')+'</a></main></html>',{status,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
export async function auth(db,req,kind){
 let locale=localeOf(req);
 const database=adapter(db);
 if(kind==='register'){
  try{
   const runtime=await readRuntimeConfig(database);
   if(runtime.enabled)locale=localeOf(req,runtime.engine.settings.default_locale);
   if(!await registrationAllowed(database))return closedRegistration(locale,403);
  }catch(e){if(e instanceof DraftPolicyError)return closedRegistration(locale,503);throw e}
 }
 const render=locale==='en'?formsEnglish:forms
 if(req.method==='GET')return render(kind)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return new Response('',{status:405})
 if(req.headers.get('origin')!==new URL(req.url).origin)return new Response('',{status:403,headers:{'Cache-Control':'no-store'}})
 if(kind==='logout'){
 await db.query('DELETE FROM sessions WHERE digest=$1',[getToken(req)])
 return redirect('/',setCookie('',0))
 }
 const data=new URLSearchParams(await req.text())
 const email=(data.get('email')||'').trim().toLowerCase(),pw=data.get('password')||''
 if(!valid(email,pw)){if(kind==='login')noteAuthEvent('login_invalid');return render(kind,'راجع البريد وطول كلمة المرور.',400)}
 const now=Date.now()
 for(const [key,v] of attempts)if(v.until<=now)attempts.delete(key)
 const count=attempts.get(email)||{n:0,until:now+600000}
 if(count.n>=8||active>=3||attempts.size>=2000){if(kind==='login')noteAuthEvent('login_throttled');return render(kind,'محاولات كثيرة. حاول لاحقًا.',429)}
 attempts.set(email,{n:count.n+1,until:count.until})
 active++
 try{
 const row=(await db.query('SELECT * FROM identities WHERE email=$1',[email])).rows[0]
 let uid
 if(kind==='register'){
 const secret=await encode(pw)
 if(row)return render(kind,'تعذر إنشاء الحساب. جرّب تسجيل الدخول.',409)
 try{uid=await transaction(db,async c=>{
  if(!await registrationAllowed(queryAdapter(c),{transactional:true}))return null;
  return create(c,email,secret)
 })}catch(err){if(err.code==='23505')return render(kind,'تعذر إنشاء الحساب. جرّب تسجيل الدخول.',409);if(err instanceof DraftPolicyError)return closedRegistration(locale,503);throw err}
 if(!uid)return closedRegistration(locale,403)
 }else{
 const ok=await verify(pw,row?.secret||'00000000000000000000000000000000:'+'00'.repeat(64))
 if(!ok||!row){noteAuthEvent('login_invalid');return render(kind,'بيانات الدخول غير صحيحة.',401)}
 uid=row.uid
 const factor=(await db.query("SELECT data FROM records WHERE kind='totp' AND id=$1",[uid])).rows[0]
 const state=JSON.parse(factor?.data||'{}')
 if(state.enabled){
 const supplied=(data.get('code')||'').trim().toLowerCase()
 const step=verifyCode(openSecret(state.secret,uid),supplied,state.last)
 const backup=/^[a-f0-9]{32}$/.test(supplied)?digest(supplied):''
 const backups=Array.isArray(state.backups)?state.backups:[]
 if(step===null&&(!backup||!backups.includes(backup))){noteAuthEvent('login_factor_denied');return render(kind,'أدخل رمز المصادقة الثنائية الصحيح.',401)}
 const consumed=await db.query("UPDATE records SET data=$1 WHERE kind='totp' AND id=$2 AND data=$3",[JSON.stringify({...state,last:step===null?state.last:step,backups:step===null?backups.filter(x=>x!==backup):backups}),uid,factor.data])
 if(!consumed.rowCount){noteAuthEvent('login_factor_denied');return render(kind,'أعد المحاولة برمز جديد.',401)}
 }
 }
 if((await db.query('SELECT blocked FROM users WHERE id=$1',[uid])).rows[0]?.blocked){if(kind==='login')noteAuthEvent('login_blocked');return render(kind,'الحساب موقوف.',403)}
 attempts.delete(email)
 const token=randomBytes(32).toString('hex')
 await db.query('DELETE FROM sessions WHERE expires<=extract(epoch from now()) OR digest=$1',[getToken(req)])
 await db.query('INSERT INTO sessions VALUES($1,$2,extract(epoch from now())::int+43200)',[digest(token),uid])
 if(kind==='login')noteAuthEvent('login_success');
 return redirect('/account',setCookie(token,43200))
 }finally{active--}
}

export async function recovery(db,req,issue=false){
 const locale=localeOf(req),t=(en,ar)=>locale==='en'?en:ar;
 const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Type':'text/plain; charset=utf-8'}
 const reply=(message,status=200)=>new Response(message,{status,headers})
 if(req.method==='GET'&&issue){
 const actor=await identity(db,req)
 const owner=JSON.parse((await db.query("SELECT data FROM records WHERE kind='owner' AND id='primary'")).rows[0]?.data||'{}').uid
 if(!actor||actor.userId!==owner)return reply(t('Forbidden','ممنوع'),403)
 const html='<!doctype html><html lang="'+locale+'" dir="'+(locale==='en'?'ltr':'rtl')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+t('Student account recovery','استعادة حساب طالب')+'</title></head><body><main class="wrap portal"><section class="academyBanner"><h1>'+t('Student account recovery','استعادة حساب طالب')+'</h1><p>'+t('Verify the student’s identity before creating a recovery code. The code is valid for 15 minutes, single-use, and must be shared through a secure channel.','تحقق من هوية الطالب قبل إصدار الرمز. الرمز صالح لمدة 15 دقيقة ويستخدم مرة واحدة. سلّمه عبر قناة آمنة.')+'</p></section><section><form method="post"><label>'+t('Student email','البريد الإلكتروني للطالب')+'<input type="email" name="email" required maxlength="180"></label><button class="btn primary">'+t('Create recovery code','إصدار رمز الاستعادة')+'</button></form></section><a class="btn" href="/admin/v2/overview">'+t('Control center','مركز التحكم')+'</a></main></body></html>';
 return new Response(renderStudioDocument(html,'/admin/password-reset',{signedIn:true,ownerAccess:true,locale}),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})

 }
 if(req.method==='GET'&&!issue)return new Response('<!doctype html><html lang="'+locale+'" dir="'+(locale==='en'?'ltr':'rtl')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+t('Password recovery','استعادة كلمة المرور')+'</title><link rel="stylesheet" href="/responsive.css"></head><body><main class="wrap portal"><h1>'+t('Password recovery','استعادة كلمة المرور')+'</h1><p>'+t('Request a temporary code from the Academy owner through a trusted channel.','اطلب رمزًا مؤقتًا من إدارة الأكاديمية عبر قناة موثوقة.')+'</p><form method="post"><label>'+t('Recovery code','الرمز')+'<input name="token" required maxlength="64"></label><label>'+t('New password','كلمة المرور الجديدة')+'<input type="password" name="password" required minlength="12" maxlength="160" autocomplete="new-password"></label><label>'+t('Confirm password','التأكيد')+'<input type="password" name="confirm" required minlength="12" maxlength="160" autocomplete="new-password"></label><button class="btn primary">'+t('Recover account','استعادة الحساب')+'</button></form><a href="/login">'+t('Sign in','تسجيل الدخول')+'</a></main></body></html>',{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return reply(t('Forbidden','ممنوع'),403)
 const data=new URLSearchParams(await req.text())
 const owner=JSON.parse((await db.query("SELECT data FROM records WHERE kind='owner' AND id='primary'")).rows[0]?.data||'{}').uid
 if(issue){
 const actor=await identity(db,req)
 if(!actor||actor.userId!==owner)return reply(t('Forbidden','ممنوع'),403)
 const email=(data.get('email')||'').trim().toLowerCase()
 const target=(await db.query('SELECT i.uid FROM identities i JOIN users u ON u.id=i.uid WHERE i.email=$1 AND u.blocked=0',[email])).rows[0]
 if(!target||target.uid===owner)return reply(t('Account unavailable','الحساب غير متاح'),404)
 const token=randomBytes(32).toString('hex')
 await db.query("INSERT INTO records VALUES('password_reset',$1,$2) ON CONFLICT(kind,id) DO UPDATE SET data=EXCLUDED.data",[target.uid,JSON.stringify({digest:digest(token),expires:Math.floor(Date.now()/1000)+900})])
 return reply(token)
 }
 const token=data.get('token')||'',pw=data.get('password')||''
 if(!/^[a-f0-9]{64}$/.test(token)||pw.length<12||pw.length>160||pw!==data.get('confirm'))return reply(t('Invalid recovery fields','حقول الاستعادة غير صالحة'),400)
 if(active>=2)return reply(t('Try later','حاول لاحقًا'),429)
 active++
 try{
 const key=digest(token)
 const row=(await db.query("SELECT id FROM records WHERE kind='password_reset' AND data::jsonb->>'digest'=$1 AND (data::jsonb->>'expires')::bigint>extract(epoch from now())",[key])).rows[0]
 if(!row||row.id===owner)return reply(t('Invalid or expired recovery code','رمز الاستعادة غير صالح أو منتهي الصلاحية'),403)
 const secret=await encode(pw)
 const ok=await transaction(db,async c=>{
 const consumed=await c.query("DELETE FROM records WHERE kind='password_reset' AND id=$1 AND data::jsonb->>'digest'=$2 AND (data::jsonb->>'expires')::bigint>extract(epoch from now()) RETURNING id",[row.id,key])
 if(!consumed.rowCount)return false
 const changed=await c.query('UPDATE identities SET secret=$1 WHERE uid=$2 AND EXISTS(SELECT 1 FROM users WHERE id=$2 AND blocked=0)',[secret,row.id])
 if(!changed.rowCount)return false
 await c.query('DELETE FROM sessions WHERE uid=$1',[row.id])
 return true
 })
 return ok?redirect('/login',setCookie('',0)):reply(t('Invalid or expired recovery code','رمز الاستعادة غير صالح أو منتهي الصلاحية'),403)
 }finally{active--}
}

export async function totpSettings(db,req){
 const locale=localeOf(req),t=(en,ar)=>locale==='en'?en:ar;
 const user=await identity(db,req)
 const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex','Content-Type':'text/plain; charset=utf-8'}
 const reply=(message,status=200)=>new Response(message,{status,headers})
 if(!user)return reply(t('Unauthorized','يجب تسجيل الدخول'),401)
 const uid=user.userId
 const read=async()=> (await db.query("SELECT data FROM records WHERE kind='totp' AND id=$1",[uid])).rows[0]
 if(req.method==='GET'){
 const row=await read(),enabled=row&&JSON.parse(row.data).enabled
 const html='<!doctype html><html lang="'+locale+'" dir="'+(locale==='en'?'ltr':'rtl')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+t('Two-factor authentication','المصادقة الثنائية')+'</title></head><body><main class="wrap portal"><section class="academyBanner"><h1>'+t('Two-factor authentication','المصادقة الثنائية')+'</h1><p>'+(enabled?t('Enabled','مفعلة'):t('Not enabled','غير مفعلة'))+'</p></section><section><form method="post"><label>'+t('Current password','كلمة المرور الحالية')+'<input type="password" name="password" required maxlength="160"></label><label>'+t('Authenticator code (confirm or disable)','رمز التطبيق (للتأكيد أو التعطيل)')+'<input name="code" inputmode="numeric" maxlength="6"></label>'+(enabled?'<button class="btn" name="action" value="disable">'+t('Disable','تعطيل')+'</button>':'<button class="btn primary" name="action" value="begin">'+t('Create secret','إنشاء مفتاح')+'</button> <button class="btn" name="action" value="confirm">'+t('Confirm enrollment','تأكيد التفعيل')+'</button>')+'</form></section><a class="btn" href="/settings">'+t('Settings','الإعدادات')+'</a></main></body></html>';
 return new Response(renderStudioDocument(html,'/security/totp',{signedIn:true,locale}),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})

 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return reply(t('Forbidden','ممنوع'),403)
 const data=new URLSearchParams(await req.text()),pw=data.get('password')||'',action=data.get('action'),code=data.get('code')||''
 if(!valid(user.email,pw)||!['begin','confirm','disable'].includes(action))return reply(t('Invalid fields','الحقول غير صالحة'),400)
 const key='totp:'+uid,now=Date.now()
 for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k)
 const count=attempts.get(key)||{n:0,until:now+600000}
 if(count.n>=8||active>=2||attempts.size>=2000)return reply(t('Try later','حاول لاحقًا'),429)
 attempts.set(key,{n:count.n+1,until:count.until});active++
 try{
 const account=(await db.query('SELECT i.secret FROM identities i JOIN users u ON u.id=i.uid WHERE i.uid=$1 AND u.blocked=0',[uid])).rows[0]
 if(!account||!await verify(pw,account.secret))return reply(t('Invalid password','كلمة المرور غير صحيحة'),403)
 const row=await read(),state=JSON.parse(row?.data||'{}')
 if(action==='begin'){
 if(state.enabled)return reply(t('Already enabled','المصادقة مفعلة بالفعل'),409)
 const secret=newSecret(),next=JSON.stringify({secret:sealSecret(secret,uid),enabled:false,expires:Math.floor(now/1000)+600,last:-1})
 const result=await db.query("INSERT INTO records VALUES('totp',$1,$2) ON CONFLICT(kind,id) DO UPDATE SET data=EXCLUDED.data WHERE records.data=$3",[uid,next,row?.data||''])
 if(!result.rowCount)return reply(t('Retry','أعد المحاولة'),409)
 const uri=enrollmentURI(secret,user.email)
 const {stdout}=await promisify(execFile)('/usr/bin/qrencode',['-t','PNG','-o','-','-l','M','-s','5','-m','4','--',uri],{encoding:'buffer',timeout:3000,maxBuffer:262144})
 const html='<!doctype html><html lang="'+locale+'" dir="'+(locale==='en'?'ltr':'rtl')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+t('Set up two-factor authentication','إعداد المصادقة الثنائية')+'</title></head><body><main class="wrap portal"><section class="product-panel"><h1>'+t('Connect an authenticator app','إعداد تطبيق المصادقة')+'</h1><p>'+t('Scan the code in your authenticator app. Never share this setup key.','امسح الرمز داخل تطبيق المصادقة. لا تشارك مفتاح الإعداد مع أي شخص.')+'</p><img width="240" height="240" alt="'+t('Authenticator setup QR code','رمز إعداد المصادقة الثنائية')+'" src="data:image/png;base64,'+stdout.toString('base64')+'"><p>'+t('Or enter this key manually:','أو أدخل المفتاح يدويًا:')+'</p><code dir="ltr">'+new URL(uri).searchParams.get('secret')+'</code><form method="post" action="/security/totp"><label>'+t('Password','كلمة المرور')+'<input type="password" name="password" required maxlength="160" autocomplete="current-password"></label><label>'+t('Authenticator code','رمز تطبيق المصادقة')+'<input name="code" inputmode="numeric" autocomplete="one-time-code" required maxlength="6"></label><button name="action" value="confirm">'+t('Confirm activation','تأكيد التفعيل')+'</button></form></section></main></body></html>';
 return new Response(renderStudioDocument(html,'/security/totp',{signedIn:true,locale})??html,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})

 }
 if(!row||!state.secret|| (action==='confirm'&&(state.enabled||state.expires<=Math.floor(now/1000))) || (action==='disable'&&!state.enabled))return reply(t('Invalid enrollment state','حالة الإعداد غير صالحة'),409)
 const step=verifyCode(openSecret(state.secret,uid),code,state.last)
 if(step===null)return reply(t('Invalid code','الرمز غير صحيح'),403)
 const backupCodes=action==='confirm'?Array.from({length:8},()=>randomBytes(16).toString('hex')):[]
 const ok=await transaction(db,async c=>{
 const result=action==='disable'?await c.query("DELETE FROM records WHERE kind='totp' AND id=$1 AND data=$2",[uid,row.data]):await c.query("UPDATE records SET data=$1 WHERE kind='totp' AND id=$2 AND data=$3",[JSON.stringify({secret:state.secret,enabled:true,last:step,backups:backupCodes.map(digest)}),uid,row.data])
 if(!result.rowCount)return false
 await c.query('DELETE FROM sessions WHERE uid=$1 AND digest<>$2',[uid,getToken(req)])
 return true
 })
 if(ok&&action==='confirm')return reply(t('Save these eight single-use recovery codes securely. They will not be displayed again.','احفظ رموز الاستعادة الثمانية هذه في مكان آمن. كل رمز صالح لاستخدام واحد ولن يعرض مرة أخرى.')+'\n'+backupCodes.join('\n'))
 return ok?new Response(null,{status:303,headers:{Location:'/security/totp','Cache-Control':'no-store'}}):reply(t('Retry','أعد المحاولة'),409)
 }finally{active--}
}
