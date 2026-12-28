import {localizedUnitTitle} from './lesson-localization.mjs';
import {assertActiveProject,requireUnit,trackAllowed,unitAllowed,activeToolMetadata} from './active-tools.mjs';
import {createHash} from 'node:crypto';
import {DraftPolicyError} from './draft-policy.mjs';
import {verifyStudyActor} from './assessment.mjs';
const fail=(code,status=409)=>{throw new DraftPolicyError(code,status)};
const hash=v=>createHash('sha256').update(v).digest('hex');
const idRE=/^(0|[1-9][0-9]{0,2})$/;
const digestRE=/^[a-f0-9]{64}$/;
function parse(raw){try{return JSON.parse(raw)}catch{fail('INVALID_PROJECT_RECORD')}}
const clip=(v,n)=>typeof v==='string'?v.slice(0,n):'';
export function projectId(course,id){
 if(typeof id!=='string'||!idRE.test(id)||!course?.projects||!Object.hasOwn(course.projects,id)||!course.projects[id])fail('PROJECT_UNAVAILABLE',404);
 return id;
}
export function projectView(course,id,edit,locale='ar'){
 projectId(course,id);const p={...course.projects[id],...edit};
 if(p.hidden===true)fail('PROJECT_UNAVAILABLE',404);
 return {id,unit:Number(id),title:clip(p.title??localizedUnitTitle(course,Number(id),locale),160),description:clip(p.desc??p.description,12000),starter:clip(p.starter,12000)};
}
export function draftSnapshot(raw){
 const text=raw??'[]';if(typeof text!=='string'||text.length>250000)fail('INVALID_DRAFT_RECORD');
 const values=parse(text);if(!Array.isArray(values)||values.length>3||values.some(v=>!v||typeof v.code!=='string'||v.code.length>12000||!Number.isSafeInteger(v.at)||v.at<0))fail('INVALID_DRAFT_RECORD');
 return {revision:hash(text),versions:values.map(v=>({code:v.code,at:v.at}))};
}
async function loadProject(tx,course,id,access,now,locale='ar'){
 projectId(course,id);
 const row=await tx.prepare("SELECT data FROM records WHERE kind='project' AND id=? FOR SHARE").bind(id).first();
 const edit=row?parse(row.data):null;
 if(access)assertActiveProject(access,course,id,edit,now);
 return projectView(course,id,edit??{},locale);
}
export async function authorizeItem(tx,course,item,access,now){
 if(item==='lab'){if(access&&!trackAllowed(access,['catalog','lab','drafts'],now))fail('DRAFT_SCOPE_DENIED',403);return}
 if(typeof item==='string'&&/^p(?:0|[1-9][0-9]{0,2})$/.test(item)){await loadProject(tx,course,item.slice(1),access,now);if(access)requireUnit(access,Number(item.slice(1)),['catalog','projects','lab','drafts'],now);return}
 fail('DRAFT_ITEM_UNAVAILABLE',404);
}
const transaction=(db,fn)=>{if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);return db.withTransaction(fn)};
export async function ownProject(db,course,ctx,id){
 return transaction(db,async tx=>{const access=await verifyStudyActor(tx,ctx);const p=await loadProject(tx,course,id,access,ctx.now,ctx.locale);const row=await tx.prepare("SELECT value FROM activity WHERE uid=? AND kind='passed' AND item=?").bind(ctx.actor,id).first();return {...p,selfReviewed:row?.value==='1'}});
}
export async function ownDraft(db,course,ctx,item,input=null){
 if(input!==null&&(!input||Object.keys(input).length!==2||typeof input.code!=='string'||!input.code.trim()||input.code.length>12000||typeof input.expectedRevision!=='string'||!digestRE.test(input.expectedRevision)))fail('INVALID_DRAFT_REQUEST',400);
 return transaction(db,async tx=>{
  const access=await verifyStudyActor(tx,ctx);await authorizeItem(tx,course,item,access,ctx.now);
  const row=await tx.prepare('SELECT versions FROM drafts WHERE uid=? AND item=? FOR UPDATE').bind(ctx.actor,item).first();
  const raw=row?.versions??'[]',current=draftSnapshot(raw);
  if(input===null)return current;
  if(input.expectedRevision!==current.revision)fail('DRAFT_CHANGED');
  if(current.versions[0]?.code===input.code)return current;
  const next=JSON.stringify([{code:input.code,at:ctx.now},...current.versions].slice(0,3));
  const saved=await tx.prepare('INSERT INTO drafts VALUES(?,?,?,?) ON CONFLICT(uid,item) DO UPDATE SET versions=excluded.versions,updated=excluded.updated WHERE drafts.versions=? RETURNING item').bind(ctx.actor,item,next,ctx.now,raw).first();
  if(saved?.item!==item)fail('DRAFT_CHANGED');
  return draftSnapshot(next);
 });
}
export async function recordProjectReview(db,course,ctx,id,input){
 if(!input||Object.keys(input).length!==1||typeof input.reviewed!=='boolean')fail('INVALID_REVIEW_REQUEST',400);
 return transaction(db,async tx=>{
  const access=await verifyStudyActor(tx,ctx);await loadProject(tx,course,id,access,ctx.now);
  if(input.reviewed)await tx.prepare("INSERT INTO activity VALUES(?,'passed',?,'1',?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp").bind(ctx.actor,id,ctx.now).run();
  else await tx.prepare("DELETE FROM activity WHERE uid=? AND kind='passed' AND item=?").bind(ctx.actor,id).run();
  return {selfReviewed:input.reviewed,verifiedGrade:false};
 });
}
export async function projectOverview(db,course,actor,locale='ar'){
 const rows=async(sql,...args)=>(await (args.length?db.prepare(sql).bind(...args):db.prepare(sql)).all()).results;
 const edits=await rows("SELECT id,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='project' ORDER BY id LIMIT 501");
 const units=await rows("SELECT id,data::jsonb->'fields'->>0 title FROM records WHERE kind='unit' ORDER BY id LIMIT 501");
 const drafts=await rows("SELECT item,updated,json_array_length(versions::json) n FROM drafts WHERE uid=? AND (item='lab' OR item ~ '^p[0-9]{1,3}$') ORDER BY updated DESC LIMIT 501",actor);
 const ide=await rows('SELECT project_id,revision,updated_at FROM ide_project_workspaces WHERE uid=? ORDER BY updated_at DESC LIMIT 1000',actor);
 const passed=await rows("SELECT item FROM activity WHERE uid=? AND kind='passed' AND value='1' LIMIT 501",actor);
 const projects=Object.keys(course.projects??{}).filter(id=>idRE.test(id)&&course.projects[id]&&(edits.find(e=>e.id===id)?.hidden??course.projects[id].hidden)!==true).sort((a,b)=>Number(a)-Number(b)).map(id=>{
  const d=drafts.find(x=>x.item==='p'+id),title=units.find(u=>u.id===id)?.title??localizedUnitTitle(course,Number(id),locale)??course.projects[id]?.title;
  const workspace=ide.find(w=>w.project_id===id);return {id,unit:Number(id),title:clip(title,160),versions:Number(d?.n??0),ideVersions:Math.min(5,Number(workspace?.revision??0)),updated:Math.max(d?.updated??0,Number(workspace?.updated_at??0))||null,selfReviewed:passed.some(r=>r.item===id)};
 });
 const lab=drafts.find(x=>x.item==='lab');return {projects,labVersions:Number(lab?.n??0),reviewed:projects.filter(p=>p.selfReviewed).length};
}

export async function activeProjectOverview(db,course,uid,now,locale='ar'){
 const a=await activeToolMetadata(db,uid,now),state=await projectOverview(db,course,uid,locale);
 const projects=state.projects.filter(p=>unitAllowed(a,p.unit,['catalog','projects','lab'],now)&&a.runtime.engine.projectFingerprints.has(p.id)).map(p=>{const draftsAllowed=unitAllowed(a,p.unit,['catalog','projects','lab','drafts'],now);return {...p,draftsAllowed,versions:draftsAllowed?p.versions:null,ideVersions:draftsAllowed?p.ideVersions:null,updated:draftsAllowed?p.updated:null}});
 const labAllowed=trackAllowed(a,['catalog','lab'],now);
 const labDraftsAllowed=trackAllowed(a,['catalog','lab','drafts'],now);return {projects,reviewed:projects.filter(p=>p.selfReviewed).length,labAllowed,labDraftsAllowed,labVersions:labDraftsAllowed?state.labVersions:null};
}
