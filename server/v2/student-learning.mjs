import {englishTranslation,localizedUnitTitle} from './lesson-localization.mjs';
import {currentLessonInventory} from './curriculum-draft.mjs';
const bounded=(v,max=1e9)=>Number.isSafeInteger(Number(v))&&Number(v)>=0?Math.min(Number(v),max):0;
const title=(v,n=160)=>String(v??'').trim().slice(0,n);
export function buildLearningModel({parts,unitTitles,edits,activity,days,limit,spent,admin,plan,assessment,day}){
 const inventory=currentLessonInventory(parts,edits),visible=inventory.filter(l=>!l.hidden);
 const seen=new Set(visible.map(l=>l.id)),done=new Set(activity.filter(r=>r.kind==='done'&&r.value==='1'&&seen.has(r.item)).map(r=>r.item)),practiced=new Set(activity.filter(r=>r.kind==='practice'&&r.value==='1'&&seen.has(r.item)).map(r=>r.item));
 const last=activity.find(r=>r.kind==='last'&&r.item==='current'&&seen.has(r.value))?.value;
 const units=parts.map((part,i)=>{
  const rank=new Map(part.map((l,j)=>[l.id,j]));
  const lessons=visible.filter(l=>l.unit===i).sort((a,b)=>(rank.get(a.id)??1e6)-(rank.get(b.id)??1e6)||a.id.localeCompare(b.id,undefined,{numeric:true})).map(l=>({id:l.id,title:l.title,done:done.has(l.id),practiced:practiced.has(l.id)}));
  const completed=lessons.filter(l=>l.done).length;
  return {index:i,title:title(unitTitles[i]),lessons,completed,status:completed===lessons.length?'complete':completed||lessons.some(l=>l.practiced||l.id===last)?'in_progress':'not_started'};
 }).filter(u=>u.lessons.length);
 const ordered=units.flatMap(u=>u.lessons.map(l=>({...l,unit:u.index,unitTitle:u.title})));
 const next=ordered.find(l=>l.id===last&&!l.done)??ordered.find(l=>!l.done)??null;
 const maxSeconds=bounded(limit,2678400),used=bounded(spent,2678400);
 const week=days.slice(0,7).map(d=>({day:String(d.day),seconds:bounded(d.seconds,86400)}));
 const weekMinutes=Math.floor(week.reduce((n,x)=>n+x.seconds,0)/60);
 const rawGoal=Number(activity.find(x=>x.kind==='goal'&&x.item==='weekly')?.value),goal=Number.isSafeInteger(rawGoal)&&rawGoal>=1&&rawGoal<=10080?rawGoal:null;
 return {day,units,total:visible.length,completed:done.size,practiced:practiced.size,completeUnits:units.filter(u=>u.status==='complete').length,percent:visible.length?Math.round(done.size/visible.length*100):0,next,admin:admin===true,plan:plan?title(plan.name,80):null,daily:{limitSeconds:maxSeconds,spentSeconds:used,remainingSeconds:Math.max(0,maxSeconds-used)},week,weekMinutes,goal,assessment:{attempts:bounded(assessment?.attempts),passedUnits:Math.min(parts.length,bounded(assessment?.passed_units))}};
}
export async function readLearningModel(db,{id,course,limit,admin,plan,day,spent,locale='ar'}){
 const rows=async(sql,...args)=>(await (args.length?db.prepare(sql).bind(...args):db.prepare(sql)).all()).results;
 const edits=await rows("SELECT id,data::jsonb->>'title' title,(data::jsonb->>'unit')::int unit,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='lesson' ORDER BY id LIMIT 5001");
 const titleEdits=await rows("SELECT id,data::jsonb->'fields'->>0 title FROM records WHERE kind='unit' ORDER BY id LIMIT 501");
 const unitTitles=course.parts.map((_,i)=>title(localizedUnitTitle(course,i,locale)));
 for(const e of titleEdits)if(/^(0|[1-9][0-9]*)$/.test(e.id)&&Number(e.id)<unitTitles.length)unitTitles[Number(e.id)]=title(e.title);
 // These activity kinds are bounded by the visible curriculum and one weekly goal/last marker.
 // Do not read notes, source code, answers, drafts or another account's activity.
 const activity=await rows("SELECT kind,item,value,stamp FROM activity WHERE uid=? AND kind IN ('done','practice','last','goal') ORDER BY stamp DESC,item LIMIT 12003",id);
 const dayList=Array.from({length:7},(_,i)=>new Date(Date.parse(day+'T12:00:00Z')-(6-i)*86400000).toISOString().slice(0,10));
 const usage=await rows('SELECT day,spent seconds FROM usage WHERE uid=? AND day BETWEEN ? AND ? ORDER BY day',id,dayList[0],day);
 const days=dayList.map(d=>usage.find(x=>x.day===d)??{day:d,seconds:0});
 const assessment=await db.prepare('SELECT count(*)::int attempts,count(DISTINCT unit) FILTER (WHERE score>=threshold)::int passed_units FROM attempts WHERE uid=? AND unit>=0 AND unit<?').bind(id,course.parts.length).first();
 const exams=await rows('SELECT unit,count(*)::int attempts,bool_or(score>=threshold) passed FROM attempts WHERE uid=? AND unit>=0 AND unit<? GROUP BY unit ORDER BY unit',id,course.parts.length);
 const parts=locale==='en'?course.parts.map(part=>part.map(l=>({...l,title:englishTranslation(l,course.translations?.en?.lessons?.[l.id])?.title??l.title}))):course.parts;
 const model=buildLearningModel({parts,unitTitles,edits,activity,days,limit,spent,admin,plan,assessment,day});
 return {...model,skillEvidence:exams.flatMap(r=>{const unit=model.units.find(u=>u.index===r.unit);return unit?[{title:unit.title,attempts:r.attempts,passed:r.passed===true}]:[]})};
}
