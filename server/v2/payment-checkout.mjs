import {DraftPolicyError} from './draft-policy.mjs';
import {lockOwner} from './activation.mjs';
import {verifyOwnerStepUp,withOwnerStepUp} from './owner-step-up.mjs';
import {academyPaymentSettlementAdapter,prepareAcademyPaymentOrder,academyQuoteDigest,acceptVerifiedAcademyRefund} from './payments.mjs';
import {brokerConfig,createAcademyBrokerClient,checkedPaddleInvoiceUrl,checkedPaddlePortalUrl,checkedPaddleCreditNoteUrl,normalizeAcademyProof,brokerUnlinkedOrder} from './payment-broker.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const uidOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,90}$/.test(x);
const orderOK=x=>typeof x==='string'&&/^academy-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
const policy=tx=>tx.prepare('SELECT enabled,automatic_fulfillment,environment,tax_rate_basis_points,tax_inclusive,revision,paddle_enabled,paddle_automatic_fulfillment,paddle_policy_revision FROM v2_payment_policy WHERE singleton FOR SHARE').first();
function policyView(p,available){if(!p)fail('PAYMENT_POLICY_UNAVAILABLE',503);return {enabled:p.enabled===true,automaticFulfillment:p.automatic_fulfillment===true,environment:p.environment,taxRateBasisPoints:Number(p.tax_rate_basis_points),taxInclusive:p.tax_inclusive===true,revision:Number(p.revision),brokerAvailable:available===true,paddleCheckout:p.paddle_enabled===true,paddleFulfillment:p.paddle_automatic_fulfillment===true,paddlePolicyRevision:Number(p.paddle_policy_revision??0)};}
export async function ownerPaymentSettings(db,owner,input=null){
 return (input?withOwnerStepUp(owner,run):run());
 function run(){return db.withTransaction(async tx=>{
  await lockOwner(tx,owner);
  if(!input){const view=policyView(await policy(tx),!!brokerConfig());const {results}=await tx.prepare('SELECT o.id,o.method,o.currency,COALESCE(r.amount_minor,o.amount_minor) AS amount_minor,u.email,(r.order_id IS NOT NULL) AS received,(f.order_id IS NOT NULL) AS fulfilled,c.state AS closed,(SELECT max(ref.completed_minor) FROM v2_payment_refunds ref WHERE ref.order_id=o.id) AS refunded_minor,(SELECT outcome FROM v2_payment_refund_resolutions ref WHERE ref.order_id=o.id) AS refund_outcome FROM v2_payment_orders o JOIN users u ON u.id=o.uid LEFT JOIN v2_payment_receipts r ON r.order_id=o.id LEFT JOIN v2_payment_fulfillments f ON f.order_id=o.id LEFT JOIN v2_payment_closures c ON c.order_id=o.id ORDER BY o.created_at DESC,o.id LIMIT 100').all();return {...view,orders:results.map(r=>({id:r.id,email:r.email,method:r.method,currency:r.currency,amountMinor:Number(r.amount_minor),status:Number(r.refunded_minor)===Number(r.amount_minor)?'refunded':r.closed|| (r.fulfilled?'fulfilled':r.received?'receipt_verified':'awaiting_payment'),refundedMinor:Number(r.refunded_minor||0),refundOutcome:r.refund_outcome??null}))};}
  const keys=['revision','enabled','automaticFulfillment','environment','taxRateBasisPoints','taxInclusive','password','code','reason'];
  if(!exact(input,keys)||typeof input.enabled!=='boolean'||typeof input.automaticFulfillment!=='boolean'||!['sandbox','live'].includes(input.environment)||typeof input.taxInclusive!=='boolean'||!Number.isSafeInteger(input.taxRateBasisPoints)||input.taxRateBasisPoints<0||input.taxRateBasisPoints>10000||!Number.isSafeInteger(input.revision)||input.revision<0||input.revision>=Number.MAX_SAFE_INTEGER||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.length>240||input.automaticFulfillment&&(!input.enabled||input.environment!=='live')||input.enabled&&input.environment==='live'&&!input.automaticFulfillment)fail('PAYMENT_POLICY_INVALID',400);
  if(input.enabled&&!brokerConfig())fail('PAYMENT_BROKER_UNAVAILABLE',503);
  const curr=await tx.prepare('SELECT revision FROM v2_payment_policy WHERE singleton FOR UPDATE').first();
  if(Number(curr?.revision)!==input.revision)fail('PAYMENT_POLICY_STALE');
  await verifyOwnerStepUp(tx,owner,input.password,input.code);
  const next=input.revision+1;
  const changed=await tx.prepare('UPDATE v2_payment_policy SET enabled=?,automatic_fulfillment=?,environment=?,tax_rate_basis_points=?,tax_inclusive=?,revision=? WHERE singleton AND revision=? RETURNING revision').bind(input.enabled,input.automaticFulfillment,input.environment,input.taxRateBasisPoints,input.taxInclusive,next,input.revision).first();
  if(Number(changed?.revision)!==next)fail('PAYMENT_POLICY_STALE');
  await tx.prepare('INSERT INTO v2_payment_policy_audit(revision,actor,enabled,automatic_fulfillment,environment,tax_rate_basis_points,tax_inclusive,reason) VALUES(?,?,?,?,?,?,?,?)').bind(next,owner,input.enabled,input.automaticFulfillment,input.environment,input.taxRateBasisPoints,input.taxInclusive,input.reason.trim()).run();
  return policyView(await policy(tx),!!brokerConfig());
 })}
}
function quote(row){
 if(!row)fail('PAYMENT_ORDER_UNKNOWN',404);
 const q={id:row.id,product:row.product,uid:row.uid,requestRevision:Number(row.request_revision),releaseId:row.release_id,planId:row.plan_id,planRevision:Number(row.plan_revision),planAmountMinor:Number(row.plan_amount_minor),baseMinor:Number(row.base_minor),taxMinor:Number(row.tax_minor),amountMinor:Number(row.amount_minor),taxInclusive:row.tax_inclusive,taxRateBasisPoints:Number(row.tax_rate_basis_points),currency:row.currency,durationDays:Number(row.duration_days),method:row.method,environment:row.environment,...(row.method==='paddle'?{paddleBindingRevision:row.paddle_binding_revision}:{})};
 if(academyQuoteDigest(q)!==row.quote_digest)fail('PAYMENT_QUOTE_INTEGRITY');return {...q,quoteDigest:row.quote_digest};
}
function ownOrder(db,uid,id,lock=false){return db.prepare('SELECT * FROM v2_payment_orders WHERE id=? AND uid=?'+(lock?' FOR UPDATE':'')).bind(id,uid).first();}
function ownLink(db,id){return db.prepare('SELECT broker_order_id FROM v2_payment_broker_links WHERE order_id=?').bind(id).first()}
async function bindBroker(db,uid,q,brokerId){
 return db.withTransaction(async tx=>{
  const current=quote(await ownOrder(tx,uid,q.id,true));
  if(current.quoteDigest!==q.quoteDigest)fail('PAYMENT_QUOTE_INTEGRITY');
  const previous=await ownLink(tx,q.id);
  if(previous){if(previous.broker_order_id!==brokerId)fail('PAYMENT_BROKER_ORDER_MISMATCH');return;}
  const row=await tx.prepare('INSERT INTO v2_payment_broker_links(order_id,broker_order_id) VALUES(?,?) ON CONFLICT DO NOTHING RETURNING order_id').bind(q.id,brokerId).first();
  if(row?.order_id!==q.id)fail('PAYMENT_BROKER_ORDER_CONFLICT');
  await tx.prepare('INSERT INTO v2_payment_reconcile_queue(order_id) VALUES(?) ON CONFLICT DO NOTHING').bind(q.id).run();
 });
}
async function closeAcademyOrder(db,uid,q,bid){
 return db.withTransaction(async tx=>{
  const user=await tx.prepare('SELECT id FROM users WHERE id=? FOR UPDATE').bind(uid).first();
  if(!user)fail('PAYMENT_STUDENT_UNAVAILABLE',403);
  const req=await tx.prepare('SELECT revision,state FROM v2_subscription_requests WHERE uid=? FOR UPDATE').bind(uid).first();
  const actual=quote(await ownOrder(tx,uid,q.id,true));
  const link=await ownLink(tx,q.id);
  if(actual.quoteDigest!==q.quoteDigest||(link?.broker_order_id??null)!==bid)fail('PAYMENT_BROKER_ORDER_MISMATCH');
  if(await tx.prepare('SELECT order_id FROM v2_payment_receipts WHERE order_id=?').bind(q.id).first())fail('PAYMENT_REVIEW_REQUIRED');
  if(await tx.prepare('SELECT order_id FROM v2_payment_closures WHERE order_id=?').bind(q.id).first())return;
  if(req?.state!=='pending'||Number(req.revision)!==q.requestRevision)fail('PAYMENT_REQUEST_STALE');
  await tx.prepare("INSERT INTO v2_payment_closures(order_id,broker_order_id,state) VALUES(?,?,'cancelled')").bind(q.id,bid).run();
  await tx.prepare("UPDATE v2_subscription_requests SET state='cancelled',revision=revision+1,actor=?,payment_order_id=NULL,reason='Verified broker cancellation',updated_at=clock_timestamp() WHERE uid=? AND revision=?").bind(uid,uid,q.requestRevision).run();
 });
}
export async function publicPaymentPricing(db){const p=policyView(await policy(db),!!brokerConfig());return p.enabled&&p.automaticFulfillment&&p.environment==='live'&&p.brokerAvailable?{available:true,taxRateBasisPoints:p.taxRateBasisPoints,taxInclusive:p.taxInclusive}:{available:false};}
export async function studentPayments(db,uid){
 if(!uidOK(uid))fail('PAYMENT_STUDENT_UNAVAILABLE',403);
 const rawPolicy=await policy(db),p=policyView(rawPolicy,!!brokerConfig()),paddleAvailable=rawPolicy?.paddle_enabled===true;
 const {results}=await db.prepare('SELECT o.*,r.amount_minor AS paid_minor,r.order_id AS received,f.resulting_expiry,c.state AS closed,(SELECT max(rr.completed_minor) FROM v2_payment_refunds rr WHERE rr.order_id=o.id) AS refunded_minor,(SELECT outcome FROM v2_payment_refund_resolutions rr WHERE rr.order_id=o.id) AS refund_outcome FROM v2_payment_orders o LEFT JOIN v2_payment_receipts r ON r.order_id=o.id LEFT JOIN v2_payment_fulfillments f ON f.order_id=o.id LEFT JOIN v2_payment_closures c ON c.order_id=o.id WHERE o.uid=? ORDER BY o.created_at DESC,o.id LIMIT 20').bind(uid).all();
 return {enabled:p.enabled&&p.brokerAvailable,paddleEnabled:p.enabled&&p.brokerAvailable&&paddleAvailable,portalAvailable:p.brokerAvailable&&process.env.ACADEMY_PADDLE_PORTAL_ENABLED==='true',paddleRefundAvailable:p.brokerAvailable&&process.env.ACADEMY_PADDLE_REFUNDS_ENABLED==='true',environment:p.environment,taxRateBasisPoints:p.taxRateBasisPoints,taxInclusive:p.taxInclusive,orders:results.map(r=>({id:r.id,method:r.method,environment:r.environment,currency:r.currency,amountMinor:Number(r.paid_minor??r.amount_minor),requestRevision:Number(r.request_revision),status:Number(r.refunded_minor)===Number(r.paid_minor??r.amount_minor)?'refunded':r.closed==='cancelled'?'cancelled':r.resulting_expiry?'fulfilled':r.received?'receipt_verified':'awaiting_payment',expires:Number(r.resulting_expiry||0),refundedMinor:Number(r.refunded_minor||0),refundOutcome:r.refund_outcome??null,createdAt:new Date(r.created_at).toISOString()}))};
}
const localActions=new Set(['options','start','status','confirm','cancel','proof','invoice','refund-status']);
/** Invoked only by Academy's authenticated routes. uid is session-derived; browser values never define a quote. */
export async function academyCheckoutAction(db,uid,input,{broker=null,now=Math.floor(Date.now()/1000)}={}){
 if(!uidOK(uid)||!input||!localActions.has(input.action))fail('PAYMENT_ACTION_INVALID',400);
 broker=broker??createAcademyBrokerClient();
 const action=input.action;let q;
 if(action==='options'&&Object.hasOwn(input,'requestRevision')){
  if(!exact(input,['action','requestRevision','method']))fail('PAYMENT_ACTION_INVALID',400);
  q=await prepareAcademyPaymentOrder(db,uid,{requestRevision:input.requestRevision,method:input.method},now);
 }else{
  const keys=['action','orderId',...(action==='start'&&input.bankAccountId!==undefined?['bankAccountId']:[]),...(action==='proof'?['proof']:[])];
  if(!exact(input,keys)||!orderOK(input.orderId))fail('PAYMENT_ACTION_INVALID',400);
  q=quote(await ownOrder(db,uid,input.orderId));
 }
 if(q.method==='paddle')fail('PADDLE_CHECKOUT_DISABLED',503);
 if(action==='start'&&(q.method==='bank_transfer'?!input.bankAccountId:input.bankAccountId!==undefined))fail('PAYMENT_BANK_ACCOUNT_REQUIRED',400);
 if(action==='proof'){if(q.method!=='bank_transfer')fail('PAYMENT_PROOF_INVALID',400);normalizeAcademyProof(input.proof);}
 const p=await policy(db),closed=await db.prepare('SELECT order_id FROM v2_payment_closures WHERE order_id=?').bind(q.id).first();
 if(['options','start','confirm','proof'].includes(action)&&(p?.enabled!==true||p.environment!==q.environment||closed))fail('PAYMENT_DISABLED',503);
 const known=await ownLink(db,q.id);
 const brokerAction=action==='options'&&known?'status':action;
 const request={action:brokerAction,quote:q,...(known?{orderId:known.broker_order_id}:{}),...(input.bankAccountId!==undefined?{bankAccountId:input.bankAccountId}:{}),...(action==='proof'?{proof:input.proof}:{})};
 const result=await broker(request);
 // The real broker transport authenticated the exact response and request nonce.
 // A test-only dependency can inject a synthetic broker; never exposed on a route.
 if(result.quoteDigest!==q.quoteDigest||!(typeof result.orderId==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(result.orderId)||brokerUnlinkedOrder(result,brokerAction,known?.broker_order_id)))fail('PAYMENT_BROKER_ORDER_MISMATCH');
 if(known&&result.orderId!==known.broker_order_id)fail('PAYMENT_BROKER_ORDER_MISMATCH');
 if(result.orderId!==null)await bindBroker(db,uid,q,result.orderId);
 let refund=null;
 if(result.refund)refund=await acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,result.refund);
 let grant=null,brokerAcknowledged=false;
 if(['paid','fulfilled'].includes(result.state)&&result.receipt&&!refund?.full){
  const accept=academyPaymentSettlementAdapter(db,async()=>result.receipt);grant=await accept(null);
  
 }
 if(['paid','fulfilled'].includes(result.state)&&!refund?.full){
  const local=await db.prepare('SELECT resulting_expiry FROM v2_payment_fulfillments WHERE order_id=?').bind(q.id).first();
  if(local&&!await db.prepare('SELECT order_id FROM v2_payment_refunds WHERE order_id=? AND "full"=true').bind(q.id).first()){
   grant={fulfilled:true,receiptAccepted:true,expires:Number(local.resulting_expiry)};
   try{const ack=await broker({action:'ack',quote:q,orderId:result.orderId});brokerAcknowledged=ack.state==='fulfilled';}catch{/* keep local entitlement; next status retries acknowledgement */}
  }
 }
 if(result.state==='cancelled'){
  if(result.receipt)fail('PAYMENT_REVIEW_REQUIRED');
  await closeAcademyOrder(db,uid,q,result.orderId);
 }
 if(action==='invoice'&&result.invoice?.status==='paid'&&!await db.prepare('SELECT order_id FROM v2_payment_receipts WHERE order_id=?').bind(q.id).first())fail('PAYMENT_REVIEW_REQUIRED');
 // No raw receipt, broker-order identifier or credential is sent to the browser.
 const state=refund?.full?'refunded':['paid','fulfilled'].includes(result.state)?grant?.fulfilled?'fulfilled':grant?.receiptAccepted?'receipt_verified':'review':result.state;
 return {orderId:q.id,state,method:q.method,currency:q.currency,amountMinor:q.amountMinor,baseMinor:q.baseMinor,taxMinor:q.taxMinor,taxInclusive:q.taxInclusive,
  ...(result.approvalUrl?{approvalUrl:result.approvalUrl}:{}),...(result.methods?{methods:result.methods}:{}),...(result.bankDetails?{bankDetails:result.bankDetails}:{}),...(result.transferReference?{transferReference:result.transferReference}:{}),...(grant?{accessGranted:grant.fulfilled,brokerAcknowledged,expires:grant.expires??null}:{}),
  ...(refund?{refund}:{}),...(action==='invoice'&&result.invoice?{invoice:result.invoice}:{})};
}

