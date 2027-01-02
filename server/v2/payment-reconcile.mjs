import {randomUUID} from 'node:crypto';
import {brokerConfig,createAcademyBrokerClient} from './payment-broker.mjs';
import {academyCheckoutAction,academyPaddleCheckoutAction,academyPaddleRefundStatus} from './payment-checkout.mjs';
/** Bounded read-only-to-provider reconciliation. Never start, capture, confirm,
 * cancel, or submit proof from a scheduled wake. Local receipt/grant/ack are idempotent.
 */
export async function reconcileAcademyPayments(db,{makeBroker=()=>createAcademyBrokerClient(),configured=()=>!!brokerConfig(),limit=3}={}){
 if(!Number.isSafeInteger(limit)||limit<1||limit>3)throw Error('PAYMENT_RECONCILE_LIMIT');
 if(!configured())return {checked:0,disabled:true};
 const policy=await db.prepare('SELECT enabled FROM v2_payment_policy WHERE singleton').first();
 if(policy?.enabled!==true)return {checked:0,disabled:true};
 const lease=randomUUID(),rows=await db.withTransaction(async tx=>{
  if((await tx.prepare('SELECT enabled FROM v2_payment_policy WHERE singleton FOR SHARE').first())?.enabled!==true)return [];
  const {results}=await tx.prepare("SELECT q.order_id,o.uid,o.method,q.attempts,f.order_id AS fulfilled FROM v2_payment_reconcile_queue q JOIN v2_payment_orders o ON o.id=q.order_id LEFT JOIN v2_payment_fulfillments f ON f.order_id=q.order_id WHERE q.next_check_at<=clock_timestamp() AND (q.lease_until IS NULL OR q.lease_until<clock_timestamp()) AND NOT EXISTS(SELECT 1 FROM v2_payment_closures c WHERE c.order_id=q.order_id) AND NOT EXISTS(SELECT 1 FROM v2_payment_refund_resolutions r WHERE r.order_id=q.order_id) ORDER BY q.next_check_at,q.order_id LIMIT ? FOR UPDATE OF q SKIP LOCKED").bind(limit).all();
  for(const r of results)await tx.prepare("UPDATE v2_payment_reconcile_queue SET lease_token=?,lease_until=clock_timestamp()+interval '3 minutes' WHERE order_id=?").bind(lease,r.order_id).run();
  return results;
 });
 const broker=rows.length?makeBroker():null;let checked=0,failed=0,disabled=false;
 for(const row of rows){
  let delay=120,attempts=0;
  try{
   if((await db.prepare('SELECT enabled FROM v2_payment_policy WHERE singleton').first())?.enabled!==true){disabled=true;delay=60;continue;}
   const result=row.method==='paddle'&&row.fulfilled&&process.env.ACADEMY_PADDLE_REFUNDS_ENABLED==='true'?await academyPaddleRefundStatus(db,row.uid,row.order_id,{broker}):row.method==='paddle'?await academyPaddleCheckoutAction(db,row.uid,{action:'status',orderId:row.order_id},{broker}):await academyCheckoutAction(db,row.uid,{action:row.fulfilled?'refund-status':'status',orderId:row.order_id},{broker});
   checked++;delay=result.state==='fulfilled'&&result.brokerAcknowledged===false?120:result.state==='fulfilled'||row.fulfilled?3600:result.state==='review'||result.state==='receipt_verified'?300:120;
  }catch{failed++;attempts=Math.min(16,Number(row.attempts||0)+1);delay=Math.min(3600,60*2**attempts);}
  finally{
   await db.prepare("UPDATE v2_payment_reconcile_queue SET attempts=?,next_check_at=clock_timestamp()+(?::integer*interval '1 second'),lease_token=NULL,lease_until=NULL WHERE order_id=? AND lease_token=?").bind(attempts,delay,row.order_id,lease).run();
  }
 }
 return {checked,failed,disabled};
}
