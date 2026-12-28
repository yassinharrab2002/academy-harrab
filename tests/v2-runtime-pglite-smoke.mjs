import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {defaultDraft} from '../server/v2/entitlements.mjs';
import {snapshotDigest} from '../server/v2/release-candidate.mjs';
import {readRuntimeConfig,readAccessPreview,learningRuntimeHeld} from '../server/v2/runtime-access.mjs';
if(!process.env.PGLITE_MODULE)throw Error('Set PGLITE_MODULE to an isolated PGlite entry');
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href),pg=new PGlite();
try{
 await pg.exec("CREATE TABLE users(id text PRIMARY KEY,blocked integer NOT NULL DEFAULT 0,plan text NOT NULL DEFAULT '',expires integer NOT NULL DEFAULT 0,request text NOT NULL DEFAULT ''); CREATE TABLE records(kind text,id text,data text,PRIMARY KEY(kind,id)); INSERT INTO users(id) VALUES('owner'),('student'); INSERT INTO records VALUES('owner','primary','{\"uid\":\"owner\"}');");
 await pg.exec(await readFile(new URL('../migrations/0005_v2_entitlement_foundation.sql',import.meta.url),'utf8'));
 const adapter={prepare(sql){let i=0,a=[];const stmt=sql.replaceAll('?',()=>'$'+(++i)),run=()=>pg.query(stmt,a);return {bind(...x){a=x;return this},run,async first(){return (await run()).rows[0]},async all(){return {results:(await run()).rows}}}}};
 assert.equal((await readRuntimeConfig(adapter)).enabled,false);
 const id='release-00000000-0000-0000-0000-000000000001',nodes=['course','track','unit','lesson'].map((kind,i)=>({kind,id:'node-00000000-0000-0000-0000-00000000000'+(i+1),parent_id:i?'node-00000000-0000-0000-0000-00000000000'+i:null,revision:1,archived:false,source_lesson_id:i===3?'0-0':null,title_ar:'عنوان',title_en:'Title'}));
 const draft=defaultDraft();draft.revision=1;draft.allTracks=true;draft.features.catalog=true;draft.features.lesson_read=true;
 const snapshot={schema:1,settings:{revision:1,registration:'open',availability:'available',catalog:'visible',default_locale:'ar'},nodes,policies:[{policy:draft,link:{native:null,legacy:null}}],legacyPlans:[],plans:[],legacyDigest:'a'.repeat(64),importLinks:[]};
 await pg.query('INSERT INTO v2_release_candidates(id,digest,snapshot,actor) VALUES($1,$2,$3,$4)',[id,snapshotDigest(snapshot),JSON.stringify(snapshot),'owner']);
 const p=await readAccessPreview(adapter,'owner','student',id,1000);assert.equal(p.selected.profile,'free');assert.equal(p.activated,false);
 await pg.query("INSERT INTO v2_user_restrictions(uid,feature_key,created_by,reason) VALUES('student','lesson_read','owner','Fixture restriction')");
 const restricted=await readAccessPreview(adapter,'owner','student',id,1000);assert.deepEqual(restricted.selected.tracks[0].features,['catalog']);
 // Test-only manual inconsistent flag must fail closed; this is never an activation command.
 await pg.exec('UPDATE v2_access_config SET enabled=true,revision=1 WHERE singleton');
 await assert.rejects(readRuntimeConfig(adapter),/RUNTIME_POINTER_INVALID/);
 await pg.query('INSERT INTO v2_active_runtime(release_id,config_revision,actor) VALUES($1,$2,$3)',[id,1,'owner']);
 const configured=await readRuntimeConfig(adapter);assert.equal(configured.engine.id,id);assert.equal(learningRuntimeHeld(configured,'api/lesson',false),true);
 console.log('RUNTIME_SQL_POINTER_INTEGRITY_OWNER_PREVIEW_RESTRICTION_OK');
}finally{await pg.close()}