/** Internal dedicated Paddle flow. The default-off local gate prevents starting it until provider acceptance. */
export async function academyPaddleCheckoutAction(db,uid,input,{broker=null,now=Math.floor(Date.now()/1000)}={}){
 if(!uidOK(uid)||!input||!['prepare','start','status','cancel'].includes(input.action))fail('PAYMENT_ACTION_INVALID',400);
 const config=await db.prepare('SELECT enabled,paddle_enabled,paddle_automatic_fulfillment,environment FROM v2_payment_policy WHERE singleton').first();
 if(input.action!=='cancel'&&(config?.enabled!==true||(input.action==='status'?config.paddle_enabled!==true&&config.paddle_automatic_fulfillment!==true:config.paddle_enabled!==true)))fail('PADDLE_CHECKOUT_DISABLED',503);
 broker=broker??createAcademyBrokerClient();
 let q;
 if(input.action==='prepare'){
  if(!exact(input,['action','requestRevision']))fail('PAYMENT_ACTION_INVALID',400);
  q=await prepareAcademyPaymentOrder(db,uid,{requestRevision:input.requestRevision,method:'paddle'},now);
 }else{
  if(!exact(input,input.action==='start'?['action','orderId','locale']:['action','orderId'])||!orderOK(input.orderId)||input.action==='start'&&!['ar','en'].includes(input.locale))fail('PAYMENT_ACTION_INVALID',400);
  q=quote(await ownOrder(db,uid,input.orderId));
 }
 if(q.method!=='paddle'||input.action!=='cancel'&&config.environment!==q.environment)fail('PAYMENT_ACTION_INVALID',400);
 const closed=await db.prepare('SELECT order_id FROM v2_payment_closures WHERE order_id=?').bind(q.id).first();
 if(closed){if(['start','prepare'].includes(input.action))fail('PAYMENT_REQUEST_STALE');return {orderId:q.id,state:'cancelled',method:'paddle',environment:q.environment};}
 const link=await ownLink(db,q.id);
 if(input.action==='start'&&!link)fail('PAYMENT_BROKER_ORDER_MISMATCH');
 const result=await broker({action:input.action==='cancel'?'paddle_cancel':input.action==='start'?'paddle_start':input.action==='prepare'&&!link?'paddle_prepare':'paddle_status',quote:q,...(link?{orderId:link.broker_order_id}:{}),...(input.action==='start'?{locale:input.locale}:{})});
 if(result.quoteDigest!==q.quoteDigest||link&&result.orderId!==link.broker_order_id)fail('PAYMENT_BROKER_ORDER_MISMATCH');
 if(result.orderId!==null)await bindBroker(db,uid,q,result.orderId);
 if(input.action==='cancel'&&result.state!=='cancelled')fail('PAYMENT_REVIEW_REQUIRED');
 if(result.state==='cancelled'){await closeAcademyOrder(db,uid,q,result.orderId);return {orderId:q.id,state:'cancelled',method:'paddle',environment:q.environment};}
 let grant=null,acknowledged=false;
 if(['paid','fulfilled'].includes(result.state)&&result.receipt){
  grant=await academyPaymentSettlementAdapter(db,async()=>result.receipt)(null);
  if(grant.fulfilled){
   try{const ack=await broker({action:'paddle_ack',quote:q,orderId:result.orderId});acknowledged=ack.state==='fulfilled';}catch{/* local record is durable; next check repeats ack */}
  }
 }
 return {orderId:q.id,state:grant?.fulfilled?'fulfilled':grant?.receiptAccepted?'receipt_verified':result.state,method:'paddle',environment:q.environment,currency:q.currency,listedMinor:q.planAmountMinor,taxDeterminedByProvider:true,...(result.approvalUrl?{approvalUrl:result.approvalUrl}:{}),...(grant?{accessGranted:grant.fulfilled,expires:grant.expires??null,brokerAcknowledged:acknowledged}:{}),...(result.receipt?{paidMinor:result.receipt.amountMinor,taxMinor:result.receipt.providerTaxMinor,invoiceNumber:result.receipt.providerInvoiceNumber}:{})};
}

