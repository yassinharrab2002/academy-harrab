import {readBackupStatus} from './backup-status.mjs';
import {authObservationSummary} from './security-observations.mjs';
import {englishQuestion} from '../v2/assessment-localization.mjs';
import {readTelemetrySummary} from './ide-telemetry.mjs';
import {datedWindow} from './learner-insights.mjs';
import {englishTranslation,learnerTextFields,lessonLanguage} from '../v2/lesson-localization.mjs';
import {DraftPolicyError} from '../v2/draft-policy.mjs';

export const adminSections=Object.freeze(['overview','analytics','security','lab','health','localization']);
const denied=()=>{throw new DraftPolicyError('OWNER_REQUIRED',403)};
const first=(db,sql,...args)=>db.prepare(sql).bind(...args).first();
const all=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
export async function requireProductOwner(db,actor){
 if(typeof actor!=='string'||!actor||actor.length>256)denied();
 const r=await first(db,"SELECT u.id FROM records r JOIN users u ON u.id=r.data::jsonb->>'uid' WHERE r.kind='owner' AND r.id='primary' AND u.id=? AND u.blocked=0",actor);
 if(r?.id!==actor)denied();
}
export function curriculumLocalization(course,page=1){
 if(!Number.isInteger(page)||page<1||page>10000)throw new DraftPolicyError('INVALID_PAGE',400);
 const lessons=(course.parts||[]).flat().filter(x=>x&&typeof x.id==='string');
 const valid=lessons.map(l=>{
  const translation=englishTranslation(l,course.translations?.en?.lessons?.[l.id]);
  const originalEnglish=learnerTextFields.every(k=>!l[k]?.trim()||lessonLanguage(l[k])==='en');
  const translated=!!translation&&learnerTextFields.every(k=>!translation[k]?.trim()||lessonLanguage(translation[k])==='en');
  return {id:l.id,title:String(l.title||l.id).slice(0,160),translated:originalEnglish||translated};
 });
 const questions=lessons.filter(q=>typeof q.q==='string'&&q.q.trim()&&Array.isArray(q.opts)&&q.opts.length===3&&new Set(q.opts).size===3&&q.opts.every(x=>typeof x==='string')&&q.opts.includes(q.answer)).map(q=>({id:q.id,title:q.title,question:q.q,code:q.src??'',options:[...q.opts].sort()}));
 const questionEnglish=questions.filter(q=>englishQuestion(q,course.translations?.en?.questions?.[q.id])||[q.title,q.question,...q.options].every(v=>lessonLanguage(v)==='en')).length;
 return {total:valid.length,english:valid.filter(x=>x.translated).length,questionTotal:questions.length,questionEnglish,rows:valid.slice((page-1)*50,page*50),page,pages:Math.max(1,Math.ceil(valid.length/50))};
}
export async function readAdminProduct(db,actor,{section,day,now,course,page=1}){
 if(!adminSections.includes(section)||!Number.isSafeInteger(now)||now<0)throw new DraftPolicyError('INVALID_ADMIN_VIEW',400);
 await requireProductOwner(db,actor);
 const dates=datedWindow(day,28),week=dates[21],start=now-30*86400;
 if(section==='localization')return curriculumLocalization(course,page);
 if(section==='health'){
  const startMs=performance.now(),d=await first(db,"SELECT count(*)::int migrations,pg_database_size(current_database())::bigint bytes FROM schema_history");
  return {database:true,migrations:d.migrations,databaseBytes:Number(d.bytes),backup:await readBackupStatus(now,d.migrations),queryMs:Math.max(0,Math.round(performance.now()-startMs)),uptime:Math.floor(process.uptime()),rssMiB:Math.round(process.memoryUsage().rss/1048576),node:process.versions.node};
 }
 if(section==='lab'){
  const counts=await first(db,"SELECT (SELECT count(*)::int FROM ide_workspaces WHERE uid<>?) workspaces,(SELECT count(*)::int FROM ide_workspaces WHERE uid<>? AND updated_at>=?) updated,(SELECT count(*)::int FROM ide_workspace_versions WHERE uid<>?) versions,(SELECT count(*)::int FROM drafts WHERE uid<>?) legacy,(SELECT count(*)::int FROM ide_project_workspaces WHERE uid<>?) projects,(SELECT count(*)::int FROM ide_project_versions WHERE uid<>?) project_versions",actor,actor,now-86400,actor,actor,actor,actor);
  return {...counts,telemetry:await readTelemetrySummary(db,actor,now)};
 }
 if(section==='security'){
  const counts=await first(db,"SELECT (SELECT count(*)::int FROM sessions s JOIN users u ON u.id=s.uid WHERE s.expires>? AND u.blocked=0) sessions,(SELECT count(*)::int FROM records r JOIN users u ON u.id=r.id WHERE r.kind='totp' AND u.blocked=0 AND r.data::jsonb->>'enabled'='true') factors,(SELECT count(*)::int FROM users WHERE blocked<>0 AND id<>?) blocked",now,actor);
  const audit=await all(db,"SELECT action,changed_at::text at FROM v2_policy_audit ORDER BY event_id DESC LIMIT 25");
  const journal=await all(db,"SELECT action,stamp FROM journal ORDER BY seq DESC LIMIT 25");
  return {...counts,audit,journal,auth:authObservationSummary(now*1000)};
 }
 const counts=await first(db,"SELECT count(*)::int students,count(*) FILTER(WHERE blocked=0)::int unblocked,count(*) FILTER(WHERE joined>=?)::int joined,count(*) FILTER(WHERE blocked<>0)::int blocked FROM users WHERE id<>?",start,actor);
 const active=await first(db,"SELECT count(DISTINCT d.uid)::int learners FROM usage d JOIN users u ON u.id=d.uid AND u.blocked=0 WHERE d.uid<>? AND d.day BETWEEN ? AND ? AND d.spent>0",actor,week,day);
 const series=await all(db,"SELECT d.day,count(*) FILTER(WHERE d.spent>0)::int learners,coalesce(sum(greatest(0,d.spent)),0)::bigint seconds FROM usage d JOIN users u ON u.id=d.uid WHERE u.blocked=0 AND d.uid<>? AND d.day BETWEEN ? AND ? GROUP BY d.day ORDER BY d.day",actor,dates[0],day);
 const exams=await first(db,"SELECT count(*)::int attempts,count(*) FILTER(WHERE score>=threshold)::int passed FROM attempts WHERE uid<>? AND stamp BETWEEN ? AND ?",actor,start,now);
 const units=section==='analytics'?await all(db,"SELECT unit,count(*)::int attempts,count(*) FILTER(WHERE score>=threshold)::int passed FROM attempts WHERE uid<>? AND stamp BETWEEN ? AND ? GROUP BY unit HAVING count(*)>=3 ORDER BY (count(*) FILTER(WHERE score>=threshold))::numeric/count(*),unit LIMIT 20",actor,start,now):[];
 const byDay=new Map(series.map(r=>[r.day,r]));
 return {...counts,...active,...exams,days:dates.map(day=>({day,learners:byDay.get(day)?.learners||0,seconds:Number(byDay.get(day)?.seconds||0)})),units};
}
