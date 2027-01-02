import {checkedPaddleInvoiceUrl,checkedPaddlePortalUrl,checkedPaddleCreditNoteUrl} from '../server/v2/payment-broker.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {academyQuoteDigest,matchAcademyReceipt,prepareAcademyPaymentOrder,academyPaymentSettlementAdapter,fulfillAcceptedAcademyPayment,acceptVerifiedAcademyRefund,ACADEMY_PAYMENT_PRODUCT} from '../server/v2/payments.mjs';
import {snapshotDigest} from '../server/v2/release-candidate.mjs';
import {defaultDraft} from '../server/v2/entitlements.mjs';
import {renderStudentPayments,academyPaymentScript} from '../server/v2/payment-ui.mjs';
import {checkedPaddleCustomerUrl} from '../server/v2/payment-broker.mjs';
import {academyCheckoutAction,academyPaddleCheckoutAction,academyPaddleInvoice,academyPaddlePortal} from '../server/v2/payment-checkout.mjs';
import {reconcileAcademyPayments} from '../server/v2/payment-reconcile.mjs';
const release='release-00000000-0000-0000-0000-000000000001',plan='v2-00000000-0000-0000-0000-000000000001';
const now=()=>Math.floor(Date.now()/1000);
const uid='student-a',other='student-b';
function fixture({currency='USD',environment='live',enabled=true,automatic=true,taxRate=0,taxInclusive=true}={}){
 const p={id:plan,name:'Test curriculum',price_minor:1234,currency,duration_days:30,revision:1,archived:false};
 const snapshot={schema:2,settings:{availability:'available',registration:'open',catalog:'visible',default_locale:'en',revision:1},nodes:[{id:'node-00000000-0000-0000-0000-000000000001',kind:'course',parent_id:null,archived:false,revision:1}],legacyPlans:[],plans:[p],importLinks:[],legacyFingerprints:[],policies:[{policy:{...defaultDraft(),revision:1},link:{legacy:null,native:null}},{policy:{...defaultDraft(plan),revision:1},link:{legacy:null,native:plan}}]};
 const candidate={id:release,digest:snapshotDigest(snapshot),snapshot};
 const user=id=>({id,plan:'',expires:0,blocked:0,request:''});
 const req=id=>({uid:id,release_id:release,plan_id:plan,revision:1,state:'pending'});
 let state={users:{[uid]:user(uid),[other]:user(other)},requests:{[uid]:req(uid),[other]:req(other)},orders:{},receipts:{},fulfillments:{},assignments:{},refunds:{},refundResolutions:{},links:{},closures:{},queue:{},policy:{enabled,automatic_fulfillment:automatic,environment,tax_rate_basis_points:taxRate,tax_inclusive:taxInclusive,revision:0,paddle_enabled:false,paddle_automatic_fulfillment:false}};
 const db={
  get state(){return state},
  async withTransaction(fn){const prior=structuredClone(state);try{return await fn(db)}catch(e){state=prior;throw e}},
  prepare(sql){
   let a=[];
   function query(){
    if(sql.startsWith('SELECT enabled,revision FROM v2_access_config'))return {enabled:true,revision:1};
    if(sql.startsWith('SELECT release_id FROM v2_active_runtime'))return {release_id:release};
    if(sql.startsWith('SELECT id FROM users'))return state.users[a[0]]&&{id:a[0]};
    if(sql.startsWith('SELECT release_id,config_revision'))return {release_id:release,config_revision:1};
    if(sql.startsWith('SELECT id,digest FROM v2_release_candidates'))return {id:release,digest:candidate.digest};
    if(sql.startsWith('SELECT id,digest,snapshot FROM v2_release_candidates'))return candidate;
    if(sql.startsWith('SELECT enabled,automatic_fulfillment')||sql.startsWith('SELECT enabled,paddle_enabled'))return state.policy;
    if(sql.startsWith('SELECT id,plan,expires,blocked,request FROM users'))return state.users[a[0]];
    if(sql.startsWith("SELECT data FROM records WHERE kind='owner'"))return {data:'{"uid":"owner"}'};
    if(sql.startsWith('SELECT uid,release_id,plan_id,revision,state FROM v2_subscription_requests'))return state.requests[a[0]];
    if(sql.startsWith('SELECT uid,release_id,profile_key,mode,expires_at')&&sql.includes('FROM v2_student_assignments'))return state.assignments[a[0]];
    if(sql.startsWith('SELECT feature_key,denied'))return [];
    if(sql.startsWith('SELECT * FROM v2_payment_orders WHERE uid='))return Object.values(state.orders).find(x=>x.uid===a[0]&&x.request_revision===a[1]);
    if(sql.startsWith('SELECT * FROM v2_payment_orders WHERE id='))return a.length>1&&state.orders[a[0]]?.uid!==a[1]?undefined:state.orders[a[0]];
    if(sql.startsWith('SELECT enabled FROM v2_payment_policy'))return {enabled:state.policy.enabled};
    if(sql.startsWith('SELECT broker_order_id FROM v2_payment_broker_links'))return state.links[a[0]];
    if(sql.startsWith('SELECT order_id FROM v2_payment_closures'))return state.closures[a[0]];
    if(sql.startsWith('SELECT revision,state FROM v2_subscription_requests'))return state.requests[a[0]];
    if(sql.startsWith('SELECT resulting_expiry FROM v2_payment_fulfillments'))return state.fulfillments[a[0]];
    if(sql.startsWith('SELECT provider_invoice_number FROM v2_payment_receipts')){const r=state.receipts[a[0]];return r?.method===a[1]&&r?.environment===a[2]?r:undefined;}
    if(sql.startsWith('SELECT order_id FROM v2_payment_receipts'))return state.receipts[a[0]];
    if(sql.startsWith('SELECT uid FROM v2_payment_orders'))return state.orders[a[0]]&&{uid:state.orders[a[0]].uid};
    if(sql.startsWith('SELECT uid,request_revision,resulting_expiry'))return state.fulfillments[a[0]];
    if(sql.startsWith('SELECT uid,resulting_expiry,prior_assignment'))return state.fulfillments[a[0]];
    if(sql.startsWith('SELECT order_id FROM v2_payment_refunds'))return state.refunds[a[0]]?.find(x=>x.full);
    if(sql.startsWith('SELECT completed_minor,"full",reference FROM v2_payment_refunds'))return state.refunds[a[0]]?.at(-1);
    if(sql.startsWith('SELECT outcome FROM v2_payment_refund_resolutions'))return state.refundResolutions[a[0]];
    if(sql.startsWith('SELECT * FROM v2_payment_receipts'))return state.receipts[a[0]];
    if(sql.startsWith('INSERT INTO v2_payment_broker_links')){state.links[a[0]]={broker_order_id:a[1]};return {order_id:a[0]};}
    if(sql.startsWith('INSERT INTO v2_payment_reconcile_queue')){state.queue[a[0]]=true;return {};}
    if(sql.startsWith('INSERT INTO v2_payment_closures')){state.closures[a[0]]={order_id:a[0],broker_order_id:a[1]};return {};}
    if(sql.startsWith("UPDATE v2_subscription_requests SET state='cancelled'")){const r=state.requests[a[1]];r.state='cancelled';r.revision++;return {};}
    if(sql.startsWith('INSERT INTO v2_payment_orders')){
     const keys='id product uid request_revision release_id plan_id plan_revision plan_amount_minor base_minor tax_minor amount_minor tax_inclusive tax_rate_basis_points currency duration_days method environment quote_digest paddle_binding_revision'.split(' ');
     state.orders[a[0]]=Object.fromEntries(keys.map((k,i)=>[k,a[i]]));return {id:a[0]};
    }
    if(sql.startsWith('INSERT INTO v2_payment_receipts')){
     const keys='order_id product broker_receipt_id provider_transaction_id method environment amount_minor currency quote_digest provider_subtotal_minor provider_tax_minor provider_invoice_number'.split(' ');
     if(Object.values(state.receipts).some(x=>x.broker_receipt_id===a[2]||(x.provider_transaction_id===a[3]&&x.method===a[4]&&x.environment===a[5])))return undefined;
     state.receipts[a[0]]=Object.fromEntries(keys.map((k,i)=>[k,a[i]]));return {order_id:a[0]};
    }
    if(sql.startsWith('INSERT INTO v2_payment_fulfillments')){
     if(state.fulfillments[a[0]])throw Error('duplicate fulfillment');
     state.fulfillments[a[0]]={uid:a[1],request_revision:a[2],resulting_expiry:a[3],prior_assignment:a[4]?JSON.parse(a[4]):null};return {order_id:a[0]};
    }
    if(sql.startsWith('INSERT INTO v2_payment_refunds')){(state.refunds[a[0]]??=[]).push({order_id:a[0],completed_minor:a[1],full:a[2],reference:a[3]});return {};}
    if(sql.startsWith('INSERT INTO v2_payment_refund_resolutions')){state.refundResolutions[a[0]]={outcome:a[2]};return {};}
    if(sql.startsWith('DELETE FROM v2_student_assignments')){delete state.assignments[a[0]];return {};}
    if(sql.startsWith('UPDATE v2_student_assignments SET release_id=')){state.assignments[a[6]]={uid:a[6],release_id:a[0],profile_key:a[1],mode:a[2],expires_at:a[3],actor:a[4],payment_order_id:a[5]};return {};}
    if(sql.startsWith('INSERT INTO v2_student_assignments')){
     state.assignments[a[0]]={uid:a[0],release_id:a[1],profile_key:a[2],mode:'native',expires_at:a[3],actor:null,payment_order_id:a[4]};return {};
    }
    if(sql.startsWith("UPDATE v2_subscription_requests SET state='approved'")){
     const r=state.requests[a[1]];if(!r||r.revision!==a[2]||r.state!=='pending')return undefined;
     Object.assign(r,{state:'approved',revision:r.revision+1,actor:null,payment_order_id:a[0]});return {uid:a[1]};
    }
    throw Error('unexpected SQL '+sql);
   }
   return {bind(...v){a=v;return this},async first(){return query()},async all(){return {results:query()}},async run(){return query()}};
  }
 };
 return db;
}
const prepare=(db,u=uid,method='paypal')=>prepareAcademyPaymentOrder(db,u,{requestRevision:1,method},now());
const receiptFor=(q,overrides={})=>({product:ACADEMY_PAYMENT_PRODUCT,orderId:q.id,uid:q.uid,quoteDigest:q.quoteDigest,method:q.method,environment:q.environment,amountMinor:q.amountMinor,currency:q.currency,brokerReceiptId:'receipt-1',providerTransactionId:'capture-1',...overrides});
function adapter(db,verified){
 // Synthetic trusted verifier only, no network or provider traffic.
 return academyPaymentSettlementAdapter(db,async evidence=>evidence==='authenticated-broker-fixture'?verified:null);
}
test('disabled policy blocks quote and free/manual user state stays untouched',async()=>{
 const db=fixture({enabled:false,automatic:false});await assert.rejects(prepare(db),/PAYMENT_DISABLED/);assert.deepEqual(db.state.orders,{});assert.deepEqual(db.state.assignments,{});
});
test('quote is server-derived from the student request, product-bound and idempotent',async()=>{
 const db=fixture(),q=await prepare(db);assert.equal(q.uid,uid);assert.equal(q.amountMinor,1234);assert.equal(q.durationDays,30);assert.equal(q.product,ACADEMY_PAYMENT_PRODUCT);assert.deepEqual(await prepare(db),q);assert.equal(Object.keys(db.state.orders).length,1);
 await assert.rejects(prepareAcademyPaymentOrder(db,uid,{requestRevision:1,method:'paypal',amountMinor:1},now()),/PAYMENT_ORDER_INVALID/);
 await assert.rejects(prepare(db,uid,'bank_transfer'),/PAYMENT_QUOTE_ALREADY_EXISTS/);
 const {quoteDigest,...plain}=q;assert.equal(academyQuoteDigest(plain),quoteDigest);
});
test('tax terms are explicit, integral, immutable and settlement matches gross, not listed net',async()=>{
 const db=fixture({taxRate:2000,taxInclusive:false}),q=await prepare(db);
 assert.equal(q.planAmountMinor,1234);assert.equal(q.baseMinor,1234);assert.equal(q.taxMinor,247);assert.equal(q.amountMinor,1481);assert.equal(q.taxInclusive,false);
 await assert.rejects(adapter(db,receiptFor(q,{amountMinor:1234}))('authenticated-broker-fixture'),/PAYMENT_RECEIPT_MISMATCH/);
 assert.equal((await adapter(db,receiptFor(q))('authenticated-broker-fixture')).fulfilled,true);
 const gross=await prepare(fixture({taxRate:2000,taxInclusive:true}));
 assert.equal(gross.planAmountMinor,1234);assert.equal(gross.baseMinor,1028);assert.equal(gross.taxMinor,206);assert.equal(gross.amountMinor,1234);assert.equal(gross.taxInclusive,true);
});
test('unsupported PayPal currencies cannot quote; bank transfer retains exact currency',async()=>{
 const db=fixture({currency:'MAD'});await assert.rejects(prepare(db),/PAYMENT_PLAN_UNAVAILABLE/);assert.equal((await prepare(db,uid,'bank_transfer')).currency,'MAD');
});
test('unverified, different student, amount, environment and product receipts never grant',async()=>{
 const db=fixture(),q=await prepare(db),{quoteDigest,...plain}=q;
 await assert.rejects(adapter(db,receiptFor(q))('untrusted-client-input'),/PAYMENT_RECEIPT_INVALID/);
 for(const x of [{uid:other},{amountMinor:1},{currency:'EUR'},{environment:'sandbox'},{product:'cloud-storage'},{quoteDigest:'0'.repeat(64)}]){
  const r=receiptFor(q,x);assert.throws(()=>matchAcademyReceipt(plain,r),/PAYMENT_RECEIPT_(INVALID|MISMATCH)/);
  await assert.rejects(adapter(db,r)('authenticated-broker-fixture'),/PAYMENT_RECEIPT_(INVALID|MISMATCH)/);
 }
 assert.deepEqual(db.state.receipts,{});assert.deepEqual(db.state.assignments,{});
});
test('verified live receipt extends only the quoted student exactly once, with broker provenance',async()=>{
 const db=fixture(),q=await prepare(db),r=receiptFor(q),settle=adapter(db,r),start=now();
 const result=await settle('authenticated-broker-fixture');
 assert.equal(result.fulfilled,true);assert.equal(result.replayed,false);assert.ok(result.expires>=start+30*86400);assert.ok(result.expires<=now()+30*86400);
 assert.equal(db.state.requests[uid].state,'approved');assert.equal(db.state.requests[uid].actor,null);assert.equal(db.state.assignments[uid].actor,null);assert.equal(db.state.assignments[uid].payment_order_id,q.id);assert.equal(db.state.assignments[other],undefined);
 const replay=await settle('authenticated-broker-fixture');assert.equal(replay.replayed,true);assert.equal(replay.expires,result.expires);assert.equal(Object.keys(db.state.fulfillments).length,1);
 assert.equal((await fulfillAcceptedAcademyPayment(db,q.id)).expires,result.expires);
 const q2=await prepare(db,other);await assert.rejects(adapter(db,receiptFor(q2))('authenticated-broker-fixture'),/PAYMENT_RECEIPT_REUSED/);assert.equal(db.state.assignments[other],undefined);
});
test('sandbox, blocked or stale requests preserve accepted receipts but never grant',async()=>{
 for(const circumstance of ['sandbox','blocked','stale','policy']){
  const db=fixture({environment:circumstance==='sandbox'?'sandbox':'live',automatic:circumstance!=='sandbox'}),q=await prepare(db);
  if(circumstance==='blocked')db.state.users[uid].blocked=1;
  if(circumstance==='stale')db.state.requests[uid].revision=2;
  if(circumstance==='policy')db.state.policy.automatic_fulfillment=false;
  const result=await adapter(db,receiptFor(q))('authenticated-broker-fixture');assert.equal(result.receiptAccepted,true);assert.equal(result.fulfilled,false);assert.equal(result.reviewRequired,true);assert.ok(db.state.receipts[q.id]);assert.deepEqual(db.state.assignments,{});
 }
});

