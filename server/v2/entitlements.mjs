/** Academy 2.0: server-side policy primitives. Never import into an untrusted client. */
export const FEATURE_CATALOG=Object.freeze([
 {key:'catalog',area:'learning',en:'Browse enrolled curriculum',ar:'تصفح المنهج المتاح'},
 {key:'lesson_read',area:'learning',en:'Open lessons',ar:'فتح الدروس'},
 {key:'practice',area:'learning',en:'Practice exercises',ar:'التمارين التطبيقية'},
 {key:'lab',area:'learning',en:'Code lab',ar:'مختبر البرمجة'},
 {key:'projects',area:'learning',en:'Projects',ar:'المشاريع'},
 {key:'exams',area:'assessment',en:'Unit assessments',ar:'اختبارات الوحدات'},
 {key:'certificates',area:'assessment',en:'Completion certificates',ar:'شهادات الإتمام'},
 {key:'downloads',area:'resources',en:'Authorized learning downloads',ar:'تنزيل الموارد المسموحة'},
 {key:'notes',area:'workspace',en:'Private notes',ar:'الملاحظات الخاصة'},
 {key:'drafts',area:'workspace',en:'Saved drafts',ar:'المسودات المحفوظة'},
].map(Object.freeze));
export const FEATURE_KEYS=Object.freeze(FEATURE_CATALOG.map(f=>f.key));
const features=new Set(FEATURE_KEYS);
const trackId=/^[a-z0-9][a-z0-9_-]{0,79}$/;
const planId=/^[A-Za-z0-9_-]{1,90}$/;
const own=(x,k)=>Object.hasOwn(x,k);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
export const LIMITS=Object.freeze({dailyMinutes:1440,monthlyMinutes:44640,examAttempts:1000});
const invalid=()=>{throw new Error('INVALID_ACADEMY_V2_POLICY')};
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const exact=(obj,keys)=>record(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>own(obj,k));
const cap=(key,value)=>value===null||integer(value,0,LIMITS[key]);
export const profileKeyFor=plan=>plan===null?'free':typeof plan==='string'&&planId.test(plan)?'plan:'+plan:null;
export function defaultDraft(plan=null){
 const key=profileKeyFor(plan);if(!key)invalid();
 return {key,revision:0,published:false,allTracks:false,tracks:[],features:Object.fromEntries(FEATURE_KEYS.map(k=>[k,false])),limits:{dailyMinutes:0,monthlyMinutes:0,examAttempts:0}};
}
/** Unknown keys, ambiguous partial policy and duplicate/invalid track IDs are rejected. */
export function normalizeProfile(input){
 if(!exact(input,['key','revision','published','allTracks','tracks','features','limits']))invalid();
 if(typeof input.key!=='string'||input.key!=='free'&&(!input.key.startsWith('plan:')||profileKeyFor(input.key.slice(5))!==input.key))invalid();
 if(!integer(input.revision,0,Number.MAX_SAFE_INTEGER)||typeof input.published!=='boolean'||typeof input.allTracks!=='boolean')invalid();
 if(!Array.isArray(input.tracks)||input.tracks.length>500||input.tracks.some(x=>typeof x!=='string'||!trackId.test(x))||new Set(input.tracks).size!==input.tracks.length||input.allTracks&&input.tracks.length)invalid();
 if(!exact(input.features,FEATURE_KEYS)||FEATURE_KEYS.some(k=>typeof input.features[k]!=='boolean'))invalid();
 if(!exact(input.limits,Object.keys(LIMITS))||Object.keys(LIMITS).some(k=>!cap(k,input.limits[k])))invalid();
 if(input.limits.dailyMinutes!==null&&input.limits.monthlyMinutes!==null&&input.limits.monthlyMinutes<input.limits.dailyMinutes)invalid();
 return {key:input.key,revision:input.revision,published:input.published,allTracks:input.allTracks,tracks:[...input.tracks].sort(),features:Object.fromEntries(FEATURE_KEYS.map(k=>[k,input.features[k]])),limits:{...input.limits}};
}
const deny=reason=>Object.freeze({allowed:false,reason});
const allow=profile=>Object.freeze({allowed:true,reason:'ENTITLED',profile:profile.key,revision:profile.revision});
/** The caller supplies only server-verified user, legacy assignment, plan state and clock.
 * Expired subscriptions may fall back to the free profile; a still-active but revoked
 * or missing plan never silently inherits broader free access.
 */
