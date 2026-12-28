import {randomUUID} from 'node:crypto';
import {DraftPolicyError} from '../v2/draft-policy.mjs';
const fail=(name,status=400)=>{throw new DraftPolicyError(name,status)};
const slugRE=/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
const reserved=new Set(['admin','administrator','owner','support','security','harrab','harrab-cloud','academy','root','staff','help','system','www','api','login','register']);
const ghRE=/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const idRE=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const keyset=(v,keys)=>v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const text=(v,max,min=0)=>{if(typeof v!=='string')fail('INVALID_PROFILE_TEXT');v=v.normalize('NFC').trim();if(v.length<min||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v))fail('INVALID_PROFILE_TEXT');return v};
export function validSlug(value){return typeof value==='string'&&slugRE.test(value)&&!reserved.has(value)&&!value.includes('--')}
export function profileRepository(value){
 if(value==='')return '';
 if(typeof value!=='string'||value.length>240)fail('INVALID_PROJECT_LINK');
 let u;try{u=new URL(value)}catch{fail('INVALID_PROJECT_LINK')}
 if(u.origin!=='https://github.com'||u.username||u.password||u.search||u.hash||!/^\/[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_.-]{1,100}\/?$/.test(u.pathname))fail('INVALID_PROJECT_LINK');
 return 'https://github.com'+u.pathname.replace(/\/$/,'');
}
const shape=['revision','slug','displayName','headline','bio','skills','projects','githubUsername','showGithub','showCertificate','isPublic'];
export function normalizeDeveloperProfile(body){
 if(!keyset(body,shape)||!Number.isSafeInteger(body.revision)||body.revision<0||body.revision>=2147483646)fail('INVALID_PROFILE_REQUEST');
 const slug=text(body.slug,30);if(slug&&!validSlug(slug))fail('INVALID_PROFILE_SLUG');
 const displayName=text(body.displayName,80),headline=text(body.headline,140),bio=text(body.bio,1200);
 if(typeof body.isPublic!=='boolean'||typeof body.showGithub!=='boolean'||typeof body.showCertificate!=='boolean'||body.isPublic&&(!slug||!displayName))fail('INVALID_PROFILE_VISIBILITY');
 const githubUsername=text(body.githubUsername,39);if(githubUsername&&(!ghRE.test(githubUsername)||githubUsername.includes('--'))||body.showGithub&&!githubUsername)fail('INVALID_GITHUB_USERNAME');
 if(!Array.isArray(body.skills)||body.skills.length>12||!Array.isArray(body.projects)||body.projects.length>12)fail('PROFILE_ITEM_LIMIT');
 const skills=body.skills.map(s=>text(s,40,1));if(new Set(skills.map(x=>x.toLowerCase())).size!==skills.length)fail('DUPLICATE_SKILL');
 const ids=new Set(),projects=body.projects.map(p=>{
  if(!keyset(p,['id','title','summary','url','public'])||typeof p.public!=='boolean'||typeof p.id!=='string'||p.id!==''&&!idRE.test(p.id))fail('INVALID_PROFILE_PROJECT');
  const id=p.id||randomUUID();if(ids.has(id))fail('DUPLICATE_PROJECT');ids.add(id);
  return {id,title:text(p.title,100,1),summary:text(p.summary,420),url:profileRepository(p.url),public:p.public};
 });
 return {revision:body.revision,slug:slug||null,displayName,headline,bio,skills,projects,githubUsername,showGithub:body.showGithub,showCertificate:body.showCertificate,isPublic:body.isPublic};
}
export const emptyDeveloperProfile=()=>({revision:0,slug:'',displayName:'',headline:'',bio:'',skills:[],projects:[],githubUsername:'',showGithub:false,showCertificate:false,isPublic:false});
const rowValue=r=>r?{revision:Number(r.revision),slug:r.slug||'',displayName:r.display_name,headline:r.headline,bio:r.bio,skills:r.skills,projects:r.projects,githubUsername:r.github_username,showGithub:r.show_github,showCertificate:r.show_certificate,isPublic:r.is_public}:emptyDeveloperProfile();
const privateColumns='revision,slug,display_name,headline,bio,skills,projects,github_username,show_github,show_certificate,is_public';
const dbtx=(db,fn)=>{if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);return db.withTransaction(fn)};
export async function ownDeveloperProfile(db,actor){
 if(typeof actor!=='string'||!actor||actor.length>256)fail('ACCOUNT_UNAVAILABLE',403);
 const row=await db.prepare('SELECT '+privateColumns+' FROM developer_profiles WHERE uid=?').bind(actor).first();
 return rowValue(row);
}
export async function saveDeveloperProfile(db,actor,body,now){
 if(!Number.isSafeInteger(now)||now<1||typeof actor!=='string'||!actor||actor.length>256)fail('INVALID_PROFILE_REQUEST');
 const v=normalizeDeveloperProfile(body);
 try{return await dbtx(db,async tx=>{
  const user=await tx.prepare('SELECT id,blocked FROM users WHERE id=? FOR UPDATE').bind(actor).first();
  if(!user||user.id!==actor||user.blocked!==0)fail('ACCOUNT_UNAVAILABLE',403);
  const current=await tx.prepare('SELECT revision,projects FROM developer_profiles WHERE uid=? FOR UPDATE').bind(actor).first();
  if((current?Number(current.revision):0)!==v.revision)fail('STALE_PROFILE_REVISION',409);
  // Project IDs are scoped to this record, not independent account identifiers.
  // The whole bounded project list and publication flags are saved atomically.
  const args=[v.slug,v.displayName,v.headline,v.bio,JSON.stringify(v.skills),JSON.stringify(v.projects),v.githubUsername,v.showGithub,v.showCertificate,v.isPublic,now];
  const saved=current?await tx.prepare('UPDATE developer_profiles SET slug=?,display_name=?,headline=?,bio=?,skills=?::jsonb,projects=?::jsonb,github_username=?,show_github=?,show_certificate=?,is_public=?,updated_at=?,revision=revision+1 WHERE uid=? AND revision=? RETURNING '+privateColumns).bind(...args,actor,v.revision).first():await tx.prepare('INSERT INTO developer_profiles(uid,slug,display_name,headline,bio,skills,projects,github_username,show_github,show_certificate,is_public,updated_at) VALUES(?,?,?,?,?,?::jsonb,?::jsonb,?,?,?,?,?) RETURNING '+privateColumns).bind(actor,...args).first();
  if(!saved)fail('STALE_PROFILE_REVISION',409);
  return rowValue(saved);
 })}catch(e){if(e?.code==='23505')fail('PROFILE_SLUG_UNAVAILABLE',409);throw e}
}
export async function publicDeveloperProfile(db,slug){
 if(!validSlug(slug))return null;
 // No email, UID, private profile flag, unshared project, notes, time, or credential fields.
 // The conditional certificate join reveals only a valid token if explicitly opted in.
 const r=await db.prepare("SELECT p.slug,p.display_name,p.headline,p.bio,p.skills,CASE WHEN p.show_github THEN p.github_username ELSE '' END github_username,COALESCE((SELECT jsonb_agg(jsonb_build_object('title',j.value->>'title','summary',j.value->>'summary','url',j.value->>'url')) FROM jsonb_array_elements(p.projects) j WHERE j.value->>'public'='true'),'[]'::jsonb) projects,CASE WHEN p.show_certificate AND c.data IS NOT NULL AND COALESCE((c.data::jsonb->>'revoked')::boolean,false)=false THEN c.data::jsonb->>'token' ELSE NULL END certificate_token FROM developer_profiles p JOIN users u ON u.id=p.uid AND u.blocked=0 LEFT JOIN records c ON p.show_certificate AND c.kind='certificate' AND c.id=p.uid WHERE p.slug=? AND p.is_public=true LIMIT 1").bind(slug).first();
 if(!r)return null;
 const certificate=typeof r.certificate_token==='string'&&/^[a-f0-9]{48}$/.test(r.certificate_token)?r.certificate_token:null;
 return {slug:r.slug,displayName:r.display_name,headline:r.headline,bio:r.bio,skills:Array.isArray(r.skills)?r.skills.filter(x=>typeof x==='string').slice(0,12):[],projects:Array.isArray(r.projects)?r.projects.slice(0,12).map(x=>{let url='';try{url=profileRepository(x.url||'')}catch{}return {title:x.title,summary:x.summary,url}}):[],githubUsername:r.github_username||'',certificate};
}
