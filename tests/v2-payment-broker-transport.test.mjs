import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir,networkInterfaces} from 'node:os';
import {join} from 'node:path';
import https from 'node:https';
import {once} from 'node:events';
import {brokerConfig,createAcademyBrokerClient,academyCommerceSignature} from '../server/v2/payment-broker.mjs';

const key='synthetic-broker-fixture-key-not-for-production-0123456789';
const now=1800000000,nonce='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const quote={id:'academy-fixture',product:'academy-membership-v1',quoteDigest:'d'.repeat(64),environment:'sandbox',method:'paypal',baseMinor:100,taxMinor:20,amountMinor:120,currency:'USD'};
const base={ACADEMY_COMMERCE_BROKER_ORIGIN:'https://harrab-commerce.internal',ACADEMY_COMMERCE_BROKER_KEY:key};
test('private transport requires a complete private destination and bounded root certificate',()=>{
 assert.equal(brokerConfig({...base,ACADEMY_COMMERCE_BROKER_CONNECT_IP:'8.8.8.8',ACADEMY_COMMERCE_BROKER_CA_B64:'invalid'}),null);
 assert.equal(brokerConfig({...base,ACADEMY_COMMERCE_BROKER_CONNECT_IP:'172.23.0.1'}),null);
 assert.equal(brokerConfig({...base,ACADEMY_COMMERCE_BROKER_ORIGIN:'https://example.invalid'}),null);
 assert.equal(brokerConfig({...base,ACADEMY_COMMERCE_BROKER_ORIGIN:'https://wrong..internal'}),null);
});
test('actual private HTTPS verifies the dedicated CA, hostname, byte length and signed response',async()=>{
 const privateIP=Object.values(networkInterfaces()).flat().find(x=>x?.family==='IPv4'&&!x.internal&&(/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(x.address)))?.address;
 assert.ok(privateIP,'Isolated network requires a private IPv4 fixture');
 const fixture='/run/academy-broker-tls-fixture';
 const mounted=existsSync(fixture);
 const dir=mounted?fixture:mkdtempSync(join(tmpdir(),'academy-broker-transport-'));
 let server;
 const o=(...args)=>execFileSync('openssl',args,{cwd:dir,stdio:'ignore'});
 try{
  if(!mounted){
  o('req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=Academy synthetic CA','-addext','basicConstraints=critical,CA:TRUE','-addext','keyUsage=critical,keyCertSign,cRLSign','-addext','subjectKeyIdentifier=hash','-keyout','ca.key','-out','ca.crt');
  o('req','-new','-newkey','rsa:2048','-nodes','-subj','/CN=harrab-commerce.internal','-keyout','server.key','-out','server.csr');
  writeFileSync(join(dir,'ext'),'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid:always\nsubjectAltName=DNS:harrab-commerce.internal\n');
  o('x509','-req','-in','server.csr','-CA','ca.crt','-CAkey','ca.key','-CAcreateserial','-days','1','-extfile','ext','-out','server.crt');
  o('verify','-x509_strict','-purpose','sslserver','-CAfile','ca.crt','server.crt');
  }
  let admitted=0;
  server=https.createServer({key:readFileSync(join(dir,'server.key')),cert:readFileSync(join(dir,'server.crt'))},(req,res)=>{
   let body='';req.setEncoding('utf8');req.on('data',x=>body+=x);req.on('end',()=>{
    try{
     assert.equal(req.method,'POST');assert.equal(req.url,'/api/internal/academy-commerce');
     assert.match(req.headers.host,/^harrab-commerce\.internal:\d+$/);
     assert.equal(Number(req.headers['content-length']),Buffer.byteLength(body));
     assert.equal(req.headers['x-harrab-commerce-signature'],academyCommerceSignature(key,String(now),nonce,body));
     assert.equal(req.headers.cookie,undefined);assert.equal(req.headers.authorization,undefined);
     assert.equal(JSON.parse(body).action,'options');admitted++;
     const raw=JSON.stringify({success:true,data:{orderId:null,quoteDigest:quote.quoteDigest,state:'quoted',methods:{paypal:false,bankTransfer:false,bankAccounts:[]}}});
     res.writeHead(200,{'Content-Type':'application/json','X-Harrab-Commerce-Timestamp':String(now),'X-Harrab-Commerce-Nonce':nonce,'X-Harrab-Commerce-Signature':academyCommerceSignature(key,String(now),nonce,raw)});
     res.end(raw);
    }catch{res.writeHead(500,{'Content-Type':'application/json'});res.end('{}');}
   });
  });
  server.listen(0,privateIP);await once(server,'listening');
  const env={...base,ACADEMY_COMMERCE_BROKER_ORIGIN:'https://harrab-commerce.internal:'+server.address().port,
    ACADEMY_COMMERCE_BROKER_CONNECT_IP:privateIP,ACADEMY_COMMERCE_BROKER_CA_B64:readFileSync(join(dir,'ca.crt')).toString('base64')};
  const conf=brokerConfig(env);assert.ok(conf);
  const call=createAcademyBrokerClient(conf,{clock:()=>now,nonceFactory:()=>nonce});
  const data=await call({action:'options',quote});assert.equal(data.state,'quoted');assert.equal(admitted,1);
  const wrong=brokerConfig({...env,ACADEMY_COMMERCE_BROKER_ORIGIN:'https://wrong.internal:'+server.address().port});
  assert.ok(wrong);
  await assert.rejects(createAcademyBrokerClient(wrong,{clock:()=>now,nonceFactory:()=>nonce})({action:'options',quote}),/PAYMENT_BROKER_UNCONFIRMED/);
  assert.equal(admitted,1);
  assert.equal(brokerConfig({...env,ACADEMY_COMMERCE_BROKER_CONNECT_IP:'127.0.0.1'}),null);
 }finally{
  if(server)await new Promise(resolve=>server.close(resolve));
  if(!mounted)rmSync(dir,{recursive:true,force:true});
 }
});
