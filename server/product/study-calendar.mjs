import {datedWindow} from './learner-insights.mjs';
import {DraftPolicyError} from '../v2/draft-policy.mjs';
const fail=(message,status=400)=>{throw new DraftPolicyError(message,status)};
const minutes=v=>Number.isInteger(v)&&v>=0&&v<=1440?v:0;
export function calendarDays(day){
 datedWindow(day,1);const n=Date.parse(day+'T12:00:00Z');return Array.from({length:35},(_,i)=>new Date(n+(i-7)*86400000).toISOString().slice(0,10));
}
export function normalizeCalendarChange(day,v){
 if(!v||Object.keys(v).length!==3||typeof v.day!=='string'||!calendarDays(day).slice(7).includes(v.day)||!Number.isInteger(v.minutes)||v.minutes<0||v.minutes>1440||!Number.isInteger(v.expected)||v.expected<0||v.expected>1440)fail('INVALID_STUDY_PLAN');
 return {day:v.day,minutes:v.minutes,expected:v.expected};
}
export async function readStudyCalendar(db,actor,day){
 if(typeof actor!=='string'||!actor||actor.length>256)fail('ACCOUNT_UNAVAILABLE',403);
 const days=calendarDays(day),user=await db.prepare('SELECT id,blocked FROM users WHERE id=?').bind(actor).first();if(!user||user.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
 const {results:plans}=await db.prepare("SELECT item,value FROM activity WHERE uid=? AND kind='study_plan' AND item BETWEEN ? AND ? ORDER BY item LIMIT 35").bind(actor,days[0],days.at(-1)).all();
 const {results:usage}=await db.prepare("SELECT day,spent FROM usage WHERE uid=? AND day BETWEEN ? AND ? ORDER BY day LIMIT 35").bind(actor,days[0],day).all();
 const plan=new Map(plans.map(r=>[r.item,minutes(Number(r.value))])),actual=new Map(usage.map(r=>[r.day,minutes(Math.floor(Number(r.spent)/60))]));
 return days.map(d=>({day:d,planned:plan.get(d)||0,allocated:actual.get(d)||0,editable:d>=day}));
}
export async function saveStudyCalendar(db,actor,day,now,input){
 const v=normalizeCalendarChange(day,input);if(typeof actor!=='string'||!actor||!Number.isSafeInteger(now)||now<1)fail('ACCOUNT_UNAVAILABLE',403);
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{
  const u=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR UPDATE').bind(actor).first();if(!u||u.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
  const old=await tx.prepare("SELECT value FROM activity WHERE uid=? AND kind='study_plan' AND item=? FOR UPDATE").bind(actor,v.day).first();
  if(minutes(Number(old?.value||0))!==v.expected)fail('STUDY_PLAN_CHANGED',409);
  if(v.minutes===0)await tx.prepare("DELETE FROM activity WHERE uid=? AND kind='study_plan' AND item=?").bind(actor,v.day).run();
  else await tx.prepare("INSERT INTO activity(uid,kind,item,value,stamp) VALUES(?,'study_plan',?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp").bind(actor,v.day,String(v.minutes),now).run();
  return {day:v.day,minutes:v.minutes};
 });
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderStudyCalendar(days,locale){
 const t=(en,ar)=>locale==='en'?en:ar,fmt=new Intl.DateTimeFormat(locale==='en'?'en-GB':'ar-MA',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
 const cards=days.map(d=>'<article class="calendar-day'+(d.editable?' upcoming':' past')+'"><h3>'+esc(fmt.format(new Date(d.day+'T12:00:00Z')))+'</h3><p>'+t('Planned','المخطط')+': <strong>'+d.planned+'</strong> '+t('min','دقيقة')+'</p>'+(d.day<=days[7].day?'<p>'+t('Allocated study','وقت الدراسة المخصص')+': '+d.allocated+' '+t('min','دقيقة')+'</p>':'')+(d.editable?'<form data-calendar-day="'+esc(d.day)+'" data-expected="'+d.planned+'"><label>'+t('Minutes','الدقائق')+'<input name="minutes" type="number" min="0" max="1440" step="1" value="'+d.planned+'" required></label><button class="product-btn primary" type="submit">'+t('Save','حفظ')+'</button><p role="status"></p></form>':'')+'</article>').join('');
 return '<div class="product-dashboard study-calendar" data-study-calendar><header class="product-page-heading"><div><span class="product-eyebrow">HARRAB CLOUD ACADEMY</span><h1>'+t('Study calendar','تقويم الدراسة')+'</h1><p>'+t('Plan the next 28 days and review allocated time. A plan is personal, not a grant of extra study time.','خطط للأيام الـ28 القادمة وراجع وقت الدراسة المخصص. الخطة شخصية ولا تمنح وقت دراسة إضافيًا.')+'</p></div><a class="product-btn" href="/study">'+t('Study hub','مركز الدراسة')+'</a></header><section class="product-panel"><h2>'+t('Your schedule','جدولك')+'</h2><p>'+t('Set 0 minutes to clear a plan. All dates use Africa/Casablanca.','عيّن 0 دقيقة لمسح الخطة. جميع التواريخ بتوقيت إفريقيا/الدار البيضاء.')+'</p><div class="calendar-grid">'+cards+'</div></section></div>';
}
function calendarClient(){const root=document.querySelector('[data-study-calendar]');if(!root)return;const t=(en,ar)=>document.documentElement.lang==='en'?en:ar;for(const f of root.querySelectorAll('[data-calendar-day]'))f.addEventListener('submit',async e=>{e.preventDefault();if(!f.reportValidity())return;const button=f.querySelector('button'),status=f.querySelector('[role=status]');if(button.disabled)return;button.disabled=true;try{const r=await fetch('/api/product/study-calendar',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({day:f.dataset.calendarDay,minutes:Number(f.elements.minutes.value),expected:Number(f.dataset.expected)})});const v=await r.json();if(!r.ok||v.day!==f.dataset.calendarDay||!Number.isInteger(v.minutes))throw Error('NOT_CONFIRMED');f.dataset.expected=String(v.minutes);f.closest('.calendar-day').querySelector('strong').textContent=String(v.minutes);status.textContent=t('Saved','تم الحفظ');button.disabled=false}catch{status.textContent=t('Not confirmed. Refresh before retrying.','لم يتأكد الحفظ. حدّث الصفحة قبل المحاولة.')}})}
export const studyCalendarScript='('+calendarClient.toString()+')();';
export const studyCalendarCSS='.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.45rem}.studio-main .calendar-day{padding:.65rem!important;min-width:0;border-radius:10px;border:1px solid var(--studio-line);background:var(--studio-surface);display:grid;gap:.4rem;align-content:start}.calendar-day h3{font-size:.85rem;margin:0!important}.calendar-day p{font-size:.72rem;margin:0!important;overflow-wrap:anywhere}.calendar-day strong{font-size:.9rem!important}.calendar-day form{display:grid;gap:.4rem;font-size:.75rem}.calendar-day label{display:grid;gap:.25rem}.calendar-day input{width:100%;min-width:0;min-height:44px}.calendar-day .product-btn{width:100%;font-size:.75rem}.calendar-day.past{background:var(--studio-bg)}@media(max-width:1100px){.calendar-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:650px){.calendar-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}';
