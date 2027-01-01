import {createHash,randomUUID} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
import {readRuntimeConfig,runtimeAccount} from './runtime-access.mjs';
import {profileKeyFor} from './entitlements.mjs';
import {subscriptionExpiry} from './subscriptions.mjs';

export const ACADEMY_PAYMENT_PRODUCT='academy-membership-v1';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const exact=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o))&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,90}$/.test(v);
const orderId=v=>typeof v==='string'&&/^academy-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
const externalId=v=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const validMethod=(method,currency)=>['paypal','bank_transfer'].includes(method)&&['MAD','USD','EUR','SAR'].includes(currency)&&(method!=='paypal'||['USD','EUR'].includes(currency));
const validEnv=v=>['sandbox','live'].includes(v);
const quoteKeys=['id','product','uid','requestRevision','releaseId','planId','planRevision','planAmountMinor','baseMinor','taxMinor','amountMinor','taxInclusive','taxRateBasisPoints','currency','durationDays','method','environment'];
export function academyPriceMinor(planAmountMinor,taxRateBasisPoints,taxInclusive){
 if(!integer(planAmountMinor,1,1000000000)||!integer(taxRateBasisPoints,0,10000)||typeof taxInclusive!=='boolean')fail('PAYMENT_PRICE_INVALID');
 const price=BigInt(planAmountMinor),rate=BigInt(taxRateBasisPoints),denominator=taxInclusive?10000n+rate:10000n;
 const taxMinor=Number((price*rate+denominator/2n)/denominator);
 const baseMinor=taxInclusive?planAmountMinor-taxMinor:planAmountMinor;
 const amountMinor=taxInclusive?planAmountMinor:planAmountMinor+taxMinor;
 if(baseMinor<1)fail('PAYMENT_PRICE_INVALID');
 return {planAmountMinor,baseMinor,taxMinor,amountMinor,taxInclusive,taxRateBasisPoints};
}
function validateQuote(q){
 if(!exact(q,quoteKeys)||!orderId(q.id)||q.product!==ACADEMY_PAYMENT_PRODUCT||!id(q.uid)||!id(q.releaseId)||!id(q.planId)||!integer(q.requestRevision,1,Number.MAX_SAFE_INTEGER-1)||!integer(q.planRevision,1,Number.MAX_SAFE_INTEGER)||!integer(q.planAmountMinor,1,1000000000)||!integer(q.baseMinor,1,1000000000)||!integer(q.taxMinor,0,1000000000)||!integer(q.amountMinor,1,2000000000)||typeof q.taxInclusive!=='boolean'||!integer(q.taxRateBasisPoints,0,10000)||!integer(q.durationDays,1,3650)||!validMethod(q.method,q.currency)||!validEnv(q.environment))fail('PAYMENT_QUOTE_INVALID');
 const pricing=academyPriceMinor(q.planAmountMinor,q.taxRateBasisPoints,q.taxInclusive);
 if(pricing.baseMinor!==q.baseMinor||pricing.taxMinor!==q.taxMinor||pricing.amountMinor!==q.amountMinor)fail('PAYMENT_QUOTE_INVALID');
 return q;
}
export function academyQuoteDigest(quote){
 const q=validateQuote(quote);
 return createHash('sha256').update(JSON.stringify(quoteKeys.map(k=>q[k]))).digest('hex');
}
function quoteFromRow(row){
 const q=validateQuote({id:row.id,product:row.product,uid:row.uid,requestRevision:Number(row.request_revision),releaseId:row.release_id,planId:row.plan_id,planRevision:Number(row.plan_revision),planAmountMinor:Number(row.plan_amount_minor),baseMinor:Number(row.base_minor),taxMinor:Number(row.tax_minor),amountMinor:Number(row.amount_minor),taxInclusive:row.tax_inclusive,taxRateBasisPoints:Number(row.tax_rate_basis_points),currency:row.currency,durationDays:Number(row.duration_days),method:row.method,environment:row.environment});
 if(academyQuoteDigest(q)!==row.quote_digest)fail('PAYMENT_QUOTE_INTEGRITY');
 return q;
}
function verifiedReceipt(input){
 const keys=['product','orderId','uid','quoteDigest','method','environment','amountMinor','currency','brokerReceiptId','providerTransactionId'];
 if(!exact(input,keys)||input.product!==ACADEMY_PAYMENT_PRODUCT||!orderId(input.orderId)||!id(input.uid)||!/^[a-f0-9]{64}$/.test(input.quoteDigest)||!validMethod(input.method,input.currency)||!validEnv(input.environment)||!integer(input.amountMinor,1,2000000000)||!externalId(input.brokerReceiptId)||!externalId(input.providerTransactionId))fail('PAYMENT_RECEIPT_INVALID',400);
 return input;
}
export function matchAcademyReceipt(quote,receipt){
 const q=validateQuote(quote),r=verifiedReceipt(receipt);
 if(r.orderId!==q.id||r.uid!==q.uid||r.quoteDigest!==academyQuoteDigest(q)||r.amountMinor!==q.amountMinor||r.currency!==q.currency||r.method!==q.method||r.environment!==q.environment)fail('PAYMENT_RECEIPT_MISMATCH');
 return r;
}
async function lockedRuntime(tx){
 const cfg=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR SHARE').first(),r=await readRuntimeConfig(tx);
 if(cfg?.enabled!==true||r.enabled!==true||r.engine.schema!==2||Number(cfg.revision)!==r.revision)fail('PAYMENT_RUNTIME_UNAVAILABLE',503);
 return r;
}
const readPolicy=tx=>tx.prepare('SELECT enabled,automatic_fulfillment,environment,tax_rate_basis_points,tax_inclusive FROM v2_payment_policy WHERE singleton FOR SHARE').first();
async function student(tx,uid){
 const u=await tx.prepare('SELECT id,plan,expires,blocked,request FROM users WHERE id=? FOR UPDATE').bind(uid).first();
 const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
 if(!u||u.blocked!==0||JSON.parse(owner?.data||'{}').uid===uid)fail('PAYMENT_STUDENT_UNAVAILABLE',403);
 return u;
}
const request=(tx,uid)=>tx.prepare('SELECT uid,release_id,plan_id,revision,state FROM v2_subscription_requests WHERE uid=? FOR UPDATE').bind(uid).first();
const order=(tx,id)=>tx.prepare('SELECT * FROM v2_payment_orders WHERE id=? FOR UPDATE').bind(id).first();
const fulfillment=(tx,id)=>tx.prepare('SELECT uid,request_revision,resulting_expiry FROM v2_payment_fulfillments WHERE order_id=?').bind(id).first();
const fulfilledView=(id,row,replayed=true)=>({orderId:id,receiptAccepted:true,fulfilled:true,replayed,expires:Number(row.resulting_expiry)});

