/** P01: bounded and account-scoped learning insights. Usage represents allocated
 * study time, not authenticated evidence of continuous attention. XP is a
 * transparent formula over existing recorded progress, never a credential.
 */
export const HISTORY_DAYS=84;
const iso=/^\d{4}-\d{2}-\d{2}$/;
const count=v=>Number.isSafeInteger(Number(v))&&Number(v)>=0?Math.min(Number(v),1000000):0;
function dayNumber(day){if(typeof day!=='string'||!iso.test(day))throw Error('Invalid study date');const n=Date.parse(day+'T12:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==day)throw Error('Invalid study date');return n}
export function datedWindow(day,n=HISTORY_DAYS){
 if(!Number.isInteger(n)||n<1||n>HISTORY_DAYS)throw Error('Invalid activity window');
 const end=dayNumber(day);return Array.from({length:n},(_,i)=>new Date(end-(n-i-1)*86400000).toISOString().slice(0,10));
}
export function learnerInsights(day,rows,learning){
 const window=datedWindow(day),values=new Map();
 for(const row of rows||[]){if(!window.includes(row.day))continue;const n=Math.min(count(row.seconds),86400);values.set(row.day,Math.max(n,values.get(row.day)||0))}
 const days=window.map(d=>({day:d,seconds:values.get(d)||0})),activeDays=days.filter(d=>d.seconds>0).length;
 let end=days.length-1;if(days[end].seconds===0)end--;let streak=0;while(end>=0&&days[end].seconds>0){streak++;end--}
 const completed=count(learning?.completed),practiced=count(learning?.practiced),passed=count(learning?.assessment?.passedUnits);
 const xp=completed*10+practiced*5+passed*50;
 const recommendations=(learning?.units||[]).flatMap(u=>u.lessons.filter(l=>!l.done&&l.canRead!==false).map(l=>({id:l.id,title:l.title,unit:u.title}))).filter(l=>l.id!==learning?.next?.id).slice(0,3);
 return {days,streak,streakCapped:streak===HISTORY_DAYS,activeDays,minutes:Math.floor(days.reduce((sum,d)=>sum+d.seconds,0)/60),xp,xpBreakdown:{completed,practiced,passed},recommendations};
}
export async function readLearnerInsights(db,{id,day,learning}){
 if(typeof id!=='string'||!id||id.length>256)throw Error('Missing authorized learner');
 const window=datedWindow(day);
 const {results}=await db.prepare('SELECT day,spent seconds FROM usage WHERE uid=? AND day BETWEEN ? AND ? ORDER BY day LIMIT 84').bind(id,window[0],day).all();
 return learnerInsights(day,results,learning);
}
