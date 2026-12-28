import {FEATURE_CATALOG} from './entitlements.mjs';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
/** Owner-only caller. Read-only snapshot; no write or activation endpoint exists in this slice. */
export async function readAccessFoundation(db,legacyPlans){
 const cfg=await db.prepare('SELECT enabled,revision FROM v2_access_config WHERE singleton').first();
 if(!cfg||typeof cfg.enabled!=='boolean')throw new Error('ACADEMY_V2_CONFIG_MISSING');
 const {results:profiles}=await db.prepare(`SELECT p.profile_key,p.plan_id,p.revision,p.published,p.all_tracks,p.daily_minutes,p.monthly_minutes,p.exam_attempts, count(r.feature_key) FILTER (WHERE r.enabled)::int enabled_features FROM v2_entitlement_profiles p LEFT JOIN v2_feature_rules r USING(profile_key) GROUP BY p.profile_key ORDER BY p.profile_key`).all();
 return {enabled:cfg.enabled,revision:cfg.revision,profiles,features:FEATURE_CATALOG,legacyPlans:legacyPlans.map(plan=>({id:plan.id,name:plan.name,active:plan.active===true}))};
}
export function renderAccessFoundationBody(state,locale){
 const ar=locale!=='en',t=(en,a)=>ar?a:en;
 const status=state.enabled?t('V2 activation requires separate review','التفعيل يتطلب مراجعة مستقلة'):t('Legacy authorization remains active','الولوج الحالي مستمر');
 const rows=state.profiles.map(p=>'<article class="hc-academy-card"><h3>'+esc(p.profile_key==='free'?t('Free-account profile','ملف الحساب المجاني'):p.plan_id)+'</h3><p>'+t('Revision','الإصدار')+': '+esc(p.revision)+' · '+(p.published?t('Published','منشور'):t('Draft','مسودة'))+'</p><p>'+esc(p.enabled_features)+' / '+FEATURE_CATALOG.length+' '+t('features enabled','ميزات مفعلة')+'</p><p>'+t('Daily minutes','الدقائق يومياً')+': '+esc(p.daily_minutes===null?t('Unlimited','غير محدود'):p.daily_minutes)+'</p></article>').join('');
 return '<section class="academyBanner"><div class="tag">Academy 2.0 · OWNER CONSOLE</div><h1>'+t('Access and plan control','التحكم في الولوج والخطط')+'</h1><p>'+esc(status)+'</p></section><section><h2>'+t('Entitlement profiles','ملفات الصلاحيات')+'</h2><p>'+t('Draft foundation only. No student has been granted new access. Existing subscriptions remain unchanged.','أساس في وضع المسودة. لم تُمنح أي صلاحية جديدة للطلاب، والاشتراكات الحالية لم تتغير.')+'</p><div class="grid">'+rows+'</div></section><section><h2>'+t('Existing plans','الخطط الحالية')+'</h2><div class="grid">'+(state.legacyPlans.length?state.legacyPlans.map(p=>'<article><h3>'+esc(p.name)+'</h3><p>'+ (p.active?t('Active','مفعّلة'):t('Inactive','غير مفعّلة'))+'</p><p>'+t('Legacy plan preserved','الخطة الحالية محفوظة')+'</p></article>').join(''):'<p>'+t('No paid plans configured.','لا توجد خطط مدفوعة معدّة.')+'</p>')+'</div></section><section><h2>'+t('Feature catalogue','دليل الميزات')+'</h2><div class="grid">'+state.features.map(f=>'<article><h3>'+esc(f[ar?'ar':'en'])+'</h3><code dir="ltr">'+esc(f.key)+'</code></article>').join('')+'</div></section>';
}
