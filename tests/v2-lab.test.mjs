import test from 'node:test';
import assert from 'node:assert/strict';
import {PYODIDE_VERSION,RUNTIME_PREFIX,FRAME_PATH,FRAME_SCRIPT,runtimeFile,runtimeCsp,serveRuntime,makeFrameScript} from '../server/v2/lab-runtime.mjs';
import {renderPythonLab,pythonLabScript,pythonLabCSS} from '../server/v2/lab-ui.mjs';
const origin='https://academy.example';
test('version-pinned assets are allowlisted, stream locally with correct MIME and cache',async()=>{
 assert.equal(PYODIDE_VERSION,'314.0.8');
 assert.equal(runtimeFile(RUNTIME_PREFIX+'pyodide.asm.wasm'),'pyodide.asm.wasm');
 assert.equal(runtimeFile(RUNTIME_PREFIX+'../package.json'),null);
 assert.equal(runtimeFile(RUNTIME_PREFIX+'console.html'),null);
 const wasm=await serveRuntime(RUNTIME_PREFIX+'pyodide.asm.wasm','HEAD',origin);
 assert.equal(wasm.status,200);assert.equal(wasm.headers.get('content-type'),'application/wasm');
 assert.equal(wasm.headers.get('access-control-allow-origin'),'*');assert.match(wasm.headers.get('cache-control'),/immutable/);assert.equal(wasm.body,null);
 assert.equal((await serveRuntime(RUNTIME_PREFIX+'pyodide.mjs','POST',origin)).status,405);
 assert.equal((await serveRuntime(RUNTIME_PREFIX+'unknown','GET',origin)).status,404);
 const js=await serveRuntime(RUNTIME_PREFIX+'pyodide.mjs','GET',origin);assert.equal(js.status,200);assert.ok((await js.text()).includes('loadPyodide'));
});
test('opaque sandbox CSP only permits local versioned runtime and blob worker',async()=>{
 const csp=runtimeCsp(FRAME_PATH,origin);
 assert.match(csp,/sandbox allow-scripts$/);assert.doesNotMatch(csp,/allow-same-origin|connect-src 'self'|cdn|https?:\s/);
 assert.ok(csp.includes('connect-src '+origin+RUNTIME_PREFIX+';'));
 assert.ok(csp.includes('frame-ancestors \'self\''));
 const frame=await serveRuntime(FRAME_PATH,'GET',origin);assert.match(await frame.text(),/\/academy-runtime\/frame\.js/);
 const js=makeFrameScript(origin);assert.match(js,/event.source!==parent/);assert.match(js,/event.origin!==parentOrigin/);assert.match(js,/6000/);assert.match(js,/50000/);assert.match(js,/terminate\(\)/);new Function(js);
 assert.equal(runtimeCsp('/lab',origin),null);
});
test('lab UI starts only on explicit click, uses opaque frame and validates source/origin and run id',()=>{
 const html=renderPythonLab('en');assert.match(html,/Real Python/);assert.match(html,/data-python-frame-container hidden/);assert.doesNotMatch(html,/<iframe/);
 assert.match(pythonLabScript,/run\.addEventListener\('click'/);assert.match(pythonLabScript,/setAttribute\('sandbox','allow-scripts'\)/);
 assert.doesNotMatch(pythonLabScript,/allow-same-origin|fetch\(|innerHTML|eval\(/);
 assert.match(pythonLabScript,/e.origin!=='null'/);assert.match(pythonLabScript,/e.source!==frame.contentWindow/);assert.match(pythonLabScript,/m.id!==current.id/);
 assert.match(pythonLabCSS,/@media/);new Function(pythonLabScript);
});
test('actual pinned Python runtime computes code locally without a server',async()=>{
 const {loadPyodide}=await import('pyodide');
 const py=await loadPyodide();
 assert.equal(py.runPython('sum(i*i for i in range(1,6))'),55);
 assert.equal(py.runPython('import math; math.factorial(5)'),120);
});