test('partial refund is immutable without access change; full refund removes only exact current grant',async()=>{
 const db=fixture(),q=await prepare(db),s=adapter(db,receiptFor(q));const granted=await s('authenticated-broker-fixture');
 const partial=await acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,{completedMinor:'100',full:false,reference:'part-1'});
 assert.equal(partial.accessChanged,false);assert.equal(db.state.assignments[uid].expires_at,granted.expires);
 await assert.rejects(acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,{completedMinor:'100',full:true}),/PAYMENT_REFUND_MISMATCH/);
 const complete=await acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,{completedMinor:String(q.amountMinor),full:true,reference:'full-1'});
 assert.equal(complete.outcome,'removed_refunded_assignment');assert.equal(db.state.assignments[uid],undefined);
 const replay=await acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,{completedMinor:String(q.amountMinor),full:true,reference:'full-1'});
 assert.equal(replay.replayed,true);assert.equal(db.state.refunds[q.id].length,2);
 assert.equal((await s('authenticated-broker-fixture')).fulfilled,false);
});
test('full refund cannot alter a later grant; refund of latest renewal restores exact prior grant',async()=>{
 const db=fixture();const first=await prepare(db);await adapter(db,receiptFor(first))('authenticated-broker-fixture');
 const previous=structuredClone(db.state.assignments[uid]);
 Object.assign(db.state.requests[uid],{revision:3,state:'pending'});
 const second=await prepareAcademyPaymentOrder(db,uid,{requestRevision:3,method:'paypal'},now());await adapter(db,receiptFor(second,{brokerReceiptId:'receipt-2',providerTransactionId:'capture-2'}))('authenticated-broker-fixture');
 const v=await acceptVerifiedAcademyRefund(db,uid,second.id,second.quoteDigest,{completedMinor:String(second.amountMinor),full:true});
 assert.equal(v.outcome,'restored_prior');assert.deepEqual(db.state.assignments[uid],previous);
 Object.assign(db.state.requests[uid],{revision:5,state:'pending'});
 const third=await prepareAcademyPaymentOrder(db,uid,{requestRevision:5,method:'paypal'},now());await adapter(db,receiptFor(third,{brokerReceiptId:'receipt-3',providerTransactionId:'capture-3'}))('authenticated-broker-fixture');
 const later=structuredClone(db.state.assignments[uid]);
 const wrong=await acceptVerifiedAcademyRefund(db,uid,first.id,first.quoteDigest,{completedMinor:String(first.amountMinor),full:true});
 assert.equal(wrong.outcome,'owner_review');assert.deepEqual(db.state.assignments[uid],later);
 const latest=await acceptVerifiedAcademyRefund(db,uid,third.id,third.quoteDigest,{completedMinor:String(third.amountMinor),full:true});
 assert.equal(latest.outcome,'owner_review');assert.deepEqual(db.state.assignments[uid],later);
});

