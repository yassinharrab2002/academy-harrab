import test from 'node:test';
import assert from 'node:assert/strict';
import {decorateAcademyDocument,academyRedesignCSS} from '../server/academy-design.mjs';
import {languageResponse} from '../server/i18n.mjs';
import {renderLessonReader,lessonReaderScript,lessonReaderCSS} from '../server/v2/lesson-reader-ui.mjs';
import {renderPythonLab,pythonLabScript} from '../server/v2/lab-ui.mjs';
import {renderPublicRelease} from '../server/v2/public-runtime.mjs';
const page='<html lang="en"><head></head><body><header class="academyHeader"><form method="post" action="/language" class="academyLanguage" aria-label="Language"></form></header><nav class="academyMobileNav"><a href="/dashboard">Home</a></nav><main class="wrap portal"><form action="/api/test" method="post"><input name="revision"></form></main></body></html>';
const doc='<!doctype html>'+page;
test('role-specific mobile navigation has no owner shortcuts on student pages',()=>{
 const student=decorateAcademyDocument(doc,'/dashboard',{signedIn:true,locale:'en'});
 assert.match(student,/data-studio-role="student"/);assert.match(student,/href="\/dashboard" aria-current="page"/);assert.match(student,/href="\/lab"/);assert.doesNotMatch(student,/href="\/admin/);
 const owner=decorateAcademyDocument(doc,'/admin/v2/students',{signedIn:true,locale:'en',ownerAccess:true});
 assert.match(owner,/data-studio-role="owner"/);assert.match(owner,/href="\/admin\/v2\/students" aria-current="page"/);assert.match(owner,/href="\/admin\/v2\/platform-settings"/);
 const denied=decorateAcademyDocument(doc,'/admin/v2/students',{signedIn:false,status:403,locale:'en'});
 assert.doesNotMatch(denied,/href="\/admin/);
 assert.match(owner,/action="\/api\/test" method="post"/);assert.match(owner,/name="revision"/);
 assert.match(owner,/studio-products/);assert.equal(decorateAcademyDocument(owner,'/admin/v2/students'),owner);
});
test('account banner is inside the shared workspace, and the legacy app bindings survive',()=>{
 const html=doc.replace('<main class="wrap portal">','<section class="wrap academyBanner"><h1>Account</h1></section><main class="wrap portal">');
 const decorated=decorateAcademyDocument(html,'/account',{signedIn:true});
 assert.match(decorated,/<main id="studio-main" class="studio-main portal" tabindex="-1"><section class="academyBanner"><h1>Account/);
 const classic=decorateAcademyDocument('<!doctype html><html><body><a href="#home" id="home-link">OLD</a><textarea id="editor"></textarea></body></html>','/learn',{signedIn:true});
 assert.match(classic,/data-hc-classic="true"/);assert.match(classic,/id="editor"/);
});
test('new registration and login presentation preserves exact POST form fields',()=>{
 const login='<!doctype html><html lang="en"><header><div class="wrap bar"><a href="/" class="logo">Academy Harrab</a></div></header><main class="wrap portal" style="max-width:540px"><form action="/login" method="post"><input name="email"><input name="password"><input name="code"></form></main></html>';
 const html=decorateAcademyDocument(login,'/login',{locale:'en'});
 assert.match(html,/hc-auth-layout/);assert.match(html,/hc-auth-form-panel/);assert.match(html,/action="\/login" method="post"/);assert.match(html,/name="returnTo" value="\/login"/);
 assert.match(html,/name="code"/);assert.match(html,/academyEcosystemFooter/);
});
test('language return path is first-party allowlist and same-origin',async()=>{
 const base='https://academy.example';
 const req=(destination,origin=base)=>new Request(base+'/language',{method:'POST',headers:{origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({lang:'en',returnTo:destination})});
 assert.equal((await languageResponse(req('/dashboard'))).headers.get('Location'),'/dashboard');
 for(const path of ['//evil.example','https://evil.example','/api/admin','/dashboard?redirect=evil','/unknown'])assert.equal((await languageResponse(req(path))).headers.get('Location'),'/');
 assert.equal((await languageResponse(req('/dashboard','https://evil.example'))).status,403);
});
test('reader outline preserves explicit start and completion controls and stays local',()=>{
 const html=renderLessonReader('en','a',true);
 assert.match(html,/data-reader-outline-toggle aria-controls="hc-reader-outline" aria-expanded="false"/);
 assert.match(html,/data-outline-collapsed="true"/);assert.match(html,/data-reader-workspace hidden/);assert.match(html,/data-reader-complete/);
 assert.match(lessonReaderScript,/setOutline\(false\)/);assert.match(lessonReaderCSS,/data-outline-collapsed=true/);
 assert.match(lessonReaderScript,/credentials:'same-origin'/);assert.doesNotMatch(lessonReaderScript,/innerHTML|eval\(/);
 const lab=renderPythonLab('en');assert.match(lab,/main.py/);assert.match(lab,/data-python-run/);assert.match(lab,/data-python-output/);assert.match(pythonLabScript,/sandbox','allow-scripts'/);
});
test('active public model renders modern UI without exposing hidden catalogue or registration',()=>{
 const html=renderPublicRelease({registration:false,visible:false,maintenance:true,notice:'<img>',courses:[{title:'PRIVATE',tracks:[]}],plans:[{name:'PRIVATE'}]},'',false,'en');
 assert.match(html,/hc-release-public/);assert.match(html,/&lt;img&gt;/);assert.doesNotMatch(html,/PRIVATE|href="\/register"/);
 assert.match(academyRedesignCSS,/academyEcosystemBar\{display:block!important/);
 assert.match(academyRedesignCSS,/hc-reader|academyMobileNav/);
});
