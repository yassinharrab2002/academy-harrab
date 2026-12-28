import test from 'node:test';import assert from 'node:assert/strict';
import {validWorkspace,IDE_LIMITS,IDE_FRAME,ideCsp,makeIdeWorkerSource,makeIdeFrameScript,serveIdeFrame} from '../server/product/ide-runtime.mjs';
import {editorAsset,serveEditorAsset} from '../server/product/ide-assets.mjs';
import {renderLocalIDE,ideScript,ideCSS} from '../server/product/ide-ui.mjs';
const origin='https://academy.example';
const testWorkspace={files:[{name:'main.py',code:'from utils import greet\nprint(greet())'},{name:'utils.py',code:'def greet(): return "Hello"'}],mode:'run',entry:'main.py'};
test('virtual workspace bounds, no traversal, no absolute paths or arbitrary command',()=>{
 assert.equal(validWorkspace(testWorkspace),true);assert.equal(validWorkspace({...testWorkspace,mode:'shell'}),false);
 for(const name of ['../evil.py','/etc/passwd','%2e%2e.py','main..py','foo/bar.py','.env','main.exe'])assert.equal(validWorkspace({files:[{name,code:'x'}],mode:'run',entry:name}),false);
 assert.equal(validWorkspace({...testWorkspace,files:[...testWorkspace.files,{name:'MAIN.py',code:''}]}),false);
 assert.equal(validWorkspace({files:[{name:'main.py',code:'é'.repeat(10000)}],mode:'run',entry:'main.py'}),false);
 assert.equal(validWorkspace({...testWorkspace,entry:'missing.py'}),false);
 assert.equal(validWorkspace({...testWorkspace,mode:'test'}),false);
 assert.equal(validWorkspace({...testWorkspace,mode:'test',files:[...testWorkspace.files,{name:'test_main.py',code:'import unittest'}]}),true);
 assert.equal(validWorkspace({files:Array.from({length:17},(_,i)=>({name:'f'+i+'.py',code:''})),mode:'run',entry:'f0.py'}),false);
});
test('opaque frame CSP only allows local interpreter assets and bounded worker',()=>{
 const c=ideCsp(IDE_FRAME,origin);assert.match(c,/sandbox allow-scripts/);assert.doesNotMatch(c,/allow-same-origin/);assert.match(c,/connect-src https:\/\/academy\.example\/academy-runtime\//);assert.match(c,/form-action 'none'/);assert.match(c,/frame-src 'none'/);
 const worker=makeIdeWorkerSource(origin),frame=makeIdeFrameScript(origin);new Function(worker);new Function(frame);
 assert.match(worker,/\/workspace/);assert.match(worker,/unittest\.defaultTestLoader\.discover/);assert.match(frame,/event|e\.source!==parent/);assert.match(frame,/worker\.terminate\(\)/);assert.equal(IDE_LIMITS.runMs,8000);
 const response=serveIdeFrame(IDE_FRAME,'GET',origin);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/text\/html/);
 assert.equal(serveIdeFrame('/academy-ide/unknown','GET',origin).status,404);assert.equal(serveIdeFrame(IDE_FRAME,'POST',origin).status,405);
});
test('local Monaco distribution has a strict inventory; no traversal or raw source maps',async()=>{
 const base='/academy-editor/0.58.0/vs/';assert.equal(editorAsset(base+'loader.js'),'loader.js');assert.equal(editorAsset(base+'../package.json'),null);assert.equal(editorAsset(base+'%2e%2e/service.mjs'),null);
 const result=await serveEditorAsset(base+'loader.js','GET');assert.equal(result.status,200);assert.match(result.headers.get('content-type'),/javascript/);assert.match(result.headers.get('cache-control'),/immutable/);assert.ok((await result.text()).length>100);
 assert.equal((await serveEditorAsset(base+'loader.js','POST')).status,405);
});
test('editor is real local Monaco with explicit fallback, restricted terminal and local export',()=>{
 const h=renderLocalIDE('en',false);assert.match(h,/data-cloud-ide/);assert.match(h,/data-ide-tabs/);assert.match(h,/Cloud saving is not permitted/);assert.match(h,/Saved project sessions/);
 assert.match(ideScript,/academy-editor\//);assert.match(ideScript,/editor\.create/);assert.match(ideScript,/e\.origin!=='null'/);assert.match(ideScript,/sandbox','allow-scripts'/);assert.match(ideScript,/python -m unittest discover/);assert.match(ideScript,/application\/zip/);assert.doesNotMatch(ideScript,/innerHTML|eval\(|https?:\/\//);new Function(ideScript);assert.match(ideCSS,/@media/);
});

test('offline tutor chooses bounded local hints without any source upload or generated answer',async()=>{
 const {tutorRules,selectTutorRule}=await import('../server/product/ide-tutor.mjs');
 assert.equal(selectTutorRule('Traceback: NameError: bad',false,false,tutorRules),'NameError');
 assert.equal(selectTutorRule('TabError: inconsistent',false,false,tutorRules),'IndentationError');
 assert.equal(selectTutorRule('',false,true,tutorRules),'Timeout');assert.equal(selectTutorRule('',true,false,tutorRules),'Success');
 for(const hints of Object.values(tutorRules)){assert.equal(hints.length,2);assert.ok(hints.every(h=>h.length===2))}
});

test('approved packages are pinned first-party wheels; arbitrary packages and paths fail closed',async()=>{
 const {packageChoices,packageAssets,servePackageAsset}=await import('../server/product/ide-packages.mjs');
 const {validWorkspace}=await import('../server/product/ide-runtime.mjs');
 assert.deepEqual(packageChoices,['packaging','python-dateutil','attrs','pytz']);
 const w={files:[{name:'main.py',code:'pass'}],mode:'run',entry:'main.py'};
 assert.equal(validWorkspace({...w,packages:['attrs']}),true);assert.equal(validWorkspace({...w,packages:['https://example.invalid/evil.whl']}),false);assert.equal(validWorkspace({...w,packages:['attrs','attrs']}),false);
 for(const n of Object.keys(packageAssets)){const r=await servePackageAsset(n,'GET');assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength>0)}
 assert.equal(await servePackageAsset('../six-1.17.0-py2.py3-none-any.whl','GET'),null);
});
