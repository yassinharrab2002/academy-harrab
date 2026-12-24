import payload from '../server/content.mjs'
import {createHash} from 'node:crypto'
const c=payload.course
if(!Array.isArray(c.parts)||!Array.isArray(c.units)||!Array.isArray(c.tracks))throw Error('Invalid curriculum structure')
const lessons=c.parts.flat(),ids=new Set(),fingerprints=new Map(),issues=[]
for(const [i,l] of lessons.entries()){
 const ref=typeof l.id==='string'&&/^\d+-\d+$/.test(l.id)?l.id:'index:'+i
 if(ref.startsWith('index:')||ids.has(ref))issues.push({ref,kind:'invalid_or_duplicate_id'})
 ids.add(ref)
 const {id,...body}=l
 const hash=createHash('sha256').update(JSON.stringify(body)).digest('hex')
 if(fingerprints.has(hash))issues.push({ref,kind:'duplicate_payload',other:fingerprints.get(hash)})
 fingerprints.set(hash,ref)
 for(const k of ['starter','tests','answer','why'])if(typeof l[k]!=='string'||!l[k].trim())issues.push({ref,kind:'missing_or_nontext_'+k})
 if(!Array.isArray(l.opts)||!l.opts.includes(l.answer))issues.push({ref,kind:'invalid_quiz'})
}
console.log(JSON.stringify({units:c.units.length,tracks:c.tracks.length,lessons:lessons.length,projects:c.projects?.length,issues,limitations:['Structural checks only; no pedagogical scoring or execution','Missing fields require manual review']},null,2))
if(issues.some(x=>['invalid_or_duplicate_id','invalid_quiz'].includes(x.kind)))process.exitCode=1
