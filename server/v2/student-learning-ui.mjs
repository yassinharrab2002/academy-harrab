const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const words=locale=>(en,ar)=>locale==='en'?en:ar;
const button=(href,label,primary=false)=>'<a class="hc-learn-btn'+(primary?' primary':'')+'" href="'+href+'">'+esc(label)+'</a>';
const progress=(value,max,label)=>'<progress value="'+esc(value)+'" max="'+esc(max||1)+'" aria-label="'+esc(label)+'"></progress>';
const time=(seconds,t)=>Math.floor(seconds/60)+' '+t('min','دقيقة');
const unitTitle=(u,t)=>u.title||t('Unit '+(u.index+1),'الوحدة '+(u.index+1));
export function renderStudentDashboard(m,locale){
 const t=words(locale),next=m.next,hasTime=m.canStudy!==false&&(m.admin||m.daily.effectiveRemaining===null||m.daily.effectiveRemaining>0||m.daily.effectiveRemaining===undefined&&(m.daily.remainingSeconds===null||m.daily.remainingSeconds>0));
 const actions=hasTime?button(next?'/learn?lesson='+encodeURIComponent(next.id):'/learn',t('Open learning workspace','افتح مساحة التعلم'),true):button('/account',t('Review study allowance','راجع وقت الدراسة'),true);
 const max=Math.max(60,...m.week.map(d=>d.seconds));
 const remaining=m.admin||m.daily.remainingSeconds===null?t('Unlimited','غير محدود'):time(m.daily.remainingSeconds,t);
 const tools=[['/lab','⌘',t('Python lab','مختبر بايثون'),t('Run Python locally','نفّذ Python محليًا')],['/portfolio','▱',t('Projects','المشاريع'),t('Code drafts & projects','المسودات والمشاريع')],['/exams','✓',t('Assessments','الاختبارات'),t('Actual results','نتائجك الفعلية')],['/certificates','◇',t('Certificates','الشهادات'),t('Completion eligibility','شروط الإتمام')],['/study','◷',t('Study hub','مركز الدراسة'),t('Notes and goals','الملاحظات والأهداف')],['/help','?',t('Get help','المساعدة'),t('Ask about a lesson','اطرح سؤالًا حول درس')]].filter(([href])=>!m.partialRuntime||(m.availableTools??['/help']).includes(href));
 const metrics=[[t('Lessons completed','الدروس المكتملة'),m.completed+' / '+m.total],[t('Units completed','الوحدات المكتملة'),m.completeUnits+' / '+m.units.length],[t('Practice recorded','التمارين المسجلة'),m.practiced],[t('Units passed in exams','الوحدات المجتازة في الاختبارات'),m.assessment.passedUnits]];
 return '<div class="hc-learning hc-dashboard-v2" data-learning-dashboard><header class="hc-dashboard-heading"><div><span class="hc-academy-eyebrow">HARRAB CLOUD ACADEMY</span><h1>'+t('My learning','رحلتي التعليمية')+'</h1><p>'+t('Your personal study workspace, built around your actual curriculum and progress.','مساحة دراستك الشخصية المبنية على منهجك وتقدمك الفعلي.')+'</p></div>'+button('/roadmap',t('View learning path','خارطة التعلم'))+'</header><div class="hc-dashboard-focus"><section class="hc-dashboard-continue"><div class="hc-dashboard-continue-meta"><span class="hc-hero-pill">'+t('CONTINUE YOUR PATH','تابع مسارك')+'</span><span class="hc-dashboard-progress">'+m.completed+' / '+m.total+' '+t('lessons','درسًا')+'</span></div><h2>'+(next?t('Suggested next lesson','الدرس التالي المقترح'):t('Review your learning path','راجع مسار التعلم'))+'</h2>'+(next?'<p class="hc-learn-unit-label">'+esc(unitTitle({title:next.unitTitle,index:next.unit},t))+'</p><h3>'+esc(next.title)+'</h3>':'<p>'+t('No unfinished visible lesson is currently recorded.','لا يوجد درس ظاهر غير مكتمل في سجلك حاليًا.')+'</p>')+'<div class="hc-dashboard-progress-row">'+progress(m.completed,m.total,t('Completed lessons','الدروس المكتملة'))+'<strong>'+m.percent+'%</strong></div><div class="hc-learn-actions">'+actions+(m.partialRuntime&&!(m.availableTools??[]).includes('/library')?button('/roadmap',t('Learning path','خارطة التعلم')):button('/library',t('Reference library','مكتبة المراجع')))+'</div></section><section class="hc-dashboard-time"><h2>'+t('Study allowance today','وقت الدراسة اليوم')+'</h2><p class="hc-learn-unit-label">'+esc(m.accountReason?t('Plan unavailable','الخطة غير متاحة'):m.plan??t('Free account','حساب مجاني'))+'</p><strong class="hc-dashboard-time-value">'+remaining+'</strong>'+(m.daily.monthlyRemaining!==undefined?'<p>'+t('Monthly remaining','الوقت الشهري المتبقي')+': '+(m.daily.monthlyRemaining===null?t('Unlimited','غير محدود'):time(m.daily.monthlyRemaining,t))+'</p>':'')+(m.admin||m.daily.limitSeconds===null?'':progress(Math.min(m.daily.spentSeconds,m.daily.limitSeconds),m.daily.limitSeconds,t('Allocated study time used','وقت الدراسة المخصص المستهلك')))+'<p>'+t('Allocated time remaining; measured by the existing study timer.','الوقت المخصص المتبقي حسب عدّاد الدراسة الحالي.')+'</p>'+button('/account',t('Account and plan','الحساب والخطة'))+'</section></div><div class="hc-dashboard-metrics" aria-label="'+t('Learning progress','تقدم التعلم')+'">'+metrics.map(([label,value],i)=>'<article><span class="hc-dashboard-metric-icon" aria-hidden="true">'+['✓','▤','⌘','◇'][i]+'</span><div><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div></article>').join('')+'</div><section class="hc-learn-panel hc-dashboard-week"><div class="hc-learn-section-head"><div><h2>'+t('Last seven days','آخر سبعة أيام')+'</h2><p>'+esc(m.weekMinutes)+' '+t('minutes allocated','دقيقة دراسة مخصصة')+'</p></div>'+button('/study',t('Study hub & goals','مركز الدراسة والأهداف'))+'</div><div class="hc-learn-week">'+m.week.map(d=>'<div><span>'+esc(d.day.slice(5))+'</span>'+progress(d.seconds,max,t('Study time','وقت الدراسة'))+'<small>'+time(d.seconds,t)+'</small></div>').join('')+'</div>'+(m.goal?'<p>'+t('Personal study goal','هدف الدراسة الشخصي')+': '+esc(m.weekMinutes)+' / '+esc(m.goal)+' '+t('min','دقيقة')+'</p>'+progress(Math.min(m.weekMinutes,m.goal),m.goal,t('Personal study goal','هدف الدراسة الشخصي')):'<p>'+t('Set a personal study goal in Study hub.','حدد هدفًا شخصيًا في مركز الدراسة.')+'</p>')+'</section><section class="hc-learn-panel hc-dashboard-tools"><h2>'+t('Your learning tools','أدوات التعلم')+'</h2><div class="hc-learn-tool-grid">'+tools.map(([href,icon,h,desc])=>'<a class="hc-learn-tool" href="'+href+'"><span class="hc-dashboard-tool-icon" aria-hidden="true">'+icon+'</span><div><strong>'+esc(h)+'</strong><small>'+esc(desc)+'</small></div><span aria-hidden="true">↗</span></a>').join('')+'</div></section><p class="hc-learn-disclaimer">'+t('Lesson completion records reflect personal progress, not verified examination results.','إكمال الدروس يعكس تقدمك الشخصي وليس نتيجة اختبار موثّقة.')+'</p>'+(m.admin?'<p>'+button('/admin/v2/overview',t('Owner control center','مركز تحكم المالك'))+'</p>':'')+'</div>';
}
export function renderLearningRoadmap(m,locale){
 const t=words(locale);
 const flag=s=>({complete:t('Completed','مكتمل'),in_progress:t('In progress','قيد الدراسة'),not_started:t('Not started','لم يبدأ')})[s];
 return '<div class="hc-learning" data-learning-roadmap><section class="hc-learn-hero"><div><span class="hc-learn-eyebrow">HARRAB CLOUD ACADEMY · PYTHON</span><h1>'+t('Your learning path','مسارك التعليمي')+'</h1><p>'+t('Explore real units in source order, see your progress and find the next topic.','استكشف الوحدات الفعلية بترتيبها الأصلي، وتابع تقدمك واعثر على الدرس التالي.')+'</p>'+button('/learn',t('Open learning workspace','افتح مساحة التعلم'),true)+'</div><div class="hc-learn-hero-stat"><strong>'+m.percent+'%</strong>'+progress(m.completed,m.total,t('Lesson progress','تقدم الدروس'))+'<span>'+m.completed+' / '+m.total+'</span></div></section><section class="hc-learn-panel"><div class="hc-learn-filter"><label>'+t('Search units or lesson titles','ابحث عن وحدة أو عنوان درس')+'<input data-roadmap-search type="search" maxlength="100" placeholder="'+t('e.g. loops','مثال: الحلقات')+'"></label><label>'+t('Progress filter','فلترة حسب التقدم')+'<select data-roadmap-filter><option value="all">'+t('All units','كل الوحدات')+'</option><option value="in_progress">'+flag('in_progress')+'</option><option value="not_started">'+flag('not_started')+'</option><option value="complete">'+flag('complete')+'</option></select></label></div><p role="status" data-roadmap-count>'+m.units.length+' '+t('units','وحدة')+'</p><ol class="hc-learn-path">'+m.units.map(u=>'<li data-roadmap-unit data-status="'+u.status+'"><details'+(m.next?.unit===u.index?' open':'')+'><summary><span class="hc-learn-step">'+(u.index+1)+'</span><span class="hc-learn-unit-name"><strong>'+esc(unitTitle(u,t))+'</strong><small>'+u.completed+' / '+u.lessons.length+' · '+esc(flag(u.status))+'</small>'+progress(u.completed,u.lessons.length,t('Unit completion','تقدم الوحدة'))+'</span></summary><ul>'+u.lessons.map(l=>'<li><span class="hc-learn-lesson-state" aria-label="'+(l.done?t('Completed','مكتمل'):t('Remaining','متبقٍ'))+'">'+(l.done?'✓':'○')+'</span>'+(l.canRead===false?'<span>'+esc(l.title)+' · '+t('Locked','مقفل')+'</span>':'<a href="/learn?lesson='+encodeURIComponent(l.id)+'">'+esc(l.title)+'</a>')+'</li>').join('')+'</ul></details></li>').join('')+'</ol></section></div>';
}
export const learningRoadmapScript=`document.querySelectorAll('[data-learning-roadmap]').forEach(root=>{
 const search=root.querySelector('[data-roadmap-search]'),filter=root.querySelector('[data-roadmap-filter]'),count=root.querySelector('[data-roadmap-count]'),units=[...root.querySelectorAll('[data-roadmap-unit]')];
 const normalize=x=>x.normalize('NFKC').toLocaleLowerCase().trim();
 function update(){const q=normalize(search.value),f=filter.value;let n=0;for(const u of units){const shown=(f==='all'||u.dataset.status===f)&&(!q||normalize(u.textContent).includes(q));u.hidden=!shown;if(shown){n++;if(q)u.querySelector('details').open=true}}
 count.textContent=n+(document.documentElement.lang==='en'?' units':' وحدة')}
 search.addEventListener('input',update);filter.addEventListener('change',update);
});`;
const originalStudentLearningCSS=`
.hc-learning{display:grid;gap:1rem;min-width:0;color:var(--hc-text,var(--hc-ui-ink,#071a31))}
.hc-learning h1,.hc-learning h2,.hc-learning h3{margin:0 0 .45rem;line-height:1.25}
.hc-learning p{margin:.45rem 0;line-height:1.65}
.hc-learning section{margin:0}
.hc-learn-hero{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(180px,.75fr);gap:1.4rem;align-items:center;padding:clamp(1.15rem,3vw,2.5rem);border-radius:1.5rem;color:#f7fbff;background:linear-gradient(125deg,#082447,#0b517f);border:1px solid #2f7199}
.hc-learn-hero h1{font-size:clamp(1.85rem,4.5vw,3.25rem);letter-spacing:-.035em;color:inherit}
.hc-learn-hero p{color:#d9eafb}
.hc-learn-eyebrow{font-size:.75rem;font-weight:800;letter-spacing:.055em;color:inherit;opacity:.83;display:block;margin-bottom:.5rem}
.hc-learn-hero-stat{display:grid;gap:.6rem;padding:1.2rem;background:#ffffff12;border:1px solid #ffffff38;border-radius:1rem}
.hc-learn-hero-stat strong{font-size:clamp(2rem,5vw,3.75rem);line-height:1}
.hc-learning progress{display:block;inline-size:100%;block-size:.65rem;accent-color:#0c81bc;border:0;border-radius:999px;overflow:hidden}
.hc-learn-hero progress{accent-color:#7ad2ff}
.hc-learn-actions{display:flex;flex-wrap:wrap;gap:.65rem;margin-top:1rem}
.hc-learn-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;text-decoration:none;padding:.55rem 1rem;border:1px solid var(--hc-border,#dce5ed);border-radius:.7rem;font-weight:700;color:var(--hc-ui-action,#075d99);background:var(--hc-card,#fff)}
.hc-learn-btn.primary{background:var(--hc-ui-action,#075d99);border-color:transparent;color:#fff}
.hc-learn-hero .hc-learn-btn.primary{color:#0b2847;background:#fff}.hc-learn-hero .hc-learn-btn:not(.primary){border-color:#ffffff60;background:transparent;color:#fff}
.hc-learn-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.75rem}
.hc-learn-metrics article,.hc-learn-panel{background:var(--hc-card,#fff);border:1px solid var(--hc-border,#dce5ed);border-radius:1.1rem;padding:clamp(.9rem,2vw,1.4rem);box-shadow:none;min-width:0}
.hc-learn-metrics article{display:grid;gap:.5rem}.hc-learn-metrics span,.hc-learn-unit-label,.hc-learn-disclaimer{font-size:.85rem;color:var(--hc-muted,#475569)}
.hc-learn-metrics strong,.hc-learn-number{font-size:clamp(1.25rem,3vw,2rem);font-variant-numeric:tabular-nums}
.hc-learn-main-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:1rem}
.hc-learn-section-head{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.hc-learn-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.6rem;margin:1.1rem 0}
.hc-learn-week div{display:grid;gap:.45rem;font-size:.78rem}.hc-learn-week small{color:var(--hc-muted,#475569)}
.hc-learn-tool-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.7rem}
.hc-learn-tool{position:relative;padding:1rem;min-height:84px;display:grid;gap:.4rem;border:1px solid var(--hc-border,#dce5ed);border-radius:.8rem;text-decoration:none;color:inherit;background:var(--hc-soft,#f3f8fc)}
.hc-learn-tool span:nth-child(2){font-size:.82rem;color:var(--hc-muted,#475569)}
.hc-learn-tool span:last-child{position:absolute;inset-inline-end:.8rem;inset-block-start:.65rem;color:var(--hc-ui-action,#075d99)}
.hc-learn-filter{display:grid;grid-template-columns:2fr 1fr;gap:1rem}
.hc-learn-filter label{display:grid;gap:.4rem;font-weight:700}
.hc-learn-filter input,.hc-learn-filter select{width:100%;min-height:44px;padding:.55rem .7rem;border:1px solid var(--hc-border,#dce5ed);border-radius:.65rem;background:var(--hc-card,#fff);color:inherit}
.hc-learn-path{padding:0;list-style:none;display:grid;gap:.65rem;margin:1rem 0 0}
.hc-learn-path>li{border:1px solid var(--hc-border,#dce5ed);border-radius:.9rem;background:var(--hc-soft,#f3f8fc)}
.hc-learn-path>li[hidden]{display:none!important}
.hc-learn-path summary{display:flex;align-items:center;gap:.9rem;cursor:pointer;padding:1rem;min-height:64px;list-style:none}
.hc-learn-path summary::-webkit-details-marker{display:none}.hc-learn-path summary::after{content:'+';font-size:1.2rem;margin-inline-start:auto}
.hc-learn-path details[open] summary::after{content:'−'}
.hc-learn-step{flex:0 0 2.5rem;height:2.5rem;border-radius:50%;display:grid;place-items:center;background:var(--hc-blue-soft,#eaf4fc);color:var(--hc-ui-action,#075d99);font-weight:800}
.hc-learn-unit-name{min-width:0;flex:1;display:grid;gap:.35rem}.hc-learn-unit-name small{color:var(--hc-muted,#475569)}
.hc-learn-path details ul{list-style:none;padding:.2rem 1rem 1rem;margin:0;display:grid;gap:.3rem}
.hc-learn-path details li{display:flex;gap:.6rem;padding:.65rem .5rem;border-top:1px solid var(--hc-border,#dce5ed)}
.hc-learn-lesson-state{color:var(--hc-ui-action,#075d99);font-weight:800}
.hc-learning :focus-visible{outline:3px solid #3296d1;outline-offset:3px}
html[data-hc-academy] .portal .hc-learning section{margin:0}
html[data-hc-academy] .portal .hc-learning .hc-learn-hero h1{color:#f7fbff;line-height:1.2;letter-spacing:-.035em}
html[data-hc-academy] .portal .hc-learning .hc-learn-hero p{color:#d9eafb}
html[data-hc-academy] .portal .hc-learning .hc-learn-hero progress{accent-color:#7ad2ff}
html[data-hc-academy] .portal .hc-learning .hc-learn-path details{padding:0;background:transparent;border:0;box-shadow:none}
html[data-hc-academy] .portal .hc-learning progress{margin:.25rem 0}
@media(max-width:700px){.hc-learn-hero,.hc-learn-main-grid,.hc-learn-filter{grid-template-columns:1fr}.hc-learn-metrics,.hc-learn-tool-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hc-learn-week{grid-template-columns:repeat(4,minmax(0,1fr))}.hc-learn-hero-stat{padding:.9rem}.hc-learn-actions .hc-learn-btn{flex:1 1 auto}}
@media(max-width:360px){.hc-learn-tool-grid{grid-template-columns:1fr}.hc-learn-week{grid-template-columns:repeat(3,minmax(0,1fr))}}
`;


