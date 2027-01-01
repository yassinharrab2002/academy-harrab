import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,cp,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {renderStudioDocument} from '../server/studio-shell.mjs';
import {academyRedesignCSS} from '../server/academy-design.mjs';
import {applicationCenterHref,ecosystemBar,ecosystemFooter,academyPathways,academyTechnology,academyPlatformCards,localPractice,practiceScript,academyEcosystemCSS} from '../server/ecosystem-ui.mjs';
test('journeys count only actual provided lessons and keep account paths independent',()=>{
 const sample=[[{id:'a'}],[{id:'b'},{id:'c'}]];
 const en=academyPathways('en',false,sample),ar=academyPathways('ar',true,sample);
 assert.match(en,/3 lessons in 2 units/);assert.match(ar,/3 درساً ضمن 2 وحدة/);
 assert.match(en,/href="\/login"/);assert.doesNotMatch(en,/href="\/roadmap"/);
 assert.match(ar,/href="\/roadmap"/);
 assert.match(en,/developers\.harrab-cloud\.space\/docs#playground/);
});
test('first-party product links and local CSS do not load third-party assets',()=>{
 const html=ecosystemBar()+ecosystemFooter('en')+academyTechnology('ar')+academyPlatformCards('en');
 assert.match(html,/https:\/\/harrab-cloud\.space\//);
 assert.match(html,/https:\/\/developers\.harrab-cloud\.space\//);
 assert.match(html,/aria-current="true">Academy/);
 assert.doesNotMatch(html,/<iframe|<script|<img/);
 assert.doesNotMatch(academyEcosystemCSS,/@import|https?:\/\//);
 assert.match(academyEcosystemCSS,/#075d99/);
});
test('App Center accepts only the resolved locale, shares the fixed first-party destination, and does not forward referrers',()=>{
 for(const locale of ['ar','en']){
  const expected='https://harrab-cloud.space/apps?lang='+locale;
  const label=locale==='en'?'Applications':'التطبيقات';
  assert.equal(applicationCenterHref(locale),expected);
  for(const html of [ecosystemBar(locale),ecosystemFooter(locale)]){
   assert.ok(html.includes('href="'+expected+'" referrerpolicy="no-referrer">'+label+'</a>'));
  }
 }
 assert.equal(applicationCenterHref('en&token=secret'),'https://harrab-cloud.space/apps?lang=ar');
 assert.equal(applicationCenterHref(undefined),'https://harrab-cloud.space/apps?lang=ar');
});
test('App Center is available from desktop Studio rail and mobile drawer with no new permissions',()=>{
 const raw='<!doctype html><html lang="en"><head><title>Test</title></head><body><main>Fixture</main></body></html>';
 for(const locale of ['ar','en']){
  const link='href="https://harrab-cloud.space/apps?lang='+locale+'" referrerpolicy="no-referrer"';
  const label=locale==='en'?'Applications':'التطبيقات';
  for(const [path,ownerAccess] of [['/dashboard',false],['/admin/product/overview',true]]){
   const page=renderStudioDocument(raw,path,{signedIn:true,locale,ownerAccess});
   assert.ok(page);
   const rail=page.match(/<aside[^>]*>[\s\S]*?<\/aside>/)?.[0];
   const drawer=page.match(/<dialog[^>]*>[\s\S]*?<\/dialog>/)?.[0];
   for(const part of [rail,drawer]) assert.ok(part?.includes(link+'>'+label+' '));
   if(!ownerAccess)assert.doesNotMatch(page,/href="\/admin\//);
  }
  assert.equal(renderStudioDocument(raw,'/admin/product/overview',{signedIn:true,locale}),null);
  assert.equal(renderStudioDocument(raw,'/dashboard',{signedIn:false,locale}),null);
 }
 assert.match(academyRedesignCSS,/\.academyEcosystemBar \.wrap\{display:flex!important;flex-wrap:wrap/);
});
test('public exercises are fixed local feedback, not execution or assessment',()=>{
 for(const locale of ['ar','en']){
  const h=localPractice(locale);
  assert.equal([...h.matchAll(/data-answer="/g)].length,4);
  assert.doesNotMatch(h,/<form|<script|<iframe|<textarea/);
 }
 assert.doesNotMatch(practiceScript,/fetch\s*\(|XMLHttpRequest|eval\s*\(|new Function|localStorage/);
 assert.match(practiceScript,/feedback\.textContent/);
 new Function(practiceScript);
});
test('the service wires local routes and keeps actual learning/authentication routes',()=>{
 const service=readFileSync(new URL('../server/service.mjs',import.meta.url),'utf8');
 assert.match(service,/path==='ecosystem\.css'/);
 assert.match(service,/path==='practice'\)/);
 assert.match(service,/path==='practice\.js'/);
 assert.match(service,/path==='learn'/);
 assert.match(service,/renderHomeBody\(cfg,plans,logged,C\.parts,locale,bilingualCourse\)/);
 assert.match(service,/renderPublicBody\(path,logged,C\.parts,locale,bilingualCourse\)/);
 assert.match(service,/const login='\/login'/);
});

test('actual service public routes work against synthetic lesson metadata and a read-only database fixture',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'academy-ui-fixture-'));
 try{
  await cp(new URL('../server/',import.meta.url),dir,{recursive:true});
  await symlink(new URL('../node_modules/',import.meta.url),join(dir,'node_modules'),'dir');
  await writeFile(join(dir,'content.mjs'),'export default '+JSON.stringify({assets:{'index.html':'<a href="#home">Academy</a>','motion.js':'<div class="universe"><i></i></div>'},course:{parts:[[{id:'a'}],[{id:'b'},{id:'c'}]]}}));
  const {serve}=await import(pathToFileURL(join(dir,'service.mjs')).href);
  const db={prepare(sql){if(sql==='SELECT enabled,revision FROM v2_access_config WHERE singleton')return {async first(){return {enabled:false,revision:0}}};assert.equal(sql,'SELECT id,data FROM records WHERE kind=?');return {bind(kind){assert.ok(['settings','plan'].includes(kind));return {async all(){return {results:[]}}}}}}};
  const noDB=new Proxy({}, {get(){throw Error('public practice must not use the database')}});
  const root='https://academy.harrab-cloud.space';
  for(const locale of ['ar','en']){
   const home=await serve(new Request(root+'/?lang='+locale),db,null);assert.equal(home.status,200);const html=await home.text();
   assert.ok(html.includes('rel="canonical" href="'+root+'/?lang='+locale+'"'));
   assert.ok(html.includes('hreflang="ar" href="'+root+'/?lang=ar"')&&html.includes('hreflang="en" href="'+root+'/?lang=en"'));
   assert.equal(home.headers.get('X-Robots-Tag'),null);
   assert.match(html,/application\/ld\+json/);
   assert.equal(html.split('href="https://harrab-cloud.space/apps?lang='+locale+'"').length-1,2);
   assert.match(html,/academyEcosystemBar/);assert.match(html,/href="\/academy-brand-motion\.css"/);assert.match(html,/src="\/academy-brand-motion\.js"/);assert.match(html,/id="academy-pathways"/);assert.match(html,locale==='en'?/3 lessons in 2 units/:/3 درساً ضمن 2 وحدة/);
   const course=await serve(new Request(root+'/courses?lang='+locale),db,null);assert.equal(course.status,200);const courseHTML=await course.text();assert.match(courseHTML,/academy-pathways/);assert.equal(courseHTML.split('href="https://harrab-cloud.space/apps?lang='+locale+'"').length-1,2);
   const practice=await serve(new Request(root+'/practice?lang='+locale),noDB,null);assert.equal(practice.status,200);assert.equal(practice.headers.get('Cache-Control'),'private, no-store');const practiceHTML=await practice.text();assert.match(practiceHTML,/data-practice/);assert.equal(practiceHTML.split('href="https://harrab-cloud.space/apps?lang='+locale+'"').length-1,2);
  }
  const chosen=await serve(new Request(root+'/?lang=ar',{headers:{cookie:'academy_lang=en'}}),db,null);
  assert.match(await chosen.text(),/<html lang="ar"/);
  const signed=await serve(new Request(root+'/?lang=en'),db,{userId:'student'});assert.equal(signed.headers.get('X-Robots-Tag'),'noindex');
  const sitemap=await serve(new Request(root+'/sitemap.xml'),db,null);assert.equal(sitemap.status,200);const xml=await sitemap.text();assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]).sort(),['/','/courses','/about','/practice','/pricing'].flatMap(path=>['ar','en'].map(lang=>root+path+'?lang='+lang)).sort());assert.match(xml,/xhtml:link/);assert.doesNotMatch(xml,/harrab-cloud\.space\/apps/);
  for(const name of ['ecosystem.css','academy-redesign.css','academy-brand-motion.css','academy-brand-motion.js','practice.js','theme.js','academy-icon.svg']){
   const result=await serve(new Request(root+'/'+name),noDB,null);assert.equal(result.status,200);assert.ok((await result.text()).length>100);
  }
  const post=await serve(new Request(root+'/practice',{method:'POST'}),noDB,null);assert.equal(post.status,405);
  const protectedPage=await serve(new Request(root+'/learn'),db,null);assert.equal(protectedPage.status,302);assert.equal(protectedPage.headers.get('Location'),root+'/login');
 }finally{await rm(dir,{recursive:true,force:true})}
});
