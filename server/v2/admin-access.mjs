import {FEATURE_CATALOG,FEATURE_KEYS,defaultDraft,normalizeProfile} from './entitlements.mjs';
import {listCommercialDrafts} from './commercial-plans.mjs';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export async function readAccessFoundation(db,legacyPlans,tracks=[]){
 const cfg=await db.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton').first();
 if(!cfg||typeof cfg.enabled!=='boolean')throw new Error('ACADEMY_V2_CONFIG_MISSING');
 const {results:profiles}=await db.prepare(`SELECT p.profile_key,p.plan_id,p.draft_plan_id,p.revision,p.published,p.all_tracks,p.daily_minutes,p.monthly_minutes,p.exam_attempts, count(r.feature_key) FILTER (WHERE r.enabled)::int enabled_features FROM v2_entitlement_profiles p LEFT JOIN v2_feature_rules r USING(profile_key) GROUP BY p.profile_key ORDER BY p.profile_key`).all();
 const {results:features}=await db.prepare('SELECT profile_key,feature_key,enabled FROM v2_feature_rules ORDER BY profile_key,feature_key').all();
 const {results:trackRules}=await db.prepare('SELECT profile_key,track_id FROM v2_track_rules ORDER BY profile_key,track_id').all();
 const model=profiles.map(row=>{
  const p=normalizeProfile({key:row.profile_key,revision:Number(row.revision),published:row.published,allTracks:row.all_tracks,tracks:trackRules.filter(r=>r.profile_key===row.profile_key).map(r=>r.track_id),features:Object.fromEntries(FEATURE_KEYS.map(key=>[key,features.some(r=>r.profile_key===row.profile_key&&r.feature_key===key&&r.enabled===true)])),limits:{dailyMinutes:row.daily_minutes,monthlyMinutes:row.monthly_minutes,examAttempts:row.exam_attempts}});
  return {...row,policy:p};
 });
 const commercialPlans=await listCommercialDrafts(db);
 return {enabled:cfg.enabled,revision:cfg.revision,profiles:model,features:FEATURE_CATALOG,tracks,commercialPlans,legacyPlans:legacyPlans.map(plan=>({id:plan.id,name:plan.name,active:plan.active===true}))};
}
function profileForm(p,title,tracks,locale){
 const ar=locale!=='en',t=(en,a)=>ar?a:en;
 const val=k=>p.limits[k]===null?'':esc(p.limits[k]);
 const checked=k=>p.features[k]?' checked':'';
 return '<details class="academyPathCard"'+(p.key==='free'?' open':'')+'><summary><strong>'+esc(title)+'</strong> · '+t('Draft','مسودة')+' · <span data-a2-revision>'+esc(p.revision)+'</span></summary><form action="/api/admin/v2/access/draft" method="post" data-a2-draft data-key="'+esc(p.key)+'" data-revision="'+esc(p.revision)+'"><p>'+t('Draft only — no student access changes.','مسودة فقط — لا تغيّر دخول الطلاب.')+'</p><fieldset><legend>'+t('Features','الميزات')+'</legend><div class="grid">'+FEATURE_CATALOG.map(f=>'<label><input type="checkbox" name="feature" value="'+esc(f.key)+'"'+checked(f.key)+'> '+esc(f[ar?'ar':'en'])+'</label>').join('')+'</div></fieldset><fieldset><legend>'+t('Curriculum access','الولوج إلى المسارات')+'</legend><label><input type="checkbox" name="allTracks"'+(p.allTracks?' checked':'')+'> '+t('All published tracks','جميع المسارات المنشورة')+'</label><div class="grid">'+tracks.map(r=>'<label><input type="checkbox" name="track" value="'+esc(r.id)+'"'+(p.tracks.includes(r.id)?' checked':'')+(p.allTracks?' disabled':'')+'> '+esc(r.label)+'</label>').join('')+'</div></fieldset><fieldset><legend>'+t('Study limits','حدود التعلم')+'</legend><p>'+t('Enter 0 for none. Leave blank only for unlimited. Both limits apply.','أدخل 0 لعدم السماح، واترك فارغاً فقط لاختيار غير محدود. يطبق الحدان معاً.')+'</p><div class="grid"><label>'+t('Daily minutes','الدقائق يومياً')+'<input type="number" name="dailyMinutes" min="0" max="1440" step="1" value="'+val('dailyMinutes')+'"></label><label>'+t('Monthly minutes','الدقائق شهرياً')+'<input type="number" name="monthlyMinutes" min="0" max="44640" step="1" value="'+val('monthlyMinutes')+'"></label><label>'+t('Exam attempts per unit','محاولات الاختبار لكل وحدة')+'<input type="number" name="examAttempts" min="0" max="1000" step="1" value="'+val('examAttempts')+'"></label></div></fieldset><label>'+t('Audit reason','سبب التغيير في السجل')+'<input name="reason" required minlength="3" maxlength="240"></label><button class="btn primary" type="submit">'+t('Save draft only','حفظ المسودة فقط')+'</button><p role="status" data-a2-status></p></form></details>';
}
export function renderAccessFoundationBody(state,locale){
 const ar=locale!=='en',t=(en,a)=>ar?a:en;
 const status=state.enabled?t('V2 activation requires separate review','التفعيل يتطلب مراجعة مستقلة'):t('Legacy authorization remains active','الولوج الحالي مستمر');
 const free=state.profiles.find(p=>p.profile_key==='free');
 const candidates=[{policy:free?.policy??defaultDraft(),name:t('Free-account profile','ملف الحساب المجاني')},...state.legacyPlans.map(plan=>({name:plan.name+(plan.active?'':' · '+t('Inactive','غير مفعّلة')),policy:state.profiles.find(p=>p.plan_id===plan.id)?.policy??defaultDraft(plan.id)})),...state.commercialPlans.filter(p=>!p.archived).map(plan=>({name:plan.name+' · '+t('Academy 2.0 draft','مسودة Academy 2.0'),policy:state.profiles.find(p=>p.draft_plan_id===plan.id)?.policy??defaultDraft(plan.id)}))];
 return '<section class="academyBanner"><div class="tag">Academy 2.0 · OWNER CONSOLE</div><h1>'+t('Access and plan control','التحكم في الولوج والخطط')+'</h1><p>'+esc(status)+'</p><a class="btn" href="/admin/v2/plans">'+t('Create and manage plan drafts','إنشاء وإدارة مسودات الخطط')+'</a></section><section><h2>'+t('Entitlement profiles','ملفات الصلاحيات')+'</h2><p>'+t('Edit draft policies here. Existing subscriptions remain unchanged; publishing and activation are separate work.','عدّل المسودات هنا. الاشتراكات الحالية لم تتغير؛ النشر والتفعيل عمل مستقل.')+'</p>'+(state.enabled&&!state.editable?'<p role="alert">'+t('Draft updates blocked pending review.','تعديل المسودات موقوف حتى المراجعة.')+'</p>':candidates.map(x=>x.policy.published?'<article><h3>'+esc(x.name)+'</h3><p>'+t('Published profile: editing is blocked.','ملف منشور: التعديل موقوف.')+'</p></article>':profileForm(x.policy,x.name,state.tracks,locale)).join(''))+'</section><section><h2>'+t('Feature catalogue','دليل الميزات')+'</h2><div class="grid">'+state.features.map(f=>'<article><h3>'+esc(f[ar?'ar':'en'])+'</h3><code dir="ltr">'+esc(f.key)+'</code></article>').join('')+'</div></section>';
}
export const draftEditorScript=`document.querySelectorAll('[data-a2-draft]').forEach(form=>{
 const button=form.querySelector('button[type=submit]'),status=form.querySelector('[data-a2-status]'),all=form.elements.allTracks;
 const sync=()=>{for(const checkbox of form.querySelectorAll('input[name=track]')){checkbox.disabled=all.checked;if(all.checked)checkbox.checked=false}};
 all.addEventListener('change',sync);sync();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(button.disabled||!form.reportValidity())return;
  const features=Object.fromEntries(Array.from(form.querySelectorAll('input[name=feature]'),x=>[x.value,x.checked]));
  const value=k=>form.elements[k].value===''?null:Number(form.elements[k].value);
  const profile={key:form.dataset.key,revision:Number(form.dataset.revision),published:false,allTracks:all.checked,tracks:all.checked?[]:Array.from(form.querySelectorAll('input[name=track]:checked'),x=>x.value),features,limits:{dailyMinutes:value('dailyMinutes'),monthlyMinutes:value('monthlyMinutes'),examAttempts:value('examAttempts')}};
  button.disabled=true;status.textContent='';
  try{const r=await fetch('/api/admin/v2/access/draft',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({profile,reason:form.elements.reason.value})});
   const body=await r.json();if(!r.ok||body.success!==true||body.data?.published!==false||body.data?.activated!==false)throw Error('not_saved');
   form.dataset.revision=String(body.data.revision);form.closest('details').querySelector('[data-a2-revision]').textContent=String(body.data.revision);form.elements.reason.value='';
   status.textContent=document.documentElement.lang==='en'?'Draft saved. No access changes.':'حُفظت المسودة. لم تتغير صلاحيات الدخول.';
  }catch{status.textContent=document.documentElement.lang==='en'?'Draft not confirmed. Refresh before retrying.':'لم يتأكد الحفظ. حدّث الصفحة قبل إعادة المحاولة.';}
  finally{button.disabled=false}
 });
});`;
