import http from 'node:http';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {renderAssessmentCenter,assessmentScript} from '../server/v2/assessment-ui.mjs';
import {examBank,visibleQuestions,assessAnswers} from '../server/v2/assessment.mjs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const bank=examBank([{id:'a',title:'Arithmetic',src:'print(2+2)',q:'What is 2+2?',opts:['3','4','5'],answer:'4',why:'Addition'}],[]);
const calls=[];
const server=http.createServer(async(req,res)=>{
 const path=req.url;calls.push(path);
 if(path==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'self'; script-src 'self'"});return res.end('<!doctype html><html lang="en"><body>'+renderAssessmentCenter({units:[{unit:0,title:'Arithmetic',attempts:0,available:true}],recent:[],totalAttempts:0,passedUnits:0},'en')+'<script src="/exam.js"></script></body></html>')}
 if(path==='/exam.js'){res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});return res.end(assessmentScript)}
 const chunks=[];for await(const v of req)chunks.push(v);
 let payload={};try{payload=JSON.parse(Buffer.concat(chunks))}catch{}
 let data;
 if(path==='/api/time')data={admin:true};
 else if(path==='/api/v2/assessment/start')data={unit:payload.unit,attempt:1,token:'a'.repeat(64),threshold:70,questions:visibleQuestions(bank)};
 else if(path==='/api/v2/assessment/submit'){assert.equal(payload.token,'a'.repeat(64));const r=assessAnswers(bank,payload.answers);data={...r,attempt:1,threshold:70,passed:r.score>=70}}
 else{res.writeHead(404);return res.end()}
 res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(data));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(!process.env.CHROMIUM_PATH)throw Error('Set CHROMIUM_PATH');
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:process.env.LAB_TEST_NO_SANDBOX==='1'?['--no-sandbox','--disable-dev-shm-usage']:[]});
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
 assert.equal(calls.includes('/api/time'),false);
 await page.locator('[data-assessment-start]').click();
 await page.locator('input[name=q0]').first().waitFor();
 assert.equal(await page.locator('[data-assessment-submit]').isDisabled(),true);
 await page.locator('input[name=q0][value="1"]').check();
 assert.equal(await page.locator('[data-assessment-submit]').isDisabled(),false);
 await page.locator('[data-assessment-pause]').click();
 assert.equal(await page.locator('[data-assessment-submit]').isDisabled(),true);
 await page.locator('[data-assessment-resume]').click();
 await page.waitForFunction(()=>!document.querySelector('[data-assessment-submit]').disabled);
 await page.locator('[data-assessment-submit]').click();
 await page.locator('[data-assessment-result]').waitFor({state:'visible'});
 assert.match(await page.locator('[data-assessment-result]').textContent(),/Passed · 100%/);
 assert.equal(calls.filter(x=>x==='/api/v2/assessment/submit').length,1);
 console.log('ASSESSMENT_BROWSER_START_PAUSE_RESUME_SUBMIT_OK');
}finally{if(browser)await browser.close();server.close()}
