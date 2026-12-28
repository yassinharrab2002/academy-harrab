const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderLessonReader(locale,requested,activeRelease=false){
 const ar=locale!=='en',t=(en,a)=>ar?a:en;
 return '<div class="hc-reader" data-lesson-reader data-requested="'+esc(requested??'')+'"><header class="hc-reader-top"><div><span class="hc-learn-eyebrow">ACADEMY · PYTHON</span><h1>'+t('Learning workspace','مساحة التعلم')+'</h1></div><div class="hc-learn-actions"><a class="hc-learn-btn" href="/dashboard">'+t('Dashboard','لوحة الطالب')+'</a><a class="hc-learn-btn" href="/roadmap">'+t('Roadmap','خارطة التعلم')+'</a></div></header><section class="hc-reader-session"><div><h2>'+t('Study session','جلسة الدراسة')+'</h2><p>'+t('Time is reserved by the current study timer only after you start. Pauses when hidden or inactive for five minutes.','يُخصص الوقت بواسطة عدّاد الدراسة الحالي بعد البدء فقط. تتوقف الجلسة عند إخفاء الصفحة أو عدم النشاط خمس دقائق.')+'</p></div><div><strong data-reader-clock>—</strong><button type="button" class="btn primary" data-reader-start>'+t('Start session','ابدأ الجلسة')+'</button><button type="button" class="btn" data-reader-stop hidden>'+t('Pause','إيقاف مؤقت')+'</button></div><p role="status" data-reader-status aria-live="polite"></p></section><div class="hc-reader-grid" data-reader-workspace hidden><aside class="hc-reader-nav" data-outline-collapsed="true"><button type="button" class="hc-reader-outline-toggle btn" data-reader-outline-toggle aria-controls="hc-reader-outline" aria-expanded="false">'+t('Course outline','فهرس الدروس')+'</button><div id="hc-reader-outline"><h2>'+t('Course materials','محتوى المنهج')+'</h2><div class="hc-course-progress"><span data-reader-progress-text></span><progress data-reader-progress value="0" max="1" aria-label="'+t('Available lesson progress','تقدم الدروس المتاحة')+'"></progress></div><label>'+t('Find a lesson','ابحث عن درس')+'<input type="search" data-reader-search maxlength="100"></label><div data-reader-list></div></div></aside><section class="hc-reader-body" aria-labelledby="reader-title"><div class="hc-reader-meta"><p data-reader-unit></p><span data-reader-position></span></div><h2 id="reader-title" tabindex="-1" data-reader-title></h2><div data-reader-content></div><footer class="hc-reader-footer"><button class="btn" type="button" data-reader-prev>'+t('Previous','السابق')+'</button><button class="btn primary" type="button" data-reader-complete>'+t('Mark complete','تمييز كمكتمل')+'</button><button class="btn" type="button" data-reader-next>'+t('Next','التالي')+'</button></footer></section></div>'+(activeRelease?'':'<section class="hc-reader-tools"><h2>'+t('More learning tools','أدوات التعلم الأخرى')+'</h2><p>'+t('The existing code lab, quizzes and projects are available while their new workspace is developed.','المختبر الحالي والاختبارات والمشاريع متاحة أثناء تطوير مساحتها الجديدة.')+'</p><a class="hc-learn-btn" href="/learn?mode=classic">'+t('Open classic lab and assessments','المختبر والاختبارات الحالية')+'</a> <a class="hc-learn-btn" href="/lab">'+t('Local Python lab','مختبر بايثون المحلي')+'</a> <a class="hc-learn-btn" href="/library">'+t('Reference library','المراجع')+'</a></section>')+'</div>';
}
export const lessonReaderScript=`document.querySelectorAll('[data-lesson-reader]').forEach(root=>{
 const $=s=>root.querySelector(s),start=$('[data-reader-start]'),stop=$('[data-reader-stop]'),clock=$('[data-reader-clock]'),status=$('[data-reader-status]'),workspace=$('[data-reader-workspace]'),list=$('[data-reader-list]'),search=$('[data-reader-search]'),content=$('[data-reader-content]'),heading=$('[data-reader-title]'),prev=$('[data-reader-prev]'),next=$('[data-reader-next]'),complete=$('[data-reader-complete]');
 const t=(en,ar)=>document.documentElement.lang==='en'?en:ar;
 let active=false,epoch=0,request=0,renewTimer=0,clockTimer=0,deadline=0,remaining=0,lastAction=0,admin=false,lessons=[],units=[],current=null,requested=root.dataset.requested||'',busy=false;
 const format=n=>Math.floor(Math.max(0,n)/60)+':'+String(Math.max(0,n)%60).padStart(2,'0');
 const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);return e};
 const now=()=>performance.now(),valid=()=>active&&!document.hidden&&(admin||now()<deadline);
 async function api(path,body){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const r=await fetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok){const e=new Error('request');e.status=r.status;throw e}return await r.json()}finally{clearTimeout(timer)}}
 function halt(message){
  active=false;epoch++;request++;clearTimeout(renewTimer);clearInterval(clockTimer);
  if(current)requested=current.id;current=null;busy=false;admin=false;deadline=0;
  start.disabled=false;start.hidden=false;stop.hidden=true;workspace.hidden=true;root.dispatchEvent(new Event('academy:lesson-paused'));clock.textContent='—';content.replaceChildren();heading.textContent='';list.replaceChildren();lessons=[];units=[];status.textContent=message||t('Session paused. Start again to continue.','توقفت الجلسة. ابدأ مجددًا للمتابعة.');
 }
 function statusError(e){return e?.status===402?t('Study time unavailable. Review your account.','وقت الدراسة غير متاح. راجع حسابك.'):t('Session interrupted. Try starting again.','انقطعت الجلسة. حاول البدء مجددًا.')}
 function tick(){if(!active)return;if(document.hidden||now()-lastAction>300000){halt();return}
  clock.textContent=admin||remaining===null?t('Unlimited','غير محدود'):format(Math.max(0,remaining-Math.max(0,Math.ceil((now()-(deadline-leaseSeconds*1000))/1000))));
 }
 let leaseSeconds=0;
 async function renew(e){
  if(!active||e!==epoch||document.hidden||now()-lastAction>300000){if(e===epoch)halt();return false}
  try{const x=await api('/api/time',{});if(!active||e!==epoch||document.hidden)return false;
   admin=x.admin===true;
   if(!admin&&(!Number.isInteger(x.seconds)||x.seconds<1||x.seconds>15||x.remaining!==null&&(!Number.isInteger(x.remaining)||x.remaining<0)))throw Error('lease');
   leaseSeconds=admin?0:x.seconds;remaining=admin?0:x.remaining;deadline=admin?Infinity:now()+leaseSeconds*1000;
   tick();if(!admin)renewTimer=setTimeout(()=>renew(e),leaseSeconds*1000+70);return true;
  }catch(err){if(e===epoch)halt(statusError(err));return false}
 }
 function renderList(){
  const q=search.value.normalize('NFKC').toLocaleLowerCase().trim(),frag=document.createDocumentFragment(),byId=new Map(lessons.map(l=>[l.id,l]));
  const available=lessons.filter(l=>l.canRead!==false),finished=available.filter(l=>l.done).length,progress=$('[data-reader-progress]');
  if(progress){progress.max=Math.max(1,available.length);progress.value=finished;$('[data-reader-progress-text]').textContent=finished+' / '+available.length+' '+t('available lessons completed','من الدروس المتاحة مكتملة')}
  for(const u of units){const unitLessons=u.lessons.map(l=>byId.get(l.id)||l),accessible=unitLessons.filter(l=>l.canRead!==false),matching=unitLessons.filter(l=>!q||(l.title+' '+u.title).normalize('NFKC').toLocaleLowerCase().includes(q));if(!matching.length)continue;
   const group=el('details');group.className='hc-course-module';group.open=!!q||matching.some(l=>l.id===current?.id);const summary=el('summary'),name=el('span',u.title||t('Unit '+(u.index+1),'الوحدة '+(u.index+1))),count=el('small',accessible.filter(l=>l.done).length+'/'+accessible.length);name.dir='auto';count.className='hc-module-count';count.dir='ltr';summary.append(name,count);group.append(summary);
   for(const l of matching){const locked=l.canRead===false,b=el('button'),marker=el('span',locked?'⌑':l.done?'✓':'○'),name=el('span',l.title);marker.className='hc-lesson-marker';marker.setAttribute('aria-hidden','true');name.dir='auto';b.type='button';b.disabled=locked;b.className='hc-reader-lesson';b.dataset.lessonState=locked?'locked':l.done?'done':'pending';b.setAttribute('aria-label',l.title+(locked?' — '+t('Locked','مقفل'):l.done?' — '+t('Completed','مكتمل'):''));if(l.titleLanguage)name.lang=l.titleLanguage;if(l.id===current?.id)b.setAttribute('aria-current','true');b.append(marker,name);b.addEventListener('click',()=>openLesson(l.id,true));group.append(b)}
   frag.append(group);
  }
  list.replaceChildren(frag);
 }
 function renderLesson(l){heading.textContent=l.title;const language=v=>typeof v==='string'&&/\\p{Script=Arabic}/u.test(v)?'ar':'en';const titleLang=l.languages?.title||language(l.title);heading.lang=titleLang;heading.dir=titleLang==='ar'?'rtl':'ltr';const frag=document.createDocumentFragment();
  if(document.documentElement.lang==='en'&&(l.translationFallback===true||(!l.languages&&['title','info','depth','tip','task'].some(k=>l[k]&&language(l[k])==='ar')))){const notice=el('p','Some content in this lesson is available in Arabic only. The English translation has not been published.');notice.className='studio-language-notice';notice.setAttribute('role','status');frag.append(notice)}

  const sections=[['info',t('Explanation','الشرح'),false],['depth',t('Go deeper','توسع في الفهم'),false],['code',t('Code example','مثال برمجي'),true],['output',t('Expected output','المخرجات المتوقعة'),true],['tip',t('Key tip','نصيحة'),false],['task',t('Try it yourself','جرّب بنفسك'),false],['starter',t('Starter code','كود البداية'),true]];
  for(const [k,label,code] of sections)if(l[k]){const block=el('section'),h=el('h3',label);block.className='hc-reader-section';block.append(h);const body=el(code?'pre':'p',l[k]);if(code)body.dir='ltr';else{body.lang=l.languages?.[k]||language(l[k]);body.dir=body.lang==='ar'?'rtl':'ltr';}block.append(body);frag.append(block)}
  if(l.canDownload===true){const link=el('a',t('Download lesson text','تحميل نص الدرس'));link.className='hc-learn-btn';link.href='/api/v2/lesson-download?id='+encodeURIComponent(l.id)+'&lang='+(document.documentElement.lang==='en'?'en':'ar');frag.append(link)}
  content.replaceChildren(frag);
 }
 function adjacent(step){const at=lessons.findIndex(x=>x.id===current?.id);if(at<0)return null;for(let i=at+step;i>=0&&i<lessons.length;i+=step){if(lessons[i].canRead!==false)return lessons[i]}return null}
 function controls(){const at=lessons.findIndex(x=>x.id===current?.id);prev.disabled=busy||!adjacent(-1);next.disabled=busy||!adjacent(1);complete.disabled=busy||at<0;complete.textContent=current?.done?t('Undo completion','إلغاء الإكمال'):t('Mark complete','تمييز كمكتمل');$('[data-reader-position]').textContent=at<0?'':(at+1)+' / '+lessons.length}
 async function openLesson(id,focus=false){
  if(!valid()){if(active)halt(t('Study lease expired. Start again.','انتهت جلسة الدراسة. ابدأ من جديد.'));return}if(busy)return;const metadata=lessons.find(x=>x.id===id);if(!metadata||metadata.canRead===false)return;
  lastAction=now();const e=epoch,r=++request;busy=true;controls();status.textContent=t('Loading lesson…','جارٍ تحميل الدرس…');
  try{const l=await api('/api/v2/lesson?id='+encodeURIComponent(id)+'&lang='+(document.documentElement.lang==='en'?'en':'ar'));if(!active||e!==epoch||r!==request)return;if(!valid()){halt(t('Study lease expired. Start again.','انتهت جلسة الدراسة. ابدأ من جديد.'));return}
   if(l.id!==id)throw Error('lesson');current=metadata;requested=id;renderLesson(l);$('[data-reader-unit]').textContent=metadata.unitTitle;$('[data-reader-unit]').dir='auto';
   workspace.hidden=false;renderList();root.dispatchEvent(new CustomEvent('academy:lesson-ready',{detail:{id:l.id,starter:l.starter,code:l.code}}));if(focus){if(matchMedia('(max-width: 720px)').matches)setOutline(false);heading.focus()}status.textContent='';
   try{await api('/api/v2/learning-progress',{action:'last',id});}catch{if(e===epoch)status.textContent=t('Lesson open; resume marker was not saved.','الدرس مفتوح، لم يتأكد حفظ موضع المتابعة.')}
  }catch(err){if(e===epoch)halt(statusError(err))}
  finally{if(e===epoch&&r===request){busy=false;controls()}}
 }
 start.addEventListener('click',async()=>{
  if(active||document.hidden)return;active=true;lastAction=now();const e=++epoch;start.disabled=true;start.hidden=true;stop.hidden=false;status.textContent=t('Starting session…','جارٍ بدء الجلسة…');
  if(!await renew(e)||!active||e!==epoch)return;
  clockTimer=setInterval(tick,1000);
  try{const catalog=await api('/api/v2/learning-catalog?lang='+(document.documentElement.lang==='en'?'en':'ar'));if(!active||e!==epoch)return;units=catalog.units;lessons=units.flatMap(u=>u.lessons.map(l=>({...l,unitTitle:u.title||t('Unit '+(u.index+1),'الوحدة '+(u.index+1))})));
   const item=lessons.find(l=>l.id===requested&&l.canRead!==false)||lessons.find(l=>l.id===catalog.last&&l.canRead!==false)||lessons.find(l=>!l.done&&l.canRead!==false)||lessons.find(l=>l.canRead!==false);
   if(!item){halt(t('No visible lessons available.','لا توجد دروس ظاهرة متاحة.'));return}
   await openLesson(item.id);
  }catch(err){if(e===epoch)halt(statusError(err))}
 });
 stop.addEventListener('click',()=>halt());
 const outline=$('[data-reader-outline-toggle]'),outlineNav=root.querySelector('.hc-reader-nav');
 function setOutline(expanded){outlineNav.dataset.outlineCollapsed=String(!expanded);outline.setAttribute('aria-expanded',String(expanded))}
 outline.addEventListener('click',()=>setOutline(outline.getAttribute('aria-expanded')!=='true'));
 search.addEventListener('input',renderList);
 prev.addEventListener('click',()=>{const item=adjacent(-1);if(item)openLesson(item.id,true)});
 next.addEventListener('click',()=>{const item=adjacent(1);if(item)openLesson(item.id,true)});
 complete.addEventListener('click',async()=>{if(!valid()||busy||!current)return;const e=epoch,l=current;busy=true;controls();try{await api('/api/v2/learning-progress',{id:l.id,action:l.done?'uncomplete':'complete'});if(e===epoch){l.done=!l.done;renderList();status.textContent=t('Progress saved.','تم حفظ التقدم.')}}catch(err){if(e===epoch)halt(statusError(err))}finally{if(e===epoch){busy=false;controls()}}});
 root.addEventListener('pointerdown',()=>{if(active)lastAction=now()});root.addEventListener('keydown',()=>{if(active)lastAction=now()});root.addEventListener('scroll',()=>{if(active)lastAction=now()},{capture:true,passive:true});window.addEventListener('scroll',()=>{if(active)lastAction=now()},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)halt()});window.addEventListener('pagehide',()=>{if(active)halt()});
});`;
const originalLessonReaderCSS=`
.hc-reader{max-width:1320px;margin:1rem auto;display:grid;gap:1rem;min-width:0}
.hc-reader [hidden]{display:none!important}
.hc-reader-top{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
.hc-reader-top h1{margin:.25rem 0;font-size:clamp(1.7rem,4vw,2.6rem)}
.hc-reader-session,.hc-reader-body,.hc-reader-nav,.hc-reader-tools{border:1px solid var(--hc-border,#dce5ed);background:var(--hc-card,#fff);border-radius:1.1rem;padding:clamp(.85rem,2vw,1.5rem);min-width:0}
.hc-reader-session{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.7rem;align-items:center}
.hc-reader-session p{margin:.4rem 0}.hc-reader-session strong{display:block;font-size:1.8rem;font-variant-numeric:tabular-nums;margin-bottom:.4rem}
.hc-reader-session [data-reader-status]{grid-column:1/-1}
.hc-reader-grid{display:grid;grid-template-columns:minmax(220px,280px) minmax(0,1fr);gap:1rem;align-items:start}
.hc-reader-nav{position:sticky;top:1rem;max-height:calc(100vh - 2rem);overflow:auto}
.hc-reader-nav h2{font-size:1.1rem}.hc-reader-nav input{min-height:44px;width:100%;margin:.4rem 0 .8rem;padding:.5rem;border:1px solid var(--hc-border);border-radius:.5rem;color:inherit;background:var(--hc-card)}
.hc-reader-nav details{margin:.4rem 0;border-bottom:1px solid var(--hc-border);padding:.3rem}
.hc-reader-nav summary{font-weight:700;cursor:pointer;padding:.65rem}
.hc-reader-lesson{display:block;width:100%;text-align:start;border:0;background:transparent;color:inherit;min-height:44px;border-radius:.5rem;padding:.55rem;overflow-wrap:anywhere;cursor:pointer}
.hc-reader-lesson[aria-current=true]{background:var(--hc-blue-soft);color:var(--hc-ui-action);font-weight:800}
.hc-reader-meta{display:flex;justify-content:space-between;gap:.6rem;color:var(--hc-muted);font-size:.85rem}
.hc-reader-body h2{font-size:clamp(1.45rem,3vw,2.25rem);margin:.35rem 0 1.15rem;overflow-wrap:anywhere}
.hc-reader-section{margin:1.2rem 0;line-height:1.8;border-block-end:1px solid var(--hc-border);padding-block-end:1rem;min-width:0}
.hc-reader-section p{white-space:pre-wrap;overflow-wrap:anywhere;font-size:1rem}
.hc-reader-section pre{white-space:pre;overflow:auto;max-width:100%;font: .9rem/1.7 ui-monospace,monospace;background:#0b2135;color:#e8f3ff;padding:1rem;border-radius:.8rem;text-align:left}
.hc-reader-footer{display:flex;justify-content:space-between;gap:.8rem;flex-wrap:wrap;padding-top:.6rem}
.hc-reader :focus-visible{outline:3px solid #3296d1;outline-offset:3px}
@media(max-width:720px){.hc-reader-grid,.hc-reader-session{grid-template-columns:1fr}.hc-reader-nav{position:static;max-height:240px}.hc-reader-body{padding:1rem}.hc-reader-footer button{flex:1 1 auto}.hc-reader-session strong{display:inline-block;margin-inline-end:1rem}}
`;


