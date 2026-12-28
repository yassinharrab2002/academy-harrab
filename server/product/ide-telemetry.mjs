import {DraftPolicyError} from '../v2/draft-policy.mjs';
const fail=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export const TELEMETRY_RETENTION_HOURS=28*24;
export function normalizeReport(v){
 if(!exact(v,['mode','ok','durationMs','consented'])||!['run','test'].includes(v.mode)||typeof v.ok!=='boolean'||v.consented!==true||!Number.isInteger(v.durationMs)||v.durationMs<0||v.durationMs>60000)fail('INVALID_TELEMETRY');
 return {runs:Number(v.mode==='run'),tests:Number(v.mode==='test'),failures:Number(!v.ok),duration:v.durationMs};
}
async function config(tx,lock=''){const p=await tx.prepare('SELECT enabled,revision FROM ide_telemetry_config WHERE singleton'+lock).first();if(!p||typeof p.enabled!=='boolean'||!Number.isInteger(p.revision))fail('TELEMETRY_UNAVAILABLE',503);return p}
export async function telemetryStatus(db){return {enabled:(await config(db)).enabled}}
export async function saveTelemetryPolicy(db,actor,input){
 if(!exact(input,['enabled','revision','reason'])||typeof input.enabled!=='boolean'||!Number.isInteger(input.revision)||input.revision<0||input.revision>=2147483646||typeof input.reason!=='string'||input.reason.trim().length<3||input.reason.trim().length>240)fail('INVALID_TELEMETRY_POLICY');
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  const user=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actor).first();
  if(!user||user.blocked!==0||JSON.parse(owner?.data||'{}').uid!==actor)fail('OWNER_REQUIRED',403);
  const p=await config(tx,' FOR UPDATE');
  if(p.revision!==input.revision)fail('STALE_REVISION',409);if(p.enabled===input.enabled)return p;
  const next=p.revision+1;
  await tx.prepare('UPDATE ide_telemetry_config SET enabled=?,revision=?,updated_by=? WHERE singleton').bind(input.enabled,next,actor).run();
  await tx.prepare('INSERT INTO ide_telemetry_policy_audit(revision,enabled,actor,reason) VALUES(?,?,?,?)').bind(next,input.enabled,actor,input.reason.trim()).run();
  if(!input.enabled)await tx.prepare('DELETE FROM ide_telemetry_hourly').run(); // disabling purges all collected reports
  return {enabled:input.enabled,revision:next};
 });
}
export async function recordTelemetry(db,actor,now,input){
 const v=normalizeReport(input);if(typeof actor!=='string'||!actor||!Number.isSafeInteger(now)||now<0)fail('INVALID_TELEMETRY');
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 const hour=Math.floor(now/3600);
 return db.withTransaction(async tx=>{
  const user=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actor).first();
  if(!user||user.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
  const p=await config(tx,' FOR SHARE');if(!p.enabled)fail('TELEMETRY_DISABLED',403);
  const row=await tx.prepare('INSERT INTO ide_telemetry_hourly(uid,hour,runs,tests,failures,duration_ms) VALUES(?,?,?,?,?,?) ON CONFLICT(uid,hour) DO UPDATE SET runs=ide_telemetry_hourly.runs+excluded.runs,tests=ide_telemetry_hourly.tests+excluded.tests,failures=ide_telemetry_hourly.failures+excluded.failures,duration_ms=ide_telemetry_hourly.duration_ms+excluded.duration_ms WHERE ide_telemetry_hourly.runs+ide_telemetry_hourly.tests<120 RETURNING runs,tests').bind(actor,hour,v.runs,v.tests,v.failures,v.duration).first();
  if(!row)fail('TELEMETRY_LIMIT',429);
  await tx.prepare('DELETE FROM ide_telemetry_hourly WHERE (uid,hour) IN (SELECT uid,hour FROM ide_telemetry_hourly WHERE hour<? ORDER BY hour LIMIT 250)').bind(hour-TELEMETRY_RETENTION_HOURS).run();
  return {accepted:true};
 });
}
export async function readTelemetrySummary(db,owner,now){
 const p=await config(db);const hour=Math.floor(now/3600);
 const m=await db.prepare('SELECT coalesce(sum(runs),0)::bigint runs,coalesce(sum(tests),0)::bigint tests,coalesce(sum(failures),0)::bigint failures,coalesce(sum(duration_ms),0)::bigint duration_ms FROM ide_telemetry_hourly WHERE uid<>? AND hour BETWEEN ? AND ?').bind(owner,hour-23,hour).first();
 return {enabled:p.enabled,revision:p.revision,...m};
}