test('checkout links exact broker order, reconciles authenticated receipt and acknowledges grant; other student cannot use order',async()=>{
 const db=fixture(),bid='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',actions=[];const broker=async envelope=>{
  actions.push(envelope.action);
  const q=envelope.quote;
  if(envelope.action==='options')return {orderId:bid,quoteDigest:q.quoteDigest,state:'quoted',methods:{paypal:true,bankTransfer:false,bankAccounts:[]}};
  assert.equal(envelope.orderId,bid);
  if(envelope.action==='status')return {orderId:bid,quoteDigest:q.quoteDigest,state:'paid',receipt:receiptFor(q)};
  if(envelope.action==='ack')return {orderId:bid,quoteDigest:q.quoteDigest,state:'fulfilled'};
  throw Error('unexpected broker action');
 };
 const v=await academyCheckoutAction(db,uid,{action:'options',requestRevision:1,method:'paypal'},{broker});
 assert.equal(v.state,'quoted');assert.equal(db.state.links[v.orderId].broker_order_id,bid);assert.equal(db.state.queue[v.orderId],true);
 await assert.rejects(academyCheckoutAction(db,other,{action:'status',orderId:v.orderId},{broker}),/PAYMENT_ORDER_UNKNOWN/);
 const settled=await academyCheckoutAction(db,uid,{action:'status',orderId:v.orderId},{broker});
 assert.equal(settled.accessGranted,true);assert.equal(settled.brokerAcknowledged,true);assert.deepEqual(actions,['options','status','ack']);
});
test('signed no-central-order cancellation releases only the matching local request',async()=>{
 const db=fixture(),q=await prepare(db);
 const broker=async envelope=>{assert.equal(envelope.action,'cancel');assert.equal(envelope.orderId,undefined);return {orderId:null,quoteDigest:q.quoteDigest,state:'cancelled'};};
 const v=await academyCheckoutAction(db,uid,{action:'cancel',orderId:q.id},{broker});assert.equal(v.state,'cancelled');assert.equal(db.state.requests[uid].state,'cancelled');assert.equal(db.state.requests[other].state,'pending');assert.equal(db.state.closures[q.id].broker_order_id,null);
});
test('scheduled reconciliation is dormant when disabled and makes no broker request',async()=>{
 const db=fixture({enabled:false});let called=0;assert.deepEqual(await reconcileAcademyPayments(db,{configured:()=>true,makeBroker:()=>{called++;throw Error('unexpected')}}),{checked:0,disabled:true});assert.equal(called,0);
});

