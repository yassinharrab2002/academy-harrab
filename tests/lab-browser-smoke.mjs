import http from 'node:http';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import assert from 'node:assert/strict';
import {serveRuntime,runtimeCsp,runtimeFile} from '../server/v2/lab-runtime.mjs';
import {renderPythonLab,pythonLabScript} from '../server/v2/lab-ui.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium:pw}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const requests=[];let origin;
const server=http.createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,origin).pathname;requests.push(path);
  if(path==='/'){res.writeHead(200,{'content-type':'text/html','content-security-policy':"default-src 'self'; script-src 'self'; frame-src "+origin+"/academy-runtime/frame; frame-ancestors 'none'"});return res.end('<!doctype html><html lang="en"><body>'+renderPythonLab('en')+'<script src="/lab.js"></script></body></html>')}
  if(path==='/lab.js'){res.writeHead(200,{'content-type':'text/javascript'});return res.end(pythonLabScript)}
  const response=await serveRuntime(path,req.method,origin);
  if(response){const h=Object.fromEntries(response.headers);const csp=runtimeCsp(path,origin);if(csp)h['content-security-policy']=csp;res.writeHead(response.status,h);if(response.body)await pipeline(Readable.fromWeb(response.body),res);else res.end();return}
  res.writeHead(404);res.end();
 }catch(e){console.log(e.message);res.destroy()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 const executablePath=process.env.CHROMIUM_PATH;if(!executablePath)throw Error('Set CHROMIUM_PATH to an installed Chromium executable');
 browser=await pw.launch({executablePath,args:process.env.LAB_TEST_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[],headless:true});
 const page=await browser.newPage();page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('BROWSER',m.text().slice(0,450))});page.on('pageerror',e=>console.log('PAGE_ERROR',e.message));page.on('requestfailed',r=>console.log('REQ_FAIL',r.url(),r.failure()?.errorText));
 await page.goto(origin);assert.equal(requests.some(x=>x.startsWith('/academy-runtime/')),false);
 await page.locator('[data-python-run]').click();
 await page.waitForFunction(()=>document.querySelector('[data-python-run]').disabled===false,{},{timeout:65000});
 const first=await page.locator('[data-python-output]').textContent(),state=await page.locator('[data-python-status]').textContent();console.log('LAB_BROWSER_PYTHON_OUTPUT_OK',state);
 assert.match(first,/5 25/);assert.match(state,/Finished locally/);
 await page.locator('[data-python-code]').fill('from js import fetch\nawait fetch("'+origin+'/private")\nprint("unexpected")');
 await page.locator('[data-python-run]').click();await page.waitForFunction(()=>document.querySelector('[data-python-run]').disabled===false,{},{timeout:65000});
 console.log('LAB_BROWSER_API_FETCH_DENIED');
 assert.equal(requests.includes('/private'),false);assert.match(await page.locator('[data-python-status]').textContent(),/error/);
 await page.locator('[data-python-code]').fill('while True: pass');await page.locator('[data-python-run]').click();await page.waitForFunction(()=>document.querySelector('[data-python-run]').disabled===false,{},{timeout:65000});
 assert.match(await page.locator('[data-python-status]').textContent(),/Execution limit reached/);console.log('LAB_BROWSER_SMOKE_OK',requests.filter(x=>runtimeFile(x)).length);
}finally{if(browser)await browser.close();server.close()}
