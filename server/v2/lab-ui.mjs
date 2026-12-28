export function renderPythonLab(locale){
 const t=(en,ar)=>locale==='en'?en:ar;
 return '<div class="hc-learning hc-ide" data-python-lab><header class="hc-ide-heading"><div><span class="hc-academy-eyebrow">HARRAB CLOUD ACADEMY · PYTHON LAB</span><h1>'+t('Python workspace','مساحة بايثون')+'</h1><p>'+t('Real Python runs on your device in an isolated browser worker. The runtime loads only on first use; your code is not sent to the server.','بايثون حقيقي يعمل على جهازك داخل عامل متصفح معزول. يحمّل المحرك عند الاستخدام فقط، ولا يُرسل كودك إلى الخادم.')+'</p></div><a class="hc-learn-btn" href="/learn">'+t('Back to lessons','العودة للدروس')+'</a></header><section class="hc-ide-frame"><div class="hc-ide-toolbar"><div class="hc-ide-file"><span aria-hidden="true">⌘</span><strong dir="ltr">main.py</strong><span class="hc-ide-local">'+t('Local','محلي')+'</span></div><div class="hc-learn-actions"><button type="button" class="btn primary" data-python-run>'+t('▶ Run Python','▶ تشغيل Python')+'</button><button type="button" class="btn" data-python-stop disabled>'+t('Stop','إيقاف')+'</button><button type="button" class="btn" data-python-reset>'+t('Reset example','إعادة المثال')+'</button></div></div><div class="hc-lab-editor-grid"><div class="hc-ide-pane"><label for="python-code">'+t('Python code','كود بايثون')+'</label><textarea id="python-code" data-python-code dir="ltr" maxlength="12000" rows="14" spellcheck="false" autocapitalize="off" autocomplete="off">for i in range(1, 6):\n    print(i, i ** 2)</textarea></div><div class="hc-ide-pane"><h3>'+t('Console output','مخرجات التنفيذ')+'</h3><pre dir="ltr" data-python-output tabindex="0" aria-label="'+t('Console output','مخرجات التنفيذ')+'"></pre></div></div><div class="hc-ide-status"><span class="hc-ide-local-dot" aria-hidden="true"></span><p role="status" aria-live="polite" data-python-status>'+t('Ready. Loading starts only when you run.','جاهز. يبدأ التحميل عند التشغيل فقط.')+'</p></div><div data-python-frame-container hidden></div></section><section class="hc-learn-panel hc-ide-info"><h2>'+t('Execution environment','بيئة التنفيذ')+'</h2><p>'+t('Programs have a six-second execution limit after initialization. Output is bounded. Interactive terminal input and external packages are not available. This is a practice tool, not an exam grader.','مدة التنفيذ ست ثوانٍ بعد تهيئة المحرك، والمخرجات محدودة. لا يتوفر الإدخال التفاعلي أو الحزم الخارجية. هذه أداة للتدريب وليست مصحح اختبارات.')+'</p></section></div>';
}
export const pythonLabScript=`document.querySelectorAll('[data-python-lab]').forEach(root=>{
 const $=s=>root.querySelector(s),code=$('[data-python-code]'),run=$('[data-python-run]'),stop=$('[data-python-stop]'),reset=$('[data-python-reset]'),output=$('[data-python-output]'),status=$('[data-python-status]'),container=$('[data-python-frame-container]');
 const t=(en,ar)=>document.documentElement.lang==='en'?en:ar,example=code.value;
 let frame=null,current=null,timer=0;
 function finish(message){clearTimeout(timer);if(frame)frame.remove();frame=null;current=null;run.disabled=false;stop.disabled=true;reset.disabled=false;status.textContent=message}
 function onMessage(e){
  if(!frame||e.source!==frame.contentWindow||e.origin!=='null'||!e.data)return;
  const m=e.data;
  if(m.kind==='ready'){if(!current||current.sent)return;current.sent=true;frame.contentWindow.postMessage({kind:'run',id:current.id,code:current.code},'*');current.code='';return}
  if(!current||m.id!==current.id)return;
  if(m.kind==='running'){status.textContent=t('Running locally…','جارٍ التنفيذ محليًا…');return}
  if(m.kind==='result'&&typeof m.output==='string'){
   output.textContent=m.output.slice(0,18000)+(m.truncated?'\\n[output truncated]':'');finish(m.ok?t('Finished locally.','انتهى التنفيذ محليًا.'):t('Python reported an error.','أبلغ Python عن خطأ.'));return
  }
  if(m.kind==='timeout')finish(t('Execution limit reached.','انتهت مهلة التنفيذ.'));
  else if(m.kind==='unavailable')finish(t('Local runtime unavailable. Try again.','المحرك المحلي غير متاح. حاول مجددًا.'));
 }
 window.addEventListener('message',onMessage);
 run.addEventListener('click',()=>{
  if(current||!code.value.trim()||code.value.length>12000)return;
  output.textContent='';run.disabled=true;stop.disabled=false;reset.disabled=true;status.textContent=t('Loading local Python…','جارٍ تحميل Python المحلي…');
  current={id:crypto.randomUUID(),code:code.value,sent:false};
  frame=document.createElement('iframe');frame.title='Isolated Python sandbox';frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';frame.src='/academy-runtime/frame';frame.hidden=true;container.append(frame);
  timer=setTimeout(()=>finish(t('Runtime timed out.','انتهت مهلة المحرك.')),60000);
 });
 stop.addEventListener('click',()=>{if(current)finish(t('Execution stopped.','تم إيقاف التنفيذ.'))});
 reset.addEventListener('click',()=>{if(!current){code.value=code.dataset.starter??example;output.textContent='';status.textContent=t('Example reset.','تمت إعادة المثال.')}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&current)finish(t('Execution paused because the page was hidden.','تم إيقاف التنفيذ عند إخفاء الصفحة.'))});
 window.addEventListener('pagehide',()=>{if(current)finish('')});
});`;
const originalPythonLabCSS=`
.hc-lab-editor-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:1rem}
.hc-lab-editor-grid textarea{font: .95rem/1.65 ui-monospace,monospace;width:100%;resize:vertical;min-height:250px;color:#e6f5ff;background:#09243a;border:1px solid #315373;border-radius:.8rem;padding:1rem;tab-size:4;text-align:left}
.hc-lab-editor-grid pre{min-height:250px;max-height:440px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;background:#071a2d;color:#c4f4d2;border-radius:.8rem;padding:1rem;font: .9rem/1.65 ui-monospace,monospace}
.hc-lab-editor-grid [data-python-status]{min-height:2.5rem}
@media(max-width:760px){.hc-lab-editor-grid{grid-template-columns:1fr}.hc-lab-editor-grid pre{min-height:160px}}
`;


