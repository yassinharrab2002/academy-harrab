import {randomUUID,timingSafeEqual} from 'node:crypto';
import {brokerConfig,createPrivateBrokerTransport,academyCommerceSignature} from './payment-broker.mjs';
import {DraftPolicyError} from './draft-policy.mjs';
const fail=(code='ACADEMY_EMAIL_UNAVAILABLE',status=503)=>{throw new DraftPolicyError(code,status)};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const validEmail=e=>typeof e==='string'&&e.length<=180&&e===e.trim().toLowerCase()&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(e);
const validUid=u=>typeof u==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(u);
const enabled=env=>env.ACADEMY_BILLING_EMAIL_ENABLED==='true';
export function createAcademyMailClient(config=brokerConfig(),{transport,clock=()=>Math.floor(Date.now()/1000),nonceFactory=randomUUID}={}){
 if(!config?.connectIP||!config.caPem)fail();
 const target=new URL(config.endpoint),send=transport??createPrivateBrokerTransport(target,config.connectIP,config.caPem);
 return async body=>{
  if(!validUid(body?.uid)||!validEmail(body?.email)||!['en','ar'].includes(body.locale))fail('ACADEMY_EMAIL_INVALID',400);
  const action=body.action;
  if(action==='academy_email_begin'?!exact(body,['action','uid','email','locale']):action==='academy_email_verify'?!exact(body,['action','uid','email','locale','code'])||!/^[0-9]{8}$/.test(body.code):action==='academy_email_expiry'?!exact(body,['action','uid','email','locale','orderId','expiresAt'])||!/^academy-[0-9a-f-]{36}$/.test(body.orderId)||!Number.isSafeInteger(body.expiresAt)||body.expiresAt<=clock()||body.expiresAt>clock()+72*3600:true)fail('ACADEMY_EMAIL_INVALID',400);
  const raw=JSON.stringify(body),ts=String(clock()),nonce=nonceFactory();
  if(Buffer.byteLength(raw)>2048||!validUid(nonce)||!/^\d{10}$/.test(ts))fail('ACADEMY_EMAIL_INVALID',400);
  let r;try{r=await send(target.href,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','X-Harrab-Commerce-Timestamp':ts,'X-Harrab-Commerce-Nonce':nonce,'X-Harrab-Commerce-Signature':academyCommerceSignature(config.key,ts,nonce,raw)},body:raw,redirect:'error',credentials:'omit',signal:AbortSignal.timeout(15000)});}catch{fail();}
  const response=await r.text(),rt=r.headers.get('X-Harrab-Commerce-Timestamp'),sign=r.headers.get('X-Harrab-Commerce-Signature');
  if(Buffer.byteLength(response)>2048||r.redirected||!r.ok||!r.headers.get('Content-Type')?.startsWith('application/json')||r.headers.get('X-Harrab-Commerce-Nonce')!==nonce||!/^\d{10}$/.test(rt||'')||Math.abs(clock()-Number(rt))>60||! /^[a-f0-9]{64}$/.test(sign||'')||!timingSafeEqual(Buffer.from(sign,'hex'),Buffer.from(academyCommerceSignature(config.key,rt,nonce,response),'hex')))fail();
  let parsed;try{parsed=JSON.parse(response);}catch{fail();}
  if(!exact(parsed,['success','data'])||parsed.success!==true||!exact(parsed.data,['state']))fail();
  const allowed=action==='academy_email_begin'?['queued','verified','limited']:action==='academy_email_verify'?['verified','invalid']:['queued','limited'];
  if(!allowed.includes(parsed.data.state))fail();return parsed.data;
 };
}
export async function academyBillingEmailState(db,uid,email){
 if(!validUid(uid)||!validEmail(email))return {verified:false,enabled:false};
 const row=await db.prepare('SELECT enabled FROM v2_billing_email_preferences WHERE uid=? AND verified_email=?').bind(uid,email).first();
 return {verified:!!row,enabled:row?.enabled===true};
}
export async function changeAcademyBillingEmail(db,uid,email,locale,input,{env=process.env,broker}={}){
 if(!enabled(env))fail('ACADEMY_EMAIL_DISABLED');
 if(!validUid(uid)||!validEmail(email)||!['ar','en'].includes(locale)||!input||!['begin','verify','disable'].includes(input.action))fail('ACADEMY_EMAIL_INVALID',400);
 if(input.action==='verify'?!exact(input,['action','code'])||typeof input.code!=='string'||! /^[0-9]{8}$/.test(input.code):!exact(input,['action']))fail('ACADEMY_EMAIL_INVALID',400);
 const active=await db.prepare('SELECT i.uid FROM identities i JOIN users u ON u.id=i.uid AND u.blocked=0 WHERE i.uid=? AND i.email=? AND u.email=i.email').bind(uid,email).first();
 if(!active)fail('ACADEMY_EMAIL_INVALID',403);
 if(input.action==='disable'){
  await db.prepare('UPDATE v2_billing_email_preferences SET enabled=false WHERE uid=? AND verified_email=?').bind(uid,email).run();return {state:'disabled'};
 }
 broker??=createAcademyMailClient();
 const response=await broker({action:input.action==='begin'?'academy_email_begin':'academy_email_verify',uid,email,locale,...(input.action==='verify'?{code:input.code}:{})});
 if(response?.state==='verified'){
  const saved=await db.prepare("INSERT INTO v2_billing_email_preferences(uid,verified_email,locale,enabled) SELECT i.uid,i.email,?,true FROM identities i JOIN users u ON u.id=i.uid AND u.blocked=0 AND u.email=i.email WHERE i.uid=? AND i.email=? ON CONFLICT(uid) DO UPDATE SET verified_email=EXCLUDED.verified_email,locale=EXCLUDED.locale,enabled=true,verified_at=clock_timestamp() RETURNING uid").bind(locale,uid,email).first();
  if(!saved)fail('ACADEMY_EMAIL_INVALID',403);
 }
 return {state:response?.state};
}
export async function queueAcademyBillingEmails(db,now=Math.floor(Date.now()/1000),{env=process.env,broker}={}){
 if(!enabled(env)||env.ACADEMY_BILLING_REMINDERS_ENABLED!=='true')return {queued:0,disabled:true};
 const {results}=await db.prepare(`SELECT n.uid,n.order_id,n.expires_at,p.locale,i.email FROM v2_billing_expiry_notices n
 JOIN v2_student_assignments a ON a.uid=n.uid AND a.payment_order_id=n.order_id AND a.expires_at=n.expires_at AND a.mode='native'
 JOIN users u ON u.id=n.uid AND u.blocked=0
 JOIN identities i ON i.uid=n.uid AND i.email=u.email
 JOIN v2_billing_email_preferences p ON p.uid=n.uid AND p.verified_email=i.email AND p.enabled
 JOIN v2_payment_orders o ON o.id=n.order_id AND o.uid=n.uid AND o.environment='live'
 JOIN v2_payment_receipts r ON r.order_id=o.id AND r.amount_minor>0
 JOIN v2_payment_fulfillments f ON f.order_id=o.id AND f.uid=n.uid AND f.resulting_expiry=n.expires_at
 JOIN v2_active_runtime rt ON rt.singleton AND rt.release_id=a.release_id
 JOIN v2_access_config cfg ON cfg.singleton AND cfg.enabled AND cfg.revision=rt.config_revision
 LEFT JOIN v2_billing_email_deliveries d ON d.uid=n.uid AND d.order_id=n.order_id AND d.expires_at=n.expires_at
 WHERE n.expires_at>? AND n.expires_at<=? AND (d.uid IS NULL OR d.state='pending' AND d.attempts<8 AND d.next_attempt_at<=clock_timestamp())
 AND NOT EXISTS(SELECT 1 FROM v2_payment_refunds rr WHERE rr.order_id=o.id AND rr."full"=true)
 ORDER BY n.expires_at,n.uid LIMIT 5`).bind(now,now+72*3600).all();
 if(!results.length)return {queued:0,disabled:false};
 broker??=createAcademyMailClient();let queued=0,review=0;
 for(const row of results){
  const expiry=Number(row.expires_at);
  const claim=await db.prepare("INSERT INTO v2_billing_email_deliveries(uid,order_id,expires_at) VALUES(?,?,?) ON CONFLICT(uid,order_id,expires_at) DO UPDATE SET attempts=v2_billing_email_deliveries.attempts+1,next_attempt_at=clock_timestamp()+interval '10 minutes' WHERE v2_billing_email_deliveries.state='pending' AND v2_billing_email_deliveries.attempts<8 AND v2_billing_email_deliveries.next_attempt_at<=clock_timestamp() RETURNING attempts").bind(row.uid,row.order_id,expiry).first();
  if(!claim)continue;
  try{
   const accepted=await broker({action:'academy_email_expiry',uid:row.uid,email:row.email,locale:row.locale,orderId:row.order_id,expiresAt:expiry});
   if(accepted.state==='queued'){await db.prepare("UPDATE v2_billing_email_deliveries SET state='queued' WHERE uid=? AND order_id=? AND expires_at=?").bind(row.uid,row.order_id,expiry).run();queued++;}
   else if(accepted.state!=='limited')fail();
  }catch{review++;}
  if(Number(claim.attempts)>=8)await db.prepare("UPDATE v2_billing_email_deliveries SET state='review' WHERE uid=? AND order_id=? AND expires_at=? AND state='pending'").bind(row.uid,row.order_id,expiry).run();
 }
 return {queued,review,disabled:false};
}
export function renderAcademyBillingEmail(state,locale,notice=''){
 const en=locale==='en',t=(e,a)=>en?e:a;
 const message={queued:t('Verification code queued. Check your email.','أُضيف رمز التحقق إلى قائمة الإرسال. تحقق من بريدك.'),verified:t('Email verified; billing emails enabled.','تم تأكيد البريد وتفعيل رسائل الاشتراك.'),invalid:t('Code invalid or expired.','الرمز غير صالح أو منتهي.'),limited:t('Please wait before requesting another code.','يرجى الانتظار قبل طلب رمز جديد.'),disabled:t('Billing emails disabled.','تم إيقاف رسائل الاشتراك.'),error:t('Email action could not be confirmed.','لم يتأكد إجراء البريد.')}[notice]||'';
 return '<section class="academyBanner"><h1>'+t('Billing email','بريد الاشتراك')+'</h1><p>'+t('Verify ownership of your current account email to receive expiry reminders. This does not change sign-in or password recovery.','أكد ملكية بريد حسابك الحالي لتلقي تذكيرات انتهاء العضوية. لا يغيّر ذلك تسجيل الدخول أو استعادة كلمة المرور.')+'</p></section><section><p>'+ (state.enabled?t('Verified and enabled','مؤكد ومفعّل'):state.verified?t('Verified, disabled','مؤكد ومعطّل'):t('Not verified','غير مؤكد'))+'</p>'+ (message?'<p role="status">'+message+'</p>':'')+'<form method="post" action="/account/billing-email"><input type="hidden" name="action" value="begin"><button class="btn primary">'+t('Send verification code / enable','إرسال رمز التأكيد / تفعيل')+'</button></form><form method="post" action="/account/billing-email"><input type="hidden" name="action" value="verify"><label>'+t('8-digit code','رمز من 8 أرقام')+'<input name="code" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8"></label><button class="btn">'+t('Verify email','تأكيد البريد')+'</button></form><form method="post" action="/account/billing-email"><input type="hidden" name="action" value="disable"><button class="btn">'+t('Disable billing email','إيقاف رسائل الاشتراك')+'</button></form><a class="btn" href="/account">'+t('Back to account','العودة للحساب')+'</a></section>';
}