test('unlinked options do not invent a central order or enqueue a settlement',async()=>{
 const db=fixture(),bid='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
 const broker=async e=>({orderId:e.orderId??null,quoteDigest:e.quote.quoteDigest,state:'quoted',methods:{paypal:true,bankTransfer:false,bankAccounts:[]}});
 const result=await academyCheckoutAction(db,uid,{action:'options',requestRevision:1,method:'paypal'},{broker});
 assert.equal(result.state,'quoted');assert.equal(db.state.links[result.orderId],undefined);assert.equal(db.state.queue[result.orderId],undefined);
 await assert.rejects(academyCheckoutAction(db,uid,{action:'status',orderId:result.orderId},{broker:async e=>({orderId:null,quoteDigest:e.quote.quoteDigest,state:'paid'})}),/PAYMENT_BROKER_ORDER_MISMATCH/);
 const status=await academyCheckoutAction(db,uid,{action:'status',orderId:result.orderId},{broker});assert.equal(status.state,'quoted');
});

test('Paddle actual tax differs from quoted listed basis without double tax; gates fail closed',async()=>{
 const db=fixture({taxInclusive:false,taxRate:1500});
 await assert.rejects(prepare(db,uid,'paddle'),/PAYMENT_DISABLED/);
 db.state.policy.paddle_enabled=true;
 const q=await prepare(db,uid,'paddle');
 assert.equal(q.amountMinor,1234);assert.equal(q.taxMinor,0);assert.equal(q.taxRateBasisPoints,0);assert.match(q.paddleBindingRevision,/^[a-f0-9]{64}$/);
 const r=receiptFor(q,{amountMinor:1481,providerSubtotalMinor:1234,providerTaxMinor:247,providerInvoiceNumber:'INV-123',providerTransactionId:'txn_'+'a'.repeat(26)});
 const {quoteDigest,...raw}=q;
 assert.equal(matchAcademyReceipt(raw,r).amountMinor,1481);
 assert.throws(()=>matchAcademyReceipt(raw,{...r,providerSubtotalMinor:1233,providerTaxMinor:248}));
 assert.throws(()=>matchAcademyReceipt(raw,{...r,providerInvoiceNumber:'https://invalid.example'}));
 const result=await academyPaymentSettlementAdapter(db,async()=>r)(null);
 assert.equal(result.receiptAccepted,true);assert.equal(result.fulfilled,false);assert.equal(db.state.receipts[q.id].amount_minor,1481);
 assert.equal(db.state.assignments[uid],undefined);
 db.state.policy.paddle_automatic_fulfillment=true;
 const granted=await fulfillAcceptedAcademyPayment(db,q.id,now());
 assert.equal(granted.fulfilled,true);assert.equal(db.state.assignments[uid].payment_order_id,q.id);
 const again=await fulfillAcceptedAcademyPayment(db,q.id,now());assert.equal(again.replayed,true);
});

