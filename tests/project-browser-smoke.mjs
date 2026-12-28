import http from 'node:http';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {serveRuntime,runtimeCsp} from '../server/v2/lab-runtime.mjs';
import {renderPythonLab,pythonLabScript} from '../server/v2/lab-ui.mjs';
import {renderProjectSession,projectSessionScript} from '../server/v2/project-ui.mjs';
import {draftSnapshot} from '../server/v2/project-workspace.mjs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
let origin,raw='[]',codeUploads=0;const calls=[];
const server=http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,origin),path=url.pathname;calls.push(path);
 if(path==='/lab'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'self'; script-src 'self'; frame-src "+origin+"/academy-runtime/frame"});return res.end('<!doctype html><html lang="en"><body>'+renderProjectSession('en','0')+renderPythonLab('en')+'<script src="/lab.js" defer></script><script src="/project.js" defer></script></body></html>')}
 if(path==='/lab.js'||path==='/project.js'){res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});return res.end(path==='/lab.js'?pythonLabScript:projectSessionScript)}
 const response=await serveRuntime(path,req.method,origin);
 if(response){const h=Object.fromEntries(response.headers);const c=runtimeCsp(path,origin);if(c)h['content-security-policy']=c;res.writeHead(response.status,h);if(response.body)await pipeline(Readable.fromWeb(response.body),res);else res.end();return}
 let body={};if(req.method==='POST'){const chunks=[];for await(const b of req)chunks.push(b);body=JSON.parse(Buffer.concat(chunks))}
 let value;
 if(path==='/api/time')value={admin:true};
 else if(path==='/api/v2/project')value={id:'0',unit:0,title:'Arithmetic',description:'Print a result',starter:'print(1)',selfReviewed:false};
 else if(path==='/api/v2/drafts'){
  if(req.method==='POST'){codeUploads++;assert.equal(body.expectedRevision,draftSnapshot(raw).revision);raw=JSON.stringify([{code:body.code,at:Math.floor(Date.now()/1000)},...draftSnapshot(raw).versions].slice(0,3))}
  value=draftSnapshot(raw);
 }else{res.writeHead(404);return res.end()}
 res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(value));
 }catch(e){res.writeHead(500);res.end(JSON.stringify({error:'test'}))}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 if(!process.env.CHROMIUM_PATH)throw Error('Set CHROMIUM_PATH');
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:process.env.LAB_TEST_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[]});
 const page=await browser.newPage();page.on('dialog',d=>d.accept());
 await page.goto(origin+'/lab?project=0');assert.equal(calls.includes('/api/time'),false);assert.equal(await page.locator('[data-python-code]').isDisabled(),true);
 await page.locator('[data-work-start]').click();await page.locator('[data-draft-controls]').waitFor({state:'visible'});
 assert.equal(await page.locator('[data-python-code]').inputValue(),'print(1)');
 await page.locator('[data-python-code]').fill('print(42)');
 await page.locator('[data-python-run]').click();await page.waitForFunction(()=>!document.querySelector('[data-python-run]').disabled,{},{timeout:65000});
 assert.match(await page.locator('[data-python-output]').textContent(),/42/);assert.equal(codeUploads,0);
 await page.locator('[data-draft-save]').click();await page.waitForFunction(()=>document.querySelector('[data-work-status]').textContent.includes('Version saved'));assert.equal(codeUploads,1);
 await page.locator('[data-python-code]').fill('print(99)');await page.locator('[data-draft-save]').click();await page.waitForFunction(()=>document.querySelector('[data-draft-versions]').options.length===2);
 await page.locator('[data-draft-versions]').selectOption('1');await page.locator('[data-draft-restore]').click();assert.equal(await page.locator('[data-python-code]').inputValue(),'print(42)');assert.equal(codeUploads,2);
 await page.locator('[data-work-pause]').click();assert.equal(await page.locator('[data-draft-save]').isDisabled(),true);assert.equal(await page.locator('[data-python-code]').inputValue(),'print(42)');
 console.log('PROJECT_BROWSER_LOCAL_RUN_EXPLICIT_SAVE_RESTORE_PAUSE_OK');
}finally{if(browser)await browser.close();server.close()}
