import {createHash} from 'node:crypto';
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export function normalizePaddleCatalog(value){
 if(!exact(value,['releaseId','runtimeRevision','policyRevision','taxInclusive','plans'])||typeof value.releaseId!=='string'||!/^[A-Za-z0-9_-]{1,90}$/.test(value.releaseId)||!int(value.runtimeRevision,1,Number.MAX_SAFE_INTEGER)||!int(value.policyRevision,0,Number.MAX_SAFE_INTEGER)||typeof value.taxInclusive!=='boolean'||!Array.isArray(value.plans)||value.plans.length>100)return null;
 const seen=new Set(),plans=[];
 for(const p of value.plans){
  if(!exact(p,['id','name','revision','amountMinor','currency','durationDays'])||typeof p.id!=='string'||!/^v2-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(p.id)||seen.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>200||/[\u0000-\u001f\u007f]/.test(p.name)||!int(p.revision,1,Number.MAX_SAFE_INTEGER)||!int(p.amountMinor,1,1000000000)||!['USD','EUR'].includes(p.currency)||!int(p.durationDays,1,3650))return null;
  seen.add(p.id);plans.push({id:p.id,name:p.name,revision:p.revision,amountMinor:p.amountMinor,currency:p.currency,durationDays:p.durationDays});
 }
 plans.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return {releaseId:value.releaseId,runtimeRevision:value.runtimeRevision,policyRevision:value.policyRevision,taxInclusive:value.taxInclusive,plans};
}
export const paddleCatalogDigest=c=>createHash('sha256').update(JSON.stringify(c)).digest('hex');
