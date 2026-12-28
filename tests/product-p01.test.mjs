import test from 'node:test';import assert from 'node:assert/strict';
import {datedWindow,learnerInsights,readLearnerInsights,HISTORY_DAYS} from '../server/product/learner-insights.mjs';
import {renderProductDashboard,productDashboardCSS} from '../server/product/learner-dashboard.mjs';
import {fontFile,serveFont} from '../server/product/fonts.mjs';
import {studioCSS,studioScript,renderStudioDocument} from '../server/studio-shell.mjs';
const day='2026-12-28',model={day,completed:2,practiced:3,total:5,percent:40,assessment:{passedUnits:1},units:[{index:0,title:'Python',completed:2,lessons:[{id:'a',title:'A',done:true},{id:'b',title:'B',done:false},{id:'c',title:'<script>',done:false},{id:'private',title:'Private',done:false,canRead:false}]}],next:{id:'b',title:'B',unit:0,unitTitle:'Python'},admin:false,plan:'Free',daily:{remainingSeconds:900,limitSeconds:900,spentSeconds:0},weekMinutes:30,goal:60,availableTools:['/study','/lab','/exams']};
test('84-day activity, streak and XP derive only from real data, cap and ignore invalid/outside rows',()=>{
 const v=learnerInsights(day,[{day:'2026-12-27',seconds:90},{day:'2026-12-26',seconds:180},{day:'2026-12-25',seconds:0},{day:'2025-01-01',seconds:900},{day:'2026-12-28',seconds:-1}],model);
 assert.equal(v.days.length,HISTORY_DAYS);assert.equal(v.streak,2);assert.equal(v.activeDays,2);assert.equal(v.minutes,4);assert.equal(v.xp,85);assert.deepEqual(v.recommendations.map(x=>x.id),['c']);
 const empty=learnerInsights(day,[],{completed:0,practiced:0,assessment:{passedUnits:0},units:[]});assert.equal(empty.xp,0);assert.equal(empty.streak,0);
 const full=learnerInsights(day,datedWindow(day).map(day=>({day,seconds:15})),model);assert.equal(full.streak,84);assert.equal(full.streakCapped,true);
 assert.throws(()=>datedWindow('2026-02-30'));assert.throws(()=>datedWindow(day,100));assert.equal(datedWindow('2026-01-01',2)[0],'2025-12-31');
});
test('only authorized account and bounded indexed date range is queried',async()=>{
 let query,args;const db={prepare(s){query=s;return {bind(...v){args=v;return this},async all(){return {results:[]}}}}};
 await readLearnerInsights(db,{id:'student-a',day,learning:model});
 assert.match(query,/FROM usage WHERE uid=\? AND day BETWEEN \? AND \? ORDER BY day LIMIT 84/);assert.equal(args[0],'student-a');assert.equal(args[2],day);
 await assert.rejects(readLearnerInsights(db,{id:'',day,learning:model}));
});
test('new dashboard has genuine metrics, clear derivation, protected links and bilingual labels',()=>{
 const insights=learnerInsights(day,[{day,seconds:60}],model);
 for(const l of ['ar','en']){const h=renderProductDashboard(model,insights,l);assert.match(h,/data-product-dashboard/);assert.equal((h.match(/class="product-heat-cell" data-level=/g)||[]).length,89);assert.match(h,/href="\/learn\?lesson=b"/);assert.match(h,/&lt;script&gt;/);assert.doesNotMatch(h,/<script>|href="\/learn\?lesson=private"|href="\/portfolio"/);assert.match(h,/85|٨٥/)}
 assert.match(renderProductDashboard({...model,daily:{remainingSeconds:0}},insights,'en'),/Review study allowance/);assert.match(productDashboardCSS,/@media/);
});
test('pinned first-party font assets are allowlisted; no traversal or remote font dependency',async()=>{
 assert.equal(fontFile('/academy-fonts/v1/../package.json'),null);assert.equal(fontFile('/academy-fonts/v2/inter.woff2'),null);
 for(const path of ['inter','plex-arabic-400','plex-arabic-600','plex-arabic-700','jetbrains']){const r=await serveFont('/academy-fonts/v1/'+path+'.woff2','GET');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'font/woff2');const data=new Uint8Array(await r.arrayBuffer());assert.equal(String.fromCharCode(...data.slice(0,4)),'wOF2')}
 assert.equal((await serveFont('/academy-fonts/v1/inter.woff2','POST')).status,405);assert.equal((await serveFont('/academy-fonts/v1/x.woff2','GET')).status,404);
 assert.match(studioCSS,/Academy Plex Arabic/);assert.match(studioCSS,/Academy JetBrains/);assert.doesNotMatch(studioCSS,/@import|fonts\.googleapis/);
});
test('collapsible rail and system appearance are presentation-only and keyboard accessible',()=>{
 const h=renderStudioDocument('<!doctype html><html><head></head><body><main>Test</main></body></html>','/dashboard',{signedIn:true,locale:'en'});
 assert.match(h,/data-studio-collapse aria-controls="studio-side"/);assert.match(h,/data-studio-theme/);assert.match(h,/value="system"/);assert.match(h,/data-studio-role="student"/);assert.doesNotMatch(h,/href="\/admin/);new Function(studioScript);assert.match(studioCSS,/prefers-reduced-motion/);
});
