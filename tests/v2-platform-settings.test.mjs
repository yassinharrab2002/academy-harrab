import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSettings,readPlatformSettings,savePlatformSettings} from '../server/v2/platform-settings.mjs';
import {renderPlatformSettings,platformSettingsScript} from '../server/v2/platform-settings-ui.mjs';
const initial={revision:0,registration:'closed',availability:'maintenance',catalog:'hidden',default_locale:'ar',notice_ar:'',notice_en:''};
const input={revision:0,registration:'open',availability:'available',catalog:'visible',defaultLocale:'en',noticeAr:'مرحبا',noticeEn:'Welcome',reason:'Prepare launch'};
function fixture({enabled=false,blocked=0,failAudit=false}={}){
 let state={row:structuredClone(initial),versions:[],audit:[]};
 const adapter=s=>({prepare(sql){let a=[];return {bind(...x){a=x;return this},async first(){
   if(sql.startsWith('SELECT release_id FROM v2_active_runtime'))return null;
  if(sql.startsWith('SELECT enabled'))return {enabled};
  if(sql.includes("kind='owner'"))return {data:'{"uid":"owner"}'};
  if(sql.startsWith('SELECT id,blocked'))return {id:a[0],blocked};
  if(sql.startsWith('SELECT revision FROM v2_platform_settings'))return {revision:s.row.revision};
  if(sql.startsWith('SELECT revision,registration'))return {...s.row};
  if(sql.startsWith('UPDATE v2_platform_settings')){if(s.row.revision!==a[7])return null;s.row={revision:a[0],registration:a[1],availability:a[2],catalog:a[3],default_locale:a[4],notice_ar:a[5],notice_en:a[6]};return {...s.row}}
  throw Error(sql);
 },async all(){if(sql.startsWith('SELECT revision,saved_at'))return {results:s.versions.map(x=>({revision:x[0],saved_at:'2026-12-28'}))};throw Error(sql)},async run(){
  if(sql.startsWith('INSERT INTO v2_platform_settings_versions'))s.versions.push(a);
  else if(sql.startsWith('INSERT INTO v2_policy_audit')){if(failAudit)throw Error('audit failed');s.audit.push(a)}
  else throw Error(sql);
 }}}});
 return {get state(){return structuredClone(state)},prepare(...a){return adapter(state).prepare(...a)},async withTransaction(fn){const copy=structuredClone(state),r=await fn(adapter(copy));state=copy;return r}};
}
test('platform settings strict enums and no auth or activation overrides',()=>{
 assert.deepEqual(normalizeSettings(input),input);
 for(const x of [{...input,enabled:true},{...input,mfa:false},{...input,registration:'invite'},{...input,revision:-1},{...input,noticeEn:'x'.repeat(501)},{...input,reason:'x'}])assert.throws(()=>normalizeSettings(x));
});
test('owner saves only future settings, increments exact revision and records history and audit',async()=>{
 const db=fixture(),saved=await savePlatformSettings(db,'owner',input);
 assert.equal(saved.revision,1);assert.equal(saved.published,false);assert.equal(saved.activated,false);
 assert.equal(db.state.audit.length,1);assert.equal(JSON.parse(db.state.versions[0][1]).registration,'open');
 await assert.rejects(savePlatformSettings(db,'owner',input),/STALE_REVISION/);
 const model=await readPlatformSettings(db,{open:false,minutes:15});
 assert.equal(model.legacy.registration,'closed');assert.equal(model.draft.registration,'open');assert.equal(model.history.length,1);
});
test('nonowner, blocked owner, activation and audit failure cannot mutate settings',async()=>{
 for(const [opts,actor] of [[{},'student'],[{blocked:1},'owner'],[{enabled:true},'owner'],[{failAudit:true},'owner']]){
  const db=fixture(opts);await assert.rejects(savePlatformSettings(db,actor,input));assert.deepEqual(db.state,{row:initial,versions:[],audit:[]});
 }
});
test('settings UI escapes notices, offers no active policy mutation, uses local route',()=>{
 const html=renderPlatformSettings({enabled:false,legacy:{registration:'open',dailyFreeMinutes:15},draft:{...input,noticeEn:'</textarea><script>alert(1)</script>'},history:[]},'en');
 assert.match(html,/Platform and access settings/);assert.match(html,/&lt;\/textarea&gt;/);assert.doesNotMatch(html,/<script>alert/);
 assert.match(html,/Save draft only/);assert.match(platformSettingsScript,/credentials:'same-origin'/);
 assert.doesNotMatch(platformSettingsScript,/\/activate|\/publish|\/login/);new Function(platformSettingsScript);
});