/** Internal only. The caller supplies a server-authenticated student ID, not a client claim.
 * Creates a durable exact quote from an existing request, with no network or payment call.
 */
export async function prepareAcademyPaymentOrder(db,uid,input,now=Math.floor(Date.now()/1000)){
 if(!id(uid)||!exact(input,['requestRevision','method'])||!integer(input.requestRevision,1,Number.MAX_SAFE_INTEGER-1)||!['paypal','bank_transfer'].includes(input.method)||!integer(now,1,2147483647))fail('PAYMENT_ORDER_INVALID',400);
 return db.withTransaction(async tx=>{
  const runtime=await lockedRuntime(tx),policy=await readPolicy(tx);
  if(policy?.enabled!==true||!validEnv(policy.environment)||runtime.engine.settings.availability!=='available')fail('PAYMENT_DISABLED',503);
  const u=await student(tx,uid),q=await request(tx,uid);
  if(q?.state!=='pending'||Number(q.revision)!==input.requestRevision||q.release_id!==runtime.engine.id)fail('PAYMENT_REQUEST_STALE');
  const p=runtime.engine.nativePlans.get(q.plan_id);
  if(!p||!integer(Number(p.price_minor),1,1000000000)||!validMethod(input.method,p.currency))fail('PAYMENT_PLAN_UNAVAILABLE');
  const {account}=await runtimeAccount(tx,runtime.engine,u,now);
  subscriptionExpiry(account,profileKeyFor(q.plan_id),Number(p.duration_days),now);
  const prior=await tx.prepare('SELECT * FROM v2_payment_orders WHERE uid=? AND request_revision=? FOR UPDATE').bind(uid,input.requestRevision).first();
  const quote=validateQuote({id:prior?.id??'academy-'+randomUUID(),product:ACADEMY_PAYMENT_PRODUCT,uid,requestRevision:input.requestRevision,releaseId:runtime.engine.id,planId:q.plan_id,planRevision:Number(p.revision),...academyPriceMinor(Number(p.price_minor),Number(policy.tax_rate_basis_points),policy.tax_inclusive),currency:p.currency,durationDays:Number(p.duration_days),method:input.method,environment:policy.environment});
  const quoteDigest=academyQuoteDigest(quote);
  if(prior){if(quoteFromRow(prior).uid!==uid||prior.quote_digest!==quoteDigest)fail('PAYMENT_QUOTE_ALREADY_EXISTS');return {...quote,quoteDigest};}
  const inserted=await tx.prepare('INSERT INTO v2_payment_orders(id,product,uid,request_revision,release_id,plan_id,plan_revision,plan_amount_minor,base_minor,tax_minor,amount_minor,tax_inclusive,tax_rate_basis_points,currency,duration_days,method,environment,quote_digest) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id').bind(...quoteKeys.map(k=>quote[k]),quoteDigest).first();
  if(inserted?.id!==quote.id)fail('PAYMENT_QUOTE_NOT_PERSISTED',503);
  return {...quote,quoteDigest};
 });
}
function validateStoredReceipt(q,row,r){
 if(!row)fail('PAYMENT_RECEIPT_UNAVAILABLE');
 const stored=matchAcademyReceipt(q,{product:row.product,orderId:row.order_id,uid:q.uid,quoteDigest:row.quote_digest,method:row.method,environment:row.environment,amountMinor:Number(row.amount_minor),currency:row.currency,brokerReceiptId:row.broker_receipt_id,providerTransactionId:row.provider_transaction_id});
 if(r&&(stored.brokerReceiptId!==r.brokerReceiptId||stored.providerTransactionId!==r.providerTransactionId))fail('PAYMENT_RECEIPT_CONFLICT');
 return stored;
}
/** No automatic grant when the settlement is sandbox, stale, disabled or mismatched.
 * The immutable receipt is retained for reconciliation. No owner identity is fabricated.
 */
