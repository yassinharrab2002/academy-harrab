// Bounded process-only authentication counters. No account, IP, credential or token is stored.
const events=new Set(['login_success','login_invalid','login_throttled','login_factor_denied','login_blocked']);
const buckets=new Map();
export function noteAuthEvent(kind,now=Date.now()){
 if(!events.has(kind)||!Number.isFinite(now)||now<0)return;const hour=Math.floor(now/3600000);
 for(const h of buckets.keys())if(h<hour-23||h>hour)buckets.delete(h);
 let b=buckets.get(hour);if(!b){b=Object.create(null);buckets.set(hour,b)}
 b[kind]=Math.min(100000000,(b[kind]||0)+1);
}
export function authObservationSummary(now=Date.now()){
 const hour=Math.floor(now/3600000),counts=Object.fromEntries([...events].map(k=>[k,0]));
 for(const [h,b] of buckets)if(h>=hour-23&&h<=hour)for(const k of events)counts[k]+=(b[k]||0);
 return {windowHours:24,processOnly:true,...counts};
}
