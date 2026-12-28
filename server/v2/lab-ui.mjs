export function renderPythonLab(locale){
 const t=(en,ar)=>locale==='en'?en:ar;
 return '<div class="hc-learning" data-python-lab><section class="hc-learn-hero"><div><span class="hc-learn-eyebrow">HARRAB CLOUD ACADEMY · PYTHON LAB</span><h1>'+t('Write. Run. Experiment.','اكتب. نفّذ. جرّب.')+'</h1><p>'+t('Real Python runs on your device in an isolated browser worker. The runtime loads only on first use; your code is not sent to the server.','بايثون حقيقي يعمل على جهازك داخل عامل متصفح معزول. يحمّل المحرك عند الاستخدام فقط، ولا يُرسل كودك إلى الخادم.')+'</p></div><div class="hc-learn-hero-stat"><span>'+t('Local execution','تنفيذ محلي')+'</span><strong>Python</strong><span>'+t('Standard library · No network packages','المكتبة القياسية · دون حزم شبكية')+'</span></div></section><section class="hc-learn-panel"><div class="hc-learn-section-head"><h2>'+t('Code workspace','مساحة الكود')+'</h2><a class="hc-learn-btn" href="/learn">'+t('Back to lessons','العودة للدروس')+'</a></div><div class="hc-lab-editor-grid"><div><label for="python-code">'+t('Python code','كود بايثون')+'</label><textarea id="python-code" data-python-code dir="ltr" maxlength="12000" rows="14" spellcheck="false" autocapitalize="off" autocomplete="off">for i in range(1, 6):\n    print(i, i ** 2)</textarea><div class="hc-learn-actions"><button type="button" class="btn primary" data-python-run>'+t('Run Python','تشغيل Python')+'</button><button type="button" class="btn" data-python-stop disabled>'+t('Stop','إيقاف')+'</button><button type="button" class="btn" data-python-reset>'+t('Reset example','إعادة المثال')+'</button></div></div><div><h3>'+t('Console output','مخرجات التنفيذ')+'</h3><pre dir="ltr" data-python-output tabindex="0" aria-label="'+t('Console output','مخرجات التنفيذ')+'"></pre><p role="status" aria-live="polite" data-python-status>'+t('Ready. Loading starts only when you run.','جاهز. يبدأ التحميل عند التشغيل فقط.')+'</p></div></div><div data-python-frame-container hidden></div><p>'+t('Programs have a six-second execution limit after initialization. Output is bounded. Interactive terminal input and external packages are not available. This is a practice tool, not an exam grader.','مدة التنفيذ ست ثوانٍ بعد تهيئة المحرك، والمخرجات محدودة. لا يتوفر الإدخال التفاعلي أو الحزم الخارجية. هذه أداة للتدريب وليست مصحح اختبارات.')+'</p></section></div>';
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
export const pythonLabCSS=`
.hc-lab-editor-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:1rem}
.hc-lab-editor-grid textarea{font: .95rem/1.65 ui-monospace,monospace;width:100%;resize:vertical;min-height:250px;color:#e6f5ff;background:#09243a;border:1px solid #315373;border-radius:.8rem;padding:1rem;tab-size:4;text-align:left}
.hc-lab-editor-grid pre{min-height:250px;max-height:440px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left;background:#071a2d;color:#c4f4d2;border-radius:.8rem;padding:1rem;font: .9rem/1.65 ui-monospace,monospace}
.hc-lab-editor-grid [data-python-status]{min-height:2.5rem}
@media(max-width:760px){.hc-lab-editor-grid{grid-template-columns:1fr}.hc-lab-editor-grid pre{min-height:160px}}
`;
