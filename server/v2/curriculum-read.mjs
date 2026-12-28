import {DraftPolicyError} from './draft-policy.mjs';
const fail=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const nodeId=/^node-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export function parseCurriculumQuery(params){
 if(!(params instanceof URLSearchParams))fail('INVALID_CONTENT_QUERY');
 for(const k of params.keys())if(!['q','page','nodePage','lang'].includes(k)||params.getAll(k).length!==1)fail('INVALID_CONTENT_QUERY');
 const q=(params.get('q')||'').trim(),page=params.get('page')||'1',nodePage=params.get('nodePage')||'1';
 if(q.length>100||/[\u0000-\u001f\u007f]/.test(q)||! /^(?:[1-9]|[1-9][0-9]|[12][0-9][0-9])$/.test(page)||!/^(?:[1-9]|[1-9][0-9])$/.test(nodePage))fail('INVALID_CONTENT_QUERY');
 return {q,page:Number(page),nodePage:Number(nodePage)};
}
export async function readParentChoices(db){
 const {results}=await db.prepare("SELECT id,kind,title_ar,title_en FROM v2_curriculum_nodes WHERE kind<>'lesson' AND archived=false ORDER BY kind,position,id LIMIT 501").all();
 if(results.length>500)fail('PARENT_DIRECTORY_LIMIT',409);
 return results;
}
export async function readCurriculumOverview(db,inventory,params){
 const {q,page,nodePage}=parseCurriculumQuery(params),limit=25;
 const selected=inventory.filter(x=>!q||x.id.toLowerCase().includes(q.toLowerCase())||x.title.toLowerCase().includes(q.toLowerCase()));
 const {results:nodes}=await db.prepare('SELECT id,kind,parent_id,position,title_ar,title_en,source_lesson_id,archived,revision FROM v2_curriculum_nodes ORDER BY archived,kind,position,id LIMIT ? OFFSET ?').bind(limit+1,(nodePage-1)*limit).all();
 const parents=await readParentChoices(db);
 const cfg=await db.prepare('SELECT enabled FROM v2_access_config WHERE singleton').first();
 if(!cfg||typeof cfg.enabled!=='boolean')fail('CONTROL_UNAVAILABLE',503);
 return {enabled:cfg.enabled,legacyCount:inventory.length,filteredCount:selected.length,legacy:selected.slice((page-1)*limit,page*limit),q,page,nodePage,hasNextLegacy:page*limit<selected.length,hasNextNodes:nodes.length>limit,nodes:nodes.slice(0,limit),parents};
}
export async function readCurriculumNode(db,id){
 if(typeof id!=='string'||!nodeId.test(id))fail('UNKNOWN_NODE',404);
 const node=await db.prepare('SELECT id,kind,parent_id,position,source_lesson_id,title_ar,title_en,summary_ar,summary_en,body_ar,body_en,example_code,exercise_ar,exercise_en,archived,revision FROM v2_curriculum_nodes WHERE id=?').bind(id).first();
 if(!node)fail('UNKNOWN_NODE',404);
 const v=await db.prepare('SELECT count(*)::int n FROM v2_curriculum_versions WHERE node_id=?').bind(id).first();
 const cfg=await db.prepare('SELECT enabled FROM v2_access_config WHERE singleton').first();
 if(!cfg||typeof cfg.enabled!=='boolean')fail('CONTROL_UNAVAILABLE',503);
 return {node,versionCount:v.n,parents:await readParentChoices(db),enabled:cfg.enabled};
}
