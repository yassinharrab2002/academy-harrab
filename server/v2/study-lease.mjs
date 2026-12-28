import {DraftPolicyError} from './draft-policy.mjs';
import {readRuntimeConfig,runtimeAccount,runtimeDecision} from './runtime-access.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const tz=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'});
export const studyDay=now=>tz.format(new Date(now*1000));
export function studyBounds(now){
 if(!int(now,1,2147483632))fail('STUDY_CLOCK_INVALID',503);
 const day=studyDay(now),monthStart=day.slice(0,7)+'-01',stamp=Date.parse(monthStart+'T00:00:00Z');
 const next=new Date(stamp);next.setUTCMonth(next.getUTCMonth()+1);
 const monthEnd=next.toISOString().slice(0,10);
 let maxLease=15;if(studyDay(now+14)!==day){maxLease=0;for(let i=0;i<15;i++){if(studyDay(now+i)!==day)break;maxLease++}}
 return {day,monthStart,monthEnd,maxLease};
}
export function allowanceBudget(profile,daily,monthly){
 if(!int(daily,0,Number.MAX_SAFE_INTEGER)||!int(monthly,daily,Number.MAX_SAFE_INTEGER))fail('STUDY_USAGE_INVALID',503);
 const dl=profile?.limits?.dailyMinutes,ml=profile?.limits?.monthlyMinutes;
 if(dl!==null&&!int(dl,0,1440)||ml!==null&&!int(ml,0,44640))fail('STUDY_POLICY_INVALID',503);
 const d=dl===null?null:dl*60-daily,m=ml===null?null:ml*60-monthly;
 const finite=[d,m].filter(x=>x!==null);
 return {daily:d,monthly:m,remaining:finite.length?Math.min(...finite):null};
}
const matching=(lease,r,account,day,meter,now)=>lease&&lease.release_id===r.engine.id&&Number(lease.config_revision)===r.revision&&lease.profile_key===account.key&&Number(lease.profile_revision)===account.profile.revision&&lease.local_day===day&&Number(lease.until_at)===Number(meter.until)&&int(Number(lease.allocated_seconds),1,15)&&Number(lease.issued_at)<=now&&Number(lease.until_at)===Number(lease.issued_at)+Number(lease.allocated_seconds)&&Number(meter.spent)>=Number(lease.allocated_seconds);
// Extend only as each active learner route is integrated. Do not charge for held tools.
const grantFeatures=['catalog','lesson_read','exams','projects','lab','drafts','notes','downloads','certificates'];
function hasLearningGrant(engine,account,restrictions,now){
 return engine.tracks.some(track=>runtimeDecision(engine,account,restrictions,'catalog','track',track.id,now).allowed&&grantFeatures.some(feature=>runtimeDecision(engine,account,restrictions,feature,'track',track.id,now).allowed));
}
async function context(tx,uid,now){
 if(typeof uid!=='string'||!uid||uid.length>256)fail('ACCOUNT_UNAVAILABLE',403);
 const bounds=studyBounds(now);
 const cfg=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR SHARE').first();
 if(!cfg||cfg.enabled!==true)fail('V2_RUNTIME_DISABLED',503);
 const runtime=await readRuntimeConfig(tx);
 if(!runtime.enabled||runtime.revision!==Number(cfg.revision))fail('RUNTIME_CHANGED',503);
 if(runtime.engine.schema!==2)fail('RELEASE_CONTENT_FINGERPRINT_REQUIRED',503);
 const user=await tx.prepare('SELECT id,blocked,plan,expires FROM users WHERE id=? FOR UPDATE').bind(uid).first();
 if(!user||user.id!==uid||user.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
 const {account,restrictions}=await runtimeAccount(tx,runtime.engine,user,now);
 if(!account.profile||!hasLearningGrant(runtime.engine,account,restrictions,now))fail(account.reason??'NO_LEARNING_GRANT',403);
 const meter=await tx.prepare('SELECT spent,until FROM usage WHERE uid=? AND day=? FOR UPDATE').bind(uid,bounds.day).first();
 const monthlyRow=await tx.prepare('SELECT coalesce(sum(spent),0)::bigint total FROM usage WHERE uid=? AND day>=? AND day<?').bind(uid,bounds.monthStart,bounds.monthEnd).first();
 const daily=Number(meter?.spent??0),monthly=Number(monthlyRow?.total??0),budget=allowanceBudget(account.profile,daily,monthly);
 const lease=await tx.prepare('SELECT release_id,config_revision,profile_key,profile_revision,local_day,issued_at,until_at,allocated_seconds FROM v2_study_leases WHERE uid=? FOR UPDATE').bind(uid).first();
 if(meter&&(!int(Number(meter.until),0,2147483647)||!int(daily,0,Number.MAX_SAFE_INTEGER)))fail('STUDY_USAGE_INVALID',503);
 return {runtime,account,restrictions,bounds,meter,monthly,daily,budget,lease};
}
const response=(seconds,budget)=>({seconds,remaining:budget.remaining===null?null:Math.max(0,budget.remaining+seconds),unlimited:budget.remaining===null,dailyRemaining:budget.daily===null?null:Math.max(0,budget.daily+seconds),monthlyRemaining:budget.monthly===null?null:Math.max(0,budget.monthly+seconds)});
export async function reserveV2StudyLease(db,uid,now){
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const c=await context(tx,uid,now),{runtime,account,bounds,meter,daily,monthly,budget,lease}=c;
  if(budget.remaining!==null&&budget.remaining<0)fail('STUDY_LIMIT_REACHED',402);
  if(meter&&Number(meter.until)>now){
   if(!matching(lease,runtime,account,bounds.day,meter,now))fail('PREVIOUS_LEASE_ACTIVE',409);
   const seconds=Number(meter.until)-now;
   if(!int(seconds,1,15)||seconds>bounds.maxLease||account.expires>0&&Number(meter.until)>account.expires)fail('STUDY_LEASE_INVALID',503);
   return response(seconds,budget);
  }
  // Do not mint a lease past local midnight or past subscription expiry.
  const expiryRoom=account.expires>0?account.expires-now:15;
  const amount=Math.min(15,bounds.maxLease,expiryRoom,budget.remaining===null?15:budget.remaining);
  if(!int(amount,1,15))fail('STUDY_LIMIT_REACHED',402);
  const until=now+amount;
  const saved=await tx.prepare('INSERT INTO usage(uid,day,spent,until) VALUES(?,?,?,?) ON CONFLICT(uid,day) DO UPDATE SET spent=usage.spent+?,until=excluded.until WHERE usage.until<=? AND usage.spent=? RETURNING spent,until').bind(uid,bounds.day,amount,until,amount,now,daily).first();
  if(Number(saved?.spent)!==daily+amount||Number(saved?.until)!==until)fail('STUDY_LEASE_CHANGED');
  await tx.prepare('INSERT INTO v2_study_leases(uid,release_id,config_revision,profile_key,profile_revision,local_day,issued_at,until_at,allocated_seconds) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET release_id=EXCLUDED.release_id,config_revision=EXCLUDED.config_revision,profile_key=EXCLUDED.profile_key,profile_revision=EXCLUDED.profile_revision,local_day=EXCLUDED.local_day,issued_at=EXCLUDED.issued_at,until_at=EXCLUDED.until_at,allocated_seconds=EXCLUDED.allocated_seconds').bind(uid,runtime.engine.id,runtime.revision,account.key,account.profile.revision,bounds.day,now,until,amount).run();
  return response(amount,allowanceBudget(account.profile,daily+amount,monthly+amount));
 });
}
export async function verifiedV2StudyContext(tx,uid,now){
 const c=await context(tx,uid,now);
 if(!c.meter||Number(c.meter.until)<=now||!matching(c.lease,c.runtime,c.account,c.bounds.day,c.meter,now)||c.budget.remaining!==null&&c.budget.remaining<0)fail('STUDY_SESSION_REQUIRED',402);
 if(!int(Number(c.meter.until)-now,1,c.bounds.maxLease)||c.account.expires>0&&Number(c.meter.until)>c.account.expires)fail('STUDY_LEASE_INVALID',503);
 return c;
}