export async function fulfillAcceptedAcademyPayment(db,oid,now=Math.floor(Date.now()/1000)){
 if(!orderId(oid)||!integer(now,1,2147483647))fail('PAYMENT_ORDER_INVALID',400);
 return db.withTransaction(async tx=>{
  const existing=await fulfillment(tx,oid);if(existing)return fulfilledView(oid,existing);
  const runtime=await lockedRuntime(tx),policy=await readPolicy(tx);
  if(policy?.enabled!==true||policy.automatic_fulfillment!==true||policy.environment!=='live'||runtime.engine.settings.availability!=='available')fail('PAYMENT_FULFILLMENT_DISABLED',503);
  // Read owner id and acquire the student/request locks before the payment-order lock.
  // This matches ordinary subscription review lock order, avoiding grant races.
  const candidate=await tx.prepare('SELECT uid FROM v2_payment_orders WHERE id=?').bind(oid).first();
  if(!candidate)fail('PAYMENT_ORDER_UNKNOWN',404);
  const u=await student(tx,candidate.uid),req=await request(tx,u.id),row=await order(tx,oid);
  const repeat=await fulfillment(tx,oid);if(repeat)return fulfilledView(oid,repeat);
  const q=quoteFromRow(row);
  const receipt=await tx.prepare('SELECT * FROM v2_payment_receipts WHERE order_id=?').bind(oid).first();
  validateStoredReceipt(q,receipt);
  if(q.environment!=='live'||q.uid!==u.id||req?.uid!==u.id||req.state!=='pending'||Number(req.revision)!==q.requestRevision||req.release_id!==q.releaseId||req.plan_id!==q.planId||runtime.engine.id!==q.releaseId)fail('PAYMENT_FULFILLMENT_STALE');
  const p=runtime.engine.nativePlans.get(q.planId);
  if(!p||Number(p.revision)!==q.planRevision||Number(p.price_minor)!==q.planAmountMinor||p.currency!==q.currency||Number(p.duration_days)!==q.durationDays)fail('PAYMENT_FULFILLMENT_STALE');
  const {account}=await runtimeAccount(tx,runtime.engine,u,now);
  const expiry=subscriptionExpiry(account,profileKeyFor(q.planId),q.durationDays,now);
  const applied=await tx.prepare('INSERT INTO v2_payment_fulfillments(order_id,uid,request_revision,resulting_expiry) VALUES(?,?,?,?) RETURNING order_id').bind(oid,u.id,q.requestRevision,expiry).first();
  if(applied?.order_id!==oid)fail('PAYMENT_FULFILLMENT_NOT_PERSISTED',503);
  await tx.prepare("INSERT INTO v2_student_assignments(uid,release_id,profile_key,mode,expires_at,actor,payment_order_id) VALUES(?,?,?,'native',?,NULL,?) ON CONFLICT(uid) DO UPDATE SET release_id=EXCLUDED.release_id,profile_key=EXCLUDED.profile_key,mode='native',expires_at=EXCLUDED.expires_at,actor=NULL,payment_order_id=EXCLUDED.payment_order_id").bind(u.id,q.releaseId,profileKeyFor(q.planId),expiry,oid).run();
  const updated=await tx.prepare("UPDATE v2_subscription_requests SET state='approved',revision=revision+1,actor=NULL,payment_order_id=?,reason='Verified broker settlement',updated_at=clock_timestamp() WHERE uid=? AND revision=? AND state='pending' RETURNING uid").bind(oid,u.id,q.requestRevision).first();
  if(updated?.uid!==u.id)fail('PAYMENT_REQUEST_STALE');
  return fulfilledView(oid,{resulting_expiry:expiry},false);
 });
}
/** Construct only in server-side payment infrastructure with an authoritative verifier.
 * The verifier is responsible for broker authentication and independently confirming
 * final captured/approved status. Never use request JSON as verifier output.
 * This module is not mounted on an HTTP route; no provider traffic is initiated.
 */
