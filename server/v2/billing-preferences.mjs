import {DraftPolicyError} from './draft-policy.mjs';
const valid=uid=>typeof uid==='string'&&/^[A-Za-z0-9_-]{1,90}$/.test(uid);
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
export function readBillingPreferenceInput(input){
 if(!input||Array.isArray(input)||Object.keys(input).sort().join(',')!=='provider,revision'||!['ask','paypal','paddle','bank_transfer'].includes(input.provider)||!Number.isSafeInteger(input.revision)||input.revision<0||input.revision>=Number.MAX_SAFE_INTEGER)return null;
 return input;
}
export async function academyBillingPreference(db,uid,input=null){
 if(!valid(uid))fail('PAYMENT_STUDENT_UNAVAILABLE',403);
 if(input===null){const row=await db.prepare('SELECT preferred_provider,revision FROM v2_billing_preferences WHERE uid=?').bind(uid).first();return {provider:row?.preferred_provider??'ask',revision:Number(row?.revision??0)};}
 const value=readBillingPreferenceInput(input);if(!value)fail('PAYMENT_PREFERENCE_INVALID',400);
 return db.withTransaction(async tx=>{
  const user=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR UPDATE').bind(uid).first();if(!user||user.blocked!==0)fail('PAYMENT_STUDENT_UNAVAILABLE',403);
  const current=await tx.prepare('SELECT preferred_provider,revision FROM v2_billing_preferences WHERE uid=? FOR UPDATE').bind(uid).first();
  if(Number(current?.revision??0)!==value.revision)fail('PAYMENT_PREFERENCE_STALE');
  const next=value.revision+1;
  await tx.prepare('INSERT INTO v2_billing_preferences(uid,preferred_provider,revision) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET preferred_provider=EXCLUDED.preferred_provider,revision=EXCLUDED.revision,updated_at=clock_timestamp()').bind(uid,value.provider,next).run();
  return {provider:value.provider,revision:next};
 });
}
