import {readRuntimeConfig} from './runtime-access.mjs';
import {DraftPolicyError} from './draft-policy.mjs';
import {priceDecimalFromMinor} from './commercial-plans.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const named=(n,locale,field)=>String(n[field+'_'+locale]||n[field+'_ar']||'');
const safe=(status)=>{throw new DraftPolicyError('REGISTRATION_POLICY_UNAVAILABLE',status)};
export async function registrationAllowed(db,{transactional=false}={}){
 // The same singleton row is exclusively locked by release activation. A registration
 // must check again inside its user+identity insertion transaction.
 if(transactional){
  const lock=await db.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton FOR SHARE').first();
  if(!lock||typeof lock.enabled!=='boolean')safe(503);
 }
 const runtime=await readRuntimeConfig(db);
 if(runtime.enabled)return runtime.engine.schema===2&&runtime.engine.settings.registration==='open'&&runtime.engine.settings.availability==='available';
 const row=await db.prepare("SELECT data FROM records WHERE kind='settings' AND id='main'"+(transactional?' FOR SHARE':'')).first();
 let settings;try{settings=JSON.parse(row?.data||'{}')}catch{safe(503)}
 return settings.open!==false;
}
export function publicReleaseModel(runtime,locale){
 if(!runtime.enabled||runtime.engine.schema!==2)throw new DraftPolicyError('PUBLIC_RELEASE_UNAVAILABLE',503);
 const {engine}=runtime,s=engine.settings;
 const visible=s.catalog==='visible'&&s.availability==='available';
 const order=(a,b)=>Number(a.position)-Number(b.position)||a.id.localeCompare(b.id);
 const courses=visible?[...engine.nodes.values()].filter(n=>n.kind==='course').sort(order).map(n=>({title:named(n,locale,'title'),summary:named(n,locale,'summary'),tracks:engine.tracks.filter(t=>t.parent_id===n.id).sort(order).map(t=>({title:named(t,locale,'title'),summary:named(t,locale,'summary')}))})):[];
 const plans=visible?[...engine.nativePlans.values()].map(p=>({name:p.name,description:p.description,currency:p.currency,price:priceDecimalFromMinor(Number(p.price_minor)),days:Number(p.duration_days)})):[];
 return {courses,plans,registration:s.registration==='open'&&s.availability==='available',visible,maintenance:s.availability==='maintenance',notice:locale==='en'?s.notice_en:s.notice_ar};
}
export function renderPublicRelease(model,path,logged,locale){
 const t=(ar,en)=>locale==='en'?en:ar;
 const action=logged?'/dashboard':model.registration?'/register':'/login';
 const actionLabel=logged?t('لوحة التعلم','Learning dashboard'):model.registration?t('إنشاء حساب','Create account'):t('تسجيل الدخول','Sign in');
 const title=path==='courses'?t('المسارات التعليمية','Learning paths'):path==='about'?t('عن الأكاديمية','About the academy'):t('تعلّم. ابنِ. تطوّر.','Learn. Build. Grow.');
 const catalog=model.visible?model.courses.map(c=>'<section><h2>'+esc(c.title)+'</h2><p>'+esc(c.summary)+'</p><div class="grid">'+c.tracks.map(t=>'<article><h3>'+esc(t.title)+'</h3><p>'+esc(t.summary)+'</p></article>').join('')+'</div></section>').join(''):'<p role="status">'+t('عرض المسارات غير متاح حاليًا.','The public catalogue is currently unavailable.')+'</p>';
 const pricing=model.visible&&model.plans.length?'<section><h2>'+t('الخطط التعليمية','Learning plans')+'</h2><div class="grid">'+model.plans.map(p=>'<article><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p><strong>'+esc(p.price)+' '+esc(p.currency)+'</strong><p>'+esc(p.days)+' '+t('يومًا','days')+'</p><p>'+t('تخضع الاشتراكات لمراجعة الإدارة.','Subscriptions are subject to owner review.')+'</p></article>').join('')+'</div></section>':'';
 return '<main id="hc-academy-main" class="wrap portal"><section class="academyBanner"><h1>'+title+'</h1><p>'+t('منصة تعليم البرمجة ضمن منظومة Harrab Cloud.','Programming education in the Harrab Cloud ecosystem.')+'</p>'+(model.notice?'<p role="status">'+esc(model.notice)+'</p>':'')+(model.maintenance?'<p role="status">'+t('منصة التعلم في الصيانة.','Learning is under maintenance.')+'</p>':'')+(!model.registration?'<p>'+t('التسجيل مغلق حاليًا. يمكن لأصحاب الحسابات تسجيل الدخول.','Registration is closed. Existing account holders can sign in.')+'</p>':'')+'<a class="btn primary" href="'+action+'">'+actionLabel+'</a> <a class="btn" href="/courses">'+t('استكشف المسارات','Explore paths')+'</a></section>'+catalog+(path===''?pricing:'')+'</main>';
}
