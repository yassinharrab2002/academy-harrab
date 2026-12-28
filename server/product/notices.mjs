import {randomUUID} from 'node:crypto';
import {DraftPolicyError} from '../v2/draft-policy.mjs';
const fail=(c,status=400)=>{throw new DraftPolicyError(c,status)};
const idRE=/^notice-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
const snapshot=r=>r?{...JSON.parse(r.data),id:r.id}:null;
async function ownerLock(tx,actor){const r=await tx.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary' FOR SHARE").first();if(JSON.parse(r?.data||'{}').uid!==actor)fail('OWNER_REQUIRED',403);const u=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR UPDATE').bind(actor).first();if(!u||u.blocked!==0)fail('OWNER_REQUIRED',403)}
const txn=(db,fn)=>{if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);return db.withTransaction(fn)};
const nowValid=now=>Number.isSafeInteger(now)&&now>0;
function isActive(n,uid,now){return n?.state==='published'&&n.start<=now&&n.end>now&&(n.target===null||n.target===uid)}
export async function ownerNotices(db,actor){
 return txn(db,async tx=>{await ownerLock(tx,actor);const {results}=await tx.prepare("SELECT r.id,r.data,u.email FROM records r LEFT JOIN users u ON u.id=r.data::jsonb->>'target' WHERE r.kind='product_notice' ORDER BY (r.data::jsonb->>'created')::bigint DESC,r.id LIMIT 500").all();return results.map(r=>({...snapshot(r),targetEmail:r.email||null}))})
}
export async function ownerNoticeAction(db,actor,now,input){
 if(!nowValid(now)||!['create','publish','archive','duplicate'].includes(input?.action))fail('INVALID_NOTICE');
 if(input.action==='create'){
  if(!exact(input,['action','titleAr','titleEn','bodyAr','bodyEn','email','start','end','template'])||!text(input.titleAr,100)||!text(input.titleEn,100)||!text(input.bodyAr,1000)||!text(input.bodyEn,1000)||typeof input.email!=='string'||input.email.length>180||typeof input.template!=='boolean'||!Number.isSafeInteger(input.start)||!Number.isSafeInteger(input.end)||input.start<now-300||input.start>now+30*86400||input.end<=input.start||input.end>input.start+90*86400)fail('INVALID_NOTICE');
  if(input.template&&input.email.trim())fail('INVALID_TEMPLATE');
 }else if(!exact(input,['action','id','revision'])||!idRE.test(input.id)||!Number.isSafeInteger(input.revision)||input.revision<1)fail('INVALID_NOTICE');
 return txn(db,async tx=>{
  await ownerLock(tx,actor);
  let id,record;
  const previous=input.action==='create'?null:snapshot(await tx.prepare("SELECT id,data FROM records WHERE kind='product_notice' AND id=? FOR UPDATE").bind(input.id).first());
  if(input.action!=='create'&&(!previous||previous.revision!==input.revision))fail('NOTICE_CHANGED',409);
  if(input.action==='create'||input.action==='duplicate'){
   const count=await tx.prepare("SELECT count(*)::int n FROM records WHERE kind='product_notice'").first();if(count.n>=500)fail('NOTICE_LIMIT',409);
   if(input.action==='create'){
    const email=input.email.trim().toLowerCase();let target=null;
    if(email){const u=await tx.prepare('SELECT id FROM users WHERE lower(email)=? AND blocked=0 AND id<>? LIMIT 2').bind(email,actor).all();if(u.results.length!==1)fail('RECIPIENT_UNAVAILABLE',404);target=u.results[0].id}
    record={titleAr:input.titleAr.trim(),titleEn:input.titleEn.trim(),bodyAr:input.bodyAr.trim(),bodyEn:input.bodyEn.trim(),target,start:input.start,end:input.end,template:input.template,state:'draft',revision:1,created:now};
   }else{if(!previous.template)fail('NOT_A_TEMPLATE',409);record={titleAr:previous.titleAr,titleEn:previous.titleEn,bodyAr:previous.bodyAr,bodyEn:previous.bodyEn,target:null,start:now,end:now+7*86400,template:false,state:'draft',revision:1,created:now}}
   id='notice-'+randomUUID();
   await tx.prepare("INSERT INTO records(kind,id,data) VALUES('product_notice',?,?)").bind(id,JSON.stringify(record)).run();
  }else{
   id=previous.id;if(input.action==='publish'&&(previous.state!=='draft'||previous.template||previous.end<=now))fail('NOTICE_NOT_PUBLISHABLE',409);
   if(input.action==='archive'&&previous.state==='archived')fail('NOTICE_ALREADY_ARCHIVED',409);
   if(input.action==='publish'&&previous.target!==null){const u=await tx.prepare('SELECT id FROM users WHERE id=? AND blocked=0').bind(previous.target).first();if(!u)fail('RECIPIENT_UNAVAILABLE',404)}
   const {id:_,...fields}=previous;record={...fields,state:input.action==='publish'?'published':'archived',revision:previous.revision+1};
   await tx.prepare("UPDATE records SET data=? WHERE kind='product_notice' AND id=?").bind(JSON.stringify(record),id).run();
  }
  await tx.prepare("INSERT INTO journal(stamp,actor,action,target,details) VALUES(?,?,?,?,?)").bind(now,actor,'product_notice_'+input.action,id,'revision '+record.revision).run();
  return {id,revision:record.revision,state:record.state};
 })
}
export async function studentNotices(db,actor,now){
 if(!nowValid(now))fail('INVALID_NOTICE');
 const u=await db.prepare('SELECT id,blocked FROM users WHERE id=?').bind(actor).first();if(!u||u.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
 const {results}=await db.prepare("SELECT r.id,r.data,coalesce(a.value,'') read FROM records r LEFT JOIN activity a ON a.uid=? AND a.kind='notice_read' AND a.item=r.id WHERE r.kind='product_notice' AND r.data::jsonb->>'state'='published' AND (r.data::jsonb->>'start')::bigint<=? AND (r.data::jsonb->>'end')::bigint>? AND (r.data::jsonb->>'target' IS NULL OR r.data::jsonb->>'target'=?) ORDER BY (r.data::jsonb->>'start')::bigint DESC,r.id LIMIT 100").bind(actor,now,now,actor).all();
 return results.map(r=>({n:snapshot(r),read:r.read==='1'})).filter(x=>isActive(x.n,actor,now)).map(({n,read})=>({id:n.id,titleAr:n.titleAr,titleEn:n.titleEn,bodyAr:n.bodyAr,bodyEn:n.bodyEn,start:n.start,read}));
}
export async function markNoticeRead(db,actor,now,input){
 if(!nowValid(now)||!exact(input,['id'])||!idRE.test(input.id))fail('INVALID_NOTICE');
 return txn(db,async tx=>{const u=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR SHARE').bind(actor).first();if(!u||u.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
 const n=snapshot(await tx.prepare("SELECT id,data FROM records WHERE kind='product_notice' AND id=? FOR SHARE").bind(input.id).first());if(!isActive(n,actor,now))fail('NOTICE_UNAVAILABLE',404);
 await tx.prepare("INSERT INTO activity(uid,kind,item,value,stamp) VALUES(?,'notice_read',?,'1',?) ON CONFLICT(uid,kind,item) DO NOTHING").bind(actor,input.id,now).run();return {read:true,id:input.id}})
}
