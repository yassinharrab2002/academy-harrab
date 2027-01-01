import { academySearchTitle, renderAcademySearchFaq } from '../five-axis-content.mjs';
import {readRuntimeConfig} from './runtime-access.mjs';
import {DraftPolicyError} from './draft-policy.mjs';
import {priceDecimalFromMinor} from './commercial-plans.mjs';
import {academyPriceMinor} from './payments.mjs';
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
export function publicReleaseModel(runtime,locale,payment={available:false}){
 if(!runtime.enabled||runtime.engine.schema!==2)throw new DraftPolicyError('PUBLIC_RELEASE_UNAVAILABLE',503);
 const {engine}=runtime,s=engine.settings;
 const visible=s.catalog==='visible'&&s.availability==='available';
 const order=(a,b)=>Number(a.position)-Number(b.position)||a.id.localeCompare(b.id);
 const courses=visible?[...engine.nodes.values()].filter(n=>n.kind==='course').sort(order).map(n=>({title:named(n,locale,'title'),summary:named(n,locale,'summary'),tracks:engine.tracks.filter(t=>t.parent_id===n.id).sort(order).map(t=>({title:named(t,locale,'title'),summary:named(t,locale,'summary')}))})):[];
 const plans=visible?[...engine.nativePlans.values()].map(p=>({name:p.name,description:p.description,currency:p.currency,price:priceDecimalFromMinor(Number(p.price_minor)),days:Number(p.duration_days),...(payment.available&&Number(p.price_minor)>0?{gross:priceDecimalFromMinor(academyPriceMinor(Number(p.price_minor),payment.taxRateBasisPoints,payment.taxInclusive).amountMinor),checkout:true}:{})})):[];
 return {courses,plans,registration:s.registration==='open'&&s.availability==='available',visible,maintenance:s.availability==='maintenance',notice:locale==='en'?s.notice_en:s.notice_ar};
}
export function renderPublicRelease(model,path,logged,locale){
 const t=(ar,en)=>locale==='en'?en:ar;
 const action=logged?'/dashboard':model.registration?'/register':'/login';
 const actionLabel=logged?t('لوحة التعلم','Learning dashboard'):model.registration?t('إنشاء حساب','Create account'):t('تسجيل الدخول','Sign in');
 const genericTitle=path==='courses'?t('المسارات التعليمية','Learning paths'):path==='about'?t('عن الأكاديمية','About the academy'):t('تعلّم. ابنِ. تطوّر.','Learn. Build. Grow.');
 const title=model.visible?(academySearchTitle(path?'/'+path:'/',locale)?.h1??genericTitle):genericTitle;
 const label=t('منصة التعلم','Learning platform');
 const description=t('منصة تعليم البرمجة ضمن منظومة Harrab Cloud.','Programming education in the Harrab Cloud ecosystem.');
 const trackCount=model.visible?model.courses.reduce((n,c)=>n+c.tracks.length,0):0;
 const btn=(href,label,primary=false)=>'<a class="hc-academy-button'+(primary?' primary':'')+'" href="'+href+'">'+esc(label)+'</a>';
 const messages=(model.notice?'<p class="hc-release-notice" role="status">'+esc(model.notice)+'</p>':'')+(model.maintenance?'<p class="hc-release-notice" role="status">'+t('منصة التعلم في الصيانة.','Learning is under maintenance.')+'</p>':'')+(!model.registration?'<p class="hc-release-notice">'+t('التسجيل مغلق حاليًا. يمكن لأصحاب الحسابات تسجيل الدخول.','Registration is closed. Existing account holders can sign in.')+'</p>':'');
 const catalog=model.visible?model.courses.map((c,i)=>'<article class="hc-release-course"><div class="hc-release-course-head"><span class="hc-number-icon">'+String(i+1).padStart(2,'0')+'</span><div><h3>'+esc(c.title)+'</h3><p>'+esc(c.summary)+'</p></div></div><div class="hc-release-track-grid">'+c.tracks.map((track,j)=>'<div class="hc-release-track"><span class="hc-release-track-id">'+String(j+1).padStart(2,'0')+'</span><div><h4>'+esc(track.title)+'</h4><p>'+esc(track.summary)+'</p></div></div>').join('')+'</div></article>').join(''):'<p class="hc-release-notice" role="status">'+t('عرض المسارات غير متاح حاليًا.','The public catalogue is currently unavailable.')+'</p>';
 const pricing=model.visible&&model.plans.length?'<section class="hc-public-section" id="plans"><div class="hc-academy-section-heading"><span class="hc-academy-eyebrow">'+t('العضوية','Membership')+'</span><h2>'+t('الخطط التعليمية','Learning plans')+'</h2></div><div class="hc-feature-grid">'+model.plans.map(p=>'<article class="hc-academy-card hc-plan-card"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p><strong class="hc-plan-value">'+esc(p.gross??p.price)+' '+esc(p.currency)+'</strong><p>'+esc(p.days)+' '+t('يومًا','days')+'</p><small>'+(p.checkout?t('السعر الإجمالي شامل الضريبة المطبّقة.','Total includes applicable tax.'):t('تخضع الاشتراكات لمراجعة الإدارة.','Subscriptions are subject to owner review.'))+'</small>'+btn(logged&&p.checkout?'/account':action,logged&&p.checkout?t('العضوية والدفع','Membership and payment'):actionLabel,true)+'</article>').join('')+'</div></section>':'';
 return '<main id="hc-academy-main" class="hc-academy-public hc-release-public"><section class="hc-academy-hero"><div class="hc-academy-wrap hc-hero-grid"><div class="hc-hero-copy"><span class="hc-hero-pill">Harrab Cloud · Academy</span><h1>'+esc(title)+'<span>'+esc(label)+'</span></h1><p>'+esc(description)+'</p>'+messages+'<div class="hc-actions">'+(logged||!model.visible?btn(action,actionLabel,true)+btn('/courses',t('استكشف المسارات','Explore paths')):btn('/courses',t('استكشف مسار التعلم','Explore learning paths'),true)+btn('/practice',t('جرّب تمريناً مجانياً','Try a free exercise')))+'</div></div><div class="hc-hero-preview hc-release-preview"><div class="hc-preview-head"><strong>'+t('رحلتك التعليمية','Your learning journey')+'</strong><span>Academy</span></div>'+ (model.visible?'<div class="hc-release-count"><strong>'+model.courses.length+'</strong><span>'+t('دورات منشورة','Published courses')+'</span><strong>'+trackCount+'</strong><span>'+t('مسارات تعليمية','Learning tracks')+'</span></div>':'<p>'+t('ستظهر الدورات عند إتاحة دليل المسارات.','Courses appear when the catalogue is available.')+'</p>')+'<div class="hc-release-preview-steps"><span>'+t('1 · اختر مسارك','1 · Choose a path')+'</span><span>'+t('2 · تعلّم وطبّق','2 · Learn and practice')+'</span><span>'+t('3 · تابع تقدمك','3 · Track progress')+'</span></div>'+btn(action,actionLabel)+'</div></div></section><div class="hc-academy-wrap hc-public-sections"><section class="hc-public-section"><div class="hc-academy-section-heading"><span class="hc-academy-eyebrow">'+t('المنهج المنشور','Published curriculum')+'</span><h2>'+t('استكشف مساراتك','Explore your paths')+'</h2></div><div class="hc-release-course-list">'+catalog+'</div></section>'+(path===''?pricing:'')+(path===''&&model.visible?renderAcademySearchFaq(locale):'')+'<section class="hc-academy-cta"><div><h2>'+t('تعلّم ضمن منظومة واحدة','Learn in one ecosystem')+'</h2><p>'+t('حساب الأكاديمية مستقل عن Cloud وDevelopers.','Academy accounts are independent of Cloud and Developers.')+'</p></div>'+btn(action,actionLabel,true)+'</section></div></main>';
}

