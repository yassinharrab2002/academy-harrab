import test from 'node:test';import assert from 'node:assert/strict';
import {renderStudioDocument,studioCSS,studioScript} from '../server/studio-shell.mjs';
import {renderStudioOperations,studioOperationsScript} from '../server/studio-operations.mjs';
import {safeLanguageReturn} from '../server/i18n.mjs';
import {learnerTextFingerprint,localizedDisplayFields} from '../server/v2/lesson-localization.mjs';
import {projectLesson,readerCatalog} from '../server/v2/lesson-reader.mjs';
import {renderLessonReader,lessonReaderScript} from '../server/v2/lesson-reader-ui.mjs';
const doc=body=>'<!doctype html><html lang="ar"><head><title>Academy</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/modern.css"><link rel="stylesheet" href="/portal.css"><link rel="stylesheet" href="/responsive.css"><link rel="stylesheet" href="/academy-v2-reader.css"></head><body><header>OLD</header><nav>OLD NAV</nav><main class="wrap portal">'+body+'</main><footer>OLD FOOTER</footer><script src="/academy-v2-reader.js" defer></script></body></html>';
test('studio replaces all old shell fragments and isolates legacy global CSS',()=>{
 const html=renderStudioDocument(doc(renderLessonReader('en','a',true)),'/learn?lesson=a',{signedIn:true,locale:'en'});
 assert.match(html,/data-hc-studio="v3"/);assert.match(html,/lang="en" dir="ltr"/);assert.match(html,/value="\/learn\?lesson=a"/);
 assert.doesNotMatch(html,/OLD NAV|OLD FOOTER|href="\/(?:style|modern|portal|responsive)\.css"/);
 assert.match(html,/academy-v2-reader\.css/);assert.match(html,/src="\/academy-v2-reader\.js"/);assert.match(html,/data-reader-start/);assert.match(html,/data-reader-complete/);
 assert.equal((html.match(/class="studio-tabbar"/g)||[]).length,1);assert.equal((html.match(/<dialog id="studio-drawer"/g)||[]).length,1);assert.doesNotMatch(html,/<dialog[^>]*\bopen\b/);
 assert.match(studioCSS,/studio-drawer\[open\]/);new Function(studioScript);
});
test('role admission stays outside the visual layer; owner navigation is not exposed to student',()=>{
 const html=doc('<form method="post" action="/settings"><input name="password"></form>');
 assert.equal(renderStudioDocument(html,'/admin',{signedIn:true,locale:'en'}),null);
 assert.equal(renderStudioDocument(html,'/admin',{signedIn:true,locale:'en',ownerAccess:true,status:403}),null);
 const owner=renderStudioDocument(html,'/admin',{signedIn:true,locale:'en',ownerAccess:true});
 assert.match(owner,/data-studio-role="owner"/);assert.match(owner,/\/admin\/v2\/activation/);assert.match(owner,/name="password"/);
 const student=renderStudioDocument(html,'/settings',{signedIn:true,locale:'en'});assert.doesNotMatch(student,/href="\/admin/);
});
test('locale return retains bounded same-origin resource identity and rejects redirects',()=>{
 assert.equal(safeLanguageReturn('/admin/v2/student?id=abc&lang=en'),'/admin/v2/student?id=abc');
 assert.equal(safeLanguageReturn('/learn?lesson=foo'),'/learn?lesson=foo');
 assert.equal(safeLanguageReturn('/verify-certificate?token='+'a'.repeat(48)),'/verify-certificate?token='+'a'.repeat(48));assert.equal(safeLanguageReturn('/verify-certificate?token=invalid'),'/verify-certificate');
 for(const v of ['//example.org','https://example.org','/dashboard?redirect=evil','/api/admin','/learn?lesson=a&lesson=b','/lab#bad','/\\evil.org'])assert.equal(safeLanguageReturn(v),'/');
});
test('operations UI uses same-origin APIs and no legacy portal; owner writes retain explicit confirmation gates',()=>{
 for(const [role,locale] of [[true,'en'],[false,'ar']]){const h=renderStudioOperations(locale,role,false);assert.match(h,/data-operations/);assert.match(h,new RegExp('data-owner="'+role+'"'));assert.doesNotMatch(h,/portal.js/)}
 assert.match(studioOperationsScript,/credentials: 'same-origin'|credentials:'same-origin'/);assert.match(studioOperationsScript,/window\.confirm/);assert.match(studioOperationsScript,/data\.ownerId/);assert.doesNotMatch(studioOperationsScript,/innerHTML|eval\(/);new Function(studioOperationsScript);
});
test('English lesson text is bound to original source, cannot expose answer or tests, and missing translation is explicit',()=>{
 const l={id:'a',title:'أول سطر',info:'شرح',depth:'تفاصيل',tip:'نصيحة',task:'تمرين',src:'print(1)',out:'1',answer:'SECRET',tests:'SECRET'};
 const missing=projectLesson(l,'a','en');assert.equal(missing.translationFallback,true);assert.equal(missing.languages.info,'ar');
 const en={source:learnerTextFingerprint(l),text:{title:'First line',info:'Explanation',depth:'Details',tip:'Tip',task:'Exercise'}};
 const translated=projectLesson(l,'a','en',en);assert.equal(translated.title,'First line');assert.equal(translated.translationFallback,false);assert.equal(translated.code,'print(1)');assert.doesNotMatch(JSON.stringify(translated),/SECRET/);
 const edited=projectLesson({...l,info:'مختلف'},'a','en',en);assert.equal(edited.translationFallback,true);assert.equal(edited.info,'مختلف');
 assert.equal(readerCatalog([[l]],[['وحدة']],[],[],[],'en',{lessons:{a:en},units:{0:{source:'وحدة',text:'Unit'}}}).units[0].lessons[0].title,'First line');
 assert.match(lessonReaderScript,/English translation has not been published/);assert.match(lessonReaderScript,/body\.dir=body\.lang/);new Function(lessonReaderScript);
});

test('all 24 reference articles have English explanations, tips, exercises and self-checks',async()=>{const {referenceEnglish}=await import('../server/product/reference-en.mjs');assert.equal(referenceEnglish.length,24);for(const r of referenceEnglish){assert.equal(r.length,9);assert.ok(r.every(v=>typeof v==='string'&&v.trim()&&!/\p{Script=Arabic}/u.test(v)));assert.notEqual(r[6],r[7])}});
