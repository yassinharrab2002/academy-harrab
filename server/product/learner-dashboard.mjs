import {studioIcon} from '../studio-shell.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tFor=l=>(en,ar)=>l==='en'?en:ar;
const btn=(href,label,primary=false)=>'<a class="product-btn'+(primary?' primary':'')+'" href="'+esc(href)+'">'+esc(label)+'</a>';
const progress=(p,label)=>'<progress value="'+Math.min(100,Math.max(0,Number(p)||0))+'" max="100" aria-label="'+esc(label)+'"></progress>';
const fmt=(x,l)=>new Intl.NumberFormat(l==='en'?'en-GB':'ar-MA',{maximumFractionDigits:0}).format(Number(x)||0);
const href=id=>'/learn?lesson='+encodeURIComponent(id);
const group=(label,value,icon,detail)=>'<article class="product-stat"><span class="product-stat-icon">'+studioIcon(icon)+'</span><div><span class="product-stat-label">'+esc(label)+'</span><strong>'+esc(value)+'</strong><small>'+esc(detail)+'</small></div></article>';
const heading=(title,sub,action='')=>'<div class="product-section-head"><div><h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p></div>'+action+'</div>';
export function renderProductDashboard(m,insights,locale){
 const t=tFor(locale),f=v=>fmt(v,locale),next=m.next,available=m.availableTools||['/lab','/portfolio','/exams','/certificates','/study','/help','/library'];
 const hasTime=m.canStudy!==false&&(m.admin||m.daily.effectiveRemaining===null||m.daily.effectiveRemaining>0||m.daily.effectiveRemaining===undefined&&(m.daily.remainingSeconds===null||m.daily.remainingSeconds>0));
 const nextAction=hasTime?btn(next?href(next.id):'/learn',t('Continue lesson','متابعة الدرس'),true):btn('/account',t('Review study allowance','راجع وقت الدراسة'),true);
 const remaining=m.daily.effectiveRemaining??m.daily.remainingSeconds;
 const allowance=m.admin||remaining===null?t('Unlimited','غير محدود'):f(Math.floor(Math.max(0,remaining||0)/60))+' '+t('min','دقيقة');
 const level=day=>day.seconds===0?0:day.seconds<300?1:day.seconds<900?2:day.seconds<1800?3:4;
 const date=day=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'ar-MA',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
 const cells=insights.days.map(d=>'<span class="product-heat-cell" data-level="'+level(d)+'" role="img" aria-label="'+esc(date(d.day)+': '+f(Math.floor(d.seconds/60))+' '+t('allocated minutes','دقيقة مخصصة'))+'" title="'+esc(date(d.day)+': '+f(Math.floor(d.seconds/60))+' '+t('min','دقيقة'))+'"></span>').join('');
 const unit=next?m.units.find(u=>u.index===next.unit||u.lessons.some(l=>l.id===next.id)):null,unitPercent=unit?.lessons?.length?Math.round(unit.completed*100/unit.lessons.length):0;
 const tools=[['/study','clock',t('Study & notes','الدراسة والملاحظات')],['/lab','code',t('Python Lab','مختبر بايثون')],['/portfolio','folder',t('Projects','المشاريع')],['/exams','check',t('Assessments','الاختبارات')],['/certificates','award',t('Certificates','الشهادات')],['/library','book',t('Reference library','مكتبة المراجع')]].filter(([path])=>available.includes(path));
 return '<div class="product-dashboard" data-product-dashboard><header class="product-page-heading"><div><span class="product-eyebrow">HARRAB CLOUD ACADEMY</span><h1>'+t('Your learning dashboard','لوحة تعلّمك')+'</h1><p>'+t('Learn. Build. Master.','تعلّم. طوّر. احترف.')+'</p></div>'+btn('/roadmap',t('View learning path','خارطة التعلم'))+'</header><div class="product-stats">'+group(t('Learning progress','تقدم التعلم'),f(m.percent)+'%','path',f(m.completed)+' / '+f(m.total)+' '+t('recorded lessons','درسًا مسجلًا'))+group(t('Study-day streak','تتابع أيام الدراسة'),(insights.streakCapped?'≥ ':'')+f(insights.streak)+' '+t('days','يوم'),'clock',t('Recorded study allocation','وقت الدراسة المسجل'))+group(t('Learning XP','نقاط التعلم'),f(insights.xp),'award',t('Derived from recorded activity','محسوبة من النشاط المسجل'))+group(t('Units passed','الوحدات المجتازة'),f(m.assessment?.passedUnits||0),'check',t('Verified exam results','نتائج الاختبارات المعتمدة'))+'</div><div class="product-main-grid"><section class="product-resume"><div class="product-resume-meta"><span class="product-eyebrow">'+t('CONTINUE LEARNING','تابع التعلم')+'</span><span class="product-badge">Python</span></div><h2>'+ (next?esc(next.title):t('Review your learning path','راجع مسارك التعليمي'))+'</h2><p>'+esc(next?.unitTitle||unit?.title||t('No next lesson currently recorded.','لا يوجد درس تالٍ حاليًا.'))+'</p>'+(unit?'<div class="product-progress-line">'+progress(unitPercent,t('Progress in current unit','تقدم الوحدة الحالية'))+'<strong>'+f(unitPercent)+'%</strong></div>':'')+'<div class="product-actions">'+nextAction+btn('/roadmap',t('All lessons','جميع الدروس'))+'</div></section><section class="product-panel product-allowance">'+heading(t('Today’s study time','وقت الدراسة اليوم'),esc(m.plan||t('Free membership','عضوية مجانية')))+'<strong class="product-big-number">'+esc(allowance)+'</strong><p>'+t('Remaining allocated time for today.','الوقت المخصص المتبقي اليوم.')+'</p>'+(m.daily.limitSeconds!==null&&Number(m.daily.limitSeconds)>0?progress(Math.round(Math.min(100,Number(m.daily.spentSeconds||0)/m.daily.limitSeconds*100)),t('Daily allocation used','وقت الدراسة المستهلك')):'')+btn('/account',t('Membership & limits','العضوية والحدود'))+'</section></div><section class="product-panel product-activity">'+heading(t('Activity heatmap','خريطة نشاط التعلم'),t('Last twelve weeks from the study timer.','آخر اثني عشر أسبوعًا من سجل عداد الدراسة.'),btn('/study',t('Study hub','مركز الدراسة')))+'<div class="product-activity-summary"><strong>'+f(insights.activeDays)+' '+t('active study days','يوم دراسة مسجل')+'</strong><span>'+f(insights.minutes)+' '+t('allocated minutes','دقيقة مخصصة')+'</span></div><div class="product-heatmap" role="group" aria-label="'+esc(t('Daily study time over 84 days','وقت الدراسة اليومي خلال 84 يومًا'))+'">'+cells+'</div><div class="product-legend"><span>'+t('Less','أقل')+'</span>'+[0,1,2,3,4].map(n=>'<i class="product-heat-cell" data-level="'+n+'" aria-hidden="true"></i>').join('')+'<span>'+t('More','أكثر')+'</span></div><p class="product-footnote">'+t('Timer allocation is not proof of continuous attention. Learning XP = 10 per recorded lesson, 5 per recorded practice, 50 per passed exam unit. It is not a certificate.','الوقت المخصص لا يعني حضورًا متواصلًا. نقاط التعلم: 10 لكل درس مسجل، و5 لكل تمرين مسجل، و50 لكل وحدة مجتازة في الاختبارات. ليست شهادة.')+'</p></section><div class="product-main-grid"><section class="product-panel">'+heading(t('Recommended next lessons','الدروس التالية المقترحة'),t('Unfinished lessons in your available curriculum.','دروس غير مكتملة ضمن منهجك المتاح.'))+(insights.recommendations.length?'<div class="product-recommendations">'+insights.recommendations.map((r,i)=>'<a href="'+href(r.id)+'" class="product-recommendation"><span class="product-index">'+String(i+1).padStart(2,'0')+'</span><span><strong>'+esc(r.title)+'</strong><small>'+esc(r.unit)+'</small></span>'+studioIcon('arrow')+'</a>').join('')+'</div>':'<p>'+t('No unfinished recommendations to display.','لا توجد توصيات غير مكتملة لعرضها.')+'</p>')+'</section><section class="product-panel">'+heading(t('Weekly study goal','هدف الدراسة الأسبوعي'),t('Set your goal in the Study hub.','حدد هدفك في مركز الدراسة.'))+'<strong class="product-big-number">'+f(m.weekMinutes)+' '+t('min','دقيقة')+'</strong>'+(m.goal?'<p>'+f(m.weekMinutes)+' / '+f(m.goal)+' '+t('minutes','دقيقة')+'</p>'+progress(Math.round(Math.min(m.weekMinutes,m.goal)/m.goal*100),t('Weekly goal progress','تقدم الهدف الأسبوعي')):'<p>'+t('No weekly goal set yet.','لم تحدد هدفًا أسبوعيًا بعد.')+'</p>')+btn('/study',t('Manage study goal','إدارة هدف الدراسة'))+'</section></div><section class="product-panel">'+heading(t('Learning toolkit','أدوات التعلم'),t('Your available workspaces.','مساحات العمل المتاحة لك.'))+'<div class="product-toolkit">'+tools.map(([path,icon,label])=>'<a href="'+(path==='/lab'?'/ide':path)+'">'+studioIcon(icon)+'<span>'+esc(label)+'</span>'+studioIcon('arrow')+'</a>').join('')+'</div></section></div>';
}
export const productDashboardCSS=`
.product-dashboard{display:grid;gap:1.15rem;min-width:0}
.product-page-heading,.product-section-head{display:flex;align-items:end;justify-content:space-between;gap:.8rem;flex-wrap:wrap}
.product-page-heading h1{font-size:clamp(1.85rem,3vw,2.6rem);margin:.25rem 0;letter-spacing:-.04em}
.product-section-head h2{font-size:1.1rem;margin:0!important}
.product-section-head p{font-size:.85rem;margin:.3rem 0 0!important}
.product-eyebrow{font-size:.7rem;letter-spacing:.055em;color:var(--studio-muted);font-weight:720}
html[lang=ar] .product-eyebrow{letter-spacing:0}
.product-btn{display:inline-flex;gap:.4rem;align-items:center;justify-content:center;min-height:44px;padding:.55rem .85rem;border:1px solid var(--studio-line);border-radius:9px;color:var(--studio-ink);background:var(--studio-surface);text-decoration:none!important;font-size:.86rem;font-weight:670;max-width:100%}
.product-btn.primary{background:#4338ca;border-color:#4338ca;color:white}
.product-btn.primary:hover{background:#3730a3}.product-btn:not(.primary):hover{background:var(--studio-hover)}
.product-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.75rem}
.studio-main .product-stat{display:flex;gap:.65rem;align-items:flex-start;padding:.9rem!important;border-radius:12px;background:var(--studio-surface);border:1px solid var(--studio-line);min-width:0}
.product-stat-icon{flex:none;width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:var(--studio-soft);color:var(--studio-blue)}
.product-stat-icon svg{width:19px;height:19px}
.product-stat>div{display:grid;gap:.28rem;min-width:0}
.product-stat-label{font-size:.79rem;color:var(--studio-muted);font-weight:630;line-height:1.3}
.product-stat strong{font-size:clamp(1.3rem,2.8vw,1.85rem);line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}
.product-stat small{font-size:.72rem;line-height:1.3}
.product-main-grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:1rem}
.product-panel,.product-resume{min-width:0;background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:14px;padding:1.15rem;display:grid;gap:.85rem;align-content:start}
.product-resume{border-inline-start:4px solid #6366f1}
.product-resume-meta{display:flex;justify-content:space-between;align-items:center;gap:.65rem}
.product-badge{background:var(--studio-soft);color:var(--studio-blue);font-weight:700;font-size:.75rem;border-radius:6px;padding:.25rem .55rem}
.product-resume h2{font-size:clamp(1.35rem,3vw,1.9rem);margin:0!important;overflow-wrap:anywhere}
.product-progress-line{display:flex;align-items:center;gap:.75rem}.product-progress-line progress{flex:1}
.product-actions{display:flex;flex-wrap:wrap;gap:.55rem}
.product-big-number{font-variant-numeric:tabular-nums;font-size:clamp(1.55rem,3vw,2.2rem);line-height:1.1}
.product-activity-summary{display:flex;justify-content:space-between;gap:.65rem;flex-wrap:wrap;align-items:baseline}.product-activity-summary span{font-size:.82rem;color:var(--studio-muted)}
.product-heatmap{display:grid;grid-template-rows:repeat(7,1fr);grid-template-columns:repeat(12,minmax(0,1fr));grid-auto-flow:column;gap:5px;max-width:350px;min-width:0;direction:ltr}
.product-heat-cell{display:block;aspect-ratio:1;max-width:100%;border-radius:4px;background:#e0e7ef;min-width:0}
.product-heat-cell[data-level="1"]{background:#c7d2fe}.product-heat-cell[data-level="2"]{background:#818cf8}.product-heat-cell[data-level="3"]{background:#4f46e5}.product-heat-cell[data-level="4"]{background:#312e81}
html[data-academy-theme=dark] .product-heat-cell[data-level="0"]{background:#27354a}
.product-legend{display:flex;align-items:center;gap:.35rem;justify-content:flex-end;font-size:.72rem;color:var(--studio-muted)}
.product-legend .product-heat-cell{width:13px;height:13px;border-radius:3px}
.product-footnote{font-size:.75rem;line-height:1.4;margin:0!important}
.product-recommendations{display:grid;border:1px solid var(--studio-line);border-radius:9px;overflow:hidden;gap:1px;background:var(--studio-line)}
.product-recommendation{display:grid;grid-template-columns:31px minmax(0,1fr) 20px;gap:.65rem;align-items:center;padding:.65rem;background:var(--studio-surface);color:var(--studio-ink);text-decoration:none!important;min-height:54px}
.product-recommendation:hover{background:var(--studio-hover)}
.product-recommendation>span:nth-child(2){display:grid;gap:.2rem;min-width:0}.product-recommendation strong{overflow-wrap:anywhere;font-size:.85rem}
.product-index{width:31px;height:31px;background:var(--studio-soft);color:var(--studio-blue);border-radius:8px;display:grid;place-items:center;font-size:.75rem;font-weight:720}
.product-toolkit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.55rem}
.product-toolkit a{display:grid;grid-template-columns:21px minmax(0,1fr) 16px;align-items:center;gap:.5rem;padding:.75rem;border:1px solid var(--studio-line);border-radius:9px;min-height:50px;font-size:.84rem;font-weight:650;color:var(--studio-ink);text-decoration:none!important}
.product-toolkit a:hover{background:var(--studio-hover)}
@media(max-width:1200px){.product-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:720px){.product-main-grid{grid-template-columns:1fr;gap:.8rem}.product-stats{gap:.5rem}.studio-main .product-stat{padding:.65rem!important;gap:.4rem}.product-stat-icon{width:27px;height:27px}.product-stat-icon svg{width:16px;height:16px}.product-stat strong{font-size:1.28rem}.product-stat small{font-size:.69rem}.product-panel,.product-resume{padding:.9rem}.product-toolkit{grid-template-columns:1fr}.product-heatmap{gap:3px}.product-page-heading h1{font-size:1.75rem}}
`;