export function renderAcademyPublicPricing(plans,logged,registration,locale){
 const t=(ar,en)=>locale==='en'?en:ar;
 const url=logged?'/account':registration?'/register':'/login',label=logged?t('إدارة العضوية','Manage membership'):registration?t('إنشاء حساب','Create account'):t('تسجيل الدخول','Sign in');
 return '<main id="hc-academy-main" class="hc-academy-public"><section class="hc-academy-hero"><div class="hc-academy-wrap"><span class="hc-hero-pill">Harrab Cloud · Academy</span><h1>'+t('الخطط والأسعار','Academy plans and pricing')+'</h1><p>'+t('اختر عضويتك التعليمية من الخطط المنشورة والمعتمدة من الإدارة. هذه الخطط مستقلة عن تخزين Harrab Cloud.','Choose an owner-published learning membership. These plans are separate from Harrab Cloud storage.')+'</p></div></section><section id="plans" class="hc-public-section"><div class="hc-academy-wrap"><h2>'+t('الخطط المتاحة','Available plans')+'</h2>'+(plans.length?'<div class="hc-feature-grid">'+plans.map(p=>'<article class="hc-academy-card hc-plan-card"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p><strong class="hc-plan-value">'+esc(p.gross??p.price)+' '+esc(p.currency)+'</strong><p>'+esc(p.days)+' '+t('يومًا','days')+'</p><p>'+ (p.checkout?t('السعر الإجمالي شامل الضريبة المطبّقة.','Total includes applicable tax.'):t('العضوية تخضع لمراجعة الإدارة.','Membership is subject to owner review.'))+'</p><a class="hc-academy-button primary" href="'+url+'">'+label+'</a></article>').join('')+'</div>':'<p>'+t('لا توجد خطط منشورة حاليًا.','No plans are currently published.')+'</p>')+'</div></section></main>';
}