export function academyPaymentSettlementAdapter(db,verifySettlement){
 if(typeof verifySettlement!=='function')fail('PAYMENT_VERIFIER_REQUIRED',503);
 return async evidence=>{
  const r=verifiedReceipt(await verifySettlement(evidence));
  await db.withTransaction(async tx=>{
   const row=await order(tx,r.orderId);if(!row)fail('PAYMENT_ORDER_UNKNOWN',404);
   const q=quoteFromRow(row);matchAcademyReceipt(q,r);
   const existing=await tx.prepare('SELECT * FROM v2_payment_receipts WHERE order_id=?').bind(q.id).first();
   if(existing){validateStoredReceipt(q,existing,r);return;}
   const inserted=await tx.prepare('INSERT INTO v2_payment_receipts(order_id,product,broker_receipt_id,provider_transaction_id,method,environment,amount_minor,currency,quote_digest) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING order_id').bind(q.id,r.product,r.brokerReceiptId,r.providerTransactionId,q.method,q.environment,q.amountMinor,q.currency,r.quoteDigest).first();
   if(inserted?.order_id!==q.id)fail('PAYMENT_RECEIPT_REUSED');
  });
  // A failed fulfillment must never erase a verified financial receipt. Callers
  // reconcile this state or retry the same order after policy review; no new charge.
  try{return await fulfillAcceptedAcademyPayment(db,r.orderId);}
  catch(e){if(e instanceof DraftPolicyError)return {orderId:r.orderId,receiptAccepted:true,fulfilled:false,reviewRequired:true,reason:e.message};throw e;}
 };
}
