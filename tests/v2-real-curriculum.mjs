/** Runs only on disposable academy_test_ databases with the local course key. */
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {openDatabase,adapter} from '../server/database.mjs';
import {setupOwner} from '../server/auth.mjs';
import {curriculumImport} from '../server/v2/curriculum-import.mjs';
import {savePlatformSettings} from '../server/v2/platform-settings.mjs';
import {saveDraftPolicy} from '../server/v2/draft-policy.mjs';
import {defaultDraft} from '../server/v2/entitlements.mjs';
import {reviewRelease} from '../server/v2/release-candidate.mjs';
import {activationReview} from '../server/v2/activation.mjs';
import {serve} from '../server/service.mjs';
import content from '../server/content.mjs';
const url=new URL(process.env.TEST_DATABASE_URL||'');
if(!/^\/academy_test_[a-z0-9_]+$/.test(url.pathname))throw Error('Use a disposable isolated academy_test_ database');
const pool=await openDatabase(url.href,process.env.TEST_BOOTSTRAP_URL),db=adapter(pool),course=content.course;
const clock=Math.floor(Date.now()/1000),password=randomBytes(24).toString('hex'),origin='https://academy.example.test';
try{
 assert.equal((await pool.query('SELECT count(*) n FROM users')).rows[0].n,0);
 await setupOwner(pool,'owner@example.test',password);
 const owner=(await pool.query("SELECT uid FROM identities WHERE email='owner@example.test'")).rows[0].uid;
 await pool.query("INSERT INTO users(id,email,joined) VALUES('learner','learner@example.test',$1)",[clock]);
 const imp=await curriculumImport(db,owner,course);
 assert.equal(imp.visible,course.parts.flat().length);
 const imported=await curriculumImport(db,owner,course,{sourceDigest:imp.sourceDigest,assignments:imp.units.map(()=>-1),reason:'Isolated full original curriculum test'});
 assert.equal(imported.counts.lessons,imp.visible);assert.equal(imported.counts.units,course.parts.length);
 await savePlatformSettings(db,owner,{revision:0,registration:'open',availability:'available',catalog:'visible',defaultLocale:'en',noticeAr:'',noticeEn:'',reason:'Isolated settings'});
 const free=defaultDraft();free.allTracks=true;for(const f of Object.keys(free.features))free.features[f]=true;free.limits={dailyMinutes:15,monthlyMinutes:450,examAttempts:3};
 await saveDraftPolicy(db,owner,{profile:free,reason:'Isolated full scope fixture'},[]);
 const review=await reviewRelease(db,owner,course);assert.equal(review.ready,true,JSON.stringify(review.blockers));assert.equal(review.unmappedLegacyLessons,0);
 const prepared=await reviewRelease(db,owner,course,{digest:review.digest,reason:'Prepare complete isolated original snapshot'});
 const preview=await activationReview(db,owner,course,prepared.id,null,clock);assert.deepEqual(preview.blockers,[]);
 await activationReview(db,owner,course,prepared.id,{proof:preview.proof,password,code:'',reason:'Only activate disposable curriculum test',confirm:'ACTIVATE'},clock);
 // The active release's owner-selected default locale must not change the
 // canonical URL of the explicit Arabic/English public pages.
 for(const lang of ['ar','en']){
  const r=await serve(new Request(origin+'/courses?lang='+lang,{headers:{cookie:'academy_lang='+(lang==='ar'?'en':'ar')}}),db,null,clock);
  assert.equal(r.status,200);assert.equal(r.headers.get('X-Robots-Tag'),null);
  const html=await r.text();
  assert.ok(html.includes('rel="canonical" href="'+origin+'/courses?lang='+lang+'"'));
  assert.ok(html.includes('hreflang="x-default" href="'+origin+'/courses?lang=en"'));
 }
 const map=await serve(new Request(origin+'/sitemap.xml'),db,null,clock);
 assert.equal(map.status,200);const xml=await map.text();assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]).sort(),['/','/courses','/about','/practice','/pricing'].flatMap(path=>['ar','en'].map(lang=>origin+path+'?lang='+lang)).sort());
 assert.ok(xml.includes('hreflang="x-default" href="'+origin+'/pricing?lang=en"'));
 assert.ok(xml.includes('href="'+origin+'/?lang=en"'));
 console.log('ACADEMY_REAL_ACTIVE_PUBLIC_SEO_OK');
 const call=async(path,body)=>{const req=new Request(origin+'/'+path,body===undefined?{}:{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});const r=await serve(req,db,{userId:'learner',email:'learner@example.test'},clock);assert.equal(r.status,200,path+' denied: '+r.status);return r.json()};
 await call('api/time',{});
 const catalog=await call('api/v2/learning-catalog?lang=en');
 assert.equal(catalog.units.flatMap(u=>u.lessons).length,imp.visible);
 const first=catalog.units[0].lessons[0],lesson=await call('api/v2/lesson?id='+encodeURIComponent(first.id)+'&lang=en');
 assert.equal(typeof lesson.title,'string');for(const field of ['answer','solution','tests','opts','cases','why'])assert.equal(Object.hasOwn(lesson,field),false);
 const exam=await call('api/v2/assessment/start',{unit:0});
 assert.ok(exam.questions.length>0);
 assert.ok(exam.questions.every(q=>!Object.hasOwn(q,'answer')&&!Object.hasOwn(q,'why')));
 const answers=exam.questions.map(q=>q.options.indexOf(course.parts[0].find(l=>l.id===q.id)?.answer));
 assert.ok(answers.every(i=>i>=0));
 const result=await call('api/v2/assessment/submit',{token:exam.token,answers});
 assert.equal(result.score,100);
 console.log('ACADEMY_FULL_CURRICULUM_ACTIVE_MAPPING_OK lessons='+imp.visible+' units='+imported.counts.units);
}finally{await pool.end()}
