import {createHash,randomUUID} from 'node:crypto';
import {DraftPolicyError} from '../v2/draft-policy.mjs';
export const MEDIA_LIMIT=8*1024*1024;
export const MEDIA_QUOTA=128*1024*1024;
const fail=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const mediaID=/^media-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const filenameRE=/^[\p{L}\p{N}_ -][\p{L}\p{N}_. -]{0,98}\.[A-Za-z0-9]{1,5}$/u;
const permitted={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',mp4:'video/mp4',webm:'video/webm',pdf:'application/pdf',txt:'text/plain'};
export function inspectMedia(filename,data){
 if(typeof filename!=='string'||filename.length>100||!filenameRE.test(filename)||filename.includes('..')||!Buffer.isBuffer(data)||data.length<1||data.length>MEDIA_LIMIT)fail('INVALID_MEDIA',413);
 const extension=filename.split('.').at(-1).toLowerCase(),mime=Object.hasOwn(permitted,extension)?permitted[extension]:null;let valid=false;
 if(mime==='image/png')valid=data.length>=24&&data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&data.subarray(12,16).toString()==='IHDR';
 if(mime==='image/jpeg')valid=data.length>=4&&data[0]===255&&data[1]===216&&data[2]===255&&data[data.length-2]===255&&data[data.length-1]===217;
 if(mime==='image/webp')valid=data.length>=16&&data.subarray(0,4).toString()==='RIFF'&&data.subarray(8,12).toString()==='WEBP';
 if(mime==='video/mp4')valid=data.length>=16&&data.subarray(4,8).toString()==='ftyp';
 if(mime==='video/webm')valid=data.length>=16&&data.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
 if(mime==='application/pdf')valid=data.subarray(0,5).toString()==='%PDF-';
 if(mime==='text/plain'){try{const text=new TextDecoder('utf-8',{fatal:true}).decode(data);valid=!text.includes('\u0000')}catch{}}
 if(!valid)fail('UNSUPPORTED_MEDIA',415);
 return {filename,mime,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
}
export async function requireMediaOwner(db,actor,lock=false){
 if(typeof actor!=='string'||!actor||actor.length>256)fail('OWNER_REQUIRED',403);
 const row=await db.prepare("SELECT data FROM records WHERE kind='owner' AND id='primary'"+(lock?' FOR SHARE':'')).first();
 if(JSON.parse(row?.data||'{}').uid!==actor)fail('OWNER_REQUIRED',403);
 const user=await db.prepare('SELECT id,blocked FROM users WHERE id=?'+(lock?' FOR UPDATE':'')).bind(actor).first();
 if(!user||user.blocked!==0)fail('OWNER_REQUIRED',403);
}
const txn=(db,fn)=>{if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);return db.withTransaction(fn)};
const projection='id,filename,mime,bytes,sha256,created_at';
export async function readMediaLibrary(db,actor){
 await requireMediaOwner(db,actor);const {results}=await db.prepare('SELECT '+projection+' FROM owner_media ORDER BY created_at DESC,id LIMIT 200').all();
 const total=await db.prepare('SELECT count(*)::int count,coalesce(sum(bytes),0)::bigint bytes FROM owner_media').first();
 return {files:results,count:total.count,bytes:Number(total.bytes),limit:MEDIA_LIMIT,quota:MEDIA_QUOTA};
}
export async function storeMedia(db,actor,now,filename,buffer){
 const v=inspectMedia(filename,buffer);if(!Number.isSafeInteger(now)||now<1)fail('INVALID_MEDIA');
 return txn(db,async tx=>{await requireMediaOwner(tx,actor,true);const total=await tx.prepare('SELECT count(*)::int count,coalesce(sum(bytes),0)::bigint bytes FROM owner_media').first();
 if(total.count>=200||Number(total.bytes)+v.bytes>MEDIA_QUOTA)fail('MEDIA_QUOTA',409);
 const id='media-'+randomUUID();
 const row=await tx.prepare('INSERT INTO owner_media(id,filename,mime,sha256,bytes,data,created_at,actor) VALUES(?,?,?,?,?,?,?,?) RETURNING '+projection).bind(id,v.filename,v.mime,v.sha256,v.bytes,buffer,now,actor).first();
 await tx.prepare('INSERT INTO journal(stamp,actor,action,target,details) VALUES(?,?,?,?,?)').bind(now,actor,'media_store',id,v.mime+' '+v.bytes).run();return row});
}
export async function getMedia(db,actor,id){
 if(!mediaID.test(id||''))fail('MEDIA_NOT_FOUND',404);await requireMediaOwner(db,actor);
 const row=await db.prepare('SELECT '+projection+',data FROM owner_media WHERE id=?').bind(id).first();
 if(!row||!(row.data instanceof Uint8Array)||row.data.length!==row.bytes||createHash('sha256').update(row.data).digest('hex')!==row.sha256)fail('MEDIA_NOT_FOUND',404);
 return {...row,data:Buffer.from(row.data)};
}
export async function deleteMedia(db,actor,now,input){
 if(!input||Object.keys(input).length!==2||!mediaID.test(input.id||'')||typeof input.sha256!=='string'||!/^[a-f0-9]{64}$/.test(input.sha256))fail('INVALID_MEDIA');
 return txn(db,async tx=>{await requireMediaOwner(tx,actor,true);const row=await tx.prepare('DELETE FROM owner_media WHERE id=? AND sha256=? RETURNING id,bytes').bind(input.id,input.sha256).first();if(!row)fail('MEDIA_CHANGED',409);
 await tx.prepare('INSERT INTO journal(stamp,actor,action,target,details) VALUES(?,?,?,?,?)').bind(now,actor,'media_delete',row.id,String(row.bytes)).run();return {deleted:true,id:row.id}});
}
