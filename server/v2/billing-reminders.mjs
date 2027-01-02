import {readRuntimeConfig} from './runtime-access.mjs';
const windowSeconds=72*3600;
export function academyReminderDue(expiry,now){const e=Number(expiry);return Number.isSafeInteger(e)&&Number.isSafeInteger(now)&&e>now&&e-now<=windowSeconds;}
export async function queueAcademyBillingNotices(db,now=Math.floor(Date.now()/1000),env=process.env){
 if(env.ACADEMY_BILLING_REMINDERS_ENABLED!=='true')return {queued:0,disabled:true};
 return db.withTransaction(async tx=>{
  const runtime=await readRuntimeConfig(tx);if(!runtime.enabled)return {queued:0,disabled:true};
  const {results}=await tx.prepare(`SELECT a.uid,a.payment_order_id,a.expires_at FROM v2_student_assignments a
   JOIN users u ON u.id=a.uid AND u.blocked=0
   JOIN v2_payment_orders o ON o.id=a.payment_order_id AND o.uid=a.uid AND o.environment='live'
   JOIN v2_payment_receipts r ON r.order_id=o.id AND r.amount_minor>0
   JOIN v2_payment_fulfillments f ON f.order_id=o.id AND f.uid=a.uid AND f.resulting_expiry=a.expires_at
   WHERE a.mode='native' AND a.release_id=? AND a.expires_at>? AND a.expires_at<=?
   AND NOT EXISTS(SELECT 1 FROM v2_payment_refunds rr WHERE rr.order_id=o.id AND rr."full"=true)
   AND NOT EXISTS(SELECT 1 FROM v2_billing_expiry_notices n WHERE n.uid=a.uid AND n.order_id=o.id AND n.expires_at=a.expires_at)
   ORDER BY a.expires_at,a.uid LIMIT 30 FOR UPDATE OF a,u SKIP LOCKED`).bind(runtime.engine.id,now,now+windowSeconds).all();
  let queued=0;
  for(const row of results){if(!academyReminderDue(row.expires_at,now))continue;const v=await tx.prepare('INSERT INTO v2_billing_expiry_notices(uid,order_id,expires_at) VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING uid').bind(row.uid,row.payment_order_id,Number(row.expires_at)).first();if(v)queued++;}
  return {queued,disabled:false};
 });
}
export async function academyBillingNoticeMessages(db,uid,locale,now=Math.floor(Date.now()/1000)){
 const {results}=await db.prepare(`SELECT n.expires_at,extract(epoch from n.created_at)::bigint AS stamp FROM v2_billing_expiry_notices n
 JOIN v2_student_assignments a ON a.uid=n.uid AND a.payment_order_id=n.order_id AND a.expires_at=n.expires_at
 JOIN users u ON u.id=n.uid AND u.blocked=0
 JOIN v2_active_runtime rt ON rt.singleton AND rt.release_id=a.release_id
 JOIN v2_access_config cfg ON cfg.singleton AND cfg.enabled AND cfg.revision=rt.config_revision
 WHERE n.uid=? AND n.expires_at>? AND n.expires_at<=? ORDER BY n.created_at DESC LIMIT 3`).bind(uid,now,now+windowSeconds).all();
 return results.map(row=>{const date=new Intl.DateTimeFormat(locale==='en'?'en-GB':'ar-MA',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Casablanca'}).format(new Date(Number(row.expires_at)*1000));return {stamp:Number(row.stamp),details:locale==='en'?'Your Academy membership expires on '+date+' (Morocco time). Review your membership.':'تنتهي عضويتك في الأكاديمية في '+date+' (توقيت المغرب). راجع اشتراكك.'};});
}