/** Read-only original legal invoice for the authenticated student, even after checkout is disabled. */
export async function academyPaddleInvoice(db,uid,orderId,{broker=null}={}){
 if(!uidOK(uid)||!orderOK(orderId))fail('PAYMENT_ORDER_UNKNOWN',404);
 const q=quote(await ownOrder(db,uid,orderId));
 if(q.method!=='paddle'||q.environment!=='live')fail('PAYMENT_ORDER_UNKNOWN',404);
 const link=await ownLink(db,q.id);
 const receipt=await db.prepare('SELECT provider_invoice_number FROM v2_payment_receipts WHERE order_id=? AND method=? AND environment=?').bind(q.id,'paddle','live').first();
 if(!link||!receipt?.provider_invoice_number)fail('PAYMENT_ORDER_UNKNOWN',404);
 const result=await (broker??createAcademyBrokerClient())({action:'paddle_invoice',quote:q,orderId:link.broker_order_id});
 const url=checkedPaddleInvoiceUrl(result.invoiceUrl);
 if(result.orderId!==link.broker_order_id||result.quoteDigest!==q.quoteDigest||!url)fail('PAYMENT_BROKER_ORDER_MISMATCH');
 return url;
}

export async function academyPaddlePortal(db,uid,orderId,{broker=null}={}){
 if(!uidOK(uid)||!orderOK(orderId))fail('PAYMENT_ORDER_UNKNOWN',404);
 const q=quote(await ownOrder(db,uid,orderId));
 if(q.method!=='paddle'||q.environment!=='live')fail('PAYMENT_ORDER_UNKNOWN',404);
 const link=await ownLink(db,q.id);
 const receipt=await db.prepare('SELECT provider_invoice_number FROM v2_payment_receipts WHERE order_id=? AND method=? AND environment=?').bind(q.id,'paddle','live').first();
 if(!link||!receipt?.provider_invoice_number)fail('PAYMENT_ORDER_UNKNOWN',404);
 const result=await (broker??createAcademyBrokerClient())({action:'paddle_portal',quote:q,orderId:link.broker_order_id});
 const url=checkedPaddlePortalUrl(result.portalUrl);
 if(result.orderId!==link.broker_order_id||result.quoteDigest!==q.quoteDigest||!url)fail('PAYMENT_BROKER_ORDER_MISMATCH');
 return url;
}

