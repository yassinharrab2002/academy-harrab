import {lessonLanguage} from './lesson-localization.mjs';
import {DraftPolicyError} from './draft-policy.mjs';
import {readRuntimeConfig,runtimeAccount,runtimeDecision,resolveResource} from './runtime-access.mjs';
import {verifiedV2StudyContext,studyBounds,allowanceBudget} from './study-lease.mjs';
import {legacyLessonFingerprint} from './release-candidate.mjs';
import {projectLesson,validateLessonId,validateReaderProgress} from './lesson-reader.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const title=(n,locale)=>String((locale==='en'?n.title_en:n.title_ar)||n.title_ar||n.title_en||'').slice(0,160);
const ordered=(a,b)=>a.position-b.position||a.id.localeCompare(b.id);
const progressKey=n=>n.source_lesson_id??n.id;
function engineReady(engine){if(!engine||engine.schema!==2)fail('RELEASE_CONTENT_FINGERPRINT_REQUIRED',503)}
export function scopedCurriculum(engine,account,restrictions,now,locale,activity=[]){
 engineReady(engine);
 const done=new Set(activity.filter(r=>r.kind==='done'&&r.value==='1').map(r=>r.item));
 const practiced=new Set(activity.filter(r=>r.kind==='practice'&&r.value==='1').map(r=>r.item));
 const last=activity.find(r=>r.kind==='last'&&r.item==='current')?.value;
 const all=[...engine.nodes.values()],units=[],byParent=new Map();for(const n of all){if(!byParent.has(n.parent_id))byParent.set(n.parent_id,[]);byParent.get(n.parent_id).push(n)}
 const children=(parent,kind)=>(byParent.get(parent)||[]).filter(n=>n.kind===kind).sort(ordered);
 const allowed=(feature,n)=>runtimeDecision(engine,account,restrictions,feature,n.kind,n.id,now).allowed;
 for(const course of children(null,'course')){
  for(const track of children(course.id,'track')){
   if(!allowed('catalog',track))continue;
   for(const unit of children(track.id,'unit')){
    const lessons=children(unit.id,'lesson').map(n=>({id:n.id,title:title(n,locale),done:done.has(progressKey(n)),practiced:practiced.has(progressKey(n)),canRead:allowed('lesson_read',n)}));
    if(!lessons.length)continue;
    const completed=lessons.filter(l=>l.done).length;
    units.push({index:units.length,nodeId:unit.id,trackId:track.id,title:title(track,locale)+' · '+title(unit,locale),lessons,completed,status:completed===lessons.length?'complete':completed||lessons.some(l=>l.practiced)?'in_progress':'not_started'});
   }
  }
 }
 const flat=units.flatMap(u=>u.lessons.map(l=>({...l,unit:u.index,unitTitle:u.title})));
 const lastNode=resolveResource(engine,'lesson',last),lastId=flat.find(l=>l.id===lastNode?.id&&l.canRead)?.id??null;
 return {units,last:lastId,total:flat.length,completed:flat.filter(l=>l.done).length,practiced:flat.filter(l=>l.practiced).length,next:flat.find(l=>l.id===lastId&&!l.done&&l.canRead)??flat.find(l=>!l.done&&l.canRead)??flat.find(l=>l.canRead)??null,canStudy:flat.some(l=>l.canRead)};
}
export function activeLessonView(engine,n,base,edit,locale,translation){
 engineReady(engine);
 if(!n||n.kind!=='lesson')fail('LESSON_UNAVAILABLE',404);
 let old=null;
 if(n.source_lesson_id!==null){
  const actual=legacyLessonFingerprint(base,edit);
  if(actual!==engine.legacyFingerprints.get(n.source_lesson_id)||edit?.hidden===true||!base&&!edit)fail('LEGACY_LESSON_CHANGED',409);
  old=projectLesson({...base,...edit,id:n.source_lesson_id},n.source_lesson_id,locale,edit?null:translation);
 }
 const choose=(ar,en)=>String((locale==='en'?en:ar)||ar||en||'');
 const result={id:n.id,title:locale==='en'?(n.title_en||old?.title||title(n,locale)):title(n,locale),info:(locale==='en'?n.body_en:n.body_ar)||old?.info||choose(n.body_ar,n.body_en),depth:old?.depth||'',tip:old?.tip||'',code:n.example_code||old?.code||'',output:old?.output||'',task:(locale==='en'?n.exercise_en:n.exercise_ar)||old?.task||choose(n.exercise_ar,n.exercise_en),starter:old?.starter||''};
 const languages=Object.fromEntries(['title','info','depth','tip','task'].map(k=>[k,lessonLanguage(result[k])]));
 return {...result,languages,translationFallback:locale==='en'&&Object.entries(languages).some(([k,v])=>result[k]&&v==='ar')};
}
const queryRows=async(tx,sql,...args)=>(await (args.length?tx.prepare(sql).bind(...args):tx.prepare(sql)).all()).results;
const txFn=(db,fn)=>{if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);return db.withTransaction(fn)};
async function activityRows(tx,uid){return queryRows(tx,"SELECT kind,item,value,stamp FROM activity WHERE uid=? AND kind IN ('done','practice','last','goal') ORDER BY stamp DESC,item LIMIT 12003",uid)}
export async function metadataContext(tx,uid,now){
 const held=await tx.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR SHARE').first();
 const runtime=await readRuntimeConfig(tx);
 if(!held||!runtime.enabled||Number(held.revision)!==runtime.revision)fail('RUNTIME_CHANGED',503);
 engineReady(runtime.engine);
 const user=await tx.prepare('SELECT id,blocked,plan,expires FROM users WHERE id=? FOR SHARE').bind(uid).first();
 if(!user||user.id!==uid||user.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
 const {account,restrictions}=await runtimeAccount(tx,runtime.engine,user,now);
 return {runtime,account,restrictions};
}
export async function activeLearningSummary(db,uid,now,locale){
 return txFn(db,async tx=>{
  const c=await metadataContext(tx,uid,now),base=studyBounds(now),activity=await activityRows(tx,uid);
  const model=scopedCurriculum(c.runtime.engine,c.account,c.restrictions,now,locale,activity);
  const today=await tx.prepare('SELECT spent FROM usage WHERE uid=? AND day=?').bind(uid,base.day).first();
  const month=await tx.prepare('SELECT coalesce(sum(spent),0)::bigint total FROM usage WHERE uid=? AND day>=? AND day<?').bind(uid,base.monthStart,base.monthEnd).first();
  const daily=Number(today?.spent??0),monthly=Number(month?.total??0),budget=c.account.profile?allowanceBudget(c.account.profile,daily,monthly):{daily:0,monthly:0,remaining:0};
  const dates=Array.from({length:7},(_,i)=>new Date(Date.parse(base.day+'T12:00:00Z')-(6-i)*86400000).toISOString().slice(0,10));
  const usage=await queryRows(tx,'SELECT day,spent seconds FROM usage WHERE uid=? AND day BETWEEN ? AND ? ORDER BY day',uid,dates[0],base.day);
  const week=dates.map(day=>({day,seconds:Number(usage.find(r=>r.day===day)?.seconds??0)}));
  const permittedUnits=new Set(model.units.map(u=>u.nodeId)),legacyUnits=[...c.runtime.engine.units].filter(([_,n])=>permittedUnits.has(n.id)).map(([i])=>Number(i));
  const exams=await queryRows(tx,'SELECT unit,count(*)::int attempts,bool_or(score>=threshold) passed FROM attempts WHERE uid=? GROUP BY unit',uid);
  const eligible=exams.filter(x=>legacyUnits.includes(x.unit)),goal=Number(activity.find(r=>r.kind==='goal'&&r.item==='weekly')?.value);
  const any=features=>c.runtime.engine.tracks.some(t=>features.every(k=>runtimeDecision(c.runtime.engine,c.account,c.restrictions,k,'track',t.id,now).allowed)),mapped=features=>[...c.runtime.engine.units.keys()].some(id=>features.every(k=>runtimeDecision(c.runtime.engine,c.account,c.restrictions,k,'legacy_unit',id,now).allowed));
 const skillEvidence=eligible.flatMap(r=>{const mapped=c.runtime.engine.units.get(String(r.unit)),unit=model.units.find(u=>u.nodeId===mapped?.id);return unit&&runtimeDecision(c.runtime.engine,c.account,c.restrictions,'exams','legacy_unit',String(r.unit),now).allowed?[{title:unit.title,attempts:r.attempts,passed:r.passed===true}]:[]});
 const availableTools=['/help','/study','/certificates',...(any(['catalog','lesson_read'])?['/library']:[]),...(any(['catalog','lab'])?['/lab']:[]),...(mapped(['catalog','exams'])?['/exams']:[]),...(mapped(['catalog','projects','lab'])?['/portfolio']:[])];
 return {...model,skillEvidence,partialRuntime:true,availableTools,percent:model.total?Math.round(model.completed/model.total*100):0,completeUnits:model.units.filter(u=>u.status==='complete').length,day:base.day,admin:false,plan:c.account.key==='free'?null:c.account.key??null,accountReason:c.account.reason??null,daily:{limitSeconds:c.account.profile?.limits.dailyMinutes===null?null:(c.account.profile?.limits.dailyMinutes??0)*60,spentSeconds:daily,remainingSeconds:budget.daily===null?null:Math.max(0,budget.daily),monthlyRemaining:budget.monthly===null?null:Math.max(0,budget.monthly),effectiveRemaining:budget.remaining===null?null:Math.max(0,budget.remaining)},week,weekMinutes:Math.floor(week.reduce((n,x)=>n+x.seconds,0)/60),goal:Number.isInteger(goal)&&goal>0&&goal<=10080?goal:null,assessment:{attempts:eligible.reduce((n,r)=>n+r.attempts,0),passedUnits:eligible.filter(r=>r.passed).length},canStudy:model.canStudy&&(budget.remaining===null||budget.remaining>0)};
 });
}
export async function activeReaderCatalog(db,uid,now,locale){
 return txFn(db,async tx=>{
  const c=await verifiedV2StudyContext(tx,uid,now);
  const model=scopedCurriculum(c.runtime.engine,c.account,c.restrictions,now,locale,await activityRows(tx,uid));
  return {units:model.units.map(u=>({index:u.index,title:u.title,lessons:u.lessons.map(({id,title,done,canRead})=>({id,title,done,canRead}))})),last:model.last};
 });
}
async function authorizeLesson(tx,ctx,lessonId,now,extra=[]){
 const c=await verifiedV2StudyContext(tx,ctx.uid,now),engine=c.runtime.engine;engineReady(engine);
 const node=resolveResource(engine,'lesson',validateLessonId(lessonId));
 if(!node)fail('LESSON_UNAVAILABLE',404);
 for(const feature of ['catalog','lesson_read',...extra]){
  const d=runtimeDecision(engine,c.account,c.restrictions,feature,'lesson',node.id,now);
  if(!d.allowed)fail(d.reason,403);
 }
 return {c,node};
}
async function legacyContent(tx,course,node){
 let source=null,edit=null;
 if(node.source_lesson_id!==null){source=course.parts.flat().find(l=>l.id===node.source_lesson_id)??null;const r=await tx.prepare("SELECT data FROM records WHERE kind='lesson' AND id=? FOR SHARE").bind(node.source_lesson_id).first();if(r)try{edit=JSON.parse(r.data)}catch{fail('LEGACY_LESSON_CHANGED')}}
 return {source,edit};
}
export async function activeReaderLesson(db,course,uid,id,now,locale,extra=[]){
 return txFn(db,async tx=>{
  const {c,node}=await authorizeLesson(tx,{uid},id,now,extra);
  const {source,edit}=await legacyContent(tx,course,node);
  return {...activeLessonView(c.runtime.engine,node,source,edit,locale,course.translations?.en?.lessons?.[node.source_lesson_id]),canDownload:runtimeDecision(c.runtime.engine,c.account,c.restrictions,'downloads','lesson',node.id,now).allowed};
 });
}
export async function activeReaderProgress(db,course,uid,body,now){
 const input=validateReaderProgress(body);
 return txFn(db,async tx=>{
  const {c,node}=await authorizeLesson(tx,{uid},input.id,now),key=progressKey(node);
  if(node.source_lesson_id!==null){const {source,edit}=await legacyContent(tx,course,node);activeLessonView(c.runtime.engine,node,source,edit,'ar')}
  if(input.action==='uncomplete')await tx.prepare("DELETE FROM activity WHERE uid=? AND kind='done' AND item=?").bind(uid,key).run();
  else await tx.prepare('INSERT INTO activity VALUES(?,?,?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp').bind(uid,input.action==='last'?'last':'done',input.action==='last'?'current':key,input.action==='last'?key:'1',now).run();
  return {success:true};
 });
}