export const studentLearningCSS=originalStudentLearningCSS+`
.hc-dashboard-v2{gap:1rem}
.hc-dashboard-heading{display:flex;align-items:end;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.hc-dashboard-heading h1{font-size:clamp(1.85rem,3vw,2.6rem);font-weight:800;letter-spacing:-.035em;margin:.2rem 0}
.hc-dashboard-heading p{color:var(--hc-muted)}
.hc-dashboard-focus{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(240px,1fr);gap:1rem}
.hc-dashboard-continue,.hc-dashboard-time{padding:clamp(1rem,2.6vw,1.7rem);border:1px solid var(--hc-border);border-radius:20px;min-width:0}
.hc-dashboard-continue{background:linear-gradient(135deg,#071a31,#0b4778);color:#f6fbff!important;display:flex;flex-direction:column;justify-content:center;gap:.5rem}
.hc-dashboard-continue-meta,.hc-dashboard-progress-row{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap}
html[data-hc-academy] .portal .hc-dashboard-continue :is(h2,h3,p,strong){color:#f6fbff}
.hc-dashboard-continue-meta .hc-hero-pill{background:#ffffff15;border:1px solid #ffffff40;color:#e8f5ff}
.hc-dashboard-progress{font-weight:700;font-size:.83rem;color:#cce5f6}
.hc-dashboard-continue h2{font-size:1.1rem}
.hc-dashboard-continue h3{font-size:clamp(1.55rem,3vw,2.25rem);letter-spacing:-.025em}
.hc-dashboard-progress-row{flex-wrap:nowrap;margin-block:.55rem}
.hc-dashboard-progress-row progress{flex:1;accent-color:#71d2ff;background:#ffffff30}
.hc-dashboard-time{background:var(--hc-card);display:grid;gap:.45rem;align-content:center}
.hc-dashboard-time-value{font-size:clamp(1.8rem,3vw,2.5rem);font-variant-numeric:tabular-nums}
.hc-dashboard-time .hc-learn-btn{justify-self:start}
.hc-dashboard-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.75rem}
.hc-dashboard-metrics article{display:flex;align-items:center;gap:.65rem;padding:.85rem!important}
.hc-dashboard-metrics article>div{display:grid;gap:.2rem;min-width:0}
.hc-dashboard-metrics article>div span{font-size:.8rem;line-height:1.4;color:var(--hc-muted)}
.hc-dashboard-metrics article>div strong{font-size:1.3rem!important;white-space:nowrap}
.hc-dashboard-metric-icon,.hc-dashboard-tool-icon{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:var(--hc-blue-soft);color:var(--hc-ui-ink);font:700 1.1rem/1 system-ui}
.hc-dashboard-tools .hc-learn-tool{display:flex;align-items:center;gap:.75rem;min-height:76px;padding:.85rem}
.hc-dashboard-tools .hc-learn-tool>div{min-width:0;display:grid;gap:.25rem;padding-inline-end:1rem}
.hc-dashboard-tools .hc-learn-tool strong{font-size:.95rem;line-height:1.3}
.hc-dashboard-tools .hc-learn-tool small{font-size:.8rem}
@media(max-width:1100px){.hc-dashboard-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:700px){
 .hc-dashboard-focus{grid-template-columns:minmax(0,1fr);gap:.75rem}
 .hc-dashboard-metrics{gap:.55rem}
 .hc-dashboard-metrics article{padding:.65rem!important;gap:.4rem}
 .hc-dashboard-metric-icon{width:30px;height:30px;font-size:.9rem}
 .hc-dashboard-metrics article>div strong{font-size:1.15rem!important}
 .hc-dashboard-tools .hc-learn-tool-grid{grid-template-columns:1fr}
 .hc-dashboard-heading{align-items:start}.hc-dashboard-heading .hc-learn-btn{align-self:start}
}
`;
