import {createHash,createHmac,randomUUID,timingSafeEqual} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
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
export function academyCommerceSignature(key,timestamp,nonce,raw){
 return createHmac('sha256',key).update('academy-commerce-v1\n'+timestamp+'\n'+nonce+'\n'+createHash('sha256').update(raw).digest('hex')).digest('hex');
}
/** Fixed per-process private broker destination; no target is accepted from any user request. */
export function brokerConfig(env=process.env){
 try{
  const origin=new URL(env.ACADEMY_COMMERCE_BROKER_ORIGIN||''),key=env.ACADEMY_COMMERCE_BROKER_KEY;
  if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||typeof key!=='string'||key.length<32||key.length>256||/[\u0000-\u0020\u007f]/.test(key))return null;
  return {endpoint:new URL(PATH,origin).href,key};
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
export function createAcademyBrokerClient(config=brokerConfig(),{fetcher=globalThis.fetch,clock=()=>Math.floor(Date.now()/1000),nonceFactory=randomUUID}={}){
 if(!config)fail('PAYMENT_BROKER_UNAVAILABLE',503);
 const target=new URL(config.endpoint);
 if(target.protocol!=='https:'||target.pathname!==PATH||target.username||target.password||target.search||target.hash||typeof config.key!=='string'||config.key.length<32)fail('PAYMENT_BROKER_UNAVAILABLE',503);
 return async envelope=>{
  if(!allowed(envelope,['action','quote','orderId','bankAccountId','proof'])||!actions.has(envelope.action)||!envelope.quote||typeof envelope.quote!=='object'||!HEX.test(envelope.quote.quoteDigest)||envelope.quote.product!=='academy-membership-v1'||envelope.orderId!==undefined&&!id(envelope.orderId)||envelope.bankAccountId!==undefined&&!id(envelope.bankAccountId)||envelope.proof!==undefined&&envelope.action!=='proof')fail('BROKER_REQUEST_INVALID',400);
  if(envelope.action==='proof')normalizeAcademyProof(envelope.proof);
  const raw=JSON.stringify(envelope),timestamp=String(clock()),nonce=nonceFactory();
  if(Buffer.byteLength(raw,'utf8')>limit||!NONCE.test(nonce)||!/^\d{10}$/.test(timestamp))fail('BROKER_REQUEST_INVALID',400);
  const headers={'Content-Type':'application/json','Accept':'application/json',[HEADERS.timestamp]:timestamp,[HEADERS.nonce]:nonce,[HEADERS.signature]:academyCommerceSignature(config.key,timestamp,nonce,raw)};
  let response;
  try{response=await fetcher(target.href,{method:'POST',headers,body:raw,redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});}
  catch{fail('PAYMENT_BROKER_UNCONFIRMED',503);}
  const result=await boundedResponse(response),ts=response.headers.get(HEADERS.timestamp),replyNonce=response.headers.get(HEADERS.nonce),signature=response.headers.get(HEADERS.signature);
  if(replyNonce!==nonce||!/^\d{10}$/.test(ts||'')||Math.abs(clock()-Number(ts))>60||!HEX.test(signature||''))fail('BROKER_RESPONSE_AUTH_INVALID');
  const expected=academyCommerceSignature(config.key,ts,nonce,result);
  if(!timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(signature,'hex')))fail('BROKER_RESPONSE_AUTH_INVALID');
  let parsed;try{parsed=JSON.parse(result);}catch{fail('BROKER_RESPONSE_INVALID');}
  if(parsed?.success===false&&exact(parsed,['success','error'])&&exact(parsed.error,['code'])&&/^[A-Z0-9_]{1,80}$/.test(parsed.error.code))fail(parsed.error.code,response.status>=400&&response.status<500?409:503);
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
