import {MEDIA_LIMIT,requireMediaOwner} from './product/media-library.mjs';
import {createAcademyApiAdmission,academyAdmissionReply} from './product/request-admission.mjs';
import {editorAsset,serveEditorAsset} from './product/ide-assets.mjs';
import {IDE_FRAME,ideCsp,serveIdeFrame} from './product/ide-runtime.mjs';
import {fontFile,serveFont} from './product/fonts.mjs';
import http from 'node:http'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {serveRuntime,runtimeFile,runtimeCsp,FRAME_PATH} from './v2/lab-runtime.mjs'
import {auth,identity,setupOwner,revokeOtherSessions,changePassword,recovery,totpSettings} from './auth.mjs'
import {openDatabase,adapter} from './database.mjs'
import {serve,runDueContentSchedule} from './service.mjs'
import {queueAcademyBillingEmails} from './v2/billing-email.mjs';
import {queueAcademyBillingNotices} from './v2/billing-reminders.mjs';
import {reconcileAcademyPayments} from './v2/payment-reconcile.mjs'
import {languageResponse,localeOf} from './i18n.mjs'
import {decorateAcademyDocument} from './academy-design.mjs'
const env=process.env
const origin=new URL(env.PUBLIC_URL).origin
if(!origin.startsWith('https://')||![origin,origin+'/'].includes(env.PUBLIC_URL))throw Error('Set PUBLIC_URL=https://your-domain without a path')
const port=Number(env.PORT||3000)
if(!env.ADMIN_EMAIL||!env.ADMIN_PASSWORD||!env.DATABASE_URL)throw Error('Missing required deployment settings')
async function boot(){
 let pool
 for(let n=0;n<6;n++){
 try{pool=await openDatabase(env.DATABASE_URL,env.DB_BOOTSTRAP_URL);break}
 catch(e){
 if(!['ECONNREFUSED','ENOTFOUND','EAI_AGAIN','57P03','ETIMEDOUT','08006'].includes(e.code)||n===5)throw e
 await new Promise(r=>setTimeout(r,2500))
 }
 }
 await setupOwner(pool,env.ADMIN_EMAIL,env.ADMIN_PASSWORD)
 delete env.DB_BOOTSTRAP_URL;delete env.ADMIN_PASSWORD;delete env.COURSE_KEY;delete env.DATABASE_URL
 const db=adapter(pool)
 const apiAdmission=createAcademyApiAdmission({mode:env.ACADEMY_API_ADMISSION_MODE||'observe'});
 const admissionReport=setInterval(()=>{const s=apiAdmission.snapshotAndReset();if(s.read.admitted||s.write.admitted||s.read.denied||s.write.denied)console.info('Academy API admission',s)},300000);admissionReport.unref();
 let mediaRequests=0,paymentProofRequests=0;
 async function route(input){
 if(!['GET','POST','HEAD'].includes(input.method))return new Response('',{status:405})
 if(!input.url.startsWith('/')||input.url.startsWith('//'))return new Response('',{status:400})
 const url=new URL(input.url,origin)
 if(url.origin!==origin)return new Response('',{status:400})
 const font=await serveFont(url.pathname,input.method);if(font)return font
 const editor=await serveEditorAsset(url.pathname,input.method);if(editor)return editor
 const ideFrame=serveIdeFrame(url.pathname,input.method,origin);if(ideFrame)return ideFrame
 const runtime=await serveRuntime(url.pathname,input.method,origin)
 if(runtime)return runtime
 if(url.pathname==='/healthz'){
 await pool.query('SELECT 1 FROM academy.schema_history LIMIT 1')
 return Response.json({ok:true})
 }
 let body,uploadIdentity=null
 if(input.method==='POST'){
 if(input.headers.origin!==origin)return new Response('Forbidden',{status:403})
 const mediaUpload=url.pathname==='/api/admin/product/media-upload',paymentProof=url.pathname==='/api/v2/payments/proof';
 if(paymentProof){
  if(input.headers['content-type']!=='application/json')return new Response('Unsupported media type',{status:415});
  uploadIdentity=await identity(pool,new Request(url,{headers:{cookie:input.headers.cookie||''}}));if(!uploadIdentity)return new Response('Unauthorized',{status:401});
  if(Number(input.headers['content-length']||0)>1500000)return new Response('Too large',{status:413});
 }
 if(mediaUpload){
   if(input.headers['content-type']!=='application/octet-stream')return new Response('Unsupported media type',{status:415});
   const request=new Request(url,{headers:{cookie:input.headers.cookie||''}});
   uploadIdentity=await identity(pool,request);if(!uploadIdentity)return new Response('Unauthorized',{status:401});
   try{await requireMediaOwner(db,uploadIdentity.userId)}catch{return new Response('Forbidden',{status:403})}
   if(Number(input.headers['content-length']||0)>MEDIA_LIMIT)return new Response('Too large',{status:413});
 }
 const chunks=[];let size=0
 for await(const chunk of input){
 size+=chunk.length
 if(size>(mediaUpload?MEDIA_LIMIT:paymentProof?1500000:210000))return new Response('Too large',{status:413})
 chunks.push(chunk)
 }
 body=Buffer.concat(chunks)
 }
 const headers=new Headers()
 for(const name of ['origin','cookie','content-type'])if(input.headers[name])headers.set(name,input.headers[name])
 const req=new Request(url,{headers,method:input.method,body})
 const kind=url.pathname.slice(1)
 if(kind==='language')return languageResponse(req)
 if(kind==='security/totp')return totpSettings(pool,req)
 if(kind==='password/recover')return recovery(pool,req)
 if(kind==='admin/password-reset')return recovery(pool,req,true)
 if(kind==='password/change')return changePassword(pool,req)
 if(kind==='sessions/revoke-others')return revokeOtherSessions(pool,req)
 if(['login','logout','register'].includes(kind))return auth(pool,req,kind)
 const currentIdentity=uploadIdentity||await identity(pool,req);
 const admission=apiAdmission.admit({actorId:currentIdentity?.userId,method:req.method,pathname:url.pathname});
 if(!admission.allowed)return academyAdmissionReply(localeOf(req),admission.retryAfterSeconds);
 return serve(req,db,currentIdentity)
 }
 const server=http.createServer(async (input,res)=>{
 const mediaPost=input.method==='POST'&&input.url?.split('?')[0]==='/api/admin/product/media-upload';const proofPost=input.method==='POST'&&input.url?.split('?')[0]==='/api/v2/payments/proof';let mediaSlot=false,proofSlot=false;
 try{
 if(mediaPost){if(mediaRequests>=2){res.writeHead(429,{'cache-control':'no-store'});res.end('Try later');return}mediaRequests++;mediaSlot=true}
 if(proofPost){if(paymentProofRequests>=2){res.writeHead(429,{'cache-control':'no-store'});res.end('Try later');return}paymentProofRequests++;proofSlot=true}
 const r=await route(input)
 const headers=Object.fromEntries(r.headers)
 const responsePath=new URL(input.url,origin).pathname
 const staticRuntime=(runtimeFile(responsePath)!==null||fontFile(responsePath)!==null||editorAsset(responsePath)!==null)&&r.status===200
 if(!staticRuntime)headers['cache-control']='private, no-store'
 headers['x-content-type-options']='nosniff'
 headers['referrer-policy']='same-origin'
 headers['x-frame-options']='DENY'
 headers['content-security-policy']=input.url.split('?')[0]==='/worker.js'?
 "default-src 'none'; script-src https://cdn.jsdelivr.net 'unsafe-eval' 'wasm-unsafe-eval'; connect-src https://cdn.jsdelivr.net":
 "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; worker-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'"
 const sandboxCsp=runtimeCsp(responsePath,origin)||ideCsp(responsePath,origin)
 if(sandboxCsp){headers['content-security-policy']=sandboxCsp;headers['referrer-policy']='no-referrer';delete headers['x-frame-options']}
 if(responsePath==='/lab')headers['content-security-policy']+='; frame-src '+origin+FRAME_PATH
 if(responsePath==='/ide'||responsePath==='/learn'||responsePath==='/challenges')headers['content-security-policy']=headers['content-security-policy'].replace("font-src 'self'","font-src 'self' data:")+'; frame-src '+origin+IDE_FRAME
 if(r.status!==200||!['/','/robots.txt','/sitemap.xml','/hero.svg','/academy-icon.svg','/courses','/about','/practice'].includes(input.url.split('?')[0]))headers['x-robots-tag']='noindex'
 if(staticRuntime){res.writeHead(r.status,headers);if(input.method==='HEAD'||!r.body){res.end();return}await pipeline(Readable.fromWeb(r.body),res);return}
 let bytes=Buffer.from(await r.arrayBuffer())
 if(responsePath!==FRAME_PATH&&responsePath!==IDE_FRAME&&(headers['content-type']||'').startsWith('text/html')){
  const path=input.url.split('?')[0]
  const locale=localeOf(new Request(new URL(input.url,origin),{headers:{cookie:input.headers.cookie||''}}))
  bytes=Buffer.from(decorateAcademyDocument(bytes.toString('utf8'),path,{locale,status:r.status}))
 }
 res.writeHead(r.status,headers);res.end(input.method==='HEAD'?undefined:bytes)
 }catch(e){console.error('Request failed:',e.code||e.name);if(res.headersSent){res.destroy();return}res.writeHead(503,{'cache-control':'no-store'});res.end('Service unavailable')}finally{if(mediaSlot)mediaRequests--;if(proofSlot)paymentProofRequests--}
 })
 server.requestTimeout=30000
 server.listen(port,env.BIND_ADDRESS||'0.0.0.0',()=>console.log('academy ready on port',port))
 let scheduleBusy=false;const scheduler=setInterval(async()=>{if(scheduleBusy)return;scheduleBusy=true;try{const result=await runDueContentSchedule(db,Math.floor(Date.now()/1000));if(result)console.log('Academy scheduled content:',result.state)}catch(e){console.error('Content schedule check:',e.code||e.name)}finally{scheduleBusy=false}},60000);scheduler.unref();
 let paymentBusy=false;const paymentScheduler=setInterval(async()=>{if(paymentBusy)return;paymentBusy=true;try{await reconcileAcademyPayments(db)}catch(e){console.error('Academy payment reconciliation:',e.code||e.name)}finally{paymentBusy=false}},60000);paymentScheduler.unref();
 let billingNoticeBusy=false;const billingNoticeScheduler=setInterval(async()=>{if(billingNoticeBusy)return;billingNoticeBusy=true;try{await queueAcademyBillingNotices(db);await queueAcademyBillingEmails(db)}catch(e){console.error('Academy billing notice:',e.code||e.name)}finally{billingNoticeBusy=false}},300000);billingNoticeScheduler.unref();
 function stop(){clearInterval(billingNoticeScheduler);clearInterval(admissionReport);clearInterval(scheduler);clearInterval(paymentScheduler);server.close(async()=>{await pool.end();process.exit(0)});setTimeout(()=>process.exit(1),15000).unref()}
 process.once('SIGTERM',stop);process.once('SIGINT',stop)
}
boot().catch(e=>{
 console.error('Startup failed:',e.code||e.name,e.code==='42501'?'Check database creation rights or create the database in DockPanel first.':e.code?'Check credentials, server, or migration logs.':e.message.replace(/postgres(?:ql)?:\/\/\S+/gi,'[database]'))
 process.exit(1)
})