export async function academyPaddleRefundStatus(db,uid,orderId,{broker=null}={}){
 if(process.env.ACADEMY_PADDLE_REFUNDS_ENABLED!=='true')fail('PADDLE_REFUND_REVIEW',503);
 if(!uidOK(uid)||!orderOK(orderId))fail('PAYMENT_ORDER_UNKNOWN',404);
 const q=quote(await ownOrder(db,uid,orderId));
 if(q.method!=='paddle'||q.environment!=='live')fail('PAYMENT_ORDER_UNKNOWN',404);
 const link=await ownLink(db,q.id);
 const receipt=await db.prepare('SELECT * FROM v2_payment_receipts WHERE order_id=?').bind(q.id).first();
 if(!link||!receipt||receipt.method!=='paddle'||receipt.environment!=='live')fail('PAYMENT_ORDER_UNKNOWN',404);
 const result=await (broker??createAcademyBrokerClient())({action:'paddle_refund_status',quote:q,orderId:link.broker_order_id});
 if(result.orderId!==link.broker_order_id||result.quoteDigest!==q.quoteDigest||result.paidMinor!==String(receipt.amount_minor)||!result.refund)fail('PAYMENT_BROKER_ORDER_MISMATCH');
 const refund=await acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,result.refund);
 return {orderId:q.id,state:refund.full?'refunded':refund.recorded?'partially_refunded':'receipt_verified',method:'paddle',currency:q.currency,paidMinor:result.paidMinor,creditNotes:result.creditNotes,refund};
}

export async function academyPaddleCreditNote(db,uid,orderId,refundId,{broker=null}={}){
 if(!uidOK(uid)||!orderOK(orderId)||typeof refundId!=='string'||! /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(refundId))fail('PAYMENT_ORDER_UNKNOWN',404);
 const q=quote(await ownOrder(db,uid,orderId));
 if(q.method!=='paddle'||q.environment!=='live')fail('PAYMENT_ORDER_UNKNOWN',404);
 const link=await ownLink(db,q.id),receipt=await db.prepare('SELECT * FROM v2_payment_receipts WHERE order_id=?').bind(q.id).first();
 if(!link||!receipt||receipt.method!=='paddle'||receipt.environment!=='live')fail('PAYMENT_ORDER_UNKNOWN',404);
 const result=await (broker??createAcademyBrokerClient())({action:'paddle_credit_note',quote:q,orderId:link.broker_order_id,refundId});
 const url=checkedPaddleCreditNoteUrl(result.creditNoteUrl);
 if(result.orderId!==link.broker_order_id||result.quoteDigest!==q.quoteDigest||result.refundId!==refundId||!url)fail('PAYMENT_BROKER_ORDER_MISMATCH');
 return url;
}
