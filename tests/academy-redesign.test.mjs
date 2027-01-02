import test from 'node:test';
import assert from 'node:assert/strict';
import {harrabBrandSvg,academyBrand,renderHomeBody,renderPublicBody,workspaceMenu,decorateAcademyDocument,academyRedesignCSS} from '../server/academy-design.mjs';
test('official Harrab Cloud icon and consistent responsive design are served locally',()=>{
 assert.match(harrabBrandSvg,/viewBox="0 0 128 128"/);
 assert.match(harrabBrandSvg,/M47 50v27m0-13\.5h17M64 50v27/);
 assert.match(academyBrand(),/src="\/academy-icon.svg"/);assert.match(academyBrand(),/Harrab Cloud/);
 assert.match(academyRedesignCSS,/#075d99/);assert.match(academyRedesignCSS,/@media\(max-width:700px\)/);
 assert.doesNotMatch(academyRedesignCSS,/@import|https?:\/\//);
});
test('homepage uses actual owner-controlled plans and available lesson counts, not invented products',()=>{
 const cfg={title:'<test>',subtitle:'<example>',description:'description',minutes:17};
 const plans=[{active:true,name:'<owner plan>',price:25,currency:'MAD',days:30,minutes:60,description:'x'},{active:false,name:'HC_TEST_PRIVATE_PLAN_NEVER_RENDER',description:'HC_TEST_PRIVATE_DESCRIPTION_NEVER_RENDER'}];
 for(const locale of ['ar','en']){
  const html=renderHomeBody(cfg,plans,false,[[{id:'a'}],[{id:'b'}]],locale);
  assert.match(html,/hc-academy-hero/);assert.match(html,/hc-hero-preview/);assert.match(html,/17 <small>/);assert.match(html,/&lt;owner plan&gt;/);
  // Hidden plan fixtures must not appear, but aria-hidden is required for decorative SVG.
  assert.doesNotMatch(html,/<owner plan>|HC_TEST_PRIVATE_PLAN_NEVER_RENDER|HC_TEST_PRIVATE_DESCRIPTION_NEVER_RENDER/);assert.match(html,/aria-hidden="true" focusable="false"/);assert.match(html,/href="\/practice"/);assert.match(html,/href="\/login"/);
  assert.match(renderPublicBody('courses',true,[[{}]],locale),/href="\/learn"/);
 }
});
test('shared workspace never grants owner links to student or anonymous pages',()=>{
 const student=workspaceMenu('en',false,'/study');assert.match(student,/href="\/study" aria-current="page"/);assert.doesNotMatch(student,/href="\/admin/);
 const admin=workspaceMenu('en',true,'/dashboard');assert.match(admin,/href="\/admin\/overview"/);
 const page='<!doctype html><html lang="en"><head></head><body><main class="wrap portal"><form method="post" action="/password/change"><input name="password"></form></main></body></html>';
 const signed=decorateAcademyDocument(page,'/settings',{signedIn:true,locale:'en'});assert.match(signed,/studio-sidebar/);assert.match(signed,/method="post" action="\/password\/change"/);assert.match(signed,/name="password"/);assert.doesNotMatch(signed,/href="\/admin/);
 const denied=decorateAcademyDocument(page,'/admin',{signedIn:false,status:403});assert.doesNotMatch(denied,/studio-sidebar|hc-academy-sidebar/);
 assert.equal(decorateAcademyDocument(signed,'/settings',{signedIn:true}),signed);
});
test('auth and learning decoration preserve form and legacy app bindings',()=>{
 const auth='<!doctype html><html lang="ar" dir="rtl"><link rel="stylesheet" href="/style.css"><header><div class="wrap bar"><a href="/" class="logo">Academy Harrab</a></div></header><main><form action="/login" method="post"><input name="email"><input name="password"><input name="code"></form></main></html>';
 const h=decorateAcademyDocument(auth,'/login');assert.match(h,/data-hc-academy-page="auth"/);assert.match(h,/src="\/academy-icon.svg"/);assert.match(h,/action="\/login" method="post"/);for(const v of ['email','password','code'])assert.match(h,new RegExp('name="'+v+'"'));assert.ok(h.indexOf('/academy-redesign.css')>h.indexOf('/style.css'));
 const lab='<!doctype html><html><head></head><body><a href="#home" class="logo" id="home-link">OLD LOGO</a><textarea id="editor"></textarea><script src="/app.js"></script></body></html>';
 const styled=decorateAcademyDocument(lab,'/learn',{signedIn:true});assert.match(styled,/href="#home" class="logo" id="home-link"/);assert.match(styled,/src="\/academy-icon.svg"/);assert.doesNotMatch(styled,/OLD LOGO/);assert.match(styled,/id="editor"/);assert.match(styled,/src="\/app.js"/);
 const cert='<!doctype html><html><main>certificate</main></html>';const once=decorateAcademyDocument(cert,'/certificates/print');assert.equal(decorateAcademyDocument(once,'/certificates/print'),once);
});
