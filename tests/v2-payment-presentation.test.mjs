import assert from 'node:assert/strict';
import test from 'node:test';
import {renderStudentPayments,academyPaymentScript} from '../server/v2/payment-ui.mjs';
const membership={request:{state:'pending',plan_id:'p'},revision:4,plans:[{id:'p',name:'<Plan>',price:'10.00',currency:'USD',days:30}]};
const v={enabled:true,environment:'sandbox',orders:[]};
test('checkout redesign preserves server-derived options, accessible history and escaped plan data in both locales',()=>{
 for(const locale of ['en','ar']){
  const out=renderStudentPayments(membership,v,locale);
  assert.ok(out.includes('hc-billing-columns'));assert.ok(out.includes('&lt;Plan&gt;'));
  assert.ok(out.includes('data-payment-result'));assert.ok(out.includes('paypal'));assert.ok(out.includes('bank_transfer'));assert.ok(out.includes('aria-hidden="true"'));
  const off=renderStudentPayments(membership,{...v,enabled:false},locale);assert.ok(!off.includes('data-payment-action'));
  const pending=renderStudentPayments(membership,{...v,orders:[{id:'academy-test',requestRevision:4,status:'awaiting_payment',method:'paypal',amountMinor:1000,currency:'USD',createdAt:'2027-01-02T00:00:00Z'}]},locale);
  assert.ok(pending.includes('academy-test'));assert.ok(pending.includes('cancel'));
  assert.ok(!pending.includes('requestRevision&quot;:4'));
 }
});
test('existing local checkout client remains syntactically valid',()=>{assert.doesNotThrow(()=>new Function(academyPaymentScript));});
