import test from 'node:test';import assert from 'node:assert/strict';
import {readAdminProduct,curriculumLocalization} from '../server/product/admin-intelligence.mjs';
import {renderAdminProduct,adminTitles} from '../server/product/admin-intelligence-ui.mjs';
import {learnerTextFingerprint} from '../server/v2/lesson-localization.mjs';
import {renderStudioDocument} from '../server/studio-shell.mjs';
const day='2026-12-28',now=1798459200,course={parts:[[{id:'a',title:'درس',info:'شرح'},{id:'b',title:'English'}]]};
test('translation coverage is source-bound and paginated',()=>{
 let m=curriculumLocalization(course);assert.equal(m.total,2);assert.equal(m.english,1);
 const l=course.parts[0][0];const translated={...course,translations:{en:{lessons:{a:{source:learnerTextFingerprint(l),text:{title:'Lesson',info:'Explanation',depth:'',tip:'',task:''}}}}}};
 assert.equal(curriculumLocalization(translated).english,2);translated.translations.en.lessons.a.source='stale';assert.equal(curriculumLocalization(translated).english,1);
});
test('admin model independently checks owner before any privileged query',async()=>{
 let n=0;const db={prepare(sql){n++;assert.match(sql,/kind='owner'.*blocked=0/);return {bind(){return this},async first(){return null}}}};
 for(const section of Object.keys(adminTitles))await assert.rejects(readAdminProduct(db,'student',{section,day,now,course}),/OWNER_REQUIRED/);
 assert.equal(n,6);
});
test('owner pages show explicit limits and no simulated execution metrics',()=>{
 const m={workspaces:1,updated:2,versions:3,legacy:4};for(const locale of ['ar','en']){
 const body=renderAdminProduct('lab',m,locale);assert.match(body,/data-owner-product="lab"/);assert.doesNotMatch(body,/\b1296\b/);
 const html='<!doctype html><html><head><title>Test</title></head><body><main>'+body+'</main></body></html>';
 assert.match(renderStudioDocument(html,'/admin/product/lab',{signedIn:true,ownerAccess:true,locale}),/aria-current="page"/);
 assert.equal(renderStudioDocument(html,'/admin/product/lab',{signedIn:true,ownerAccess:false,locale}),null);
 }
});