test('Paddle quote digest matches central canonical contract',()=>{
 const q={id:'academy-11111111-1111-4111-8111-111111111111',product:'academy-membership-v1',uid:'student-a',requestRevision:1,releaseId:'release-x',planId:'v2-11111111-1111-4111-8111-111111111111',planRevision:3,planAmountMinor:1200,baseMinor:1200,taxMinor:0,amountMinor:1200,taxInclusive:false,taxRateBasisPoints:0,currency:'USD',durationDays:45,method:'paddle',environment:'live',paddleBindingRevision:'a'.repeat(64)};
 assert.equal(academyQuoteDigest(q),'2547610a5cbe17cd9b6df2b74cd9cd828a8cacb103eaa9e74bca70b9d509394f');
});

test('Paddle link is fixed to the dedicated checkout origin and single-use ticket fragment',()=>{
 const hash='a'.repeat(64);
 assert.equal(checkedPaddleCustomerUrl('https://checkout.harrab-cloud.space/paddle/live#'+hash,'live'),true);
 assert.equal(checkedPaddleCustomerUrl('https://checkout.harrab-cloud.space/paddle/customer-sandbox#'+hash,'sandbox'),true);
 assert.equal(checkedPaddleCustomerUrl('https://checkout.harrab-cloud.space/paddle/live#'+hash,'sandbox'),false);
 assert.equal(checkedPaddleCustomerUrl('https://checkout.harrab-cloud.space.evil.example/paddle/live#'+hash,'live'),false);
 assert.equal(checkedPaddleCustomerUrl('https://checkout.harrab-cloud.space/paddle/live?key=1#'+hash,'live'),false);
});

