import {DraftPolicyError} from './draft-policy.mjs';
const deny=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const keys=['revision','registration','availability','catalog','defaultLocale','noticeAr','noticeEn','reason'];
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const text=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v);
export function normalizeSettings(x){
 if(!plain(x)||Object.keys(x).length!==keys.length||!keys.every(k=>Object.hasOwn(x,k)))deny('INVALID_PLATFORM_DRAFT');
 if(!Number.isSafeInteger(x.revision)||x.revision<0||x.revision>=Number.MAX_SAFE_INTEGER)deny('INVALID_REVISION');
 if(!['closed','open'].includes(x.registration)||!['maintenance','available'].includes(x.availability)||!['hidden','visible'].includes(x.catalog)||!['ar','en'].includes(x.defaultLocale))deny('INVALID_PLATFORM_POLICY');
 if(!text(x.noticeAr,500)||!text(x.noticeEn,500)||!text(x.reason,240)||x.reason.trim().length<3)deny('INVALID_PLATFORM_TEXT');
 return {revision:x.revision,registration:x.registration,availability:x.availability,catalog:x.catalog,defaultLocale:x.defaultLocale,noticeAr:x.noticeAr.trim(),noticeEn:x.noticeEn.trim(),reason:x.reason.trim()};
}
const projection='revision,registration,availability,catalog,default_locale,notice_ar,notice_en';
const asModel=row=>({revision:Number(row.revision),registration:row.registration,availability:row.availability,catalog:row.catalog,defaultLocale:row.default_locale,noticeAr:row.notice_ar,noticeEn:row.notice_en});
export async function readPlatformSettings(db,legacy){
 const cfg=await db.prepare('SELECT enabled FROM v2_access_config WHERE singleton').first();
 const row=await db.prepare('SELECT '+projection+' FROM v2_platform_settings WHERE singleton').first();
 if(!cfg||typeof cfg.enabled!=='boolean'||!row)deny('PLATFORM_DRAFT_MISSING',503);
 const {results}=await db.prepare('SELECT revision,saved_at FROM v2_platform_settings_versions ORDER BY revision DESC LIMIT 10').all();
 return {enabled:cfg.enabled,draft:asModel(row),legacy:{registration:legacy.open===true?'open':'closed',dailyFreeMinutes:Number.isSafeInteger(legacy.minutes)&&legacy.minutes>=0?legacy.minutes:null},history:results.map(r=>({revision:Number(r.revision),savedAt:r.saved_at})),published:false};
}
export async function savePlatformSettings(db,actor,input){
 const v=normalizeSettings(input);
 if(typeof actor!=='string'||!actor||actor.length>256)deny('OWNER_REQUIRED',403);
 if(typeof db.withTransaction!=='function')deny('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const cfg=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR UPDATE').first();
  if(!cfg||typeof cfg.enabled!=='boolean'||cfg.enabled===true&&!await tx.prepare('SELECT release_id FROM v2_active_runtime WHERE singleton').first())deny('DRAFT_WRITES_DISABLED',409);
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  let ownerId;try{ownerId=JSON.parse(owner?.data).uid}catch{deny('OWNER_REQUIRED',403)}
  const u=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actor).first();
  if(ownerId!==actor||!u||u.blocked!==0)deny('OWNER_REQUIRED',403);
  const row=await tx.prepare('SELECT revision FROM v2_platform_settings WHERE singleton FOR UPDATE').first();
  if(!row||Number(row.revision)!==v.revision)deny('STALE_REVISION',409);
  const next=v.revision+1;
  const saved=await tx.prepare('UPDATE v2_platform_settings SET revision=?,registration=?,availability=?,catalog=?,default_locale=?,notice_ar=?,notice_en=?,updated_at=clock_timestamp() WHERE singleton AND revision=? RETURNING '+projection).bind(next,v.registration,v.availability,v.catalog,v.defaultLocale,v.noticeAr,v.noticeEn,v.revision).first();
  if(!saved||Number(saved.revision)!==next)deny('STALE_REVISION',409);
  const snapshot=asModel(saved);
  await tx.prepare('INSERT INTO v2_platform_settings_versions(revision,snapshot,actor) VALUES(?,?::jsonb,?)').bind(next,JSON.stringify(snapshot),actor).run();
  await tx.prepare("INSERT INTO v2_policy_audit(actor,action,target,prior_revision,next_revision,reason) VALUES(?,'platform_settings_draft','platform',?,?,?)").bind(actor,v.revision,next,v.reason).run();
  return {...snapshot,published:false,activated:false};
 });
}
