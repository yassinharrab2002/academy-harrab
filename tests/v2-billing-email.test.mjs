import test from 'node:test';
import assert from 'node:assert/strict';
import {createAcademyMailClient,queueAcademyBillingEmails,renderAcademyBillingEmail,changeAcademyBillingEmail} from '../server/v2/billing-email.mjs';
import {academyCommerceSignature} from '../server/v2/payment-broker.mjs';
const uid='11111111-1111-4111-8111-111111111111',nonce='22222222-2222-4222-8222-222222222222',clock=()=>1798848000,key='a'.repeat(40),config={endpoint:'https://commerce.example.internal/api/internal/academy-commerce',connectIP:'172.23.0.1',caPem:'synthetic',key};
test('mail broker requires fixed private TLS and signed exact response',async()=>{
 assert.throws(()=>createAcademyMailClient({endpoint:config.endpoint,key}));let called=0;
 const transport=async(url,init)=>{called++;assert.equal(url,config.endpoint);const request=JSON.parse(init.body);assert.equal(request.uid,uid);const raw=JSON.stringify({success:true,data:{state:'queued'}}),ts=String(clock());return new Response(raw,{headers:{'Content-Type':'application/json','X-Harrab-Commerce-Timestamp':ts,'X-Harrab-Commerce-Nonce':nonce,'X-Harrab-Commerce-Signature':academyCommerceSignature(key,ts,nonce,raw)}});};
 const client=createAcademyMailClient(config,{transport,clock,nonceFactory:()=>nonce}),base={uid,email:'student@example.org',locale:'en',action:'academy_email_begin'};
 assert.deepEqual(await client(base),{state:'queued'});await assert.rejects(client({...base,to:'other@example.org'}));assert.equal(called,1);
 const forged=createAcademyMailClient(config,{clock,nonceFactory:()=>nonce,transport:async()=>new Response(JSON.stringify({success:true,data:{state:'queued'}}),{headers:{'Content-Type':'application/json'}})});await assert.rejects(forged(base));
});
test('default off and no verification can be requested for caller email',async()=>{
 assert.deepEqual(await queueAcademyBillingEmails(null,1798848000,{env:{}}),{queued:0,disabled:true});await assert.rejects(changeAcademyBillingEmail(null,uid,'student@example.org','en',{action:'begin'},{env:{}}));
 assert.match(renderAcademyBillingEmail({verified:false,enabled:false},'en'),/8-digit code/);assert.match(renderAcademyBillingEmail({verified:false,enabled:false},'ar'),/رمز من 8 أرقام/);
});
