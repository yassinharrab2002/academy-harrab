import pg from 'pg'
import {readdirSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
pg.types.setTypeParser(20,Number)
pg.types.setTypeParser(1700,Number)
export const folder=fileURLToPath(new URL('../migrations/',import.meta.url))
const settings={connectionTimeoutMillis:8000,statement_timeout:60000,application_name:'academy-harrab',options:'-c search_path=academy,pg_catalog'}
function config(url){
 const u=new URL(url)
 if(!['postgres:','postgresql:'].includes(u.protocol)||!u.hostname||!u.username)throw Error('Invalid PostgreSQL URL')
 return {...settings,connectionString:url}
}
export async function transaction(pool,fn){
 const client=await pool.connect()
 try{await client.query('BEGIN');const v=await fn(client);await client.query('COMMIT');return v}
 catch(e){await client.query('ROLLBACK').catch(()=>{});throw e}
 finally{client.release()}
}
export function queryAdapter(queryable){
 return {prepare(sql){
 let i=0,args=[]
 const query=sql.replaceAll('?',()=>'$'+(++i))
 const run=()=>queryable.query(query,args)
 return {bind(...values){args=values;return this},run,async first(){return (await run()).rows[0]},async all(){return {results:(await run()).rows}}}
 }}
}
export function adapter(pool){
 return {...queryAdapter(pool),withTransaction(fn){return transaction(pool,client=>fn(queryAdapter(client)))}}
}
export async function provision(url,bootstrap){
 const target=new URL(url),name=decodeURIComponent(target.pathname.slice(1)),role=decodeURIComponent(target.username)
 if(!/^[a-z][a-z0-9_]{0,62}$/.test(name)||/^(postgres|template[01]|harrab_cloud.*)$/.test(name))throw Error('Use a dedicated academy database')
 const test=new pg.Client(config(url))
 try{await test.connect();return}
 catch(e){if(e.code!=='3D000')throw e}
 finally{await test.end().catch(()=>{})}
 const maintenance=new URL(bootstrap||url)
 if(!bootstrap)maintenance.pathname='/postgres'
 if(maintenance.host!==target.host)throw Error('Bootstrap must use the same PostgreSQL host and port')
 const c=new pg.Client(config(maintenance.href))
 try{
 await c.connect()
 await c.query('SELECT pg_advisory_lock(hashtext($1))',['harrab-init-'+name])
 if(!(await c.query('SELECT 1 FROM pg_database WHERE datname=$1',[name])).rowCount){
 const sql=(await c.query("SELECT format('CREATE DATABASE %I OWNER %I TEMPLATE template0 ENCODING ''UTF8''',$1::text,$2::text) AS sql",[name,role])).rows[0].sql
 await c.query(sql)
 console.log('Created database '+name)
 }
 }finally{await c.end().catch(()=>{})}
}
export async function migrate(pool,dir=folder){
 const files=readdirSync(dir).filter(x=>x.endsWith('.sql')).sort().map((name,i)=>{
 if(!name.startsWith(String(i).padStart(4,'0')+'_'))throw Error('Invalid migration sequence')
 const sql=readFileSync(join(dir,name),'utf8').replaceAll('\r\n','\n')
 return {name,sql,hash:createHash('sha256').update(sql).digest('hex')}
 })
 if(files.length<5)throw Error('Missing migration files')
 return transaction(pool,async c=>{
 await c.query("SELECT pg_advisory_xact_lock(hashtext('academy-schema-v1'))")
 await c.query('CREATE SCHEMA IF NOT EXISTS academy')
 await c.query('REVOKE CREATE ON SCHEMA academy FROM PUBLIC')
 await c.query('CREATE TABLE IF NOT EXISTS academy.schema_history(name text PRIMARY KEY,hash text NOT NULL,applied timestamptz NOT NULL DEFAULT now())')
 const applied=(await c.query('SELECT name,hash FROM academy.schema_history ORDER BY name')).rows
 for(const [i,r] of applied.entries())if(r.name!==files[i]?.name||r.hash!==files[i].hash)throw Error('Schema drift or unsafe rollback: '+r.name)
 for(const f of files.slice(applied.length)){
 await c.query(f.sql)
 await c.query('INSERT INTO academy.schema_history(name,hash) VALUES($1,$2)',[f.name,f.hash])
 }
 const tables=['users','identities','sessions','activity','threads','records','attempts','usage','drafts','journal','v2_access_config','v2_plan_drafts','v2_entitlement_profiles','v2_feature_rules','v2_track_rules','v2_user_restrictions','v2_enrollment_reviews','v2_curriculum_nodes','v2_curriculum_versions','v2_curriculum_import','v2_curriculum_import_links','v2_platform_settings','v2_platform_settings_versions','v2_release_candidates','v2_active_runtime','v2_student_assignments','v2_study_leases','v2_assessment_challenges','v2_policy_audit','v2_subscription_requests','v2_payment_policy','v2_payment_policy_audit','v2_payment_orders','v2_payment_broker_links','v2_payment_reconcile_queue','v2_payment_closures','v2_payment_receipts','v2_payment_fulfillments','v2_payment_refunds','v2_payment_refund_resolutions','developer_profiles','ide_workspaces','ide_workspace_versions','ide_project_workspaces','ide_project_versions','ide_telemetry_config','ide_telemetry_policy_audit','ide_telemetry_hourly','owner_media']
 for(const name of tables)await c.query('SELECT 1 FROM academy.'+name+' LIMIT 0')
 return files.length
 })
}
export async function openDatabase(url,bootstrap){
 await provision(url,bootstrap)
 const max=Number(process.env.ACADEMY_DB_POOL_MAX??4)
 if(!Number.isInteger(max)||max<1||max>12)throw Error('ACADEMY_DB_POOL_MAX must be an integer between 1 and 12')
 const pool=new pg.Pool({...config(url),max,idleTimeoutMillis:20000})
 pool.on('error',err=>console.error('Idle PostgreSQL connection error',err.code))
 try{
 const role=(await pool.query('SELECT rolsuper,rolcreaterole,rolbypassrls FROM pg_roles WHERE rolname=current_user')).rows[0]
 if(role.rolsuper||role.rolcreaterole||role.rolbypassrls)throw Error('Use a dedicated non-admin database login')
 const n=await migrate(pool)
 console.log('PostgreSQL schema ready, migrations:',n)
 return pool
 }catch(e){await pool.end();throw e}
}
