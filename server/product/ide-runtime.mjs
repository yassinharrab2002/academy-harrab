import {packageChoices} from './ide-packages.mjs';
import {RUNTIME_PREFIX} from '../v2/lab-runtime.mjs';
export const IDE_FRAME='/academy-ide/frame';
export const IDE_FRAME_SCRIPT='/academy-ide/frame.js';
export const IDE_LIMITS=Object.freeze({files:16,fileBytes:16384,totalBytes:98304,runMs:8000,loadMs:50000,outputChars:16000});
const allowedPackages=packageChoices;
const filename=/^[A-Za-z_][A-Za-z0-9_.-]{0,46}\.(?:py|txt|md|json|csv)$/;
export function validWorkspace(input){
 if(!input||!Array.isArray(input.files)||input.files.length<1||input.files.length>IDE_LIMITS.files||!['run','test','trace','analysis','format'].includes(input.mode))return false;
 const names=new Set(),encoder=new TextEncoder();let total=0;
 for(const row of input.files){if(!row||Object.keys(row).length!==2||typeof row.name!=='string'||!filename.test(row.name)||row.name.includes('..')||names.has(row.name.toLowerCase())||typeof row.code!=='string')return false;names.add(row.name.toLowerCase());const bytes=encoder.encode(row.code).length;if(bytes>IDE_LIMITS.fileBytes)return false;total+=bytes}
 if(total>IDE_LIMITS.totalBytes)return false;
 if(input.packages!==undefined&&(!Array.isArray(input.packages)||input.packages.length>allowedPackages.length||new Set(input.packages).size!==input.packages.length||!input.packages.every(x=>typeof x==='string'&&allowedPackages.includes(x))))return false;
 if(input.mode!=='test')return typeof input.entry==='string'&&input.entry.endsWith('.py')&&input.files.some(f=>f.name===input.entry);
 return input.files.some(f=>/^test_[A-Za-z0-9_]+\.py$/.test(f.name));
}
export function ideCsp(path,origin){if(path!==IDE_FRAME)return null;const base=origin+RUNTIME_PREFIX;
 return "default-src 'none'; script-src "+origin+IDE_FRAME_SCRIPT+" "+base+" blob: 'unsafe-eval' 'wasm-unsafe-eval'; connect-src "+base+"; worker-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; sandbox allow-scripts"}
