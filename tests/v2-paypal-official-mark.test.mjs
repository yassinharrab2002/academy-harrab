import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderStudentPayments} from '../server/v2/payment-ui.mjs';
const svg=readFileSync(new URL('../server/assets/paypal-mark-color.svg',import.meta.url),'utf8');
test('official PayPal mark is local, presentation only, and remains conditional on enabled payment options',()=>{
 assert.equal(createHash('sha256').update(svg).digest('hex'),'8766a4211434d2c318fbfa412ea9633b385ecf1cab6119f8894019d91ed7e027');
 const membership={request:{state:'pending',plan_id:'demo'},revision:1,plans:[{id:'demo',name:'Example',price:5,currency:'USD',days:30}]};
 for(const locale of ['en','ar']){
  const html=renderStudentPayments(membership,{enabled:true,environment:'sandbox',orders:[]},locale);
  assert.match(html,/class="hc-paypal-mark" aria-hidden="true"/);
  for(const match of svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g))assert.ok(html.includes(match[2]));
  assert.doesNotMatch(html,/https?:\/\/www\.paypalobjects\.com/);
  const disabled=renderStudentPayments(membership,{enabled:false,environment:'sandbox',orders:[]},locale);
  assert.doesNotMatch(disabled,/hc-paypal-mark/);
 }
});