test('Paddle appears only when Academy gate permits it; payments script parses',()=>{
 const membership={request:{state:'pending',plan_id:'p'},revision:1,plans:[{id:'p',name:'Plan',price:10,currency:'USD',days:30}]};
 const off=renderStudentPayments(membership,{enabled:true,paddleEnabled:false,orders:[],environment:'live'},'en');const on=renderStudentPayments(membership,{enabled:true,paddleEnabled:true,orders:[],environment:'live'},'en');
 assert.ok(!off.includes('paddle_prepare'));assert.ok(on.includes('paddle_prepare'));assert.doesNotThrow(()=>new Function(academyPaymentScript));
});

test('Paddle invoice URL is limited to the documented live PDF origin',()=>{
 const valid='https://paddle-production-invoice-service-pdfs.s3.amazonaws.com/invoices/10889/abc-123/invoice.pdf?X-Amz-Signature=example';
 assert.equal(checkedPaddleInvoiceUrl(valid),valid);
 for(const value of [valid.replace('.amazonaws.com','.amazonaws.com.example.com'),valid.replace('/invoices/','/credit_notes/'),valid+'#x',valid.replace('/invoice.pdf','/%2Finvoice.pdf'),valid.replace('https:','http:')])assert.equal(checkedPaddleInvoiceUrl(value),null);
});

