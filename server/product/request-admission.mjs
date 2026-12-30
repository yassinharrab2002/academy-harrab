/**
 * Process-local admission for authenticated Academy API work.
 * Existing authentication, authorization, body limits and usage quotas remain authoritative.
 * Observation logs only aggregate decisions; enforcement is an explicit runtime choice.
 */
export const DEFAULT_ADMISSION_POLICY=Object.freeze({read:240,write:120});
const WINDOW_MS=60_000;
export function createAcademyApiAdmission({mode='observe',policy=DEFAULT_ADMISSION_POLICY,maxKeys=4096,clock=()=>performance.now()}={}){
 if(!['observe','enforce'].includes(mode))throw new Error('INVALID_ADMISSION_MODE');
 if(!Number.isSafeInteger(maxKeys)||maxKeys<2)throw new Error('INVALID_ADMISSION_CAPACITY');
 for(const k of ['read','write'])if(!Number.isSafeInteger(policy[k])||policy[k]<1)throw new Error('INVALID_ADMISSION_POLICY');
 const budgets={read:policy.read,write:policy.write};
 const buckets=new Map();let lastSweep=Number.NEGATIVE_INFINITY;
 const stats={read:{admitted:0,wouldDeny:0,denied:0},write:{admitted:0,wouldDeny:0,denied:0}};
 function sweep(now){for(const [key,b] of buckets)if(b.until<=now)buckets.delete(key);lastSweep=now}
 function decision(category,limited,retryAfterSeconds=0){
  const s=stats[category];
  if(limited){s.wouldDeny++;if(mode==='enforce'){s.denied++;return {allowed:false,limited:true,retryAfterSeconds,category};}}
  s.admitted++;
  return {allowed:true,limited,retryAfterSeconds,category};
 }
 return {
  admit({actorId,method,pathname}){
   // Identity has been resolved by the existing server-side session lookup.
   if(actorId===null||actorId===undefined||!pathname.startsWith('/api/'))return {allowed:true,limited:false,applied:false};
   const category=method==='POST'?'write':'read';
   const actor=String(actorId);
   if(!actor||actor.length>128)return decision(category,true,60);
   const now=clock();
   if(now-lastSweep>=WINDOW_MS)sweep(now);
   const key=JSON.stringify([actor,category]);
   let bucket=buckets.get(key);
   if(bucket&&bucket.until<=now){buckets.delete(key);bucket=undefined}
   if(!bucket){
    if(buckets.size>=maxKeys)sweep(now);
    if(buckets.size>=maxKeys)return decision(category,true,60);
    bucket={count:0,until:now+WINDOW_MS};buckets.set(key,bucket);
   }
   if(bucket.count>=budgets[category])return decision(category,true,Math.max(1,Math.ceil((bucket.until-now)/1000)));
   bucket.count++;
   return decision(category,false);
  },
  snapshotAndReset(){
   const snapshot={mode,read:{...stats.read},write:{...stats.write}};
   for(const category of ['read','write'])stats[category]={admitted:0,wouldDeny:0,denied:0};
   return snapshot;
  }
 };
}
export function academyAdmissionReply(locale,retryAfterSeconds){
 const message=locale==='ar'?'طلبات كثيرة. يرجى المحاولة لاحقاً.':'Too many requests. Please try again later.';
 return Response.json({message},{status:429,headers:{'Retry-After':String(Math.max(1,Math.ceil(retryAfterSeconds))),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}});
}
