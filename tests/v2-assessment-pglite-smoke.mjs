import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {startAssessment,submitAssessment,assessmentOverview} from '../server/v2/assessment.mjs';
if(!process.env.PGLITE_MODULE)throw Error('Set PGLITE_MODULE to an installed PGlite entry file; isolated database only');
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href);
const pg=new PGlite();
try{
 // Minimal compatibility schema for the legacy dependencies referenced by unpublished migration 0005.
 await pg.exec(`CREATE TABLE users(id text PRIMARY KEY,blocked integer NOT NULL DEFAULT 0,plan text NOT NULL DEFAULT '',expires integer NOT NULL DEFAULT 0,bonus integer NOT NULL DEFAULT 0);
 CREATE TABLE records(kind text,id text,data text NOT NULL,PRIMARY KEY(kind,id));
 CREATE TABLE usage(uid text,day text,spent integer,until integer,PRIMARY KEY(uid,day));
 CREATE TABLE attempts(uid text,unit integer,attempt integer,version text,stamp integer,score integer,threshold integer,detail text,PRIMARY KEY(uid,unit,attempt));`);
 await pg.exec(await readFile(new URL('../migrations/0005_v2_entitlement_foundation.sql',import.meta.url),'utf8'));
 console.log('ACADEMY_V2_ADDITIVE_SQL_SCHEMA_OK');
 await pg.exec("INSERT INTO users(id) VALUES('s'),('other'); INSERT INTO usage VALUES('s','2026-12-28',15,1015),('other','2026-12-28',15,1015)");
 const adapter=conn=>({prepare(sql){let n=0,args=[];const query=sql.replaceAll('?',()=>'$'+(++n)),run=()=>conn.query(query,args);return {bind(...v){args=v;return this},run,async first(){return (await run()).rows[0]},async all(){return {results:(await run()).rows}}}}});
 const db={...adapter(pg),withTransaction:fn=>pg.transaction(tx=>fn(adapter(tx)))};
 const course={parts:[[{id:'l1',title:'Lesson',q:'2+2?',src:'print(2+2)',opts:['3','4','5'],answer:'4',why:'Addition'}]],units:[['Arithmetic']]};
 const ctx={actor:'s',admin:false,day:'2026-12-28',now:1000};
 const c=await startAssessment(db,course,ctx,{unit:0});assert.equal(c.attempt,1);assert.equal(c.questions[0].answer,undefined);
 const stored=(await pg.query('SELECT token_hash,state FROM v2_assessment_challenges')).rows[0];assert.notEqual(stored.token_hash,c.token);assert.equal(stored.state,'open');
 await assert.rejects(submitAssessment(db,course,{...ctx,actor:'other'},{token:c.token,answers:[1]}),/CHALLENGE_UNAVAILABLE/);
 await assert.rejects(submitAssessment(db,course,ctx,{token:c.token,answers:[]}),/ANSWER_ALL_QUESTIONS/);
 const final=await submitAssessment(db,course,ctx,{token:c.token,answers:[1]});assert.equal(final.score,100);assert.equal(final.passed,true);assert.equal(final.replayed,false);
 const replay=await submitAssessment(db,course,ctx,{token:c.token,answers:[1]});assert.equal(replay.replayed,true);
 await assert.rejects(submitAssessment(db,course,ctx,{token:c.token,answers:[0]}),/CHALLENGE_ALREADY_SETTLED/);
 assert.equal((await pg.query('SELECT count(*)::int n FROM attempts')).rows[0].n,1);
 const overview=await assessmentOverview(db,course,'s');assert.equal(overview.passedUnits,1);assert.equal(overview.totalAttempts,1);
 await pg.query("INSERT INTO records VALUES('exam','0',$1)",[JSON.stringify({enabled:true,threshold:70,tries:1})]);
 await assert.rejects(startAssessment(db,course,ctx,{unit:0}),/ATTEMPT_LIMIT_REACHED/);
 await pg.query("UPDATE records SET data=$1 WHERE kind='exam' AND id='0'",[JSON.stringify({enabled:true,threshold:70,tries:0})]);
 const second=await startAssessment(db,course,ctx,{unit:0});
 await pg.query("UPDATE records SET data=$1 WHERE kind='exam' AND id='0'",[JSON.stringify({enabled:true,threshold:90,tries:0})]);
 await assert.rejects(submitAssessment(db,course,ctx,{token:second.token,answers:[1]}),/ASSESSMENT_CHANGED/);
 await assert.rejects(startAssessment(db,course,{...ctx,now:1015},{unit:0}),/STUDY_SESSION_REQUIRED/);
 assert.equal((await pg.query('SELECT count(*)::int n FROM attempts')).rows[0].n,1);
 console.log('ACADEMY_V2_ASSESSMENT_SQL_TOKEN_ISOLATION_REPLAY_LIMIT_OK');
}finally{await pg.close()}
