import {packageAssets,servePackageAsset} from '../product/ide-packages.mjs';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {Readable} from 'node:stream';
export const PYODIDE_VERSION='314.0.8';
export const RUNTIME_PREFIX='/academy-runtime/'+PYODIDE_VERSION+'/';
export const FRAME_PATH='/academy-runtime/frame';
export const FRAME_SCRIPT='/academy-runtime/frame.js';
const files=Object.freeze({'pyodide.js':'text/javascript','pyodide.mjs':'text/javascript','pyodide.asm.mjs':'text/javascript','pyodide.asm.wasm':'application/wasm','python_stdlib.zip':'application/zip','pyodide-lock.json':'application/json'});
export const runtimeFile=path=>path.startsWith(RUNTIME_PREFIX)&&(Object.hasOwn(files,path.slice(RUNTIME_PREFIX.length))||Object.hasOwn(packageAssets,path.slice(RUNTIME_PREFIX.length)))?path.slice(RUNTIME_PREFIX.length):null;
export function runtimeCsp(path,origin){
 if(path!==FRAME_PATH)return null;
 const base=origin+RUNTIME_PREFIX;
 // Program-controlled JS execution is limited to the opaque-origin sandbox.
 return "default-src 'none'; script-src "+origin+FRAME_SCRIPT+" "+base+" blob: 'unsafe-eval' 'wasm-unsafe-eval'; connect-src "+base+"; worker-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; sandbox allow-scripts";
}
const workerCode=`importScripts("__BASE__pyodide.js");
let runtime,started=false,output='',truncated=false;
const append=s=>{if(truncated)return;const extra=String(s)+'\\n';if(output.length+extra.length>16000){output+=(extra.slice(0,16000-output.length));truncated=true}else output+=extra};
const send=message=>self.postMessage(message);
self.onmessage=async e=>{
 if(started||typeof e.data?.code!=='string'||e.data.code.length>12000)return;started=true;
 try{
  runtime=await loadPyodide({indexURL:"__BASE__",lockFileURL:"__BASE__pyodide-lock.json",stdLibURL:"__BASE__python_stdlib.zip",stdout:append,stderr:append});
  runtime.setStdout({batched:append});runtime.setStderr({batched:append});
  send({kind:'loaded'});
  let result;try{result=await runtime.runPythonAsync(e.data.code);if(result&&typeof result.destroy==='function')result.destroy();send({kind:'result',ok:true,output,truncated})}
  catch(err){send({kind:'result',ok:false,output:output+String(err).slice(0,2000),truncated})}
 }catch{send({kind:'unavailable'})}
};`;
export function makeFrameScript(origin){
 const base=origin+RUNTIME_PREFIX;
 const source=workerCode.replaceAll('__BASE__',base);
 return `(()=>{
 const parentOrigin=${JSON.stringify(origin)},workerSource=${JSON.stringify(source)};
 let worker=null,timer=0,objectUrl='',current=null,loaded=false;
 const post=message=>parent.postMessage(message,parentOrigin);
 function cleanup(){clearTimeout(timer);if(worker)worker.terminate();worker=null;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl='';current=null;loaded=false}
 function finish(id,message){cleanup();post({...message,id})}
 addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==parentOrigin)return;
  const data=event.data;
  if(!data||typeof data.id!=='string'||!/^[-a-f0-9]{36}$/.test(data.id))return;
  if(data.kind==='stop'){if(data.id===current)cleanup();return}
  if(data.kind!=='run'||typeof data.code!=='string'||data.code.length>12000||current)return;
  const id=data.id;current=id;
  try{
   objectUrl=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));
   worker=new Worker(objectUrl);
   timer=setTimeout(()=>finish(id,{kind:'unavailable'}),50000);
   worker.onmessage=e=>{
    if(current!==id||!e.data||typeof e.data.kind!=='string')return;
    if(e.data.kind==='loaded'){if(loaded)return;loaded=true;clearTimeout(timer);timer=setTimeout(()=>finish(id,{kind:'timeout'}),6000);post({kind:'running',id});return}
    if(e.data.kind==='result'&&typeof e.data.output==='string'){finish(id,{kind:'result',ok:e.data.ok===true,output:e.data.output.slice(0,18000),truncated:e.data.truncated===true});return}
    if(e.data.kind==='unavailable')finish(id,{kind:'unavailable'});
   };
   worker.onerror=()=>finish(id,{kind:'unavailable'});
   worker.postMessage({code:data.code});
  }catch{finish(id,{kind:'unavailable'})}
 });
 addEventListener('pagehide',cleanup);
 post({kind:'ready'});
})();`;
}
export async function serveRuntime(path,method,origin){
 if(!path.startsWith('/academy-runtime/'))return null;
 if(!['GET','HEAD'].includes(method))return new Response('',{status:405});
 if(path===FRAME_PATH)return new Response('<!doctype html><html><head><meta charset="utf-8"><title>Local Python sandbox</title></head><body><script src="'+FRAME_SCRIPT+'" defer></script></body></html>',{headers:{'content-type':'text/html; charset=utf-8'}});
 if(path===FRAME_SCRIPT)return new Response(makeFrameScript(origin),{headers:{'content-type':'text/javascript; charset=utf-8'}});
 const name=runtimeFile(path);
 if(!name)return new Response('',{status:404});
 const packageResponse=await servePackageAsset(name,method);if(packageResponse)return packageResponse;
 const location=new URL('../../node_modules/pyodide/'+name,import.meta.url);
 try{
  const info=await stat(location);if(!info.isFile()||info.size<1||info.size>20*1024*1024)return new Response('',{status:503});
  return new Response(method==='HEAD'?null:Readable.toWeb(createReadStream(location)),{headers:{'content-type':files[name],'content-length':String(info.size),'access-control-allow-origin':'*','cross-origin-resource-policy':'cross-origin','cache-control':'public, max-age=31536000, immutable','x-content-type-options':'nosniff'}});
 }catch{return new Response('',{status:503})}
}