test('Paddle invoice requires the exact student order and existing verified local receipt',async()=>{
 const db=fixture({taxInclusive:false});db.state.policy.paddle_enabled=true;
 const q=await prepare(db,uid,'paddle'),bid='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
 const url='https://paddle-production-invoice-service-pdfs.s3.amazonaws.com/invoices/1/abc/invoice.pdf';
 let calls=0;const broker=async e=>{calls++;assert.equal(e.action,'paddle_invoice');assert.equal(e.orderId,bid);return {orderId:bid,quoteDigest:q.quoteDigest,invoiceUrl:url};};
 await assert.rejects(academyPaddleInvoice(db,uid,q.id,{broker}));assert.equal(calls,0);
 db.state.links[q.id]={broker_order_id:bid};db.state.receipts[q.id]={method:'paddle',environment:'live',provider_invoice_number:'INV-1'};
 await assert.rejects(academyPaddleInvoice(db,other,q.id,{broker}));assert.equal(calls,0);
 assert.equal(await academyPaddleInvoice(db,uid,q.id,{broker}),url);assert.equal(calls,1);
 await assert.rejects(academyPaddleInvoice(db,uid,q.id,{broker:async()=>({orderId:bid,quoteDigest:q.quoteDigest,invoiceUrl:'https://example.com/invoice.pdf'})}));
});

test('Paddle portal requires the student receipt and never accepts a login token',async()=>{
 const db=fixture({taxInclusive:false});db.state.policy.paddle_enabled=true;
 const q=await prepare(db,uid,'paddle'),bid='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
 const url='https://customer-portal.paddle.com/cpl_'+'a'.repeat(26);
 assert.equal(checkedPaddlePortalUrl(url),url);assert.equal(checkedPaddlePortalUrl(url+'?token=secret'),null);
 let calls=0;const broker=async e=>{calls++;assert.equal(e.action,'paddle_portal');return {orderId:bid,quoteDigest:q.quoteDigest,portalUrl:url};};
 db.state.links[q.id]={broker_order_id:bid};
 await assert.rejects(academyPaddlePortal(db,uid,q.id,{broker}));assert.equal(calls,0);
 db.state.receipts[q.id]={method:'paddle',environment:'live',provider_invoice_number:'INV-1'};
 await assert.rejects(academyPaddlePortal(db,other,q.id,{broker}));assert.equal(calls,0);
 assert.equal(await academyPaddlePortal(db,uid,q.id,{broker}),url);
 await assert.rejects(academyPaddlePortal(db,uid,q.id,{broker:async()=>({orderId:bid,quoteDigest:q.quoteDigest,portalUrl:url+'?token=secret'})}));
});

test('Academy paid expiry notice window is 72 hours and default off',async()=>{
 const {academyReminderDue,queueAcademyBillingNotices}=await import('../server/v2/billing-reminders.mjs');
 const start=1798848000;
 assert.equal(academyReminderDue(start+72*3600,start),true);assert.equal(academyReminderDue(start+72*3600+1,start),false);assert.equal(academyReminderDue(start,start),false);
 assert.deepEqual(await queueAcademyBillingNotices(null,start,{}),{queued:0,disabled:true});
});