export function selectProfile({user,plan,now}){
 if(!record(user)||!integer(now,0,Number.MAX_SAFE_INTEGER)||!integer(user.expires,0,Number.MAX_SAFE_INTEGER)||typeof user.plan!=='string')return null;
 if(!user.plan||user.expires<=now)return 'free';
 if(!record(plan)||plan.id!==user.plan||plan.active!==true)return null;
 return profileKeyFor(user.plan);
}
/** This engine is default-off. A disabled engine signals legacy routing, NEVER an authorization grant.
 * An owner may explicitly restrict a feature for an individual. Feature grants beyond a plan
 * require a different approved policy mechanism; a deny-only override cannot elevate.
 * Protected account/security/support routes are intentionally outside the learning registry.
 */
export function decideLearningAccess(input){
 if(!record(input)||input.enabled!==true)return deny('LEGACY_POLICY_REQUIRED');
 if(!features.has(input.feature)||!record(input.actor)||input.actor.kind!=='student'||typeof input.actor.uid!=='string'||!input.actor.uid)return deny('UNAUTHENTICATED_OR_UNSUPPORTED');
 if(input.actor.blocked!==false)return deny('ACCOUNT_BLOCKED');
 if(!record(input.user)||input.user.id!==input.actor.uid||input.user.blocked!==0)return deny('IDENTITY_MISMATCH_OR_BLOCKED');
 if(input.platformAllowed!==true)return deny('PLATFORM_DISABLED');
 const selected=selectProfile({user:input.user,plan:input.plan,now:input.now});
 if(!selected)return deny('PLAN_UNAVAILABLE');
 let p;try{p=normalizeProfile(input.profile)}catch{return deny('INVALID_POLICY')}
 if(!p.published||p.key!==selected)return deny('POLICY_UNAVAILABLE');
 if(!p.features[input.feature])return deny('FEATURE_DISABLED');
 if(input.override!==null&&input.override!==undefined){
  const o=input.override;
  if(!exact(o,['uid','feature','denied','expires'])||o.uid!==input.actor.uid||o.feature!==input.feature||o.denied!==true||!integer(o.expires,0,Number.MAX_SAFE_INTEGER))return deny('INVALID_OVERRIDE');
  if(o.expires===0||o.expires>input.now)return deny('OWNER_RESTRICTED');
 }
 // Content lookup, publication, prerequisite and track scope come from the server.
 if(input.resource!==null&&input.resource!==undefined){
  const r=input.resource;
  if(!exact(r,['trackId','published','prerequisitesMet'])||typeof r.trackId!=='string'||!trackId.test(r.trackId)||r.published!==true)return deny('RESOURCE_UNAVAILABLE');
  if(r.prerequisitesMet!==true)return deny('PREREQUISITES_REQUIRED');
  if(!p.allTracks&&!p.tracks.includes(r.trackId))return deny('TRACK_NOT_GRANTED');
 }else return deny('RESOURCE_REQUIRED');
 return allow(p);
}
/** Pure preflight only. Atomic consumption must use DB-side quota reservation, not this result alone. */
export function checkAllowance(profile,usage,requestSeconds){
 let p;try{p=normalizeProfile(profile)}catch{return deny('INVALID_POLICY')}
 if(!p.published)return deny('POLICY_UNAVAILABLE');
 if(!exact(usage,['dailySeconds','monthlySeconds'])||!integer(usage.dailySeconds,0,86400)||!integer(usage.monthlySeconds,0,2678400)||usage.monthlySeconds<usage.dailySeconds||!integer(requestSeconds,1,60))return deny('USAGE_UNKNOWN');
 const d=p.limits.dailyMinutes,m=p.limits.monthlyMinutes;
 if(d!==null&&usage.dailySeconds+requestSeconds>d*60)return deny('DAILY_LIMIT');
 if(m!==null&&usage.monthlySeconds+requestSeconds>m*60)return deny('MONTHLY_LIMIT');
 return Object.freeze({allowed:true,reason:'ALLOWANCE_PREFLIGHT_ONLY'});
}

export function checkExamAttempt(profile,attempts){
 let p;try{p=normalizeProfile(profile)}catch{return deny('INVALID_POLICY')}
 if(!p.published||!p.features.exams)return deny('FEATURE_DISABLED');
 if(!integer(attempts,0,Number.MAX_SAFE_INTEGER))return deny('USAGE_UNKNOWN');
 return p.limits.examAttempts!==null&&attempts>=p.limits.examAttempts?deny('EXAM_ATTEMPT_LIMIT'):Object.freeze({allowed:true,reason:'EXAM_PREFLIGHT_ONLY'});
}
