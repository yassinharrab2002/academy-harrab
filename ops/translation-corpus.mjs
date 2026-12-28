#!/usr/bin/env node
// Run as a separate local node process with COURSE_KEY in its environment.
// Export contains only learner-facing prose and unit names, not credentials,
// answer keys, solution code, hidden tests, or student information.
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
const key=process.env.COURSE_KEY;
if(!/^[a-f0-9]{64}$/i.test(key||''))throw Error('COURSE_KEY must be available locally; do not paste or print it.');
const [mode,sourcePath,inputPath,outputPath]=process.argv.slice(2);
if(!['export','seal','export-assessments','seal-assessments','verify','verify-prose'].includes(mode)||!sourcePath||mode.startsWith('seal')&&(!inputPath||!outputPath))throw Error('Usage: export <academy.enc> | seal <academy.enc> <english.json> <translated-academy.enc> | export-assessments <academy.enc> | seal-assessments <academy.enc> <english-questions.json> <translated-academy.enc>');
const raw=readFileSync(sourcePath),dec=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),raw.subarray(0,12));dec.setAuthTag(raw.subarray(12,28));
const payload=JSON.parse(gunzipSync(Buffer.concat([dec.update(raw.subarray(28)),dec.final()])));
const course=payload.course;
function englishDisplayText(value,original){if(typeof value!=='string'||typeof original!=='string')return false;const runs=value.match(/\p{Script=Arabic}+/gu)||[];if(!runs.length)return true;const ar=runs.reduce((n,v)=>n+v.length,0),latin=(value.match(/\p{Script=Latin}/gu)||[]).length;return runs.every(v=>original.includes(v))&&(ar<=12&&latin>=ar||ar<=64&&latin>=3*ar)}
function validEnglishOption(value,original){return englishDisplayText(value,original)||typeof value==='string'&&value===original&&/^(?:['"]|\[|\{|\()/.test(value)&&/['"\]\}\)]$/.test(value)}
const fields=['title','info','depth','tip','task'];
const plain=(lesson,k)=>typeof lesson?.[k]==='string'?lesson[k]:'';
const fingerprint=l=>createHash('sha256').update(JSON.stringify(fields.map(k=>[k,plain(l,k)]))).digest('hex');
const source={schema:1,locale:'en',lessons:Object.fromEntries(course.parts.flat().map(l=>[l.id,{source:fingerprint(l),text:Object.fromEntries(fields.map(k=>[k,plain(l,k)]))}])),units:Object.fromEntries(course.units.map((u,i)=>[String(i),{source:typeof u?.[0]==='string'?u[0]:'',text:typeof u?.[0]==='string'?u[0]:''}]))};
// The option list is the exact sorted presentation order used by examBank.
// No answer selection, explanation, hidden tests or solutions are exported.
const questions=Object.fromEntries(course.parts.flat().filter(q=>typeof q.q==='string'&&q.q.trim()&&Array.isArray(q.opts)&&q.opts.length===3&&q.opts.every(x=>typeof x==='string')&&new Set(q.opts).size===3&&q.opts.includes(q.answer)&&typeof q.title==='string').map(q=>{
 const visible={id:q.id,title:q.title,question:q.q,code:q.src??'',options:[...q.opts].sort()};
 const source=createHash('sha256').update(JSON.stringify([visible.id,visible.title,visible.question,visible.code,visible.options])).digest('hex');
 return [q.id,{source,title:visible.title,question:visible.question,code:visible.code,options:visible.options}];
}));
function writeSealed(file){const nonce=randomBytes(12),enc=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),nonce),cipher=Buffer.concat([enc.update(gzipSync(Buffer.from(JSON.stringify(payload)))),enc.final()]);writeFileSync(file,Buffer.concat([nonce,enc.getAuthTag(),cipher]),{mode:0o600,flag:'wx'})}
if(mode==='verify'||mode==='verify-prose'){
 const en=course.translations?.en;
 const sameKeys=(a,b)=>a&&JSON.stringify(Object.keys(a).sort())===JSON.stringify(Object.keys(b).sort());
 const valid=(v,original,limit)=>typeof v==='string'&&v.length<=limit&&Boolean(v.trim())===Boolean(original.trim())&&englishDisplayText(v,original);
 if(!en||!sameKeys(en.lessons,source.lessons)||!sameKeys(en.units,source.units))throw Error('English lesson or unit translation incomplete.');
 for(const [id,original] of Object.entries(source.lessons)){const r=en.lessons[id];if(!r||r.source!==original.source||!sameKeys(r.text,original.text)||!fields.every(k=>valid(r.text[k],original.text[k],k==='title'?160:12000)))throw Error('Invalid translated lesson: '+id)}
 for(const [id,original] of Object.entries(source.units)){const r=en.units[id];if(!r||r.source!==original.source||!valid(r.text,original.text,160))throw Error('Invalid translated unit: '+id)}
 let n=0;
 if(mode==='verify'){
  if(!sameKeys(en.questions,questions))throw Error('English assessment translation incomplete.');
  for(const [id,original] of Object.entries(questions)){const r=en.questions[id];if(!r||r.source!==original.source||!valid(r.title,original.title,160)||!valid(r.question,original.question,8000)||!Array.isArray(r.options)||r.options.length!==3||new Set(r.options).size!==3||!r.options.every((v,i)=>typeof v==='string'&&v.trim()&&v.length<=2000&&validEnglishOption(v,original.options[i])))throw Error('Invalid translated question: '+id);n++}
 }
 console.log('ACADEMY_ENGLISH_VERIFIED lessons='+Object.keys(source.lessons).length+' units='+Object.keys(source.units).length+' questions='+n);
}
else if(mode==='export-assessments'){process.stdout.write(JSON.stringify({schema:1,locale:'en',questions},null,2)+'\n');}
else if(mode==='seal-assessments'){
 if(resolve(sourcePath)===resolve(outputPath)||resolve(inputPath)===resolve(outputPath))throw Error('Refusing to overwrite source.');
 const input=JSON.parse(readFileSync(inputPath,'utf8')),result={};
 if(input.schema!==1||input.locale!=='en'||!input.questions||JSON.stringify(Object.keys(input.questions).sort())!==JSON.stringify(Object.keys(questions).sort()))throw Error('Incomplete question manifest.');
 const valid=(v,n,original)=>typeof v==='string'&&v.trim()&&v.length<=n&&englishDisplayText(v,original);
 for(const [id,q] of Object.entries(questions)){const r=input.questions[id];if(r?.source!==q.source||r.code!==q.code||!valid(r.title,160,q.title)||!valid(r.question,8000,q.question)||!Array.isArray(r.options)||r.options.length!==3||new Set(r.options).size!==3||!r.options.every((x,i)=>typeof x==='string'&&x.trim()&&x.length<=2000&&validEnglishOption(x,q.options[i])))throw Error('Invalid question translation '+id);result[id]={source:r.source,title:r.title,question:r.question,options:r.options}}
 course.translations={...(course.translations||{}),en:{...(course.translations?.en||{}),questions:result}};writeSealed(outputPath);console.log('ACADEMY_ASSESSMENT_TRANSLATION_SEALED questions='+Object.keys(result).length);
}
else if(mode==='export'){process.stdout.write(JSON.stringify(source,null,2)+'\n');}
else{
 if(resolve(sourcePath)===resolve(outputPath)||resolve(inputPath)===resolve(outputPath))throw Error('Refusing to overwrite the source or translation.');
 const translated=JSON.parse(readFileSync(inputPath,'utf8'));
 if(translated.schema!==1||translated.locale!=='en'||!translated.units||!translated.lessons)throw Error('Invalid translation manifest.');
 const assertKeys=(actual,expected)=>{if(JSON.stringify(Object.keys(actual).sort())!==JSON.stringify(Object.keys(expected).sort()))throw Error('Incomplete or unexpected translation IDs.')};
 assertKeys(translated.lessons,source.lessons);assertKeys(translated.units,source.units);
 const english={lessons:{},units:{}};
 const check=(val,original,limit)=>typeof val==='string'&&val.length<=limit&&Boolean(val.trim())===Boolean(original.trim())&&englishDisplayText(val,original);
 for(const [id,original] of Object.entries(source.lessons)){
  const row=translated.lessons[id];if(row?.source!==original.source||!row.text)throw Error('Source mismatch: '+id);
  assertKeys(row.text,original.text);
  for(const k of fields)if(!check(row.text[k],original.text[k],k==='title'?160:12000))throw Error('Incomplete English field: '+id+' '+k);
  english.lessons[id]={source:row.source,text:Object.fromEntries(fields.map(k=>[k,row.text[k]]))};
 }
 for(const [id,original] of Object.entries(source.units)){
  const row=translated.units[id];if(row?.source!==original.source||!check(row.text,original.text,160))throw Error('Unit mismatch: '+id);
  english.units[id]={source:row.source,text:row.text};
 }
 course.translations={...(course.translations||{}),en:{...(course.translations?.en||{}),...english}};
 const nonce=randomBytes(12),enc=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),nonce),cipher=Buffer.concat([enc.update(gzipSync(Buffer.from(JSON.stringify(payload)))),enc.final()]);
 writeFileSync(outputPath,Buffer.concat([nonce,enc.getAuthTag(),cipher]),{mode:0o600,flag:'wx'});
 console.log('ACADEMY_TRANSLATION_SEALED lessons='+Object.keys(english.lessons).length+' units='+Object.keys(english.units).length);
}
