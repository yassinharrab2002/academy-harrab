import {DraftPolicyError} from './draft-policy.mjs';
import {lockOwner} from './activation.mjs';
import {verifyOwnerStepUp,withOwnerStepUp} from './owner-step-up.mjs';
import {readRuntimeConfig} from './runtime-access.mjs';
import {brokerConfig,createAcademyBrokerClient} from './payment-broker.mjs';
import {normalizePaddleCatalog,paddleCatalogDigest} from './paddle-catalog.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
export async function syncPaddleCatalog(db,owner,input){
 if(!input||Object.keys(input).sort().join(',')!=='action,code,password'||input.action!=='paddle_catalog_sync')fail('PADDLE_CATALOG_INVALID',400);
 const config=brokerConfig();if(!config?.connectIP||!config.caPem)fail('PAYMENT_BROKER_UNAVAILABLE',503);
 return withOwnerStepUp(owner,async()=>{
  const prepared=await db.withTransaction(async tx=>{
   await lockOwner(tx,owner);
   await verifyOwnerStepUp(tx,owner,input.password,input.code);
   const locked=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR SHARE').first();
   const runtime=await readRuntimeConfig(tx);
   if(locked?.enabled!==true||runtime?.enabled!==true||runtime.engine?.schema!==2||Number(locked.revision)!==runtime.revision)fail('PAYMENT_RUNTIME_UNAVAILABLE',503);
   const policy=await tx.prepare('SELECT revision,tax_inclusive FROM v2_payment_policy WHERE singleton FOR SHARE').first();
   if(!policy)fail('PAYMENT_POLICY_UNAVAILABLE',503);
   const plans=runtime.engine.settings.availability==='available'?[...runtime.engine.nativePlans.values()].filter(p=>Number(p.price_minor)>0&&['USD','EUR'].includes(p.currency)).map(p=>({id:p.id,name:p.name,revision:Number(p.revision),amountMinor:Number(p.price_minor),currency:p.currency,durationDays:Number(p.duration_days)})):[];
   const catalog=normalizePaddleCatalog({releaseId:runtime.engine.id,runtimeRevision:runtime.revision,policyRevision:Number(policy.revision),taxInclusive:policy.tax_inclusive,plans});
   if(!catalog)fail('PADDLE_CATALOG_INVALID',400);
   const digest=paddleCatalogDigest(catalog);
   const audit=await tx.prepare('INSERT INTO v2_paddle_catalog_sync_audit(actor,digest,release_id,runtime_revision,policy_revision,plan_count) VALUES(?,?,?,?,?,?) RETURNING id').bind(owner,digest,catalog.releaseId,catalog.runtimeRevision,catalog.policyRevision,catalog.plans.length).first();
   return {catalog,digest,id:audit.id};
  });
  try{
   const reply=await createAcademyBrokerClient(config)({action:'paddle_catalog',catalog:prepared.catalog,digest:prepared.digest});
   await db.prepare("UPDATE v2_paddle_catalog_sync_audit SET status='confirmed',updated_at=clock_timestamp() WHERE id=? AND status='pending'").bind(prepared.id).run();
   return reply;
  }catch(e){
   await db.prepare("UPDATE v2_paddle_catalog_sync_audit SET status='review',updated_at=clock_timestamp() WHERE id=? AND status='pending'").bind(prepared.id).run();
   throw e;
  }
 });
}
