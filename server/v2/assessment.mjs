import {localizedUnitTitle} from './lesson-localization.mjs';
import {visibleAssessmentQuestion,localizedReview} from './assessment-localization.mjs';
import {verifiedV2StudyContext} from './study-lease.mjs';
import {assertActiveExam,unitAllowed,activeToolMetadata} from './active-tools.mjs';
import {randomBytes,createHash} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
import {snapshotDigest} from './release-candidate.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const idShape=/^[A-Za-z0-9_-]{1,90}$/;
const tokenShape=/^[a-f0-9]{64}$/;
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const sha=text=>createHash('sha256').update(text).digest('hex');
function parse(raw){try{return JSON.parse(raw)}catch{fail('INVALID_ASSESSMENT_RECORD')}}
export function normalizeExamPolicy(v){
 const x={enabled:true,threshold:70,tries:0,...v};
 if(typeof x.enabled!=='boolean'||!int(x.threshold,1,100)||!int(x.tries,0,100))fail('INVALID_ASSESSMENT_POLICY');
 return {enabled:x.enabled,threshold:x.threshold,tries:x.tries};
}
export function examBank(part,edits){
 if(!Array.isArray(part)||!Array.isArray(edits)||part.length>6000||edits.length>5000)fail('INVALID_QUESTION_BANK');
 const map=new Map();
 for(const l of part){if(!l||!idShape.test(l.id)||map.has(l.id))fail('INVALID_QUESTION_BANK');map.set(l.id,l)}
 for(const r of edits){if(!idShape.test(r.id))fail('INVALID_QUESTION_BANK');const l=parse(r.data);if(l.hidden===true)map.delete(r.id);else map.set(r.id,{...map.get(r.id),...l,id:r.id})}
 const questions=[];
 for(const q of map.values()){
  if(typeof q.q!=='string'||!q.q.trim()||!Array.isArray(q.opts)||q.opts.length!==3||new Set(q.opts).size!==3||!q.opts.every(x=>typeof x==='string'&&x.length<=2000)||!q.opts.includes(q.answer))continue;
  if(q.q.length>8000||typeof q.title!=='string'||q.title.length>160||(q.src!==undefined&&typeof q.src!=='string')||(q.src?.length??0)>8000)fail('QUESTION_SIZE_LIMIT');
  questions.push({id:q.id,title:q.title,question:q.q,code:q.src??'',options:[...q.opts].sort(),answer:q.answer,explanation:typeof q.why==='string'?q.why.slice(0,8000):''});
 }
 if(!questions.length)fail('NO_AVAILABLE_QUESTIONS',404);
 if(questions.length>100||Buffer.byteLength(JSON.stringify(questions))>512000)fail('QUESTION_BANK_LIMIT');
 return questions;
}
export const visibleQuestions=(questions,locale,entries)=>questions.map(q=>visibleAssessmentQuestion(q,locale,entries?.[q.id]));
export function assessAnswers(questions,answers){
 if(!Array.isArray(answers)||answers.length!==questions.length||answers.some(i=>!int(i,0,2)))fail('ANSWER_ALL_QUESTIONS',400);
 const review=questions.map((q,i)=>({id:q.id,title:q.title,ok:q.options[answers[i]]===q.answer,chosen:q.options[answers[i]],answer:q.answer,why:q.explanation}));
 return {score:Math.round(review.filter(r=>r.ok).length*100/review.length),review};
}
export async function verifyStudyActor(tx,{actor,admin,day,now,active=false}){
 if(active)return verifiedV2StudyContext(tx,actor,now);
 if(!admin){const config=await tx.prepare('SELECT enabled FROM v2_access_config WHERE singleton FOR SHARE').first();if(!config||config.enabled!==false)fail('RUNTIME_CHANGED',503)}
 const u=await tx.prepare('SELECT id,blocked,plan,expires,bonus FROM users WHERE id=? FOR UPDATE').bind(actor).first();
 if(!u||u.id!==actor||u.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
 if(admin){
  const owner=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();
  if(!owner||parse(owner.data).uid!==actor)fail('ACCOUNT_UNAVAILABLE',403);
  return;
 }
 const setting=await tx.prepare("SELECT data FROM records WHERE kind='settings' LIMIT 1").first();
 const cfg=setting?parse(setting.data):{minutes:15};
 let minutes=cfg.minutes??15;
 if(u.plan&&Number(u.expires)>now){
  const p=await tx.prepare("SELECT data FROM records WHERE kind='plan' AND id=? FOR SHARE").bind(u.plan).first();
  if(p){const v=parse(p.data);if(v.active===true)minutes=v.minutes}
 }
 if(!int(minutes,0,1440)||!int(Number(u.bonus),0,1440))fail('INVALID_STUDY_ALLOWANCE');
 const limit=(minutes+Number(u.bonus))*60;
 const meter=await tx.prepare('SELECT spent,until FROM usage WHERE uid=? AND day=? FOR SHARE').bind(actor,day).first();
 if(!meter||!int(Number(meter.spent),0,limit)||!int(Number(meter.until),now+1,Number.MAX_SAFE_INTEGER))fail('STUDY_SESSION_REQUIRED',402);
}
async function snapshot(tx,course,unit,access,now){
 const record=await tx.prepare("SELECT data FROM records WHERE kind='exam' AND id=?").bind(String(unit)).first();
 const rawPolicy=record?parse(record.data):{},policy=normalizeExamPolicy(rawPolicy);
 if(!policy.enabled)fail('ASSESSMENT_DISABLED',403);
 const {results:edits}=await tx.prepare("SELECT id,data FROM records WHERE kind='lesson' AND (data::jsonb->>'unit')::int=? ORDER BY id LIMIT 5001").bind(unit).all();
 const questions=examBank(course.parts[unit],edits);
 if(access){const cap=assertActiveExam(access,course,unit,rawPolicy,edits,questions,now);if(cap!==null)policy.tries=policy.tries?Math.min(policy.tries,cap):cap;}
 return {policy,questions,digest:snapshotDigest({unit,policy,questions,release:access?.runtime.engine.id??null,revision:access?.runtime.revision??null})};
}
async function attemptNumber(tx,actor,unit,policy){
 const r=await tx.prepare('SELECT max(attempt) n FROM attempts WHERE uid=? AND unit=?').bind(actor,unit).first();
 const attempt=Number(r?.n??0)+1;if(!int(attempt,1,1000000)||policy.tries&&attempt>policy.tries)fail('ATTEMPT_LIMIT_REACHED');
 return attempt;
}
function validateContext(course,c){
 if(!c||typeof c.actor!=='string'||!c.actor||c.actor.length>256||!int(c.now,1,Number.MAX_SAFE_INTEGER-1800)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(c.day)||!Array.isArray(course?.parts)||!course.parts.length||course.parts.length>500)fail('INVALID_ASSESSMENT_CONTEXT');
}
export async function startAssessment(db,course,ctx,input){
 validateContext(course,ctx);
 if(!input||Object.keys(input).length!==1||!int(input.unit,0,course.parts.length-1))fail('INVALID_UNIT',400);
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const access=await verifyStudyActor(tx,ctx);
  const {questions,policy,digest}=await snapshot(tx,course,input.unit,access,ctx.now);
  const attempt=await attemptNumber(tx,ctx.actor,input.unit,policy),token=randomBytes(32).toString('hex'),expires=ctx.now+1800;
  await tx.prepare("INSERT INTO v2_assessment_challenges(uid,unit,token_hash,bank_digest,attempt,issued_at,expires_at,state) VALUES(?,?,?,?,?,?,?,'open') ON CONFLICT(uid,unit) DO UPDATE SET token_hash=EXCLUDED.token_hash,bank_digest=EXCLUDED.bank_digest,attempt=EXCLUDED.attempt,issued_at=EXCLUDED.issued_at,expires_at=EXCLUDED.expires_at,state='open',submission_digest=NULL,result=NULL").bind(ctx.actor,input.unit,sha(token),digest,attempt,ctx.now,expires).run();
  return {unit:input.unit,token,attempt,threshold:policy.threshold,expiresAt:expires,questions:visibleQuestions(questions,ctx.locale,course.translations?.en?.questions)};
 });
}
export async function submitAssessment(db,course,ctx,input){
 validateContext(course,ctx);
 if(!input||Object.keys(input).length!==2||typeof input.token!=='string'||!tokenShape.test(input.token)||!Array.isArray(input.answers)||input.answers.length>100||input.answers.some(i=>!int(i,0,2)))fail('INVALID_SUBMISSION',400);
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const access=await verifyStudyActor(tx,ctx);
  const c=await tx.prepare('SELECT unit,bank_digest,attempt,expires_at,state,submission_digest,result FROM v2_assessment_challenges WHERE uid=? AND token_hash=? FOR UPDATE').bind(ctx.actor,sha(input.token)).first();
  if(!c||!int(c.unit,0,course.parts.length-1))fail('CHALLENGE_UNAVAILABLE',404);
  const responseDigest=snapshotDigest(input.answers);
  if(access&&!unitAllowed(access,c.unit,['catalog','exams'],ctx.now))fail('UNIT_SCOPE_DENIED',403);
  if(c.state==='settled'){
   if(c.submission_digest!==responseDigest||!c.result)fail('CHALLENGE_ALREADY_SETTLED');
   return {...c.result,replayed:true};
  }
  if(c.state!=='open'||Number(c.expires_at)<=ctx.now)fail('CHALLENGE_EXPIRED');
  const {questions,policy,digest}=await snapshot(tx,course,c.unit,access,ctx.now);
  if(digest!==c.bank_digest)fail('ASSESSMENT_CHANGED');
  const attempt=await attemptNumber(tx,ctx.actor,c.unit,policy);
  if(attempt!==Number(c.attempt))fail('ATTEMPT_CHANGED');
  const result=assessAnswers(questions,input.answers),detail=result.review.map(({id,title,ok})=>({id,title,ok}));
  const inserted=await tx.prepare('INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING attempt').bind(ctx.actor,c.unit,attempt,digest,ctx.now,result.score,policy.threshold,JSON.stringify(detail)).first();
  if(Number(inserted?.attempt)!==attempt)fail('ATTEMPT_CHANGED');
  const receipt={unit:c.unit,attempt,score:result.score,threshold:policy.threshold,passed:result.score>=policy.threshold,review:result.review.map((r,i)=>localizedReview(questions[i],r,ctx.locale,course.translations?.en?.questions?.[r.id]))};
  const updated=await tx.prepare("UPDATE v2_assessment_challenges SET state='settled',submission_digest=?,result=?::jsonb WHERE uid=? AND unit=? AND token_hash=? AND state='open' RETURNING state").bind(responseDigest,JSON.stringify(receipt),ctx.actor,c.unit,sha(input.token)).first();
  if(updated?.state!=='settled')fail('CHALLENGE_CHANGED');
  return {...receipt,replayed:false};
 });
}
export async function assessmentOverview(db,course,actor,locale='ar'){
 const rows=async(sql,...args)=>(await (args.length?db.prepare(sql).bind(...args):db.prepare(sql)).all()).results;
 const settings=await rows("SELECT id,data FROM records WHERE kind='exam' ORDER BY id LIMIT 501");
 const unitTitles=await rows("SELECT id,data::jsonb->'fields'->>0 title FROM records WHERE kind='unit' ORDER BY id LIMIT 501");
 const aggregates=await rows('SELECT unit,count(*)::int attempts,max(attempt)::int last_attempt,max(score)::int best_score,bool_or(score>=threshold) passed FROM attempts WHERE uid=? AND unit>=0 AND unit<? GROUP BY unit ORDER BY unit',actor,course.parts.length);
 const recent=await rows('SELECT unit,attempt,stamp,score,threshold FROM attempts WHERE uid=? ORDER BY stamp DESC,attempt DESC LIMIT 30',actor);
 const units=course.parts.map((_,i)=>{
  const record=settings.find(r=>r.id===String(i)),policy=normalizeExamPolicy(record?parse(record.data):{}),a=aggregates.find(r=>r.unit===i),title=unitTitles.find(r=>r.id===String(i))?.title??localizedUnitTitle(course,i,locale);
  return {unit:i,title:String(title??'').slice(0,160),attempts:a?.attempts??0,lastAttempt:a?.last_attempt??0,bestScore:a?.best_score??null,passed:a?.passed===true,threshold:policy.threshold,tries:policy.tries,enabled:policy.enabled,available:policy.enabled&&(!policy.tries||Number(a?.last_attempt??0)<policy.tries)};
 });
 return {units,recent,totalAttempts:aggregates.reduce((n,a)=>n+Number(a.attempts),0),passedUnits:units.filter(u=>u.passed).length};
}

export async function activeAssessmentOverview(db,course,uid,now,locale='ar'){
 const a=await activeToolMetadata(db,uid,now),state=await assessmentOverview(db,course,uid,locale);
 const units=state.units.filter(u=>unitAllowed(a,u.unit,['catalog','exams'],now)&&a.runtime.engine.examPolicyFingerprints.has(String(u.unit)));
 const limit=a.account.profile?.limits.examAttempts??null;
 for(const u of units){if(limit!==null){u.tries=u.tries?Math.min(u.tries,limit):limit;u.available=u.available&&limit>0&&u.lastAttempt<limit}}
 const ids=new Set(units.map(v=>v.unit));
 return {units,recent:state.recent.filter(r=>ids.has(r.unit)),totalAttempts:units.reduce((n,u)=>n+Number(u.attempts),0),passedUnits:units.filter(u=>u.passed).length};
}
