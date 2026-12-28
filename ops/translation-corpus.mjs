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
if(!['export','seal'].includes(mode)||!sourcePath||mode==='seal'&&(!inputPath||!outputPath))throw Error('Usage: export <academy.enc> | seal <academy.enc> <english.json> <translated-academy.enc>');
const raw=readFileSync(sourcePath),dec=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),raw.subarray(0,12));dec.setAuthTag(raw.subarray(12,28));
const payload=JSON.parse(gunzipSync(Buffer.concat([dec.update(raw.subarray(28)),dec.final()])));
const course=payload.course;
const fields=['title','info','depth','tip','task'];
const plain=(lesson,k)=>typeof lesson?.[k]==='string'?lesson[k]:'';
const fingerprint=l=>createHash('sha256').update(JSON.stringify(fields.map(k=>[k,plain(l,k)]))).digest('hex');
const source={schema:1,locale:'en',lessons:Object.fromEntries(course.parts.flat().map(l=>[l.id,{source:fingerprint(l),text:Object.fromEntries(fields.map(k=>[k,plain(l,k)]))}])),units:Object.fromEntries(course.units.map((u,i)=>[String(i),{source:typeof u?.[0]==='string'?u[0]:'',text:typeof u?.[0]==='string'?u[0]:''}]))};
if(mode==='export'){process.stdout.write(JSON.stringify(source,null,2)+'\n');}
else{
 if(resolve(sourcePath)===resolve(outputPath)||resolve(inputPath)===resolve(outputPath))throw Error('Refusing to overwrite the source or translation.');
 const translated=JSON.parse(readFileSync(inputPath,'utf8'));
 if(translated.schema!==1||translated.locale!=='en'||!translated.units||!translated.lessons)throw Error('Invalid translation manifest.');
 const assertKeys=(actual,expected)=>{if(JSON.stringify(Object.keys(actual).sort())!==JSON.stringify(Object.keys(expected).sort()))throw Error('Incomplete or unexpected translation IDs.')};
 assertKeys(translated.lessons,source.lessons);assertKeys(translated.units,source.units);
 const english={lessons:{},units:{}};
 const check=(val,original,limit)=>typeof val==='string'&&val.length<=limit&&Boolean(val.trim())===Boolean(original.trim())&&(!val||!/\p{Script=Arabic}/u.test(val));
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
 course.translations={...(course.translations||{}),en:english};
 const nonce=randomBytes(12),enc=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),nonce),cipher=Buffer.concat([enc.update(gzipSync(Buffer.from(JSON.stringify(payload)))),enc.final()]);
 writeFileSync(outputPath,Buffer.concat([nonce,enc.getAuthTag(),cipher]),{mode:0o600,flag:'wx'});
 console.log('ACADEMY_TRANSLATION_SEALED lessons='+Object.keys(english.lessons).length+' units='+Object.keys(english.units).length);
}
