import test from 'node:test';
import assert from 'node:assert/strict';
import {activationDecisions} from '../server/v2/activation.mjs';
import {subscriptionExpiry} from '../server/v2/subscriptions.mjs';
import {renderActivation,renderSubscription,renderOwnerSubscriptions,releaseControlScript} from '../server/v2/release-control-ui.mjs';
import {renderSupport,supportScript} from '../server/v2/support-ui.mjs';
const now=1000,engine={legacyPlans:new Map([['legacy',{}]]),nativePlans:new Map([['new',{duration_days:30}]]),profiles:new Map([['plan:legacy',{link:{legacy:'legacy',native:null}}],['plan:new',{link:{legacy:null,native:'new'}}],['free',{link:{legacy:null,native:null}}]])};
const u={id:'s',plan:'legacy',expires:2000,request:'',blocked:0},r={uid:'s',legacy_plan:u.plan,legacy_expires:u.expires,legacy_request:'',legacy_blocked:0,profile_key:'plan:legacy',mode:'preserve_existing',preserved_expiry:2000};
test('paid accounts are never implicitly assigned or downgraded',()=>{
 assert.deepEqual(activationDecisions(engine,[u],[],now),{blockers:[],assignments:[]});
 assert.deepEqual(activationDecisions(engine,[u],[r],now),{blockers:[],assignments:[]});
 assert.ok(activationDecisions(engine,[u],[{...r,mode:'free_on_activation',profile_key:'free'}],now).blockers.includes('PAID_MEMBERSHIP_MUST_BE_PRESERVED'));
 assert.ok(activationDecisions(engine,[{...u,request:'legacy'}],[r],now).blockers.includes('LEGACY_REQUEST_PENDING'));
 assert.ok(activationDecisions(engine,[{...u,expires:3000}],[r],now).blockers.includes('STALE_ENROLLMENT_REVIEW'));
});
test('renewal keeps unused paid time and refuses an implicit plan replacement',()=>{
 const account={profile:{},key:'plan:new',expires:3000};
 assert.equal(subscriptionExpiry(account,account.key,30,now),3000+30*86400);
 assert.throws(()=>subscriptionExpiry(account,'plan:other',30,now),/ACTIVE_PLAN_MUST_BE_PRESERVED/);
 assert.equal(subscriptionExpiry({...account,expires:now-1},'plan:other',30,now),now+30*86400);
});
test('owner approval forms bind exact review and escaped content, and support is text-only',()=>{
 const v={releaseId:'r',digest:'digest',proof:'proof',blockers:['STALE'],students:1,paid:1,assignments:0};
 assert.doesNotMatch(renderActivation(v,'en'),/data-release-control/);
 assert.match(renderActivation({...v,blockers:[]},'en'),/ACTIVATE/);
 assert.match(renderActivation({...v,blockers:[],rollback:true},'en'),/rollback/);
 const html=renderSubscription({profile:'free',expires:0,revision:0,plans:[{id:'p',name:'<script>',description:'private',currency:'MAD',price:'1.00',days:30}]},'en');
 assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);
 assert.match(renderOwnerSubscriptions([{uid:'s',revision:1,email:'<x>',plan:{name:'p',price:'1.00',currency:'MAD'}}],'en'),/&lt;x&gt;/);
 assert.doesNotMatch(renderSupport('en',false),/type="file"/);assert.match(supportScript,/textContent/);
 new Function(releaseControlScript);new Function(supportScript);
});