test('Paddle refund full classification follows actual gross rather than listed plan',async()=>{
 const db=fixture({taxInclusive:false,taxRate:1500});db.state.policy.paddle_enabled=true;db.state.policy.paddle_automatic_fulfillment=true;
 const q=await prepare(db,uid,'paddle');
 const r=receiptFor(q,{amountMinor:1481,providerSubtotalMinor:1234,providerTaxMinor:247,providerInvoiceNumber:'INV-123',providerTransactionId:'txn_'+'a'.repeat(26)});
 await academyPaymentSettlementAdapter(db,async()=>r)(null);
 await assert.rejects(acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,{completedMinor:'1234',full:true,reference:'paddle-test'}));
 const partial=await acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,{completedMinor:'1234',full:false,reference:'paddle-test'});assert.equal(partial.accessChanged,false);
 const full=await acceptVerifiedAcademyRefund(db,uid,q.id,q.quoteDigest,{completedMinor:'1481',full:true,reference:'paddle-full'});assert.equal(full.full,true);assert.equal(full.accessChanged,true);
});

test('Paddle credit note URL is restricted to the documented provider PDF path',()=>{
 const url='https://paddle-production-invoice-service-pdfs.s3.amazonaws.com/credit_notes/15839/crdnt_'+'a'.repeat(26)+'/credit_note.pdf';
 assert.equal(checkedPaddleCreditNoteUrl(url),url);assert.equal(checkedPaddleCreditNoteUrl(url.replace('/credit_notes/','/invoices/')),null);assert.equal(checkedPaddleCreditNoteUrl(url+'#secret'),null);
});
test('verified Paddle cancellation closes only the exact pending revision, no link required',async()=>{
 const db=fixture({taxInclusive:false});db.state.policy.paddle_enabled=true;
 const q=await prepare(db,uid,'paddle');
 const broker=async e=>{assert.equal(e.action,'paddle_cancel');assert.equal(e.quote.quoteDigest,q.quoteDigest);assert.equal(e.orderId,undefined);return {orderId:null,quoteDigest:q.quoteDigest,state:'cancelled'};};
 const v=await academyPaddleCheckoutAction(db,uid,{action:'cancel',orderId:q.id},{broker});
 assert.equal(v.state,'cancelled');assert.equal(db.state.requests[uid].state,'cancelled');assert.equal(db.state.requests[uid].revision,2);assert.equal(db.state.requests[other].state,'pending');
 assert.equal(db.state.closures[q.id].broker_order_id,null);assert.deepEqual(db.state.receipts,{});assert.deepEqual(db.state.fulfillments,{});
});
test('unknown Paddle outcome, wrong digest or a local receipt never closes request',async()=>{
 const db=fixture({taxInclusive:false});db.state.policy.paddle_enabled=true;
 const q=await prepare(db,uid,'paddle');
 for(const result of [{orderId:null,quoteDigest:q.quoteDigest,state:'review'},{orderId:null,quoteDigest:'f'.repeat(64),state:'cancelled'}]){
  await assert.rejects(academyPaddleCheckoutAction(db,uid,{action:'cancel',orderId:q.id},{broker:async()=>result}));
  assert.equal(db.state.requests[uid].state,'pending');assert.deepEqual(db.state.closures,{});
 }
 db.state.receipts[q.id]={order_id:q.id,method:'paddle',environment:'live'};
 await assert.rejects(academyPaddleCheckoutAction(db,uid,{action:'cancel',orderId:q.id},{broker:async()=>({orderId:null,quoteDigest:q.quoteDigest,state:'cancelled'})}));
 assert.equal(db.state.requests[uid].state,'pending');assert.deepEqual(db.state.closures,{});
});

test('Academy provider preference is strictly data-only',async()=>{
 const {readBillingPreferenceInput}=await import('../server/v2/billing-preferences.mjs');
 assert.deepEqual(readBillingPreferenceInput({provider:'paddle',revision:0}),{provider:'paddle',revision:0});
 assert.equal(readBillingPreferenceInput({provider:'paddle',revision:0,card:'not allowed'}),null);assert.equal(readBillingPreferenceInput({provider:'unknown',revision:0}),null);
});
