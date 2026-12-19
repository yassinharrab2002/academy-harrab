import {serve} from '../server/service.mjs'
import assert from 'node:assert/strict'
import {openDatabase,adapter,migrate,folder} from '../server/database.mjs'
const url=new URL(process.env.TEST_DATABASE_URL)
if(!/^\/academy_test_[a-z0-9_]+$/.test(url.pathname))throw Error('Use a new academy_test_ database')
const pool=await openDatabase(url.href,process.env.TEST_BOOTSTRAP_URL)
const db=adapter(pool)
try{
assert.equal((await pool.query('SELECT count(*) n FROM users')).rows[0].n,0,'Tests require an empty database')
let clock=1797681600,calls=0
const origin='https://academy.example'
async function call(path,userId='',body,status=200,from=origin){
 const req=new Request(origin+'/'+path,body?{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)}:{})
 const res=await serve(req,db,userId?{userId,email:userId+'@example.org'}:null,clock)
 const txt=await res.text()
 assert.equal(res.status,status,path+' '+txt.slice(0,90))
 calls++
 return res.headers.get('content-type')?.includes('json')?JSON.parse(txt):txt
}
assert.match(await call(''),/canonical/)
await call('learn','',null,302)
for(const p of ['api/catalog','course.js','app.js','api/lesson?id=0-0','api/admin','api/project?id=0'])await call(p,'',null,401)
assert.equal((await call('api/me','s')).admin,false)
await call('api/admin','s',null,403)
await call('api/catalog','s',null,402)
await call('api/time','s',{},403,'https://elsewhere.example')
await pool.query(`insert into records values('owner','primary','{"uid":"o"}')`)
const a=await call('api/admin','o')
await call('api/admin/settings','o',{...a.cfg,minutes:1})
for(let i=0;i<4;i++){
 await Promise.all([call('api/time','s',{}),call('api/time','s',{})])
 assert.equal((await call('api/me','s')).spent,15*(i+1))
 assert.equal((await call('api/catalog','s')).parts.flat().length,372)
 await call('api/lesson?id=0-0','s')
 clock+=15
}
await call('api/time','s',{},402)
await call('api/lesson?id=0-0','s',null,402)
clock+=86400
await call('api/time','s',{})
const l=await call('api/admin/lesson?id=0-0','o')
await call('api/admin/lesson','o',{...l,unit:0,starter:'',tests:'',hidden:true})
await call('api/lesson?id=0-0','s',null,404)
assert.equal((await call('api/catalog','s')).parts.flat().length,371)
await call('api/admin/restore','o',{kind:'lesson',id:l.id})
await call('api/lesson?id=0-0','s')
await call('api/admin/plan','o',{id:'demo',name:'demo',price:5,currency:'MAD',days:7,minutes:45,active:true,description:''})
await call('api/request','s',{plan:'demo'})
const changes={id:'s',days:7,bonus:5,plan:'demo',clear:true}
await call('api/admin/user','o',changes)
assert.equal((await call('api/me','s')).limit,3000)
clock+=8*86400
assert.equal((await call('api/me','s')).limit,360)
await call('api/admin/user','o',{...changes,blocked:true})
await call('api/time','s',{},403)
await call('api/admin/user','o',{...changes,id:'o'},400)
await call('api/admin/track','o',{id:'0',fields:['<Python>','abc','intro']})
assert.equal((await call('api/catalog','o')).tracks[0][0],'&lt;Python&gt;')
await call('api/admin/unit','o',{id:'0',fields:['first','goal','project','check']})
assert.equal((await call('api/catalog','o')).units[0][2],'project')
await call('api/admin/stats','t',null,403)
await call('api/admin/announcement','o',{text:'news'})
await call('api/admin/message','o',{uid:'t',text:'personal'})
const note={kind:'note',item:'0-0',value:'private'}
for(const [kind,item,value] of [['goal','weekly','70'],['last','current','0-0'],['done','0-0','1'],['practice','0-0','1'],['stars','0-0','1'],['passed','1','1']])await call('api/activity','t',{kind,item,value})
await call('api/activity','t',note)
await call('api/activity','t',{...note,value:'edit'})
const profile=await call('api/profile','t')
assert.equal(profile.activity.length,7)
assert.equal(profile.messages[0].details,'personal')
assert.equal(profile.announcement.text,'news')
assert.equal(profile.week.length,7)
assert.equal(profile.activity.find(r=>r.kind==='note').value,'edit')
assert.equal((await call('api/profile','o')).messages.length,0)
assert.equal((await call('api/profile','o')).activity.length,0)
await call('api/activity','t',{...note,value:''})
assert.equal((await call('api/profile','t')).activity.length,6)
await call('api/activity','t',{...note,item:'missing'},400)
await call('api/activity','t',{kind:'goal',item:'weekly',value:'0'},400)
await call('api/activity','t',{...note,value:'x'.repeat(2501)},400)
await call('api/request','t',{plan:'demo'})
const decision={uid:'t',request:'demo',accept:true}
await call('api/admin/decision','t',decision,403)
await call('api/admin/decision','o',decision)
await call('api/admin/decision','o',decision,409)
const expiry=(await call('api/me','t')).expires
await call('api/request','t',{plan:'demo'})
await call('api/admin/decision','o',decision)
assert.equal((await call('api/me','t')).expires,expiry+604800)
await call('api/request','t',{plan:'demo'})
await call('api/admin/decision','o',{...decision,accept:false})
assert.equal((await call('api/profile','t')).messages[0].action,'declined')
assert.equal((await call('api/admin/stats','o')).events[0].action,'declined')
await call('api/profile','',null,401)
await call('api/activity','',{...note},401)
await call('api/admin/message','t',{text:'x',uid:'o'},403)
await call('api/admin/announcement','t',{text:'x'},403)
const ask={subject:'نص',text:'علامة',lesson:'0-0'}
await call('api/help','',ask,401)
await call('api/admin/help','t',null,403)
await call('api/help','t',{...ask,text:' '},400)
const thread=await call('api/help','t',ask)
const help='api/help?id='+thread.id,staff='api/admin/help?id='+thread.id
await call(help,'other',null,404)
await call(help,'other',{action:'close',revision:1},404)
assert.equal((await call('api/help','other')).length,0)
assert.equal((await call('api/admin/help','o'))[0].subject,ask.subject)
const answer={action:'reply',revision:1,text:'test'}
await call(staff,'o',answer)
await call(staff,'o',answer,409)
const result=await call(help,'t')
assert.equal(result.status,'answered')
assert.equal(result.messages[1].staff,true)
await call(help,'t',{...answer,revision:2})
assert.equal((await call(staff,'o')).status,'open')
await call(help,'t',{action:'close',revision:3})
await call(help,'t',{...answer,revision:4},400)
await call(help,'t',{action:'reopen',revision:4},400)
await call(staff,'o',{action:'reopen',revision:4})
const drafts='api/drafts?id=0-0'
await call(drafts,'',null,401)
await call(drafts,'t',{code:'text'},402)
await call('api/time','t',{})
await call(drafts,'t',{code:'  '},400)
for(const code of ['a','b','c','d','d'])await call(drafts,'t',{code})
assert.deepEqual((await call(drafts,'t')).map(v=>v.code),['d','c','b'])
assert.equal((await call('api/drafts','t'))[0].n,3)
assert.equal((await call(drafts,'o')).length,0)
await call(drafts,'other',{action:'delete'})
assert.equal((await call(drafts,'t')).length,3)
await call(drafts,'t',{action:'delete'})
assert.equal((await call(drafts,'t')).length,0)
await call('api/admin/grades','t',null,403)
await call('api/exam?id=0','other',null,402)
await call('api/admin/grades','o',{unit:0,enabled:false,threshold:65,tries:2})
await call('api/exam?id=0','t',null,403)
await call('api/admin/grades','o',{unit:0,enabled:true,threshold:65,tries:2})
const bank=(await import('../server/content.mjs')).default.course.parts
let totalItems=0
for(let i=0;i<62;i++){
 const path='api/exam?id='+i
 const {questions,version}=await call(path,'t')
 assert.equal(questions.length,6)
 assert(questions.every(x=>!('answer' in x)&&!('why' in x)))
 const answers=questions.map((x,j)=>x.opts.indexOf(bank[i][j].answer))
 const submit={version,answers}
 if(i===0){
 await call(path,'t',{version,answers:[0]},400)
 await call(path,'t',{version,answers:answers.map(()=>-1)},400)
 const bad=await call(path,'t',{version,answers:answers.map(n=>(n+1)%3)})
 assert.equal(bad.score,0)
 assert.equal((await call('api/revise','t')).length,6)
 await call(path,'t',submit,409)
 submit.version=(await call(path,'t')).version
 }
 const result=await call(path,'t',submit)
 assert.equal(result.score,100)
 totalItems+=questions.length
}
await call('api/exam?id=0','t',null,409)
assert.equal((await call('api/revise','t')).length,0)
assert.equal((await call('api/scores','other')).length,0)
assert.equal((await call('api/scores','t')).length,63)
assert.equal((await call('api/admin/grades','o')).length,62)
const grade=await call('api/admin/grades?id=0','o')
assert.equal(grade.scores.length,2)
assert(grade.errors.every(r=>r.correct===1&&r.n===2))
await call('api/drafts?id=debug23','t',{code:'pass'})
await call('api/drafts?id=debug24','t',{code:'pass'},400)
console.log(calls,'HTTP checks passed;',totalItems,'graded questions')

await Promise.all([migrate(pool),migrate(pool)])
assert.equal((await pool.query("SELECT count(*) n FROM attempts")).rows[0].n,63)
console.log('Concurrent migration rerun preserved 63 submissions')
}finally{await pool.end()}
