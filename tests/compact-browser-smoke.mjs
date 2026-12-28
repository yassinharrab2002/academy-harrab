import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {renderStudioDocument,studioCSS,studioScript} from '../server/studio-shell.mjs';
import {renderProductDashboard,productDashboardCSS} from '../server/product/learner-dashboard.mjs';
import {learnerInsights} from '../server/product/learner-insights.mjs';
import {renderAdminProduct,adminProductCSS} from '../server/product/admin-intelligence-ui.mjs';
import {renderPrivateCareer,careerCSS} from '../server/product/developer-profile-ui.mjs';
import {emptyDeveloperProfile} from '../server/product/developer-profile.mjs';
import {renderLessonStudio,lessonStudioCSS,lessonStudioScript} from '../server/product/lesson-studio.mjs';
import {lessonReaderCSS,lessonReaderScript} from '../server/v2/lesson-reader-ui.mjs';
import {renderLocalIDE,ideCSS,ideScript} from '../server/product/ide-ui.mjs';
import {renderProductAuth,productAuthCSS} from '../server/product/auth-ui.mjs';
import {renderStudioOperations,studioOperationsScript} from '../server/studio-operations.mjs';
import {serveFont} from '../server/product/fonts.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const day='2026-12-28',unit={index:0,title:'Python fundamentals',completed:2,lessons:[{id:'a',title:'A',done:true},{id:'b',title:'Python functions and scope',done:false},{id:'c',title:'Lists and loops',done:false}]};
const learning={day,completed:2,practiced:3,total:372,percent:1,assessment:{passedUnits:1},units:[unit],next:{id:'b',title:'Python functions and scope',unit:0,unitTitle:unit.title},admin:false,plan:'Free',daily:{remainingSeconds:900,limitSeconds:900,spentSeconds:0},weekMinutes:30,goal:60,availableTools:['/study','/lab','/exams','/portfolio','/library']};
const insights=learnerInsights(day,[{day,seconds:600}],learning);
const owner={students:120,learners:17,joined:3,attempts:4,passed:3,days:[{day,learners:1}],units:[]};
const css={'/product.css':productDashboardCSS,'/owner.css':adminProductCSS,'/career.css':careerCSS,'/reader.css':lessonReaderCSS,'/lesson.css':lessonStudioCSS,'/ide.css':ideCSS};
const make=(path,lang,body,styles=[])=>renderStudioDocument('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+styles.map(s=>'<link rel="stylesheet" href="'+s+'">').join('')+'</head><body><main>'+body+'</main></body></html>',path,{signedIn:true,ownerAccess:path.startsWith('/admin'),locale:lang});
const withScripts=(html,...names)=>html.replace('</body>',names.map(n=>'<script defer src="/'+n+'.js"></script>').join('')+'</body>');
const fixtures={
 dashboard:l=>make('/dashboard',l,renderProductDashboard(learning,insights,l),['/product.css']),
 owner:l=>make('/admin/product/overview',l,renderAdminProduct('overview',owner,l),['/product.css','/owner.css']),
 profile:l=>make('/profile',l,renderPrivateCareer(emptyDeveloperProfile(),learning,l),['/career.css']),
 account:l=>make('/account',l,renderStudioOperations(l,false,false)).replace('</body>','<script defer src="/academy-studio-operations.js"></script></body>'),
 lesson:l=>withScripts(make('/learn',l,renderLessonStudio(l,'b',true,true),['/reader.css','/lesson.css','/ide.css']),'reader','lesson','ide'),
 ide:l=>withScripts(make('/ide',l,renderLocalIDE(l,false),['/ide.css']),'ide'),
 login:l=>renderProductAuth('login',l,''),
 register:l=>renderProductAuth('register',l,'')
};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:process.env.LAB_TEST_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[],headless:true});
const results=[];let page;
try{
 page=await browser.newPage({viewport:{width:390,height:844}});
 let html='',baseline=false,complete=false,requests=[];
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());const path=u.pathname;
  if(u.hostname!=='academy.test')return route.abort();
  if(path==='/fixture')return route.fulfill({body:html,contentType:'text/html'});
  if(path==='/academy-studio.css')return route.fulfill({body:baseline?studioCSS.split('/* Compact density:')[0]:studioCSS,contentType:'text/css'});
  if(path==='/academy-product-auth.css')return route.fulfill({body:baseline?productAuthCSS.split('/* Match compact workspace')[0]:productAuthCSS,contentType:'text/css'});
  if(css[path])return route.fulfill({body:css[path],contentType:'text/css'});
  if(path.startsWith('/academy-fonts/')){const r=await serveFont(path,'GET');return route.fulfill({status:r.status,body:Buffer.from(await r.arrayBuffer()),contentType:r.headers.get('content-type')||'text/plain'})}
  if(path==='/api/time'){assert.equal(route.request().method(),'POST');requests.push(path);return route.fulfill({json:{admin:true,remaining:null}})}
  if(path==='/api/v2/learning-catalog'){requests.push(path);return route.fulfill({json:{units:[{index:0,title:'Python',lessons:[{id:'a',title:'First lesson',done:true,canRead:true},{id:'b',title:'Functions',done:complete,canRead:true},{id:'blocked',title:'Locked lesson',done:false,canRead:false},{id:'c',title:'Loops',done:false,canRead:true}]}],last:'b'}})}
  if(path==='/api/v2/lesson'){requests.push(u.searchParams.get('id'));assert.notEqual(u.searchParams.get('id'),'blocked');return route.fulfill({json:{id:u.searchParams.get('id'),title:u.searchParams.get('id')==='c'?'Loops':'Functions',info:'Study the Python example, then use the local practice workspace.',code:'print(1)',output:'1',task:'Try a new value',starter:'print(2)',languages:{title:'en',info:'en',task:'en'},translationFallback:false}})}
  if(path==='/api/v2/learning-progress'){const v=route.request().postDataJSON();if(v.action==='complete')complete=true;if(v.action==='uncomplete')complete=false;return route.fulfill({json:{success:true}})}
  if(path==='/reader.js')return route.fulfill({body:lessonReaderScript,contentType:'text/javascript'});
  if(path==='/lesson.js')return route.fulfill({body:lessonStudioScript,contentType:'text/javascript'});
  if(path==='/ide.js')return route.fulfill({body:ideScript,contentType:'text/javascript'});
  if(path.startsWith('/academy-editor/')){requests.push(path);return route.fulfill({status:404,body:''})}
  if(path==='/api/me'){assert.equal(route.request().method(),'GET');return route.fulfill({json:{id:'fixture',plan:null,expires:0,limit:3600,spent:0,plans:[{id:'example',name:'Python Plus',price:10,currency:'MAD',description:'Fixture only',days:30,minutes:60}]}})}
  if(path==='/academy-studio-operations.js')return route.fulfill({body:studioOperationsScript,contentType:'text/javascript'});
  if(path==='/academy-studio.js')return route.fulfill({body:studioScript,contentType:'text/javascript'});
  if(path.endsWith('.js'))return route.fulfill({body:'',contentType:'text/javascript'});
  return route.fulfill({status:404,body:''});
 });
 async function show(f,l,w,theme,old=false){
  baseline=old;complete=false;requests=[];html=fixtures[f](l).replace('<html ','<html data-academy-theme="'+theme+'" ');
  await page.setViewportSize({width:w,height:844});await page.goto('http://academy.test/fixture',{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);if(f==='account')await page.locator('.studio-op-stat').first().waitFor();if(f==='lesson'){assert.equal(requests.includes('/api/time'),false);await page.locator('[data-reader-start]').click();await page.locator('[data-reader-title]').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('[data-reader-next]').disabled===false)}
  return page.evaluate(()=>{
   const sv=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().height):null};
   const input=[...document.querySelectorAll('input')].find(e=>!['hidden','checkbox','radio','file','range'].includes(e.type)&&e.getBoundingClientRect().height>0);
   return {width:document.documentElement.scrollWidth,viewport:innerWidth,root:parseFloat(getComputedStyle(document.documentElement).fontSize),main:sv('main'),button:sv('.product-btn')??sv('.auth-primary'),tab:sv('.studio-tabbar a'),top:sv('.studio-topbar'),input:input?parseFloat(getComputedStyle(input).fontSize):null,inputHeight:input?Math.round(input.getBoundingClientRect().height):null,body:getComputedStyle(document.body).backgroundColor,dir:document.documentElement.dir};
  });
 }
 for(const w of [320,390,768,1366])for(const l of ['ar','en'])for(const theme of ['light','dark'])for(const f of Object.keys(fixtures)){
  const v=await show(f,l,w,theme);
  assert.equal(v.root,14,`${f}/${l}/${w}/${theme}: root scale`);
  assert.ok(v.width<=w+1,`${f}/${l}/${w}/${theme}: horizontal overflow ${v.width}`);
  assert.equal(v.dir,l==='ar'?'rtl':'ltr');
  if(w<1000&&v.tab!==null&&v.tab>0)assert.ok(v.tab>=44,`${f}: tab target ${v.tab}`);
  if(w<999&&v.input!==null&&f!=='ide')assert.ok(v.input>=16,`${f}: input font ${v.input}`);
  if(v.button!==null)assert.ok(v.button>=36,`${f}: button target ${v.button}`);
  results.push(v);
 }
 for(const l of ['ar','en'])for(const f of ['dashboard','owner','profile','account','login']){
  const before=await show(f,l,390,'light',true),after=await show(f,l,390,'light');
  if(f!=='login')assert.ok(after.main<before.main*.94,`${f}/${l}: compact height ${after.main} vs ${before.main}`);
  console.log('COMPACT_HEIGHT',f,l,before.main,after.main,'button',before.button,after.button);
 }
 // Exercise real learner UI against a bounded, synthetic same-origin API fixture.
 for(const w of [390,1366])for(const l of ['ar','en']){
  await show('lesson',l,w,'light');assert.ok(!requests.some(x=>x.startsWith('/academy-editor/')));
  assert.equal(await page.locator('[data-reader-progress]').evaluate(e=>e.value),1);
  await page.locator('[data-reader-complete]').click();await page.waitForFunction(()=>document.querySelector('[data-reader-progress]').value===2);
  await page.locator('[data-reader-next]').click();await page.waitForFunction(()=>document.querySelector('[data-reader-title]').textContent==='Loops');
  assert.ok(!requests.includes('blocked'));assert.equal(await page.locator('[data-reader-progress]').evaluate(e=>e.value),2);
  await page.locator('[data-lesson-practice-jump]').click();
  await page.locator('[data-lesson-practice-heading]').waitFor({state:'visible'});
  assert.equal(await page.locator('[data-lesson-studio]').getAttribute('data-practice-open'),'true');
  await page.locator('[data-lesson-close-practice]').click();assert.equal(await page.locator('[data-lesson-studio]').getAttribute('data-practice-open'),'false');
  await page.locator('[data-reader-stop]').click();assert.equal(await page.locator('[data-reader-workspace]').isVisible(),false);
  await page.locator('.studio-workspace-menu').click();assert.equal(await page.locator('#studio-drawer').isVisible(),true);await page.locator('[data-studio-close]').click();
 }
 await show('ide','en',390,'light');
 assert.equal(await page.locator('[data-cloud-ide] .ide-workspace-options').getAttribute('open'),null);
 await page.locator('.ide-advanced-controls>summary').click();assert.ok(await page.locator('[data-ide-format]').isVisible());
 await page.locator('.ide-workspace-options>summary').click();assert.ok(await page.locator('[data-ide-cloud-enable]').isVisible());
 console.log('ACADEMY_FOCUSED_LEARNING_WORKFLOW_OK');
 console.log('ACADEMY_COMPACT_BROWSER_OK layouts='+results.length);
}finally{await browser.close()}
