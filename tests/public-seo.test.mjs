import test from 'node:test';
import assert from 'node:assert/strict';
import {PUBLIC_SEO_PATHS,publicSeoUrl,academyMetadata,academySitemap,academyRobots,publicIndexPaths,publicLocaleLinks,indexNowProof} from '../server/public-seo.mjs';
import {academySearchFaq,renderAcademySearchFaqItems,academyLlms} from '../server/five-axis-content.mjs';
const origin='https://academy.harrab-cloud.space';
const runtime=(availability='available',catalog='visible')=>({enabled:true,engine:{settings:{availability,catalog,default_locale:'en'}}});
test('public locale URLs are independent, canonical, reciprocal and valid without a cookie',()=>{
 for(const path of PUBLIC_SEO_PATHS){
  for(const lang of ['ar','en']){
   const url=publicSeoUrl(origin,path,lang),html=academyMetadata(origin,path,lang,{defaultLocale:'ar'});
   assert.ok(html.includes('rel="canonical" href="'+url+'"'));
   for(const alternative of ['ar','en','x-default'])assert.ok(html.includes('hreflang="'+alternative+'" href="'+publicSeoUrl(origin,path,alternative==='en'?'en':'ar')+'"'));
   assert.match(html,/name="robots" content="index, follow"/);
   assert.equal((html.match(/<title>/g)||[]).length,1);
   const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
   const site=data['@graph'].find(x=>x['@type']==='WebSite');
   assert.equal(site.name,'Harrab Cloud Academy');assert.ok(site.alternateName.includes('Academy Harrab'));
   assert.equal(data['@graph'].find(x=>['WebPage','FAQPage'].includes(x['@type'])).url,url);
   assert.equal(site.publisher['@id'],origin+'/#organization');
   assert.doesNotMatch(html,/AggregateRating|reviewCount|OfferCatalog|SearchAction|COURSE_KEY/);
  }
 }
 assert.throws(()=>publicSeoUrl('http://example.test','/','en'));
 assert.throws(()=>publicSeoUrl('https://admin:secret@example.test','/','en'));
 assert.throws(()=>publicSeoUrl(origin,'/account','ar'));
 assert.notEqual(academyMetadata(origin,'/courses','ar'),academyMetadata(origin,'/courses','en'));
});
test('sitemap includes only the eight public language pages and complete alternate clusters',()=>{
 const xml=academySitemap(origin);
 assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n'));
 assert.match(xml,/xmlns:xhtml="http:\/\/www.w3.org\/1999\/xhtml"/);
 assert.equal((xml.match(/<url>/g)||[]).length,10);
 assert.equal((xml.match(/<xhtml:link /g)||[]).length,24);
 assert.equal(new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])).size,8);
 for(const path of PUBLIC_SEO_PATHS)for(const lang of ['ar','en'])assert.ok(xml.includes('<loc>'+publicSeoUrl(origin,path,lang)+'</loc>'));
 assert.doesNotMatch(xml,/\/(?:admin|account|login|api\/|learn|u\/|verify-certificate)/);
 const robots=academyRobots(origin);assert.match(robots,/User-agent: \*\nAllow: \/\n/);
 for(const path of ['/admin','/api/','/account','/u/','/verify-certificate','/ide'])assert.ok(robots.includes('Disallow: '+path+'\n'));
 assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
});
test('hidden catalogue and maintenance omit unavailable URLs and never advertise hidden course data',()=>{
 assert.deepEqual(publicIndexPaths(runtime('maintenance')), ['/practice']);
 assert.deepEqual(publicIndexPaths(runtime('available','hidden')), ['/','/about','/practice']);
 const html=academyMetadata(origin,'/courses','en',{indexable:false,visible:false});
 assert.match(html,/noindex, follow/);assert.doesNotMatch(html,/rel="canonical"|hreflang|application\/ld\+json|Python Courses/);
 const xml=academySitemap(origin,publicIndexPaths(runtime('maintenance')));
 assert.equal((xml.match(/<url>/g)||[]).length,2);assert.doesNotMatch(xml,/courses|about/);
});
test('crawlable language links do not alter private paths, external links or POST form actions',()=>{
 const source='<head><link rel="canonical" href="'+origin+'/?lang=en"></head><body><a href="/">Home</a><a href="/courses">Courses</a><a href="/login">Sign in</a><a href="/account">Account</a><a href="https://example.test/">Other</a><form method="post" action="/language"></form><footer></footer></body>';
 const html=publicLocaleLinks(source,'/courses','en',origin);
 assert.match(html,/href="\/courses\?lang=en"/);assert.match(html,/href="\/courses\?lang=ar" hreflang="ar"/);
 assert.match(html,/href="\/login\?lang=en"/);assert.match(html,/href="\/account"/);assert.match(html,/action="\/language"/);assert.match(html,/href="https:\/\/example.test\/"/);
 assert.doesNotMatch(html,/account\?lang|example.test\/\?lang/);
});
test('IndexNow proof is disabled by default and only returns the exact configured public file',async()=>{
 const key='IndexNow-1234567890';
 assert.equal(indexNowProof('/'+key+'.txt','GET',undefined),null);
 for(const v of ['', '../secret', '<script>', 'short'])assert.equal(indexNowProof('/'+v+'.txt','GET',v),null);
 assert.equal(indexNowProof('/foo.txt','GET',key),null);
 assert.equal(indexNowProof('/nested/'+key+'.txt','GET',key),null);
 const response=indexNowProof('/'+key+'.txt','GET',key);
 assert.equal(response.status,200);assert.equal(await response.text(),key);assert.match(response.headers.get('X-Robots-Tag'),/noindex/);
 assert.equal(await indexNowProof('/'+key+'.txt','HEAD',key).text(),'');
 assert.equal(indexNowProof('/'+key+'.txt','POST',key).status,405);
});

test('public Academy FAQ is localized, visible and matches the graph',()=>{
 for(const lang of ['ar','en']){
  const html=academyMetadata(origin,'/',lang);
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
  const faq=graph.find(x=>x['@type']==='FAQPage');
  assert.ok(faq); assert.equal(faq.mainEntity.length,4);
  const rows=academySearchFaq(lang),visible=renderAcademySearchFaqItems(lang);
  assert.deepEqual(faq.mainEntity.map(x=>({q:x.name,a:x.acceptedAnswer.text})),rows);
  for(const item of rows){assert.ok(item.a.split(/\s+/u).length>=40&&item.a.split(/\s+/u).length<=60);assert.ok(visible.includes(item.q));}
  assert.doesNotMatch(academyMetadata(origin,'/',lang,{visible:false}),/FAQPage/);
 }
});
test('training opt-outs and assistant map respect the owner catalogue boundary',()=>{
 const robots=academyRobots(origin);
 for(const bot of ['GPTBot','ClaudeBot','Google-Extended'])assert.ok(robots.includes('User-agent: '+bot+'\nDisallow: /'));
 const full=academyLlms(PUBLIC_SEO_PATHS);
 assert.ok(full.includes('/courses?lang=ar'));
 assert.doesNotMatch(full,/\/admin|\/api\/|\/dashboard|\/learn\?/);
 const maintenance=academyLlms(publicIndexPaths(runtime('maintenance')));
 assert.ok(maintenance.includes('/practice?lang=ar'));
 assert.doesNotMatch(maintenance,/\/courses\?lang/);
});
