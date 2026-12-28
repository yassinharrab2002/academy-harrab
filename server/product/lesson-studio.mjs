import {renderLessonReader} from '../v2/lesson-reader-ui.mjs';
import {renderLocalIDE} from './ide-ui.mjs';
const tFor=l=>(en,ar)=>l==='en'?en:ar;
export function renderLessonStudio(locale,requested,activeRelease,canPractice){
 const t=tFor(locale);
 let html=renderLessonReader(locale,requested,activeRelease);
 html=html.replace('data-lesson-reader data-requested=','data-lesson-reader data-lesson-studio data-reader-tab="lesson" data-practice-open="false" data-requested=');
 const controls='<div class="lesson-studio-toolbar" data-lesson-tabs><div class="lesson-mobile-tabs" role="tablist" aria-label="'+t('Lesson workspace panels','أقسام مساحة الدرس')+'"><button type="button" role="tab" data-lesson-tab="outline" aria-selected="false" aria-controls="lesson-outline-panel">'+t('Contents','الفهرس')+'</button><button type="button" role="tab" data-lesson-tab="lesson" aria-selected="true" aria-controls="lesson-reading-panel">'+t('Lesson','الدرس')+'</button>'+(canPractice?'<button type="button" role="tab" data-lesson-tab="practice" aria-selected="false" aria-controls="lesson-practice-panel">'+t('Practice','البرمجة')+'</button>':'')+'</div>'+(canPractice?'<label class="lesson-resizer">'+t('Reading / editor split','تقسيم الشرح والمحرر')+'<input type="range" min="35" max="65" value="50" step="5" data-lesson-split aria-label="'+t('Reading pane width','عرض لوحة الشرح')+'"></label>':'')+'</div>';
 html=html.replace('<div class="hc-reader-grid" data-reader-workspace hidden>','<div class="hc-reader-grid lesson-studio-grid'+(canPractice?' has-practice':'')+'" data-reader-workspace hidden>'+controls);
 html=html.replace('<aside class="hc-reader-nav"','<aside id="lesson-outline-panel" data-lesson-pane="outline" role="tabpanel" class="hc-reader-nav"');
 html=html.replace('<section class="hc-reader-body"','<section id="lesson-reading-panel" data-lesson-pane="lesson" role="tabpanel" class="hc-reader-body"');
 if(canPractice){
  const practice='<aside id="lesson-practice-panel" data-lesson-pane="practice" role="tabpanel" class="lesson-practice-panel" aria-label="'+t('Practice editor','محرر التطبيق')+'"><div class="lesson-practice-head"><div><h2 tabindex="-1" data-lesson-practice-heading>'+t('Practice in Python','طبّق في بايثون')+'</h2><p>'+t('Run code locally in an isolated editor.','نفّذ الكود محليًا في محرر معزول.')+'</p></div><button type="button" class="btn" data-lesson-fullscreen aria-pressed="false">'+t('Full screen','ملء الشاشة')+'</button><button type="button" class="btn" data-lesson-close-practice>'+t('Back to lesson','العودة للدرس')+'</button></div><div class="lesson-practice-actions"><button type="button" class="btn primary" data-lesson-activate>'+t('Open editor','افتح المحرر')+'</button><button type="button" class="btn" data-lesson-seed disabled>'+t('Load lesson starter','تحميل كود البداية')+'</button><a class="btn" href="/ide">'+t('Full Python IDE','بيئة بايثون الكاملة')+'</a></div><div data-lesson-editor hidden>'+renderLocalIDE(locale,false,true)+'</div></aside>';
  html=html.replace('</footer></section></div>','</footer><button type="button" class="btn lesson-practice-jump" data-lesson-practice-jump>'+t('Open lesson practice','افتح تطبيق الدرس')+'</button></section>'+practice+'</div>');
 }
 return html;
}
export const lessonStudioScript=`(()=>{for(const root of document.querySelectorAll('[data-lesson-studio]')){
 const $=s=>root.querySelector(s),tabs=[...root.querySelectorAll('[data-lesson-tab]')],editor=$('[data-lesson-editor]'),activate=$('[data-lesson-activate]'),seed=$('[data-lesson-seed]'),full=$('[data-lesson-fullscreen]'),split=$('[data-lesson-split]');let lessonCode=null,opened=false;
 const t=(en,ar)=>document.documentElement.lang==='en'?en:ar;
 function openEditor(){if(!editor)return;root.dataset.practiceOpen='true';if(opened)return;opened=true;editor.hidden=false;activate.hidden=true;editor.querySelector('[data-cloud-ide]')?.dispatchEvent(new Event('academy:ide-activate'))}
 function choose(name){if(!tabs.some(b=>b.dataset.lessonTab===name))return;root.dataset.readerTab=name;tabs.forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.lessonTab===name));b.tabIndex=b.dataset.lessonTab===name?0:-1});if(name==='practice')openEditor()}
 tabs.forEach((b,i)=>{b.addEventListener('click',()=>choose(b.dataset.lessonTab));b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const rtl=document.documentElement.dir==='rtl';const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?!rtl?1:-1:rtl?1:-1)+tabs.length)%tabs.length;choose(tabs[n].dataset.lessonTab);tabs[n].focus()})});
 activate?.addEventListener('click',openEditor);
 $('[data-lesson-practice-jump]')?.addEventListener('click',()=>{choose('practice');$('[data-lesson-practice-heading]')?.focus({preventScroll:true});$('[data-lesson-pane=practice]')?.scrollIntoView({block:'nearest'});window.dispatchEvent(new Event('resize'))});
 $('[data-lesson-close-practice]')?.addEventListener('click',()=>{if(full?.getAttribute('aria-pressed')==='true')full.click();editor?.querySelector('[data-cloud-ide]')?.dispatchEvent(new Event('academy:ide-pause'));root.dataset.practiceOpen='false';choose('lesson');$('[data-reader-title]')?.focus({preventScroll:true});window.dispatchEvent(new Event('resize'))});
 root.addEventListener('academy:lesson-ready',e=>{lessonCode=typeof e.detail?.starter==='string'&&e.detail.starter.length?e.detail.starter:typeof e.detail?.code==='string'&&e.detail.code.length?e.detail.code:null;if(seed)seed.disabled=!lessonCode;if(matchMedia('(max-width: 1180px)').matches)choose('lesson')});
 root.addEventListener('academy:lesson-paused',()=>{lessonCode=null;editor?.querySelector('[data-cloud-ide]')?.dispatchEvent(new Event('academy:ide-pause'));if(seed)seed.disabled=true;if(full?.getAttribute('aria-pressed')==='true')full.click();root.dataset.practiceOpen='false'});
 seed?.addEventListener('click',()=>{if(!lessonCode)return;openEditor();editor.querySelector('[data-cloud-ide]')?.dispatchEvent(new CustomEvent('academy:ide-seed',{detail:{code:lessonCode}}))});
 split?.addEventListener('input',()=>{const n=Math.max(35,Math.min(65,Number(split.value)||50));root.style.setProperty('--lesson-reading',String(n)+'fr');root.style.setProperty('--lesson-practice',String(100-n)+'fr')});
 full?.addEventListener('click',()=>{openEditor();const enabled=root.classList.toggle('lesson-editor-full');full.setAttribute('aria-pressed',String(enabled));full.textContent=enabled?t('Exit full screen','إنهاء ملء الشاشة'):t('Full screen','ملء الشاشة');if(enabled)choose('practice');window.dispatchEvent(new Event('resize'))});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('lesson-editor-full'))full?.click()});
}})();`;
export const lessonStudioCSS=`
.studio-main .lesson-studio-grid{display:grid;grid-template-columns:minmax(175px,225px) minmax(0,1fr);gap:.75rem;align-items:start}
.studio-main .lesson-studio-grid.has-practice{grid-template-columns:minmax(165px,205px) minmax(0,var(--lesson-reading,50fr)) minmax(0,var(--lesson-practice,50fr))}
.lesson-studio-toolbar{grid-column:1/-1;display:flex;justify-content:flex-end;gap:.65rem;align-items:center;min-width:0}
.lesson-mobile-tabs{display:none}
.studio-main .lesson-resizer{display:flex;align-items:center;gap:.65rem;margin:0;color:var(--studio-muted);font-size:.76rem}
.studio-main .lesson-resizer input[type=range]{width:110px;min-height:44px;padding:0}
.studio-main .lesson-studio-grid .hc-reader-nav{top:80px;min-width:0;padding:.6rem}
.studio-main .lesson-studio-grid .hc-reader-body{padding:clamp(.85rem,1.6vw,1.5rem)}
.studio-main .lesson-studio-grid .hc-reader-body h2{font-size:clamp(1.35rem,2vw,1.8rem)}
.lesson-practice-panel{background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:12px;padding:.75rem;display:grid;gap:.55rem;min-width:0}
.lesson-practice-head{display:flex;align-items:start;justify-content:space-between;gap:.4rem;flex-wrap:wrap}
.lesson-practice-head h2{font-size:1rem;margin:0!important}
.lesson-practice-head p{font-size:.78rem;margin:.2rem 0!important}
.lesson-practice-actions{display:flex;flex-wrap:wrap;gap:.4rem}
.studio-main .lesson-practice-actions .btn,.studio-main .lesson-practice-head .btn{font-size:.75rem;padding:.45rem .6rem}
.lesson-practice-panel .cloud-ide{gap:.4rem}
.lesson-practice-panel .cloud-ide :is(.ide-title,.ide-cloud-toolbar,.ide-info){display:none!important}
.lesson-practice-panel .ide-body{grid-template-columns:minmax(0,1fr)}
.lesson-practice-panel .ide-explorer{border-inline-end:0;border-bottom:1px solid #334155;padding:.4rem;display:grid;gap:.25rem}
.lesson-practice-panel .ide-file-list{display:flex;overflow-x:auto;padding:.3rem;gap:.2rem}.lesson-practice-panel .ide-file{flex:none}
.lesson-practice-panel .ide-editor{height:310px}
.lesson-practice-panel .ide-controls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;gap:.25rem}
.lesson-practice-panel .ide-controls .ide-control{font-size:.72rem;min-height:44px;padding:.3rem}
.lesson-practice-panel .ide-statusbar{font-size:.65rem}
.lesson-editor-full .lesson-practice-panel{position:fixed;inset:0;z-index:90;overflow:auto;overscroll-behavior:contain;background:var(--studio-bg);border-radius:0;padding:calc(.8rem + env(safe-area-inset-top,0px)) .8rem calc(.8rem + env(safe-area-inset-bottom,0px))}
.lesson-editor-full .lesson-practice-panel .ide-editor{height:55dvh}
@media(max-width:1180px){
 .studio-main .lesson-studio-grid,.studio-main .lesson-studio-grid.has-practice{grid-template-columns:1fr}
 .studio-main .lesson-resizer{display:none}
 .lesson-mobile-tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:.35rem;width:100%;background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:9px;padding:.3rem}
 .studio-main .lesson-mobile-tabs button{min-height:44px;border:0;border-radius:7px;background:transparent;color:var(--studio-muted);font-size:.82rem;font-weight:680}
 .studio-main .lesson-mobile-tabs button[aria-selected=true]{background:var(--studio-soft);color:var(--studio-blue)}
 [data-lesson-studio][data-reader-tab=outline] [data-lesson-pane]:not([data-lesson-pane=outline]),[data-lesson-studio][data-reader-tab=lesson] [data-lesson-pane]:not([data-lesson-pane=lesson]),[data-lesson-studio][data-reader-tab=practice] [data-lesson-pane]:not([data-lesson-pane=practice]){display:none!important}
 .studio-main .lesson-studio-grid .hc-reader-nav{position:static;overflow:visible;max-height:none}
 .studio-main .lesson-studio-grid .hc-reader-outline-toggle{display:none!important}
 .studio-main .lesson-studio-grid #hc-reader-outline{display:block!important;max-height:none!important;overflow:visible!important}
 .lesson-practice-panel{padding:.65rem}
}

/* Course materials + reading first; practice is opened explicitly on demand. */
.studio-main .lesson-studio-grid{grid-template-columns:minmax(180px,245px) minmax(0,1fr);gap:.6rem}
.studio-main [data-lesson-studio][data-practice-open=false] .lesson-studio-grid.has-practice{grid-template-columns:minmax(180px,245px) minmax(0,1fr)}
.studio-main .lesson-studio-grid .hc-reader-body{width:100%;max-width:920px;margin-inline:auto}
.studio-main .hc-reader-body .hc-reader-meta{border-bottom:1px solid var(--studio-line);padding-block-end:.55rem;align-items:center}
.studio-main .hc-reader-body .hc-reader-meta p{font-weight:650;color:var(--studio-blue)}
.studio-main .hc-reader-body .hc-reader-section{max-width:84ch;padding-block-end:.65rem}
.studio-main .hc-reader-body .hc-reader-section p{font-size:15px;line-height:1.65}
.studio-main .hc-reader-footer{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.35rem;align-items:center}
.studio-main .hc-reader-footer [data-reader-complete]{justify-self:center}
.studio-main .lesson-practice-jump{margin-block-start:.55rem}
.studio-main .lesson-practice-head{gap:.35rem}
.studio-main .lesson-practice-head>div{flex:1;min-width:130px}
@media(min-width:1181px){
 [data-lesson-studio][data-practice-open=false] .lesson-practice-panel{display:none}
 .studio-main [data-lesson-studio][data-practice-open=false] .lesson-resizer{display:none}
 .studio-main [data-lesson-studio][data-practice-open=false] .lesson-studio-toolbar{display:none}
}
@media(max-width:1180px){
 .studio-main .lesson-studio-grid,.studio-main [data-lesson-studio][data-practice-open=false] .lesson-studio-grid.has-practice{grid-template-columns:minmax(0,1fr)}
 .studio-main .lesson-studio-toolbar{position:sticky;top:51px;z-index:10;background:var(--studio-bg);padding:.15rem 0}
 .studio-main .lesson-mobile-tabs{padding:.2rem;gap:.2rem}
 .studio-main .lesson-mobile-tabs button{min-height:40px}
 .studio-main .hc-reader-footer [data-reader-complete]{justify-self:stretch}
 .studio-main .hc-reader-footer button{padding:.35rem .45rem}
}
`;
