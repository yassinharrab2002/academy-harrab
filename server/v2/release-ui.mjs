const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const messages={
 PLATFORM_SETTINGS_REQUIRED:['Save platform settings','احفظ إعدادات المنصة'],
 CURRICULUM_REQUIRED:['Create the curriculum','أنشئ المنهج'],
 BILINGUAL_TITLE_REQUIRED:['Complete bilingual titles','أكمل العناوين باللغتين'],
 EMPTY_CURRICULUM_BRANCH:['Complete empty curriculum branches','أكمل فروع المنهج الفارغة'],
 LESSON_CONTENT_REQUIRED:['Complete new lesson text','أكمل محتوى الدروس الجديدة'],
 LEGACY_LESSONS_NOT_MAPPED:['Map all visible existing lessons','اربط جميع الدروس الحالية الظاهرة'],
 PLAN_POLICY_REQUIRED:['Save every required plan profile','احفظ صلاحيات جميع الخطط المطلوبة'],
 TRACK_POLICY_NEEDS_V2_MAPPING:['Select Academy 2.0 tracks in plan policies','اختر مسارات Academy 2.0 في صلاحيات الخطط'],
 DUPLICATE_SIBLING_POSITION:['Assign unique positions within each parent','حدد ترتيبًا فريدًا ضمن كل فرع'],
 TRACK_SCOPE_REQUIRED:['Choose allowed tracks for enabled features','حدد المسارات للميزات المفعلة'],
 CATALOG_PERMISSION_REQUIRED:['Enable catalogue for lesson access','فعّل دليل المنهج للولوج إلى الدروس']
};
export function renderReleaseReview(v,locale){
 const ar=locale!=='en',t=(en,a)=>ar?a:en;
 const c=v.counts;
 return '<section class="academyBanner"><div class="tag">ACADEMY 2.0 · RELEASE REVIEW</div><h1>'+t('Release preparation','تجهيز الإصدار')+'</h1><p>'+t('Prepare an immutable candidate. No student access changes.','جهّز إصدارًا ثابتًا. لن تتغير صلاحيات الطلاب.')+'</p></section><section><h2>'+t('Readiness','الجاهزية')+'</h2><div class="grid">'+[[t('Courses','الدورات'),c.course],[t('Tracks','المسارات'),c.track],[t('Units','الوحدات'),c.unit],[t('Lessons','الدروس'),c.lesson],[t('Unmapped existing lessons','الدروس الحالية غير المرتبطة'),v.unmappedLegacyLessons],[t('Plan profiles','ملفات الخطط'),v.configuredProfiles+'/'+v.requiredProfiles]].map(([k,x])=>'<article><h3>'+esc(k)+'</h3><strong>'+esc(x)+'</strong></article>').join('')+'</div><ul>'+v.blockers.map(code=>'<li>'+esc(messages[code]?.[ar?1:0]??code)+'</li>').join('')+'</ul><p><a class="btn" href="/admin/v2/curriculum">'+t('Curriculum','المنهج')+'</a> <a class="btn" href="/admin/v2/access">'+t('Plan policies','الصلاحيات')+'</a> <a class="btn" href="/admin/v2/platform-settings">'+t('Settings','الإعدادات')+'</a></p>'+(v.ready?'<form data-release-prepare data-digest="'+esc(v.digest)+'"><p><code dir="ltr">'+esc(v.digest)+'</code></p><label><input type="checkbox" name="confirm" required> '+t('Prepare this exact reviewed snapshot only','أوافق على تجهيز هذه النسخة المحددة فقط')+'</label><label>'+t('Audit reason','سبب التغيير')+'<input name="reason" required minlength="3" maxlength="240"></label><button class="btn primary" type="submit">'+t('Prepare candidate','تجهيز الإصدار')+'</button><p role="status" data-release-status></p></form>':'<p role="status">'+t('Resolve blockers before preparing.','أكمل المتطلبات قبل التجهيز.')+'</p>')+'</section><section><h2>'+t('Prepared candidates','الإصدارات المجهزة')+'</h2><ul>'+v.history.map(r=>'<li><code dir="ltr">'+esc(r.id)+'</code> · '+esc(r.created_at)+'</li>').join('')+'</ul></section>';
}
export const releaseReviewScript=`document.querySelectorAll('[data-release-prepare]').forEach(form=>{
 const button=form.querySelector('button'),status=form.querySelector('[data-release-status]'),t=(en,ar)=>document.documentElement.lang==='en'?en:ar;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(button.disabled||!form.reportValidity()||!form.elements.confirm.checked)return;
  button.disabled=true;
  try{const r=await fetch('/api/admin/v2/releases',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({digest:form.dataset.digest,reason:form.elements.reason.value})});
   const j=await r.json();if(!r.ok||j.success!==true||j.data?.published!==false||j.data?.activated!==false)throw Error();
   status.textContent=t('Candidate prepared. Refresh for history.','تم تجهيز الإصدار. حدّث الصفحة لرؤية السجل.');
  }catch{status.textContent=t('Not confirmed. Refresh and review again.','لم يتأكد التجهيز. حدّث الصفحة وأعد المراجعة.');button.disabled=false}
 });
});`;
