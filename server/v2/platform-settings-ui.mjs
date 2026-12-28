const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function renderPlatformSettings(state,locale){
 const ar=locale!=='en',t=(en,a)=>ar?a:en,d=state.draft;
 const select=(key,label,choices)=>'<label>'+esc(label)+'<select name="'+key+'">'+choices.map(([v,caption])=>'<option value="'+v+'"'+(d[key]===v?' selected':'')+'>'+esc(caption)+'</option>').join('')+'</select></label>';
 const area=(key,label)=>'<label>'+esc(label)+'<textarea name="'+key+'" maxlength="500" rows="3">'+esc(d[key])+'</textarea></label>';
 return '<section class="academyBanner"><div class="tag">Academy 2.0 · OWNER CONSOLE</div><h1>'+t('Platform and access settings','إعدادات المنصة والولوج')+'</h1><p>'+t('Prepare future policy. Current login, MFA, recovery and subscriptions remain unchanged.','جهّز السياسة المستقبلية. تسجيل الدخول والتحقق الثنائي والاستعادة والاشتراكات الحالية لا تتغير.')+'</p></section><section><h2>'+t('Current registration','التسجيل الحالي')+'</h2><p>'+esc(state.legacy.registration==='open'?t('Open','مفتوح'):t('Closed','مغلق'))+' · '+t('Free daily minutes','الدقائق المجانية يومياً')+': '+esc(state.legacy.dailyFreeMinutes??'—')+'</p></section><section><h2>'+t('Future policy draft','مسودة السياسة المستقبلية')+' · <span data-setting-revision>'+esc(d.revision)+'</span></h2>'+(state.enabled&&!state.editable?'<p role="alert">'+t('Draft updates locked.','تعديل المسودة مقفل.')+'</p>':'<form data-settings-draft data-revision="'+esc(d.revision)+'"><div class="grid">'+select('registration',t('Registration','التسجيل'),[['closed',t('Closed','مغلق')],['open',t('Open','مفتوح')]])+select('availability',t('Learning availability','إتاحة التعلم'),[['maintenance',t('Maintenance','صيانة')],['available',t('Available','متاح')]])+select('catalog',t('Public catalogue','دليل الدورات العام'),[['hidden',t('Hidden','مخفي')],['visible',t('Visible','ظاهر')]])+select('defaultLocale',t('Default language','اللغة الافتراضية'),[['ar','العربية'],['en','English']])+'</div>'+area('noticeAr','إعلان بالعربية')+area('noticeEn','English notice')+'<label>'+t('Audit reason','سبب التغيير')+'<input name="reason" minlength="3" maxlength="240" required></label><button class="btn primary" type="submit">'+t('Save draft only','حفظ المسودة فقط')+'</button><p role="status" data-settings-status></p></form>')+'</section><section><h2>'+t('Last saved revisions','آخر الإصدارات المحفوظة')+'</h2><ul>'+state.history.map(x=>'<li>'+esc(x.revision)+' · <time>'+esc(x.savedAt)+'</time></li>').join('')+'</ul><p>'+t('No publication or activation action is available yet.','لا يوجد إجراء للنشر أو التفعيل الآن.')+'</p></section>';
}
export const platformSettingsScript=`document.querySelectorAll('[data-settings-draft]').forEach(form=>{
 const button=form.querySelector('button'),status=form.querySelector('[data-settings-status]');
 const t=(en,ar)=>document.documentElement.lang==='en'?en:ar;
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(button.disabled||!form.reportValidity())return;
  button.disabled=true;status.textContent='';
  const payload={revision:Number(form.dataset.revision)};
  for(const key of ['registration','availability','catalog','defaultLocale','noticeAr','noticeEn','reason'])payload[key]=form.elements[key].value;
  try{
   const response=await fetch('/api/admin/v2/platform-settings',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const result=await response.json();
   if(!response.ok||result.success!==true||result.data?.published!==false||result.data?.activated!==false)throw Error('not_saved');
   form.dataset.revision=String(result.data.revision);document.querySelector('[data-setting-revision]').textContent=form.dataset.revision;
   form.elements.reason.value='';status.textContent=t('Draft saved. Refresh for history.','حُفظت المسودة. حدّث الصفحة لرؤية السجل.');
  }catch{status.textContent=t('Save not confirmed. Refresh before retrying.','لم يتأكد الحفظ. حدّث الصفحة قبل إعادة المحاولة.')}
  finally{button.disabled=false}
 });
});`;
