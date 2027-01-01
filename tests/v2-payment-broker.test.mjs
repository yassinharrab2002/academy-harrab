import test from 'node:test';import assert from 'node:assert/strict';
import {createAcademyBrokerClient,academyCommerceSignature,brokerConfig,checkedPayPalApprovalUrl,normalizeAcademyProof} from '../server/v2/payment-broker.mjs';
import {renderStudentPayments,renderOwnerPaymentSettings,renderAcademyInvoice,academyPaymentScript} from '../server/v2/payment-ui.mjs';
import {renderAcademyPublicPricing} from '../server/v2/public-runtime.mjs';
import {academyMetadata,academySitemap} from '../server/public-seo.mjs';
const secret='a'.repeat(48),now=1800000000,nonce='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',bid='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',quote={id:'academy-cccccccc-cccc-4ccc-cccc-cccccccccccc',product:'academy-membership-v1',quoteDigest:'d'.repeat(64),method:'paypal',environment:'sandbox',baseMinor:100,taxMinor:20,amountMinor:120,currency:'USD'};
const config={endpoint:'https://harrab-commerce.internal/api/internal/academy-commerce',key:secret};
const reply=(data={},headers={},status=200)=>{
 const raw=JSON.stringify({success:true,data:{orderId:bid,quoteDigest:quote.quoteDigest,state:'quoted',...data}});return new Response(raw,{status,headers:{'content-type':'application/json','X-Harrab-Commerce-Timestamp':String(now),'X-Harrab-Commerce-Nonce':nonce,'X-Harrab-Commerce-Signature':academyCommerceSignature(secret,String(now),nonce,raw),...headers}});
};
const client=fetcher=>createAcademyBrokerClient(config,{fetcher,clock:()=>now,nonceFactory:()=>nonce});
test('broker config fixed HTTPS, no caller-controlled origin or token',async()=>{
 assert.equal(brokerConfig({}),null);assert.equal(brokerConfig({ACADEMY_COMMERCE_BROKER_ORIGIN:'http://harrab-commerce.internal',ACADEMY_COMMERCE_BROKER_KEY:secret}),null);
 assert.deepEqual(brokerConfig({ACADEMY_COMMERCE_BROKER_ORIGIN:'https://harrab-commerce.internal',ACADEMY_COMMERCE_BROKER_KEY:secret}),config);
 const call=client(async(url,init)=>{assert.equal(url,config.endpoint);assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');assert.equal(init.headers['X-Harrab-Commerce-Nonce'],nonce);assert.equal(init.headers['X-Harrab-Commerce-Signature'],academyCommerceSignature(secret,String(now),nonce,init.body));assert.equal(JSON.parse(init.body).quote.quoteDigest,quote.quoteDigest);return reply({methods:{paypal:true,bankTransfer:false,bankAccounts:[]}})});
 assert.equal((await call({action:'options',quote})).orderId,bid);
 await assert.rejects(call({action:'options',quote,target:'https://example.test'}),/BROKER_REQUEST_INVALID/);
});
test('forged or stale response, wrong nonce, quote mismatch and unknown payment state fail closed',async()=>{
 for(const [data,headers] of [[{}, {'X-Harrab-Commerce-Signature':'0'.repeat(64)}],[{}, {'X-Harrab-Commerce-Nonce':bid}],[{}, {'X-Harrab-Commerce-Timestamp':String(now-120)}],[{quoteDigest:'e'.repeat(64)},{}],[{state:'fake-paid'},{}]])await assert.rejects(client(async()=>reply(data,headers))({action:'status',quote}),/BROKER_RESPONSE_(AUTH_)?INVALID/);
 await assert.rejects(client(async()=>reply({orderId:'dddddddd-dddd-4ddd-dddd-dddddddddddd'}))({action:'status',quote,orderId:bid}),/BROKER_RESPONSE_INVALID/);
});
test('provider approval allowlisted and invoice/refund exact authoritative amounts',async()=>{
 assert.equal(checkedPayPalApprovalUrl('https://www.sandbox.paypal.com/checkoutnow?token=ABC','sandbox'),'https://www.sandbox.paypal.com/checkoutnow?token=ABC');
 for(const url of ['https://www.paypal.com/checkoutnow?token=ABC','https://evil.example.test/checkoutnow?token=ABC','https://www.sandbox.paypal.com.evil.example/checkoutnow?token=ABC'])assert.throws(()=>checkedPayPalApprovalUrl(url,'sandbox'),/BROKER_APPROVAL_URL_INVALID/);
 const invoice={number:'A-1',product:'academy-membership-v1',amountMinor:'100',taxMinor:'20',totalMinor:'120',currency:'USD',issuedAt:'2027-01-01T00:00:00Z',status:'paid',description:'Membership'};
 assert.equal((await client(async()=>reply({state:'paid',invoice}))({action:'invoice',quote})).invoice.totalMinor,'120');
 await assert.rejects(client(async()=>reply({invoice:{...invoice,totalMinor:'100'}}))({action:'invoice',quote}),/BROKER_INVOICE_INVALID/);
 const refund={completedMinor:'120',full:true,reference:'REF-1'};
 assert.equal((await client(async()=>reply({state:'refunded',refund}))({action:'refund-status',quote})).refund.full,true);
 await assert.rejects(client(async()=>reply({state:'refunded',refund:{...refund,completedMinor:'100'}}))({action:'refund-status',quote}),/BROKER_REFUND_INVALID/);
});
test('bank proof bounded, exact declared type and data; UI never displays unverified paid badge',()=>{
 const proof={fileName:'receipt.pdf',mime:'application/pdf',base64:Buffer.from('%PDF-1.7').toString('base64'),senderName:'Synthetic sender',senderBank:'Synthetic bank',transferDate:'2027-01-01'};
 assert.equal(normalizeAcademyProof(proof),proof);assert.throws(()=>normalizeAcademyProof({...proof,base64:Buffer.from('not-pdf').toString('base64')}),/PAYMENT_PROOF_INVALID/);
 assert.throws(()=>normalizeAcademyProof({...proof,fileName:'../receipt.pdf'}),/PAYMENT_PROOF_INVALID/);
 const view=renderStudentPayments({request:{state:'pending'},revision:1,plans:[]},{enabled:false,environment:'sandbox',orders:[]},'en');
 assert.match(view,/not enabled/);assert.doesNotMatch(view,/data-payment-action/);
 assert.doesNotMatch(renderAcademyInvoice(null,'en'),/Paid</);
 assert.match(renderOwnerPaymentSettings({revision:0,enabled:false,automaticFulfillment:false,environment:'sandbox',taxRateBasisPoints:0,taxInclusive:true,brokerAvailable:false},'ar'),/غير مُعدّ/);
 new Function(academyPaymentScript);
});

test('public Academy pricing uses owner-listed/dynamic gross values and bilingual canonical route',()=>{
 const html=renderAcademyPublicPricing([{name:'<Plan>',description:'Private learning',price:'12.34',gross:'14.81',currency:'USD',days:30,checkout:true}],true,true,'en');
 assert.match(html,/14\.81 USD/);assert.doesNotMatch(html,/12\.34 USD/);assert.match(html,/&lt;Plan&gt;/);assert.match(html,/href="\/account"/);
 assert.match(renderAcademyPublicPricing([],false,false,'ar'),/لا توجد خطط/);
 assert.match(academyMetadata('https://academy.harrab-cloud.space','/pricing','en'),/pricing\?lang=en/);
 assert.match(academySitemap('https://academy.harrab-cloud.space'),/pricing\?lang=ar/);
});
test('signed cancellation may omit central UUID only before any central order existed',async()=>{
 const call=client(async()=>reply({orderId:null,state:'cancelled'}));
 assert.equal((await call({action:'cancel',quote})).orderId,null);
 await assert.rejects(call({action:'cancel',quote,orderId:bid}),/BROKER_RESPONSE_INVALID/);
 await assert.rejects(call({action:'status',quote}),/BROKER_RESPONSE_INVALID/);
});

test('central options and pending status may have no order; authenticated null optional fields are absent',async()=>{
 const call=client(async()=>reply({orderId:null,state:'quoted',methods:{paypal:true,bankTransfer:false,bankAccounts:[]}}));
 assert.equal((await call({action:'options',quote})).orderId,null);
 assert.equal((await call({action:'status',quote})).state,'quoted');
 await assert.rejects(call({action:'status',quote,orderId:bid}),/BROKER_RESPONSE_INVALID/);
 await assert.rejects(client(async()=>reply({orderId:null,state:'paid'}))({action:'status',quote}),/BROKER_RESPONSE_INVALID/);
 await assert.rejects(client(async()=>reply({orderId:null,state:'quoted',receipt:{}}))({action:'status',quote}),/BROKER_RESPONSE_INVALID/);
 const bank={...quote,method:'bank_transfer',environment:'live',currency:'MAD'};
 const started=await client(async()=>reply({state:'transfer_pending',approvalUrl:null,bankDetails:null,transferReference:null}))({action:'start',quote:bank});
 assert.equal(started.state,'transfer_pending');
});
