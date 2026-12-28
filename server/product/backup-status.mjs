import {lstat,readFile} from 'node:fs/promises';
export const BACKUP_STATUS_PATH='/run/academy-backup-status/status.json';
export function validateBackupStatus(value,now,currentMigrations){
 const keys=['schema','verified_at','migrations','artifact_sha256','encrypted_bytes','restore_verified'];
 if(!value||Object.keys(value).length!==keys.length||keys.some(k=>!Object.hasOwn(value,k))||value.schema!==1||value.restore_verified!==true||!Number.isSafeInteger(value.verified_at)||value.verified_at<1||value.verified_at>now+300||!Number.isInteger(value.migrations)||value.migrations<5||value.migrations>10000||typeof value.artifact_sha256!=='string'||!/^[a-f0-9]{64}$/.test(value.artifact_sha256)||!Number.isSafeInteger(value.encrypted_bytes)||value.encrypted_bytes<1)return {state:'unverified'};
 const current=value.migrations===currentMigrations,age=Math.max(0,now-value.verified_at);
 return {state:current&&age<=48*3600?'verified':'stale',verifiedAt:value.verified_at,migrations:value.migrations,encryptedBytes:value.encrypted_bytes,schemaCurrent:current,ageHours:Math.floor(age/3600),restoreVerified:true};
}
export async function readBackupStatus(now,currentMigrations){
 try{
  const st=await lstat(BACKUP_STATUS_PATH);if(!st.isFile()||st.uid!==0||(st.mode&0o022)!==0||st.size<1||st.size>4096)return {state:'unverified'};
  return validateBackupStatus(JSON.parse(await readFile(BACKUP_STATUS_PATH,'utf8')),now,currentMigrations);
 }catch{return {state:'unverified'}}
}