export const lessonReaderCSS=originalLessonReaderCSS+`
html[data-hc-academy] .hc-reader{gap:.8rem;margin-block:1rem 2rem}
html[data-hc-academy] .hc-reader-top{padding:1rem 0;align-items:center;border-block-end:1px solid var(--hc-border);background:transparent}
html[data-hc-academy] .hc-reader-top h1{font-size:clamp(1.45rem,3vw,2.1rem)}
html[data-hc-academy] .hc-reader-session{background:linear-gradient(120deg,var(--hc-card),var(--hc-blue-soft));padding:1rem 1.2rem;border-radius:16px}
html[data-hc-academy] .hc-reader-session h2{font-size:1.05rem;margin:0}
html[data-hc-academy] .hc-reader-session p{font-size:.88rem;color:var(--hc-muted)}
html[data-hc-academy] .hc-reader-session [data-reader-status]:empty{display:none}
html[data-hc-academy] .hc-reader-session [data-reader-clock]{font-size:1.45rem;line-height:1.2}
html[data-hc-academy] .hc-reader-body{padding:clamp(1rem,4vw,2.4rem);border-radius:18px}
html[data-hc-academy] .hc-reader-body h2{line-height:1.35;letter-spacing:-.025em}
html[data-hc-academy] .hc-reader-section{max-width:75ch}
html[data-hc-academy] .hc-reader-footer{position:static!important;inset:auto!important;background:transparent!important;color:var(--hc-ui-ink);padding:1rem 0 0;border-block-start:1px solid var(--hc-border);z-index:auto}
html[data-hc-academy] .hc-reader-nav{padding:.85rem;border-radius:15px}
html[data-hc-academy] .hc-reader-outline-toggle{display:none}
html[data-hc-academy] .hc-reader-nav :is(summary,button,input){min-height:44px}
@media(max-width:720px){
 html[data-hc-academy] .hc-reader-top{padding:.4rem 0;gap:.5rem}
 html[data-hc-academy] .hc-reader-top .hc-learn-actions{margin:0;gap:.4rem}
 html[data-hc-academy] .hc-reader-session{padding:.9rem;gap:.4rem}
 html[data-hc-academy] .hc-reader-nav{max-height:none;overflow:visible;padding:.5rem}
 html[data-hc-academy] .hc-reader-outline-toggle{display:flex;width:100%;min-height:44px;justify-content:space-between;align-items:center}
 html[data-hc-academy] .hc-reader-outline-toggle:after{content:'+'}
 html[data-hc-academy] .hc-reader-outline-toggle[aria-expanded=true]:after{content:'−'}
 html[data-hc-academy] .hc-reader-nav[data-outline-collapsed=true] #hc-reader-outline{display:none}
 html[data-hc-academy] .hc-reader-nav[data-outline-collapsed=false] #hc-reader-outline{max-height:48dvh;overflow:auto;margin:.55rem .25rem}
 html[data-hc-academy] .hc-reader-footer button{min-height:44px}
}

/* Course-outline progress is derived only from the authorized catalog. */
.hc-course-progress{display:grid;gap:.35rem;font-size:.8rem;color:var(--studio-muted,var(--hc-muted));margin-block:.4rem .65rem}
.hc-course-progress progress{height:6px;width:100%}
.hc-course-module summary>span{flex:1;min-width:0;overflow-wrap:anywhere}
.hc-course-module .hc-module-count{font-variant-numeric:tabular-nums;font-size:.75rem;white-space:nowrap}
.studio-main .hc-course-module .hc-reader-lesson{display:grid;grid-template-columns:18px minmax(0,1fr);align-items:center;gap:.4rem;text-align:start;min-height:36px;padding:.35rem .45rem;font-size:.88rem}
.hc-lesson-marker{font-weight:700;color:var(--studio-muted);font-size:1.05rem}
.hc-reader-lesson[data-lesson-state=done] .hc-lesson-marker{color:#16805b}
html[data-academy-theme=dark] .hc-reader-lesson[data-lesson-state=done] .hc-lesson-marker{color:#79ddbb}
.hc-reader-lesson[data-lesson-state=locked]{opacity:.65;cursor:not-allowed}
@media(max-width:1000px){.studio-main .hc-course-module .hc-reader-lesson{min-height:40px}}
`;
