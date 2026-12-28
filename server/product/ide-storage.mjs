import {IDE_LIMITS} from './ide-runtime.mjs';
import {verifyStudyActor} from '../v2/assessment.mjs';
import {authorizeItem} from '../v2/project-workspace.mjs';
import {trackAllowed} from '../v2/active-tools.mjs';
import {DraftPolicyError} from '../v2/draft-policy.mjs';
const fail=(name,status=400)=>{throw new DraftPolicyError(name,status)};
const nameRE=/^[A-Za-z_][A-Za-z0-9_.-]{0,46}\.(?:py|txt|md|json|csv)$/;
export function normalizeWorkspaceFiles(rows){
 if(!Array.isArray(rows)||rows.length<1||rows.length>IDE_LIMITS.files)fail('INVALID_WORKSPACE_FILES');
 const names=new Set(),encoder=new TextEncoder();let total=0;
 const files=rows.map(f=>{
  if(!f||Object.keys(f).length!==2||typeof f.name!=='string'||!nameRE.test(f.name)||f.name.includes('..')||names.has(f.name.toLowerCase())||typeof f.code!=='string'||f.code.includes('\u0000'))fail('INVALID_WORKSPACE_FILE');
  names.add(f.name.toLowerCase());const n=encoder.encode(f.code).length;if(n>IDE_LIMITS.fileBytes)fail('WORKSPACE_FILE_LIMIT');total+=n;return {name:f.name,code:f.code};
 });
 if(total>IDE_LIMITS.totalBytes||Buffer.byteLength(JSON.stringify(files))>196000)fail('WORKSPACE_SIZE_LIMIT');
 return files.sort((a,b)=>a.name.localeCompare(b.name,'en'));
}
function versionId(v){if(typeof v!=='string'||!/^[1-9][0-9]{0,9}$/.test(v)||Number(v)>=2147483647)fail('INVALID_WORKSPACE_VERSION');return Number(v)}
const txFn=(db,fn)=>{if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);return db.withTransaction(fn)};
async function authorize(tx,ctx,scope){if(!ctx||typeof ctx.actor!=='string'||!ctx.actor||ctx.actor.length>256||!Number.isSafeInteger(ctx.now)||ctx.now<1)fail('INVALID_WORKSPACE_ACTOR');const access=await verifyStudyActor(tx,ctx);
 if(scope.project!==null)await authorizeItem(tx,scope.course,'p'+scope.project,access,ctx.now);
 else if(access&&!trackAllowed(access,['catalog','lab','drafts'],ctx.now))fail('DRAFT_SCOPE_DENIED',403);
}
// All identifiers here are fixed first-party SQL fragments, never request values.
function storageScope(ctx,{project=null,course=null}={}){
 if(project!==null&&(typeof project!=='string'||!/^(0|[1-9][0-9]{0,2})$/.test(project)||!course))fail('PROJECT_UNAVAILABLE',404);
 return project===null?{project,course,table:'ide_workspaces',versions:'ide_workspace_versions',where:'uid=?',keys:'uid',marks:'?',args:[ctx.actor]}:{project,course,table:'ide_project_workspaces',versions:'ide_project_versions',where:'uid=? AND project_id=?',keys:'uid,project_id',marks:'?,?',args:[ctx.actor,project]};
}
async function history(tx,s){const {results}=await tx.prepare('SELECT revision,created_at FROM '+s.versions+' WHERE '+s.where+' ORDER BY revision DESC LIMIT 5').bind(...s.args).all();return results.map(r=>({revision:Number(r.revision),createdAt:Number(r.created_at)}))}
export async function ownIDEWorkspace(db,ctx,version=null,options={}){
 const s=storageScope(ctx,options);
 return txFn(db,async tx=>{await authorize(tx,ctx,s);const row=await tx.prepare('SELECT revision,files,updated_at FROM '+s.table+' WHERE '+s.where).bind(...s.args).first();
  if(version!==null){const id=versionId(version),snap=await tx.prepare('SELECT revision,files,created_at FROM '+s.versions+' WHERE '+s.where+' AND revision=?').bind(...s.args,id).first();if(!snap)fail('WORKSPACE_VERSION_NOT_FOUND',404);return {revision:Number(row?.revision||0),version:Number(snap.revision),files:normalizeWorkspaceFiles(snap.files),createdAt:Number(snap.created_at)}}
  return {revision:Number(row?.revision||0),files:row?normalizeWorkspaceFiles(row.files):null,history:await history(tx,s)};
 })
}
export async function saveIDEWorkspace(db,ctx,body,options={}){
 if(!body||Object.keys(body).length!==2||!Object.hasOwn(body,'files')||!Number.isSafeInteger(body.revision)||body.revision<0||body.revision>=2147483646)fail('INVALID_WORKSPACE_REQUEST');
 const files=normalizeWorkspaceFiles(body.files),serialized=JSON.stringify(files),s=storageScope(ctx,options);
 return txFn(db,async tx=>{await authorize(tx,ctx,s);const row=await tx.prepare('SELECT revision,files FROM '+s.table+' WHERE '+s.where+' FOR UPDATE').bind(...s.args).first(),revision=Number(row?.revision||0);
  if(revision!==body.revision)fail('WORKSPACE_CHANGED',409);
  if(row&&JSON.stringify(normalizeWorkspaceFiles(row.files))===serialized)return {revision,history:await history(tx,s)};
  const next=revision+1;
  if(row){const r=await tx.prepare('UPDATE '+s.table+' SET files=?::jsonb,revision=?,updated_at=? WHERE '+s.where+' AND revision=? RETURNING revision').bind(serialized,next,ctx.now,...s.args,revision).first();if(!r)fail('WORKSPACE_CHANGED',409)}
  else {const r=await tx.prepare('INSERT INTO '+s.table+'('+s.keys+',revision,files,updated_at) VALUES('+s.marks+',?,?::jsonb,?) ON CONFLICT('+s.keys+') DO NOTHING RETURNING revision').bind(...s.args,next,serialized,ctx.now).first();if(!r)fail('WORKSPACE_CHANGED',409)}
  await tx.prepare('INSERT INTO '+s.versions+'('+s.keys+',revision,files,created_at) VALUES('+s.marks+',?,?::jsonb,?)').bind(...s.args,next,serialized,ctx.now).run();
  await tx.prepare('DELETE FROM '+s.versions+' WHERE '+s.where+' AND revision<=?').bind(...s.args,next-5).run();
  return {revision:next,history:await history(tx,s)};
 })
}
