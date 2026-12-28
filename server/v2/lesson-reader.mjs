import {DraftPolicyError} from './draft-policy.mjs';
import {currentLessonInventory} from './curriculum-draft.mjs';
const idShape=/^[A-Za-z0-9_-]{1,90}$/;
const fail=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const clipped=(v,limit=12000)=>typeof v==='string'?v.slice(0,limit):'';
export function validateLessonId(value){if(typeof value!=='string'||!idShape.test(value))fail('INVALID_LESSON_ID');return value}
export function projectLesson(lesson,id){
 validateLessonId(id);
 if(!lesson||lesson.id!==id||lesson.hidden||typeof lesson.title!=='string'||!lesson.title.trim())fail('LESSON_UNAVAILABLE',404);
 // Explicit display fields only. No solution, quiz answers, tests, hidden cases or learner data.
 return {id,title:clipped(lesson.title,160),info:clipped(lesson.info),depth:clipped(lesson.depth),tip:clipped(lesson.tip),code:clipped(lesson.src,8000),output:clipped(lesson.out,8000),task:clipped(lesson.task),starter:clipped(lesson.starter,8000)};
}
export function readerCatalog(parts,units,edits,unitEdits,activity){
 const inventory=currentLessonInventory(parts,edits).filter(x=>!x.hidden);
 const known=new Set(inventory.map(l=>l.id));
 const done=new Set(activity.filter(r=>r.kind==='done'&&r.value==='1'&&known.has(r.item)).map(r=>r.item));
 const last=activity.find(r=>r.kind==='last'&&r.item==='current'&&known.has(r.value))?.value??null;
 const map=new Map(unitEdits.filter(r=>/^(0|[1-9][0-9]*)$/.test(r.id)).map(r=>[Number(r.id),r.title]));
 return {units:parts.map((part,i)=>{
  const order=new Map(part.map((l,j)=>[l.id,j]));
  return {index:i,title:clipped(map.get(i)??units?.[i]?.[0],160),lessons:inventory.filter(l=>l.unit===i).sort((a,b)=>(order.get(a.id)??1e6)-(order.get(b.id)??1e6)||a.id.localeCompare(b.id,undefined,{numeric:true})).map(l=>({id:l.id,title:l.title,done:done.has(l.id)}))};
 }).filter(u=>u.lessons.length),last};
}
export function validateReaderProgress(v){
 if(!v||Object.keys(v).length!==2||!['last','complete','uncomplete'].includes(v.action))fail('INVALID_PROGRESS_REQUEST');
 return {id:validateLessonId(v.id),action:v.action};
}
