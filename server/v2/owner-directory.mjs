import {DraftPolicyError} from './draft-policy.mjs';
const deny=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const uid=/^[A-Za-z0-9_-]{1,256}$/;
const date=/^\d{4}-\d{2}-\d{2}$/;
const completeRecord=(row)=>row&&typeof row==='object';
export function encodeStudentCursor(row){
 if(!row||!Number.isSafeInteger(row.joined)||row.joined<0||row.joined>2147483647||typeof row.id!=='string'||!uid.test(row.id))deny('INVALID_CURSOR');
 return Buffer.from(JSON.stringify([row.joined,row.id])).toString('base64url');
}
export function decodeStudentCursor(value){
 if(typeof value!=='string'||! /^[A-Za-z0-9_-]{1,600}$/.test(value))deny('INVALID_CURSOR');
 let data;try{data=JSON.parse(Buffer.from(value,'base64url').toString('utf8'))}catch{deny('INVALID_CURSOR')}
 if(!Array.isArray(data)||data.length!==2||!Number.isSafeInteger(data[0])||data[0]<0||data[0]>2147483647||typeof data[1]!=='string'||!uid.test(data[1]))deny('INVALID_CURSOR');
 const row={joined:data[0],id:data[1]};if(encodeStudentCursor(row)!==value)deny('INVALID_CURSOR');return row;
}
export function studentDirectoryQuery(params){
 if(!(params instanceof URLSearchParams))deny('INVALID_DIRECTORY_QUERY');
 for(const key of params.keys())if(!['q','cursor','limit','lang'].includes(key)||params.getAll(key).length!==1)deny('INVALID_DIRECTORY_QUERY');
 const q=(params.get('q')??'').trim(),limit=params.get('limit')??'25';
 if(q.length>120||/[\u0000-\u001f\u007f]/.test(q)||! /^(?:[1-9]|[1-4][0-9]|50)$/.test(limit))deny('INVALID_DIRECTORY_QUERY');
 const cursor=params.has('cursor')?decodeStudentCursor(params.get('cursor')):null;
 return {q,limit:Number(limit),cursor};
}
function checkOwnerView(ownerUid,day){
 if(typeof ownerUid!=='string'||!uid.test(ownerUid)||typeof day!=='string'||!date.test(day))deny('INVALID_OWNER_CONTEXT',403);
}
const projection=`SELECT u.id,u.email,u.joined,u.blocked,u.plan,u.expires,u.request,u.bonus,coalesce(usage.spent,0) AS study_seconds,
 p.data::jsonb->>'name' AS legacy_plan_name,
 r.profile_key,r.mode,r.state AS review_state,r.revision AS review_revision,r.duration_days AS review_duration,r.preserved_expiry,
 r.legacy_plan AS review_legacy_plan,r.legacy_expires AS review_legacy_expires,r.legacy_request AS review_legacy_request,r.legacy_blocked AS review_legacy_blocked
 FROM users u LEFT JOIN usage ON usage.uid=u.id AND usage.day=?
 LEFT JOIN records p ON p.kind='plan' AND p.id=u.plan
 LEFT JOIN v2_enrollment_reviews r ON r.uid=u.id`;
export async function readStudentDirectory(db,ownerUid,day,params){
 checkOwnerView(ownerUid,day);
 const {q,limit,cursor}=studentDirectoryQuery(params);
 let where=' WHERE u.id<>?';const args=[day,ownerUid];
 if(q){where+=' AND strpos(lower(u.email),lower(?))>0';args.push(q)}
 if(cursor){where+=' AND (u.joined<? OR (u.joined=? AND u.id<?))';args.push(cursor.joined,cursor.joined,cursor.id)}
 args.push(limit+1);
 const {results}=await db.prepare(projection+where+' ORDER BY u.joined DESC,u.id DESC LIMIT ?').bind(...args).all();
 return {students:results.slice(0,limit),limit,q,nextCursor:results.length>limit?encodeStudentCursor(results[limit-1]):null};
}
export async function readStudentReview(db,ownerUid,day,studentId){
 checkOwnerView(ownerUid,day);
 if(typeof studentId!=='string'||!uid.test(studentId)||studentId===ownerUid)deny('STUDENT_UNAVAILABLE',404);
 const student=await db.prepare(projection+' WHERE u.id<>? AND u.id=? LIMIT 1').bind(day,ownerUid,studentId).first();
 if(!student)deny('STUDENT_UNAVAILABLE',404);
 const {results:profiles}=await db.prepare(`SELECT p.profile_key,p.plan_id,p.draft_plan_id,cp.name AS draft_name,lr.data::jsonb->>'name' AS legacy_name
 FROM v2_entitlement_profiles p
 LEFT JOIN v2_plan_drafts cp ON cp.id=p.draft_plan_id
 LEFT JOIN records lr ON lr.kind='plan' AND lr.id=p.plan_id
 WHERE p.published=false AND (p.profile_key='free' OR (cp.id IS NOT NULL AND cp.archived=false) OR (lr.id IS NOT NULL AND lr.data::jsonb->>'active'='true'))
 ORDER BY p.profile_key`).all();
 const stale=student.review_revision!=null&&(student.plan!==student.review_legacy_plan||student.expires!==student.review_legacy_expires||student.request!==student.review_legacy_request||student.blocked!==student.review_legacy_blocked);
 return {student,profiles,stale};
}
export async function readOwnerOverview(db,ownerUid,day,now){
 checkOwnerView(ownerUid,day);
 if(!Number.isSafeInteger(now)||now<0)deny('INVALID_CLOCK');
 const metrics=await db.prepare(`SELECT count(*)::int students,
 count(*) FILTER(WHERE u.blocked=0)::int active_students,
 count(*) FILTER(WHERE u.blocked<>0)::int blocked_students,
 count(*) FILTER(WHERE u.blocked=0 AND u.plan<>'' AND u.expires>? AND p.data::jsonb->>'active'='true')::int active_paid,
 count(*) FILTER(WHERE u.blocked=0 AND u.request<>'')::int pending_requests,
 coalesce(sum(d.spent),0)::bigint study_seconds
 FROM users u LEFT JOIN records p ON p.kind='plan' AND p.id=u.plan
 LEFT JOIN usage d ON d.uid=u.id AND d.day=? WHERE u.id<>?`).bind(now,day,ownerUid).first();
 const v2=await db.prepare(`SELECT (SELECT count(*)::int FROM v2_plan_drafts WHERE archived=false) commercial_drafts,
 (SELECT count(*)::int FROM v2_entitlement_profiles WHERE published=false) policy_drafts,
 (SELECT count(*)::int FROM v2_enrollment_reviews WHERE state='draft') enrollment_drafts,
 (SELECT enabled FROM v2_access_config WHERE singleton) enabled`).first();
 if(!completeRecord(metrics)||!completeRecord(v2)||typeof v2.enabled!=='boolean')deny('OVERVIEW_UNAVAILABLE',503);
 if(v2.enabled){
  const actual=await db.prepare("SELECT count(*) FILTER(WHERE a.mode='native' AND a.expires_at>? AND u.blocked=0)::int paid,(SELECT count(*)::int FROM v2_subscription_requests q JOIN users su ON su.id=q.uid WHERE q.state='pending' AND su.blocked=0) pending FROM v2_student_assignments a JOIN users u ON u.id=a.uid").bind(now).first();
  metrics.active_paid+=Number(actual.paid);metrics.pending_requests=Number(actual.pending);
 }
 return {metrics,v2,day};
}
