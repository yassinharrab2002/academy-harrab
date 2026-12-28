import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ecosystemBar,ecosystemFooter,academyPathways,academyTechnology,academyPlatformCards,localPractice,practiceScript,academyEcosystemCSS} from '../server/ecosystem-ui.mjs';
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
 assert.match(service,/academyPathways\('ar',logged,C\.parts\)/);
 assert.match(service,/academyPathways\('en',logged,C\.parts\)/);
 assert.match(service,/href="\/login"/);
});
