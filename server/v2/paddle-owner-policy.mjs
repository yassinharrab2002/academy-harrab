import {DraftPolicyError} from './draft-policy.mjs';
import {lockOwner} from './activation.mjs';
import {verifyOwnerStepUp,withOwnerStepUp} from './owner-step-up.mjs';
import {readRuntimeConfig} from './runtime-access.mjs';
import {brokerConfig,createAcademyBrokerClient} from './payment-broker.mjs';
import {normalizePaddleCatalog,paddleCatalogDigest} from './paddle-catalog.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
export async function ownerAcademyPaddlePolicy(db,owner,input){
 if(!input||Object.keys(input).sort().join(',')!=='action,checkout,code,fulfillment,password,reason,revision'||input.action!=='paddle_policy'||typeof input.checkout!=='boolean'||typeof input.fulfillment!=='boolean'||input.checkout&&!input.fulfillment||!Number.isSafeInteger(input.revision)||input.revision<0||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.length>240)fail('PADDLE_POLICY_INVALID',400);
 return withOwnerStepUp(owner,()=>db.withTransaction(async tx=>{
  await lockOwner(tx,owner);await verifyOwnerStepUp(tx,owner,input.password,input.code);
  const policy=await tx.prepare('SELECT enabled,automatic_fulfillment,environment,tax_inclusive,revision,paddle_policy_revision,paddle_enabled,paddle_automatic_fulfillment FROM v2_payment_policy WHERE singleton FOR UPDATE').first();
  if(!policy||Number(policy.paddle_policy_revision)!==input.revision)fail('PAYMENT_POLICY_STALE');
  const enabling=input.checkout&&!policy.paddle_enabled||input.fulfillment&&!policy.paddle_automatic_fulfillment;
  let digest=null;
  if(enabling){
   if(process.env.ACADEMY_PADDLE_RELEASE_READY!=='true'||policy.enabled!==true||policy.automatic_fulfillment!==true||policy.environment!=='live')fail('PADDLE_RUNTIME_NOT_READY',503);
   const runtime=await readRuntimeConfig(tx);if(!runtime.enabled)fail('PAYMENT_RUNTIME_UNAVAILABLE',503);
   const plans=runtime.engine.settings.availability==='available'?[...runtime.engine.nativePlans.values()].filter(p=>Number(p.price_minor)>0&&['USD','EUR'].includes(p.currency)).map(p=>({id:p.id,name:p.name,revision:Number(p.revision),amountMinor:Number(p.price_minor),currency:p.currency,durationDays:Number(p.duration_days)})):[];
   const catalog=normalizePaddleCatalog({releaseId:runtime.engine.id,runtimeRevision:runtime.revision,policyRevision:Number(policy.revision),taxInclusive:policy.tax_inclusive,plans});
   if(!catalog||!catalog.plans.length)fail('PADDLE_CATALOG_INVALID');
   digest=paddleCatalogDigest(catalog);const config=brokerConfig();if(!config?.connectIP||!config.caPem)fail('PAYMENT_BROKER_UNAVAILABLE',503);
   const readiness=await createAcademyBrokerClient(config)({action:'paddle_readiness',digest});
   if(readiness.digest!==digest||input.checkout&&!readiness.checkout||input.fulfillment&&!readiness.fulfillment)fail('PADDLE_CENTRAL_POLICY_NOT_READY',503);
  }
  const next=input.revision+1;
  await tx.prepare('INSERT INTO v2_paddle_owner_policy_audit(revision,actor,checkout_enabled,fulfillment_enabled,catalog_digest,reason) VALUES(?,?,?,?,?,?)').bind(next,owner,input.checkout,input.fulfillment,digest,input.reason.trim()).run();
  const saved=await tx.prepare('UPDATE v2_payment_policy SET paddle_enabled=?,paddle_automatic_fulfillment=?,paddle_policy_revision=? WHERE singleton AND paddle_policy_revision=? RETURNING paddle_policy_revision').bind(input.checkout,input.fulfillment,next,input.revision).first();
  if(Number(saved?.paddle_policy_revision)!==next)fail('PAYMENT_POLICY_STALE');
  return {revision:next};
 }));
}
