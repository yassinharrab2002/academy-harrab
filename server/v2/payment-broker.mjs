import {createHash,createHmac,randomUUID,timingSafeEqual,X509Certificate} from 'node:crypto';
import https from 'node:https';
import {isIP} from 'node:net';
import {checkServerIdentity} from 'node:tls';
import {DraftPolicyError} from './draft-policy.mjs';
import {normalizePaddleCatalog,paddleCatalogDigest} from './paddle-catalog.mjs';
import {academyQuoteDigest,matchAcademyReceipt} from './payments.mjs';
const fail=(code,status=502)=>{throw new DraftPolicyError(code,status)};
const PATH='/api/internal/academy-commerce';
const HEADERS={timestamp:'X-Harrab-Commerce-Timestamp',nonce:'X-Harrab-Commerce-Nonce',signature:'X-Harrab-Commerce-Signature'};
const actions=new Set(['options','start','status','confirm','cancel','proof','invoice','refund-status','ack']);
const limit=2*1024*1024;
const HEX=/^[a-f0-9]{64}$/;
const NONCE=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const id=v=>typeof v==='string'&&NONCE.test(v);
const states=new Set(['quoted','creating','approval_pending','transfer_pending','proof_pending','paid','fulfilled','refund_pending','refunded','cancelled','review']);
const str=(v,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const allowed=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k));
export function checkedPaddlePortalUrl(value){
 return typeof value==='string'&&/^https:\/\/customer-portal\.paddle\.com\/cpl_[a-z0-9]{26}$/.test(value)?value:null;
}
export function checkedPaddleCreditNoteUrl(value){
 if(typeof value!=='string'||value.length>8192)return null;
 try{const u=new URL(value);return u.origin==='https://paddle-production-invoice-service-pdfs.s3.amazonaws.com'&&!u.username&&!u.password&&!u.hash&&/^\/credit_notes\/[0-9]+\/crdnt_[a-z0-9]{26}\/[^/]+\.pdf$/.test(u.pathname)&&!/%(?:2f|5c|00)/i.test(u.pathname)?u.href:null;}catch{return null;}
}
export function checkedPaddleInvoiceUrl(value){
 if(typeof value!=='string'||value.length>8192)return null;
 try{
  const u=new URL(value);
  return u.origin==='https://paddle-production-invoice-service-pdfs.s3.amazonaws.com'&&!u.username&&!u.password&&!u.hash&&/^\/invoices\/[0-9]+\/[a-zA-Z0-9_-]+\/[^/]+\.pdf$/.test(u.pathname)&&!/%(?:2f|5c|00)/i.test(u.pathname)?u.href:null;
 }catch{return null;}
}
export function academyCommerceSignature(key,timestamp,nonce,raw){
 return createHmac('sha256',key).update('academy-commerce-v1\n'+timestamp+'\n'+nonce+'\n'+createHash('sha256').update(raw).digest('hex')).digest('hex');
}
function privateIPv4(value){
 if(typeof value!=='string'||isIP(value)!==4)return false;
 const [a,b]=value.split('.').map(Number);
 return a===10||a===172&&b>=16&&b<=31||a===192&&b===168;
}
function privateHost(host){return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+internal$/.test(host);}
function decodeBrokerCA(value){
 if(typeof value!=='string'||value.length<100||value.length>16000||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
 try{
  const bytes=Buffer.from(value,'base64');
  if(bytes.toString('base64')!==value)return null;
  const pem=bytes.toString('ascii');
  if(!/^-----BEGIN CERTIFICATE-----\r?\n[A-Za-z0-9+/=\r\n]+-----END CERTIFICATE-----\r?\n?$/.test(pem))return null;
  const cert=new X509Certificate(pem);
  if(!cert.ca||!cert.checkIssued(cert)||!cert.verify(cert.publicKey))return null;
  return pem;
 }catch{return null;}
}

/** Direct private IPv4, with per-connection root trust and exact TLS hostname.
 * No broad NODE_EXTRA_CA_CERTS, DNS override, proxy, redirect, or disabled validation.
 */
export function createPrivateBrokerTransport(target,connectIP,caPem){
 if(!privateIPv4(connectIP)||!privateHost(target.hostname)||target.protocol!=='https:'||target.pathname!==PATH||
   target.username||target.password||target.search||target.hash||!decodeBrokerCA(Buffer.from(caPem||'','ascii').toString('base64')))fail('PAYMENT_BROKER_UNAVAILABLE',503);
 const destination=target.href;
 return (url,init)=>new Promise((resolve,reject)=>{
  if(url!==destination||init?.method!=='POST'||typeof init.body!=='string'||Buffer.byteLength(init.body)>limit||init.redirect!=='error'||init.credentials!=='omit'){reject(new Error('BROKER_TRANSPORT_REQUEST_INVALID'));return;}
  const headers={...init.headers,Host:target.host,'Content-Length':String(Buffer.byteLength(init.body,'utf8'))};
  const req=https.request({
   protocol:'https:',hostname:connectIP,port:Number(target.port||443),path:PATH,method:'POST',headers,
   servername:target.hostname,ca:caPem,rejectUnauthorized:true,minVersion:'TLSv1.2',
   checkServerIdentity:(_host,cert)=>checkServerIdentity(target.hostname,cert),
   agent:false,signal:init.signal,timeout:15000
  },res=>{
   let total=0;const chunks=[];
   res.on('data',chunk=>{
    total+=chunk.length;
    if(total>limit){res.destroy(new Error('BROKER_RESPONSE_TOO_LARGE'));return;}
    chunks.push(chunk);
   });
   res.once('error',reject);
   res.once('end',()=>{
    try{
     // Redirects are never followed. The caller validates the signed response.
     if(!res.statusCode||res.statusCode<200||res.statusCode>=600||[204,205,304].includes(res.statusCode)){reject(new Error('BROKER_RESPONSE_INVALID'));return;}
     const responseHeaders=new Headers();
     for(const [k,v] of Object.entries(res.headers)){
      if(Array.isArray(v))for(const item of v)responseHeaders.append(k,item);
      else if(v!==undefined)responseHeaders.set(k,v);
     }
     resolve(new Response(Buffer.concat(chunks),{status:res.statusCode,headers:responseHeaders}));
    }catch(e){reject(e);}
   });
  });
  req.once('timeout',()=>req.destroy(new Error('BROKER_TIMEOUT')));
  req.once('error',reject);
  req.end(init.body);
 });
}

/** Fixed per-process private broker destination; no target is accepted from any user request. */
export function brokerConfig(env=process.env){
 try{
  const origin=new URL(env.ACADEMY_COMMERCE_BROKER_ORIGIN||''),key=env.ACADEMY_COMMERCE_BROKER_KEY;
  if(origin.protocol!=='https:'||!privateHost(origin.hostname)||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||typeof key!=='string'||key.length<32||key.length>256||/[\u0000-\u0020\u007f]/.test(key))return null;
  const config={endpoint:new URL(PATH,origin).href,key};
  const connectIP=env.ACADEMY_COMMERCE_BROKER_CONNECT_IP,encodedCA=env.ACADEMY_COMMERCE_BROKER_CA_B64;
  if(connectIP!==undefined||encodedCA!==undefined){const caPem=decodeBrokerCA(encodedCA);if(!privateIPv4(connectIP)||!caPem)return null;return {...config,connectIP,caPem};}
  return config;
 }catch{return null;}
}
async function boundedResponse(r){
 if(r.redirected||!r.body||!(r.headers.get('content-type')||'').toLowerCase().startsWith('application/json'))fail('BROKER_RESPONSE_INVALID');
 if(Number(r.headers.get('content-length')||0)>limit)fail('BROKER_RESPONSE_TOO_LARGE');
 const reader=r.body.getReader(),parts=[];let n=0;
 try{for(;;){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>limit)fail('BROKER_RESPONSE_TOO_LARGE');parts.push(Buffer.from(x.value));}}
 finally{await reader.cancel().catch(()=>{});}
 return Buffer.concat(parts).toString('utf8');
}
export function checkedPayPalApprovalUrl(value,environment){
 try{const u=new URL(value);
  const host=environment==='live'?'www.paypal.com':environment==='sandbox'?'www.sandbox.paypal.com':'';
  if(u.protocol!=='https:'||u.hostname!==host||u.port||u.username||u.password||u.pathname!=='/checkoutnow'||!u.searchParams.get('token')||u.searchParams.getAll('token').length!==1||u.hash)fail('BROKER_APPROVAL_URL_INVALID');
  return u.href;
 }catch(e){if(e instanceof DraftPolicyError)throw e;fail('BROKER_APPROVAL_URL_INVALID');}
}
export function checkedPaddleCustomerUrl(value,environment){
 try{
  const u=new URL(value),path=environment==='live'?'/paddle/live':environment==='sandbox'?'/paddle/customer-sandbox':'';
  return u.protocol==='https:'&&u.hostname==='checkout.harrab-cloud.space'&&!u.port&&!u.username&&!u.password&&u.pathname===path&&!u.search&&/^#[a-f0-9]{64}$/.test(u.hash);
 }catch{return false}
}
export function normalizeAcademyProof(p){
 if(!exact(p,['fileName','mime','base64','senderName','senderBank','transferDate'])||!str(p.fileName,128)||!p.fileName||/[\\/]/.test(p.fileName)||!['image/jpeg','image/png','application/pdf'].includes(p.mime)||typeof p.base64!=='string'||p.base64.length>1400000||!/^[A-Za-z0-9+/]+={0,2}$/.test(p.base64)||!str(p.senderName,120)||!p.senderName.trim()||!str(p.senderBank,120)||!p.senderBank.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(p.transferDate)||!Number.isFinite(Date.parse(p.transferDate))||new Date(p.transferDate).toISOString().slice(0,10)!==p.transferDate)fail('PAYMENT_PROOF_INVALID',400);
 const bytes=Buffer.from(p.base64,'base64');
 if(bytes.length<5||bytes.length>1024*1024||bytes.toString('base64')!==p.base64)fail('PAYMENT_PROOF_INVALID',400);
 const magic=p.mime==='image/jpeg'?bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff:p.mime==='image/png'?bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):bytes.subarray(0,5).toString()==='%PDF-';
 if(!magic)fail('PAYMENT_PROOF_INVALID',400);
 return p;
}
// A quote can exist before any central order is created. Null never conveys payment evidence.
export function brokerUnlinkedOrder(data,action,knownOrderId){
 return data?.orderId===null&&knownOrderId===undefined&&
  (action==='cancel'&&data.state==='cancelled'||['options','status','invoice','refund-status'].includes(action)&&data.state==='quoted')&&
  ['approvalUrl','bankDetails','transferReference','receipt','invoice','refund'].every(k=>data[k]===undefined||data[k]===null);
}
export function createAcademyBrokerClient(config=brokerConfig(),{fetcher,clock=()=>Math.floor(Date.now()/1000),nonceFactory=randomUUID}={}){
 if(!config)fail('PAYMENT_BROKER_UNAVAILABLE',503);
 const target=new URL(config.endpoint);
 if(target.protocol!=='https:'||!privateHost(target.hostname)||target.pathname!==PATH||target.username||target.password||target.search||target.hash||typeof config.key!=='string'||config.key.length<32)fail('PAYMENT_BROKER_UNAVAILABLE',503);
 if((config.connectIP===undefined)!==(config.caPem===undefined))fail('PAYMENT_BROKER_UNAVAILABLE',503);
 const transport=fetcher??(config.connectIP?createPrivateBrokerTransport(target,config.connectIP,config.caPem):globalThis.fetch);
 return async envelope=>{
  const isReadiness=envelope?.action==='paddle_readiness';
  const isCatalog=envelope?.action==='paddle_catalog',isPaddle=['paddle_prepare','paddle_status','paddle_cancel','paddle_ack','paddle_start','paddle_invoice','paddle_portal','paddle_refund_status','paddle_credit_note'].includes(envelope?.action);
  if(isReadiness){if(!config.connectIP||!config.caPem||!exact(envelope,['action','digest'])||!HEX.test(envelope.digest))fail('BROKER_REQUEST_INVALID',400);}
  else if(isCatalog){
   const catalog=normalizePaddleCatalog(envelope.catalog);
   if(!exact(envelope,['action','catalog','digest'])||!catalog||paddleCatalogDigest(catalog)!==envelope.digest||!config.connectIP||!config.caPem)fail('BROKER_REQUEST_INVALID',400);
   envelope={action:'paddle_catalog',catalog,digest:envelope.digest};
  }else if(isPaddle){
   const hasOrder=Object.hasOwn(envelope,'orderId');
   if(!config.connectIP||!config.caPem||!exact(envelope,envelope.action==='paddle_credit_note'?['action','quote','orderId','refundId']:envelope.action==='paddle_start'?['action','quote','orderId','locale']:hasOrder?['action','quote','orderId']:['action','quote'])||!envelope.quote||envelope.quote.method!=='paddle'||!HEX.test(envelope.quote.quoteDigest)||hasOrder&&!id(envelope.orderId)||envelope.action==='paddle_prepare'&&hasOrder||(envelope.action==='paddle_ack'||envelope.action==='paddle_start'||envelope.action==='paddle_invoice'||envelope.action==='paddle_portal'||envelope.action==='paddle_refund_status'||envelope.action==='paddle_credit_note')&&!hasOrder||envelope.action==='paddle_credit_note'&&!id(envelope.refundId)||envelope.action==='paddle_start'&&!['ar','en'].includes(envelope.locale))fail('BROKER_REQUEST_INVALID',400);
   const {quoteDigest,...q}=envelope.quote;
   if(academyQuoteDigest(q)!==quoteDigest)fail('BROKER_REQUEST_INVALID',400);
  }else if(!allowed(envelope,['action','quote','orderId','bankAccountId','proof'])||!actions.has(envelope.action)||!envelope.quote||typeof envelope.quote!=='object'||!HEX.test(envelope.quote.quoteDigest)||envelope.quote.product!=='academy-membership-v1'||envelope.orderId!==undefined&&!id(envelope.orderId)||envelope.bankAccountId!==undefined&&!id(envelope.bankAccountId)||envelope.proof!==undefined&&envelope.action!=='proof')fail('BROKER_REQUEST_INVALID',400);
  if(envelope.action==='proof')normalizeAcademyProof(envelope.proof);
  const raw=JSON.stringify(envelope),timestamp=String(clock()),nonce=nonceFactory();
  if(Buffer.byteLength(raw,'utf8')>limit||!NONCE.test(nonce)||!/^\d{10}$/.test(timestamp))fail('BROKER_REQUEST_INVALID',400);
  const headers={'Content-Type':'application/json','Accept':'application/json',[HEADERS.timestamp]:timestamp,[HEADERS.nonce]:nonce,[HEADERS.signature]:academyCommerceSignature(config.key,timestamp,nonce,raw)};
  let response;
  try{response=await transport(target.href,{method:'POST',headers,body:raw,redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});}
  catch{fail('PAYMENT_BROKER_UNCONFIRMED',503);}
  const result=await boundedResponse(response),ts=response.headers.get(HEADERS.timestamp),replyNonce=response.headers.get(HEADERS.nonce),signature=response.headers.get(HEADERS.signature);
  if(replyNonce!==nonce||!/^\d{10}$/.test(ts||'')||Math.abs(clock()-Number(ts))>60||!HEX.test(signature||''))fail('BROKER_RESPONSE_AUTH_INVALID');
  const expected=academyCommerceSignature(config.key,ts,nonce,result);
  if(!timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(signature,'hex')))fail('BROKER_RESPONSE_AUTH_INVALID');
  let parsed;try{parsed=JSON.parse(result);}catch{fail('BROKER_RESPONSE_INVALID');}
  if(parsed?.success===false&&exact(parsed,['success','error'])&&exact(parsed.error,['code'])&&/^[A-Z0-9_]{1,80}$/.test(parsed.error.code))fail(parsed.error.code,response.status>=400&&response.status<500?409:503);
  if(isReadiness){const d=parsed?.data;if(!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!exact(d,['digest','checkout','fulfillment'])||d.digest!==envelope.digest||typeof d.checkout!=='boolean'||typeof d.fulfillment!=='boolean')fail('BROKER_RESPONSE_INVALID');return d;}
  if(isCatalog){
   if(!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!exact(parsed.data,['digest','planCount'])||parsed.data.digest!==envelope.digest||parsed.data.planCount!==envelope.catalog.plans.length)fail('BROKER_RESPONSE_INVALID');
   return parsed.data;
  }
  if(isPaddle){
   const d=parsed?.data;
   if(envelope.action==='paddle_credit_note'){
    if(envelope.quote.environment!=='live'||!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!exact(d,['orderId','quoteDigest','refundId','creditNoteUrl'])||d.orderId!==envelope.orderId||d.quoteDigest!==envelope.quote.quoteDigest||d.refundId!==envelope.refundId||!checkedPaddleCreditNoteUrl(d.creditNoteUrl))fail('BROKER_RESPONSE_INVALID');
    return d;
   }
   if(envelope.action==='paddle_refund_status'){
    const r=d?.refund;
    if(envelope.quote.environment!=='live'||!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!exact(d,['orderId','quoteDigest','paidMinor','refund','creditNotes'])||!Array.isArray(d.creditNotes)||d.creditNotes.length>50||d.creditNotes.some(n=>!exact(n,['id','amountMinor','currency'])||!id(n.id)||typeof n.amountMinor!=='string'||! /^[1-9][0-9]{0,9}$/.test(n.amountMinor)||n.currency!==envelope.quote.currency)||d.orderId!==envelope.orderId||d.quoteDigest!==envelope.quote.quoteDigest||typeof d.paidMinor!=='string'||! /^[1-9][0-9]{0,9}$/.test(d.paidMinor)||!exact(r,Object.hasOwn(r??{},'reference')?['completedMinor','full','reference']:['completedMinor','full'])||typeof r.completedMinor!=='string'||! /^(0|[1-9][0-9]{0,9})$/.test(r.completedMinor)||Number(r.completedMinor)>Number(d.paidMinor)||typeof r.full!=='boolean'||r.full!==(r.completedMinor===d.paidMinor)||Number(r.completedMinor)>0&&(typeof r.reference!=='string'||!/^paddle-[a-f0-9]{64}$/.test(r.reference)))fail('BROKER_RESPONSE_INVALID');
    return d;
   }
   if(envelope.action==='paddle_portal'){
    if(envelope.quote.environment!=='live'||!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!exact(d,['orderId','quoteDigest','portalUrl'])||d.orderId!==envelope.orderId||d.quoteDigest!==envelope.quote.quoteDigest||!checkedPaddlePortalUrl(d.portalUrl))fail('BROKER_RESPONSE_INVALID');
    return d;
   }
   if(envelope.action==='paddle_invoice'){
    if(envelope.quote.environment!=='live'||!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!exact(d,['orderId','quoteDigest','invoiceUrl'])||d.orderId!==envelope.orderId||d.quoteDigest!==envelope.quote.quoteDigest||!checkedPaddleInvoiceUrl(d.invoiceUrl))fail('BROKER_RESPONSE_INVALID');
    return d;
   }
   if(!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!exact(d,Object.hasOwn(d??{},'receipt')?['orderId','quoteDigest','state','receipt']:Object.hasOwn(d??{},'approvalUrl')?['orderId','quoteDigest','state','approvalUrl']:['orderId','quoteDigest','state'])||d.quoteDigest!==envelope.quote.quoteDigest||!['quoted','reserved','provider_pending','receipt_verified','review','paid','fulfilled','cancelled'].includes(d.state)||!(id(d.orderId)||d.orderId===null&&(d.state==='quoted'||d.state==='cancelled'&&envelope.action==='paddle_cancel')&&!Object.hasOwn(envelope,'orderId'))||envelope.orderId!==undefined&&d.orderId!==envelope.orderId)fail('BROKER_RESPONSE_INVALID');
   if(envelope.action==='paddle_cancel'&&d.state!=='cancelled')fail('BROKER_RESPONSE_INVALID');
   if(d.approvalUrl!==undefined){if(envelope.action!=='paddle_start'||d.state!=='provider_pending'||!checkedPaddleCustomerUrl(d.approvalUrl,envelope.quote.environment))fail('BROKER_RESPONSE_INVALID');}
   else if(envelope.action==='paddle_start')fail('BROKER_RESPONSE_INVALID');
   if(['paid','fulfilled'].includes(d.state)){
    const {quoteDigest,...q}=envelope.quote;
    if(!d.receipt||d.receipt.brokerReceiptId!==d.orderId)fail('BROKER_RESPONSE_INVALID');
    matchAcademyReceipt(q,d.receipt);
   }else if(d.receipt!==undefined)fail('BROKER_RESPONSE_INVALID');
   return d;
  }
  if(!response.ok||!exact(parsed,['success','data'])||parsed.success!==true||!allowed(parsed.data,['orderId','quoteDigest','state','approvalUrl','bankDetails','transferReference','methods','receipt','invoice','refund'])||parsed.data.quoteDigest!==envelope.quote.quoteDigest||!(id(parsed.data.orderId)||brokerUnlinkedOrder(parsed.data,envelope.action,envelope.orderId))||!states.has(parsed.data.state)||envelope.orderId!==undefined&&parsed.data.orderId!==envelope.orderId)fail('BROKER_RESPONSE_INVALID');
  if(parsed.data.approvalUrl!=null){if(envelope.quote.method!=='paypal')fail('BROKER_APPROVAL_URL_INVALID');parsed.data.approvalUrl=checkedPayPalApprovalUrl(parsed.data.approvalUrl,envelope.quote.environment);}
  const d=parsed.data;
  if(d.methods!==undefined&&(!exact(d.methods,['paypal','bankTransfer','bankAccounts'])||typeof d.methods.paypal!=='boolean'||typeof d.methods.bankTransfer!=='boolean'||!Array.isArray(d.methods.bankAccounts)||d.methods.bankAccounts.length>50||d.methods.bankAccounts.some(a=>!exact(a,['id','bank_name','currency'])||!id(a.id)||!str(a.bank_name,120)||!/^[A-Z]{3}$/.test(a.currency))))fail('BROKER_RESPONSE_INVALID');
  if(d.bankDetails!=null&&(!exact(d.bankDetails,['bank_name','account_holder_name','iban','swift_bic','account_number','currency','payment_instructions','instructions'])||Object.values(d.bankDetails).some(v=>v!==null&&!str(v,2000))))fail('BROKER_RESPONSE_INVALID');
  if(d.transferReference!=null&&!str(d.transferReference,160))fail('BROKER_RESPONSE_INVALID');
  if(d.refund!==undefined){
   const v=d.refund;
   if(!exact(v,Object.hasOwn(v??{},'reference')?['completedMinor','full','reference']:['completedMinor','full'])||typeof v.completedMinor!=='string'||!/^(0|[1-9][0-9]{0,9})$/.test(v.completedMinor)||Number(v.completedMinor)>envelope.quote.amountMinor||typeof v.full!=='boolean'||v.full!==(Number(v.completedMinor)===envelope.quote.amountMinor)||v.reference!==undefined&&!str(v.reference,128))fail('BROKER_REFUND_INVALID');
  }
  if(d.invoice!==undefined){
   const v=d.invoice;
   if(!exact(v,['number','product','amountMinor','taxMinor','totalMinor','currency','issuedAt','status','description'])||!str(v.number,128)||v.product!=='academy-membership-v1'||![v.amountMinor,v.taxMinor,v.totalMinor].every(x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,9})$/.test(x))||BigInt(v.amountMinor)+BigInt(v.taxMinor)!==BigInt(v.totalMinor)||Number(v.amountMinor)!==envelope.quote.baseMinor||Number(v.taxMinor)!==envelope.quote.taxMinor||Number(v.totalMinor)!==envelope.quote.amountMinor||v.currency!==envelope.quote.currency||!str(v.issuedAt,64)||!Number.isFinite(Date.parse(v.issuedAt))||!['paid','void'].includes(v.status)||!str(v.description,500))fail('BROKER_INVOICE_INVALID');
  }
  return d;
 };
}
