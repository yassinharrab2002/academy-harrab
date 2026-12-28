import {scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {openSecret,verifyCode} from '../totp.mjs';
import {DraftPolicyError} from './draft-policy.mjs';
const deny=(code,status=403)=>{throw new DraftPolicyError(code,status)};
let busy=false;const attempts=new Map();
export async function withOwnerStepUp(uid,fn){
 const now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
 const count=attempts.get(uid)||{n:0,until:now+600000};
 if(busy||count.n>=8||attempts.size>=100)deny('STEP_UP_RETRY',429);
 attempts.set(uid,{...count,n:count.n+1});busy=true;
 try{const result=await fn();attempts.delete(uid);return result}finally{busy=false}
}
// Called only inside the owner-authorized transaction; a configured TOTP is mandatory and
// consumed atomically with the mutation. Accounts without MFA still require current password.
export async function verifyOwnerStepUp(tx,uid,password,code){
 if(typeof password!=='string'||password.length<12||password.length>160||typeof code!=='string'||code.length>6)deny('STEP_UP_REQUIRED');
 const row=await tx.prepare('SELECT secret FROM identities WHERE uid=? FOR SHARE').bind(uid).first();
 const [salt,key]=String(row?.secret||'').split(':');
 if(!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{128}$/.test(key||''))deny('STEP_UP_REQUIRED');
 const derived=await promisify(scrypt)(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
 if(!timingSafeEqual(derived,Buffer.from(key,'hex')))deny('STEP_UP_REQUIRED');
 const factor=await tx.prepare("SELECT data FROM records WHERE kind='totp' AND id=? FOR UPDATE").bind(uid).first();
 if(factor){
  let state;try{state=JSON.parse(factor.data)}catch{deny('STEP_UP_REQUIRED')}
  if(state.enabled){
   const step=verifyCode(openSecret(state.secret,uid),code,state.last);
   if(step===null)deny('STEP_UP_REQUIRED');
   const changed=await tx.prepare("UPDATE records SET data=? WHERE kind='totp' AND id=? AND data=? RETURNING id").bind(JSON.stringify({...state,last:step}),uid,factor.data).first();
   if(!changed)deny('STEP_UP_REQUIRED');
  }
 }
}
