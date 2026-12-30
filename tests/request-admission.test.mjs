import test from 'node:test';
import assert from 'node:assert/strict';
import {createAcademyApiAdmission,academyAdmissionReply} from '../server/product/request-admission.mjs';
const request=(actorId,method='POST',pathname='/api/fixture')=>({actorId,method,pathname});
test('observation mode records a decision without denying the request',()=>{
 const a=createAcademyApiAdmission({policy:{read:2,write:1},clock:()=>0});
 assert.equal(a.admit(request('fixture')).allowed,true);
 const observed=a.admit(request('fixture'));assert.equal(observed.allowed,true);assert.equal(observed.limited,true);
 assert.deepEqual(a.snapshotAndReset().write,{admitted:2,wouldDeny:1,denied:0});
});
test('enforcement admits the configured budget then returns a bounded retry time',()=>{
 let now=0;const a=createAcademyApiAdmission({mode:'enforce',policy:{read:2,write:1},clock:()=>now});
 assert.equal(a.admit(request('fixture')).allowed,true);
 const denied=a.admit(request('fixture'));assert.equal(denied.allowed,false);assert.equal(denied.retryAfterSeconds,60);
 now=60000;assert.equal(a.admit(request('fixture')).allowed,true);
});
test('read and write budgets and student identities are independent',()=>{
 const a=createAcademyApiAdmission({mode:'enforce',policy:{read:1,write:1},clock:()=>0});
 assert.equal(a.admit(request('student-a')).allowed,true);
 assert.equal(a.admit(request('student-b')).allowed,true);
 assert.equal(a.admit(request('student-a','GET')).allowed,true);
});
test('expiry and capacity keep memory bounded with a predictable decision',()=>{
 let now=0;const a=createAcademyApiAdmission({mode:'enforce',maxKeys:2,policy:{read:2,write:2},clock:()=>now});
 assert.equal(a.admit(request('a')).allowed,true);assert.equal(a.admit(request('b')).allowed,true);
 assert.equal(a.admit(request('c')).allowed,false);
 now=60000;assert.equal(a.admit(request('c')).allowed,true);
});
test('public pages and anonymous requests retain existing policy',()=>{
 const a=createAcademyApiAdmission({mode:'enforce',policy:{read:1,write:1},clock:()=>0});
 assert.equal(a.admit(request(null)).applied,false);
 assert.equal(a.admit(request('a','GET','/courses')).applied,false);
});
test('limited responses are localized, non-cacheable and include Retry-After',async()=>{
 const r=academyAdmissionReply('ar',30);
 assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'30');assert.equal(r.headers.get('cache-control'),'no-store');
 assert.ok((await r.json()).message.includes('طلبات'));
});