function workerMain(base,limits,validator){
 let started=false,output='',truncated=false;
 function append(s){if(truncated)return;const str=String(s)+'\n';if(output.length+str.length>limits.outputChars){output+=str.slice(0,limits.outputChars-output.length);truncated=true}else output+=str}
 self.onmessage=async event=>{
  const input=event.data;if(started||!validator(input))return;started=true;
  try{
   importScripts(base+'pyodide.js');
   const py=await loadPyodide({indexURL:base,lockFileURL:base+'pyodide-lock.json',stdLibURL:base+'python_stdlib.zip',stdout:append,stderr:append});
   py.setStdout({batched:append});py.setStderr({batched:append});if(input.packages?.length)await py.loadPackage(input.packages);py.FS.mkdir('/workspace');
   for(const f of input.files)py.FS.writeFile('/workspace/'+f.name,f.code,{encoding:'utf8'});
   self.postMessage({kind:'loaded'});
   let ok=true,extra={};
   try{
    const setup="import os, sys\nos.chdir('/workspace')\nsys.path.insert(0, '/workspace')\n";
    // No real OS shell. Both commands are fixed, entry is a validated flat filename.
    if(input.mode==='run'){const result=await py.runPythonAsync(setup+"import runpy\nrunpy.run_path("+JSON.stringify('/workspace/'+input.entry)+", run_name='__main__')");if(result?.destroy)result.destroy()}
    else if(input.mode==='test'){const result=await py.runPythonAsync(setup+"import unittest\n_suite=unittest.defaultTestLoader.discover('/workspace', pattern='test_*.py')\n_result=unittest.TextTestRunner(verbosity=2).run(_suite)\n_result.wasSuccessful() and _result.testsRun > 0");ok=result===true;if(result?.destroy)result.destroy()}
    else if(input.mode==='analysis'){
     await py.runPythonAsync(setup+"import ast\nfrom pathlib import Path\n_path=Path("+JSON.stringify('/workspace/'+input.entry)+")\n_src=_path.read_text(encoding='utf-8')\n_tree=ast.parse(_src, filename=str(_path))\nprint('Syntax check passed.')\nfor _node in ast.walk(_tree):\n    if isinstance(_node, ast.ExceptHandler) and _node.type is None:\n        print(f'Line {_node.lineno}: bare except; consider a specific exception.')\n    if isinstance(_node, ast.ImportFrom) and any(n.name == '*' for n in _node.names):\n        print(f'Line {_node.lineno}: wildcard import; consider explicit imports.')");
    }else if(input.mode==='format'){
     const formatted=await py.runPythonAsync(setup+"import ast, io, tokenize\nfrom pathlib import Path\n_path=Path("+JSON.stringify('/workspace/'+input.entry)+")\n_src=_path.read_text(encoding='utf-8')\nif any(tok.type==tokenize.COMMENT for tok in tokenize.generate_tokens(io.StringIO(_src).readline)):\n    raise ValueError('Formatting is unavailable for files containing comments; no source is changed.')\n_tree=ast.parse(_src)\n_formatted=ast.unparse(_tree)+'\\n'\nif ast.dump(_tree,include_attributes=False)!=ast.dump(ast.parse(_formatted),include_attributes=False):\n    raise ValueError('Formatter could not preserve syntax tree.')\n_formatted");
     if(typeof formatted!=='string'||new TextEncoder().encode(formatted).length>limits.fileBytes)throw Error('Formatted file exceeds limit');extra.formatted=formatted;append('Formatting preview ready. Source unchanged until applied.');
    }else if(input.mode==='trace'){
     try{await py.runPythonAsync(setup+"import runpy, json\n_trace=[]\ndef _capture(frame,event,arg):\n    if event=='line' and frame.f_code.co_filename.startswith('/workspace/') and len(_trace)<120:\n        _locals={}\n        for k,v in list(frame.f_locals.items())[:8]:\n            if type(v) in (str,int,float,bool,type(None)):\n                _locals[k[:40]]=str(v)[:120]\n        _trace.append({'file':frame.f_code.co_filename.rsplit('/',1)[-1], 'line':frame.f_lineno, 'locals':_locals})\n    return _capture\nsys.settrace(_capture)\ntry:\n    runpy.run_path("+JSON.stringify('/workspace/'+input.entry)+",run_name='__main__')\nfinally:\n    sys.settrace(None)");}finally{try{const trace=await py.runPythonAsync("json.dumps(_trace)");extra.trace=JSON.parse(trace).slice(0,120)}catch{}}
    }
   }catch(err){ok=false;append(String(err).slice(0,2000))}
   self.postMessage({kind:'result',ok,output,truncated,...extra});
  }catch{self.postMessage({kind:'unavailable'})}
 };
}
export function makeIdeWorkerSource(origin){
 const source=validWorkspace.toString().replaceAll('IDE_LIMITS','limits');
 return 'const limits='+JSON.stringify(IDE_LIMITS)+';const allowedPackages='+JSON.stringify(allowedPackages)+';const filename='+filename.toString()+';const validate='+source+';('+workerMain.toString()+')('+JSON.stringify(origin+RUNTIME_PREFIX)+',limits,validate);';
}
export function makeIdeFrameScript(origin){
 const source=makeIdeWorkerSource(origin),validator=validWorkspace.toString().replaceAll('IDE_LIMITS','limits');
 return '(()=>{const origin='+JSON.stringify(origin)+',source='+JSON.stringify(source)+',limits='+JSON.stringify(IDE_LIMITS)+',allowedPackages='+JSON.stringify(allowedPackages)+',filename='+filename.toString()+',valid='+validator+';'+String.raw`
 let current=null,worker=null,objectUrl='',timer=0,startedAt=0,loaded=false;
 const send=message=>parent.postMessage(message,origin);
 function clean(){clearTimeout(timer);if(worker)worker.terminate();worker=null;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl='';current=null;loaded=false}
 function finish(id,m){const elapsed=startedAt?Math.round(performance.now()-startedAt):0;clean();send({...m,id,elapsedMs:Math.min(elapsed,limits.runMs+3000)})}
 addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==origin||!e.data||typeof e.data.id!=='string'||!/^[a-f0-9-]{36}$/.test(e.data.id))return;
  const m=e.data;if(m.kind==='stop'&&m.id===current){clean();return}
  if(m.kind!=='run'||current||!valid(m))return;
  const id=m.id;current=id;startedAt=0;
  try{objectUrl=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));worker=new Worker(objectUrl);timer=setTimeout(()=>finish(id,{kind:'unavailable'}),limits.loadMs);
   worker.onmessage=x=>{if(current!==id||!x.data)return;const d=x.data;if(d.kind==='loaded'&&!loaded){loaded=true;startedAt=performance.now();clearTimeout(timer);timer=setTimeout(()=>finish(id,{kind:'timeout'}),limits.runMs);send({kind:'running',id});return}
   if(d.kind==='result'&&loaded&&typeof d.output==='string'){finish(id,{kind:'result',ok:d.ok===true,output:d.output.slice(0,limits.outputChars),truncated:d.truncated===true,...(typeof d.formatted==='string'&&new TextEncoder().encode(d.formatted).length<=limits.fileBytes?{formatted:d.formatted}:{}),...(Array.isArray(d.trace)?{trace:d.trace.slice(0,120).filter(x=>x&&typeof x.file==='string'&&Number.isInteger(x.line)).map(x=>({file:x.file.slice(0,64),line:x.line,locals:Object.fromEntries(Object.entries(x.locals||{}).slice(0,8).map(([k,v])=>[k.slice(0,40),String(v).slice(0,120)]))}))}:{})});return}if(d.kind==='unavailable')finish(id,{kind:'unavailable'});};
   worker.onerror=()=>finish(id,{kind:'unavailable'});worker.postMessage({files:m.files,mode:m.mode,entry:m.entry,packages:m.packages});
  }catch{finish(id,{kind:'unavailable'})}
 });
 addEventListener('pagehide',clean);send({kind:'ready'});
})();`;
}
export function serveIdeFrame(path,method,origin){if(!path.startsWith('/academy-ide/'))return null;if(!['GET','HEAD'].includes(method))return new Response('',{status:405});if(path===IDE_FRAME)return new Response(method==='HEAD'?null:'<!doctype html><html><head><meta charset="utf-8"><title>Isolated Academy Python IDE</title></head><body><script src="'+IDE_FRAME_SCRIPT+'" defer></script></body></html>',{headers:{'content-type':'text/html; charset=utf-8'}});if(path===IDE_FRAME_SCRIPT)return new Response(method==='HEAD'?null:makeIdeFrameScript(origin),{headers:{'content-type':'text/javascript; charset=utf-8'}});return new Response('',{status:404})}