export const pythonLabCSS=originalPythonLabCSS+`
.hc-ide-heading{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;align-items:end}
.hc-ide-heading h1{font-size:clamp(1.7rem,3vw,2.35rem);margin:.25rem 0}
.hc-ide-heading p{color:var(--hc-muted);max-width:65ch}
.hc-ide-frame{border:1px solid #314a66;border-radius:17px;background:#091b2e;color:#e8f4ff;overflow:hidden}
.hc-ide-toolbar,.hc-ide-status{padding:.7rem .85rem;background:#112941;display:flex;justify-content:space-between;align-items:center;gap:.65rem;flex-wrap:wrap}
.hc-ide-toolbar .hc-learn-actions{margin:0;gap:.45rem}
.hc-ide-toolbar .btn{min-height:44px}
.hc-ide-file{display:flex;gap:.55rem;align-items:center;min-height:44px}
.hc-ide-file strong{font-family:ui-monospace,SFMono-Regular,monospace;font-size:.9rem;color:#e8f4ff}
.hc-ide-local{padding:.2rem .45rem;background:#1e4362;border-radius:8px;font-size:.75rem;color:#b9e4ff}
.hc-ide-frame .hc-lab-editor-grid{gap:1px;background:#314a66}
.hc-ide-pane{min-width:0;background:#071a2d;display:grid;grid-template-rows:auto 1fr}
html[data-hc-academy] .portal .hc-ide-pane :is(label,h3){display:block;color:#c4d9ef;padding:.65rem .9rem;background:#0e263d;border-block-end:1px solid #314a66;font-size:.85rem;margin:0}
html[data-hc-academy] .portal .hc-ide-pane textarea{font: .95rem/1.7 ui-monospace,monospace;background:#091b2e!important;color:#e6f5ff!important;border:0;border-radius:0;min-height:320px;margin:0;padding:1rem}
html[data-hc-academy] .portal .hc-ide-pane pre{background:#071a2d;color:#c4f4d2;border:0;border-radius:0;margin:0;min-height:320px;max-height:520px}
.hc-ide-status{justify-content:flex-start;min-height:44px}
html[data-hc-academy] .portal .hc-ide-status p{color:#d1e8fa;font-size:.8rem;margin:0;min-height:0}
.hc-ide-local-dot{width:8px;height:8px;border-radius:50%;background:#79c9fb;flex:none}
@media(max-width:760px){
 .hc-ide-toolbar{align-items:stretch}
 .hc-ide-toolbar .hc-learn-actions{width:100%;display:grid;grid-template-columns:1.35fr 1fr 1fr}
 .hc-ide-toolbar .btn{padding:.45rem .35rem!important;font-size:.78rem}
 html[data-hc-academy] .portal .hc-ide-pane textarea{min-height:240px}
 html[data-hc-academy] .portal .hc-ide-pane pre{min-height:130px}
}
`;
