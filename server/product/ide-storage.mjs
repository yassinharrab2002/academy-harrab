import {IDE_LIMITS} from './ide-runtime.mjs';
import {verifyStudyActor} from '../v2/assessment.mjs';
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
async function authorize(tx,ctx){if(!ctx||typeof ctx.actor!=='string'||!ctx.actor||ctx.actor.length>256||!Number.isSafeInteger(ctx.now)||ctx.now<1)fail('INVALID_WORKSPACE_ACTOR');const access=await verifyStudyActor(tx,ctx);if(access&&!trackAllowed(access,['catalog','lab','drafts'],ctx.now))fail('DRAFT_SCOPE_DENIED',403);}
async function history(tx,uid){const {results}=await tx.prepare('SELECT revision,created_at FROM ide_workspace_versions WHERE uid=? ORDER BY revision DESC LIMIT 5').bind(uid).all();return results.map(r=>({revision:Number(r.revision),createdAt:Number(r.created_at)}))}
export async function ownIDEWorkspace(db,ctx,version=null){
 return txFn(db,async tx=>{await authorize(tx,ctx);const row=await tx.prepare('SELECT revision,files,updated_at FROM ide_workspaces WHERE uid=?').bind(ctx.actor).first();
  if(version!==null){const id=versionId(version),snap=await tx.prepare('SELECT revision,files,created_at FROM ide_workspace_versions WHERE uid=? AND revision=?').bind(ctx.actor,id).first();if(!snap)fail('WORKSPACE_VERSION_NOT_FOUND',404);return {revision:Number(row?.revision||0),version:Number(snap.revision),files:normalizeWorkspaceFiles(snap.files),createdAt:Number(snap.created_at)}}
  return {revision:Number(row?.revision||0),files:row?normalizeWorkspaceFiles(row.files):null,history:await history(tx,ctx.actor)};
 })
}
export async function saveIDEWorkspace(db,ctx,body){
 if(!body||Object.keys(body).length!==2||!Object.hasOwn(body,'files')||!Number.isSafeInteger(body.revision)||body.revision<0||body.revision>=2147483646)fail('INVALID_WORKSPACE_REQUEST');
 const files=normalizeWorkspaceFiles(body.files),serialized=JSON.stringify(files);
 return txFn(db,async tx=>{await authorize(tx,ctx);const row=await tx.prepare('SELECT revision,files FROM ide_workspaces WHERE uid=? FOR UPDATE').bind(ctx.actor).first(),revision=Number(row?.revision||0);
  if(revision!==body.revision)fail('WORKSPACE_CHANGED',409);
  if(row&&JSON.stringify(normalizeWorkspaceFiles(row.files))===serialized)return {revision,history:await history(tx,ctx.actor)};
  const next=revision+1;
  if(row){const r=await tx.prepare('UPDATE ide_workspaces SET files=?::jsonb,revision=?,updated_at=? WHERE uid=? AND revision=? RETURNING revision').bind(serialized,next,ctx.now,ctx.actor,revision).first();if(!r)fail('WORKSPACE_CHANGED',409)}
  else {const r=await tx.prepare('INSERT INTO ide_workspaces(uid,revision,files,updated_at) VALUES(?,?,?::jsonb,?) ON CONFLICT(uid) DO NOTHING RETURNING revision').bind(ctx.actor,next,serialized,ctx.now).first();if(!r)fail('WORKSPACE_CHANGED',409)}
  await tx.prepare('INSERT INTO ide_workspace_versions(uid,revision,files,created_at) VALUES(?,?,?::jsonb,?)').bind(ctx.actor,next,serialized,ctx.now).run();
  await tx.prepare('DELETE FROM ide_workspace_versions WHERE uid=? AND revision<=?').bind(ctx.actor,next-5).run();
  return {revision:next,history:await history(tx,ctx.actor)};
 })
}
