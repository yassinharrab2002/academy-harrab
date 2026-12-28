import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {brandMotionPolicy,confirmedBrandProgress,brandMotionHead,brandMotionScript,brandMotionCSS} from '../server/brand-motion.mjs';
import {decorateAcademyDocument} from '../server/academy-design.mjs';
import {renderStudioDocument} from '../server/studio-shell.mjs';

test('exact original mobile HC silhouette, glyphs, colors and accessible finite/looping motion',()=>{
 assert.equal(brandMotionPolicy.cloud,'M27 83h74a16 16 0 0 0-4-31 14 14 0 0 0-22-14 21 21 0 0 0-39 3 14 14 0 0 0-9 26z');
 assert.equal(brandMotionPolicy.h,'M47 50v27m0-13.5h17M64 50v27');
 assert.equal(brandMotionPolicy.c,'M84 55a12 13 0 1 0 0 17');
 assert.equal(brandMotionPolicy.check,'M47 64 L59 76 L83 51');
 assert.equal(brandMotionPolicy.length,255.973);
 assert.match(brandMotionCSS,/1650ms linear infinite/);assert.match(brandMotionCSS,/390ms/);
 assert.match(brandMotionCSS,/prefers-reduced-motion:reduce/);
 assert.match(brandMotionScript,/#16A34A.*#4ADE80.*#A7F3D0/);
 assert.match(brandMotionScript,/#0877E8.*#00A8FF.*#73E4FF/);
 assert.doesNotMatch(brandMotionCSS,/@import|https?:\/\//);
 assert.match(brandMotionScript,/aria-hidden/);assert.match(brandMotionScript,/aria-live','polite/);
 assert.doesNotThrow(()=>new Function(brandMotionScript));
});
test('real confirmed bytes never imply success or 100 percent before verification',()=>{
 assert.deepEqual(confirmedBrandProgress(37,100),{verifying:false,percent:37,fraction:.37});
 assert.deepEqual(confirmedBrandProgress(999,1000),{verifying:false,percent:99,fraction:.999});
 assert.deepEqual(confirmedBrandProgress(1000,1000),{verifying:true,percent:null,fraction:0});
 for(const v of [[1,null],[1,0],[-1,4],[5,4],[1.2,5],[1,Infinity]])assert.equal(confirmedBrandProgress(...v),null);
});
test('public, auth, student and owner shells use only local motion assets in either language',()=>{
 for(const locale of ['ar','en']){
  const raw='<!doctype html><html lang="'+locale+'"><head><title>Test</title></head><body><main>Fixture</main></body></html>';
  for(const route of ['/','/login'])assert.ok(decorateAcademyDocument(raw,route,{locale}).includes(brandMotionHead));
  for(const [path,ownerAccess] of [['/dashboard',false],['/admin/product/overview',true]]){
   const html=renderStudioDocument(raw,path,{signedIn:true,locale,ownerAccess});
   assert.ok(html.includes(brandMotionHead));
   if(!ownerAccess)assert.doesNotMatch(html,/href="\/admin\//);
  }
  assert.equal(renderStudioDocument(raw,'/admin/product/overview',{signedIn:true,locale}),null);
  assert.doesNotMatch(decorateAcademyDocument(raw,'/certificates/print',{locale}),/academy-brand-motion/);
 }
});
function fixture(response,locale='en'){
 const events={},history=[],created=[],revoked=[],requests=[];
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this._text='';this.target='';if(tag==='a')this.download=''}
  set textContent(v){this._text=v;this.children=[];history.push(v)}
  get textContent(){return this._text}
  setAttribute(k,v){this.attrs[k]=v}hasAttribute(k){return k in this.attrs}
  append(...xs){for(const x of xs){x.parent=this;this.children.push(x)}}
  prepend(x){x.parent=this;this.children.unshift(x)}
  after(x){x.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this)+1,0,x)}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
  querySelector(){return this.children.find(x=>x.className==='hc-motion-mark')||null}
  closest(){return this}
  click(){created.push(this.href)}
 }
 const document={documentElement:{lang:locale},visibilityState:'visible',body:new Element('body'),createElement:t=>new Element(t)};
 const location=new URL('https://academy.harrab-cloud.space/certificates');
 const window={addEventListener:(n,f)=>events[n]=f};
 class MockURL extends URL{
  static createObjectURL(){return 'blob:academy-certificate'}
  static revokeObjectURL(x){revoked.push(x)}
 }
 const fetch=async(path,options)=>{requests.push([path,options]);return response};
 const ctx={window,document,location,URL:MockURL,Blob,AbortController,fetch,setTimeout,clearTimeout,queueMicrotask,Uint8Array};
 runInNewContext(brandMotionScript,ctx);
 const anchor=new Element('a');anchor.href=location.origin+'/certificates/pdf';document.body.append(anchor);
 function click(overrides={}){const e={button:0,target:anchor,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...overrides};events.click(e);return e}
 return {events,window,document,anchor,click,history,created,revoked,requests};
}
const settle=async()=>{for(let i=0;i<6;i++)await new Promise(resolve=>setImmediate(resolve))};
test('bounded certificate download reports actual bytes, validates PDF and hands off to browser without claiming disk save',async()=>{
 const bytes=new TextEncoder().encode('%PDF-1.7 local test');
 const body=new ReadableStream({start(c){c.enqueue(bytes.slice(0,5));c.enqueue(bytes.slice(5));c.close()}});
 const f=fixture(new Response(body,{headers:{'Content-Type':'application/pdf','Content-Length':String(bytes.length)}}),'en');
 const e=f.click();assert.equal(e.defaultPrevented,true);await settle();
 assert.equal(f.requests.length,1);assert.equal(f.requests[0][0],'/certificates/pdf');
 assert.equal(f.requests[0][1].credentials,'same-origin');assert.equal(f.requests[0][1].redirect,'error');
 assert.ok(f.history.some(x=>x.startsWith('Receiving PDF… ')));assert.ok(f.history.includes('Checking PDF…'));
 assert.ok(f.history.some(x=>x.startsWith('PDF ready.')));assert.doesNotMatch(f.history.join(' '),/100%|download complete/i);
 assert.deepEqual(f.created,['blob:academy-certificate']);
 f.events.pagehide();assert.deepEqual(f.revoked,['blob:academy-certificate']);
});
test('invalid or unauthorized responses cannot produce success or a browser blob; native fallback remains available',async()=>{
 for(const r of [new Response('Unauthorized',{status:401}),new Response('NOT-PDF',{headers:{'Content-Type':'application/pdf'}}),new Response('%PDF-1.7',{headers:{'Content-Type':'application/pdf','Content-Length':'99999999'}})]){
  const f=fixture(r,'ar');f.click();await settle();assert.equal(f.created.length,0);assert.ok(f.history.includes('لم يتأكد تجهيز PDF. جرّب التنزيل الأصلي.'));assert.ok(f.history.includes('التنزيل الأصلي'));f.events.pagehide();
 }
 const f=fixture(new Response('x'));f.click({ctrlKey:true});assert.equal(f.requests.length,0);
});
test('decorative marks do not alter caller messages or claim an operation result',()=>{
 const f=fixture(new Response('x'));
 const status=f.document.createElement('p');status.textContent='Confirmed by caller';
 f.window.academyBrandMotion.mark(status,'loading',{received:3,total:10});
 assert.equal(status.textContent,'Confirmed by caller');assert.equal(status.children[0].dataset.state,'progress');
 f.window.academyBrandMotion.mark(status,'success');assert.equal(status.children[0].dataset.state,'success');
 f.window.academyBrandMotion.mark(status,null);assert.equal(status.children.length,0);
 // An unsupported target must not break a save or change the actual operation.
 assert.doesNotThrow(()=>f.window.academyBrandMotion.mark({querySelector(){throw Error()}},'loading'));
});
test('service exposes only the two new local assets; the certificate endpoint and owner checks remain authoritative',()=>{
 const s=readFileSync(new URL('../server/service.mjs',import.meta.url),'utf8');
 assert.match(s,/path==='academy-brand-motion\.css'\)return send\(brandMotionCSS,'text\/css'\)/);
 assert.match(s,/path==='academy-brand-motion\.js'\)return send\(brandMotionScript,'text\/javascript'\)/);
 assert.match(s,/path==='certificates\/pdf'&&!post/);
 const ops=readFileSync(new URL('../server/studio-operations.mjs',import.meta.url),'utf8');
 assert.match(ops,/if\(result!==true&&result\?\.success!==true\)throw Error\('not confirmed'\);await refresh\(\);report\(/);
});
