/** Presentation-only port of Harrab Cloud Mobile BrandLoading at 186f4476.
 * Exact original contour and glyphs; operation status remains owned by its caller.
 */
export const brandMotionPolicy=Object.freeze({
 cloud:'M27 83h74a16 16 0 0 0-4-31 14 14 0 0 0-22-14 21 21 0 0 0-39 3 14 14 0 0 0-9 26z',
 h:'M47 50v27m0-13.5h17M64 50v27',c:'M84 55a12 13 0 1 0 0 17',check:'M47 64 L59 76 L83 51',
 length:255.973,highlight:.38,loopMs:1650,successMs:390,maxPDF:1048576
});
export function confirmedBrandProgress(received,total){
 if(!Number.isSafeInteger(received)||!Number.isSafeInteger(total)||total<=0||received<0||received>total)return null;
 if(received===total)return {verifying:true,percent:null,fraction:0};
 return {verifying:false,percent:Math.min(99,Math.floor(received/total*100)),fraction:received/total};
}
export const brandMotionHead='<link rel="stylesheet" href="/academy-brand-motion.css"><script defer src="/academy-brand-motion.js"></script>';
function client(policy,progress){
 const t=(en,ar)=>document.documentElement.lang==='en'?en:ar;
 let serial=0,navNotice=null,navTimeout=0,downloadNotice=null,objectURL=null,downloading=false,downloadController=null;
 function icon(state,receipt){
  const p=progress(receipt?.received,receipt?.total),determinate=state==='loading'&&p&&!p.verifying;
  const success=state==='success',waiting=state==='loading'&&!determinate;
  const id='hc-brand-motion-'+(++serial),bg=id+'-bg',ink=id+'-ink',mark=document.createElement('span');
  mark.className='hc-motion-mark';mark.dataset.state=success?'success':determinate?'progress':'loading';mark.setAttribute('aria-hidden','true');
  const colors=success?['#16A34A','#4ADE80','#A7F3D0']:['#0877E8','#00A8FF','#73E4FF'],signal=success?'#A7F3D0':'#73E4FF';
  const contour=(color,width,extra='')=>'<path d="'+policy.cloud+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
  const glyph=(d,color,width)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const highlights=waiting?Array.from({length:6},(_,i)=>{const dash=policy.length*policy.highlight+' '+policy.length*(1-policy.highlight),offset=-policy.length*i/6,attr='stroke-dasharray="'+dash+'" stroke-dashoffset="'+offset+'"';return '<g class="hc-motion-phase hc-motion-phase-'+i+'">'+contour('#38BDF8',9,attr+' opacity=".20"')+contour('#B7F3FF',5.2,attr)+'</g>'}).join(''):'';
  mark.innerHTML='<svg viewBox="0 0 128 128" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+bg+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#071A35"/><stop offset="1" stop-color="#030914"/></linearGradient><linearGradient id="'+ink+'" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="'+colors[0]+'"/><stop offset=".52" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient></defs><rect width="128" height="128" rx="29" fill="url(#'+bg+')"/><circle cx="64" cy="61" r="48" fill="'+colors[1]+'" opacity=".09"/>'+contour('url(#'+ink+')',4.5,'opacity="'+(determinate ? .22 : waiting ? .52 : 1)+'"')+(determinate?contour('url(#'+ink+')',5.2,'stroke-dasharray="'+(p.fraction*policy.length)+' '+policy.length+'"'):'')+(success?glyph(policy.check,signal,6):glyph(policy.h,'#EAF8FF',5.5)+glyph(policy.c,signal,5.5))+'<circle cx="99" cy="94" r="2.4" fill="'+signal+'"/>'+highlights+'</svg>';
  return mark;
 }
 function mark(target,state,receipt){
  // A decorative enhancement must never interrupt the operation that owns the status.
  try{if(!target||typeof target.querySelector!=='function')return;
   target.querySelector(':scope > .hc-motion-mark')?.remove();
   if(state==='loading'||state==='success')target.prepend(icon(state,receipt));
  }catch{}
 }
 window.academyBrandMotion=Object.freeze({mark});
 function makeNotice(className){
  const box=document.createElement('div');box.className=className;
  const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  box.append(status);return {box,status};
 }
 function show(n,text,state,receipt){n.status.textContent=text;mark(n.status,state,receipt)}
 function clearNav(){clearTimeout(navTimeout);navNotice?.box.remove();navNotice=null}
 function openNav(){
  clearNav();navNotice=makeNotice('hc-motion-navigation');document.body.append(navNotice.box);
  show(navNotice,t('Opening page…','جارٍ فتح الصفحة…'),'loading');
  // A browser-cancelled navigation must not leave a permanent indicator.
  // Removing a hint after 15 seconds does not stop, retry or complete the request.
  navTimeout=setTimeout(clearNav,15000);
 }
 function clearDownload(){
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}downloadNotice?.box.remove();downloadNotice=null;
 }
 function nativeLink(text,href,blob=false){
  const link=document.createElement('a');link.className='btn';link.textContent=text;link.href=href;link.dataset.brandNative='true';
  if(blob)link.download='academy-harrab-certificate.pdf';return link;
 }
 async function download(anchor){
  if(downloading)return;
  downloading=true;clearDownload();
  const n=makeNotice('hc-motion-download');downloadNotice=n;anchor.after(n.box);
  show(n,t('Preparing PDF…','جارٍ تجهيز ملف PDF…'),'loading');
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);downloadController=controller;
  let reader;
  try{
   const r=await fetch('/certificates/pdf',{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!r.ok||r.status!==200||r.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/pdf'||!r.body)throw Error('PDF_NOT_CONFIRMED');
   const header=r.headers.get('content-length'),total=header&&/^[1-9][0-9]*$/.test(header)&&!r.headers.get('content-encoding')?Number(header):null;
   if(total!==null&&(!Number.isSafeInteger(total)||total>policy.maxPDF))throw Error('PDF_LIMIT');
   reader=r.body.getReader();const parts=[];let received=0,last=-1;
   for(;;){
    const next=await reader.read();if(next.done)break;const bytes=next.value;
    received+=bytes.byteLength;if(received>policy.maxPDF||(total!==null&&received>total))throw Error('PDF_LIMIT');
    parts.push(bytes);
    const p=progress(received,total);
    if(p?.verifying)show(n,t('Checking PDF…','جارٍ التحقق من ملف PDF…'),'loading');
    else if(p&&p.percent!==last){last=p.percent;show(n,t('Receiving PDF… ','جارٍ استلام ملف PDF… ')+p.percent+'%','loading',{received,total})}
   }
   if(received<5||(total!==null&&received!==total))throw Error('PDF_TRUNCATED');
   const blob=new Blob(parts,{type:'application/pdf'});
   const magic=new Uint8Array(await blob.slice(0,5).arrayBuffer());
   if(String.fromCharCode(...magic)!=='%PDF-')throw Error('PDF_INVALID');
   if(controller.signal.aborted)return;
   objectURL=URL.createObjectURL(blob);
   const save=nativeLink(t('Save PDF','حفظ PDF'),objectURL,true);n.box.append(save);
   show(n,t('PDF ready. Use Save PDF if the browser does not open the download.','ملف PDF جاهز. اضغط حفظ PDF إذا لم يبدأ المتصفح التنزيل.'),'success');
   save.click(); // Browser controls the actual file save. Keep an explicit link for Safari.
  }catch{
   if(reader)try{void reader.cancel().catch(()=>{})}catch{}
   if(downloadNotice!==n)return;
   show(n,t('PDF preparation was not confirmed. Try the original download.','لم يتأكد تجهيز PDF. جرّب التنزيل الأصلي.'),null);
   n.box.append(nativeLink(t('Original download','التنزيل الأصلي'),'/certificates/pdf'));
  }finally{clearTimeout(timeout);if(downloadController===controller)downloadController=null;downloading=false}
 }
 const pages=new Set(['/','/courses','/about','/practice','/login','/register','/dashboard','/learn','/study','/roadmap','/library','/profile','/ide','/lab','/portfolio','/exams','/certificates','/account','/settings','/notifications','/achievements','/help','/challenges']);
 window.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const a=event.target?.closest?.('a[href]');if(!a||a.hasAttribute('download')||a.dataset.brandNative||a.target&&a.target!=='_self')return;
  let u;try{u=new URL(a.href,location.href)}catch{return}if(u.origin!==location.origin)return;
  if(u.pathname==='/certificates/pdf'&&!u.search&&!u.hash&&typeof fetch==='function'&&typeof AbortController==='function'&&typeof URL.createObjectURL==='function'&&typeof Blob.prototype.arrayBuffer==='function'&&'download' in document.createElement('a')){
   event.preventDefault();void download(a);return;
  }
  if(u.href===location.href||u.hash||!pages.has(u.pathname)&&!/^\/admin(?:\/[a-z0-9-]+)*$/.test(u.pathname))return;
  queueMicrotask(()=>{if(!event.defaultPrevented&&document.visibilityState!=='hidden')openNav()});
 });
 window.addEventListener('submit',event=>{
  const form=event.target;if(event.defaultPrevented||!form?.action||form.target&&form.target!=='_self'||event.submitter?.formTarget&&event.submitter.formTarget!=='_self')return;
  let u;try{u=new URL(event.submitter?.getAttribute('formaction')||form.action,location.href)}catch{return}
  if(u.origin!==location.origin)return;
  queueMicrotask(()=>{if(!event.defaultPrevented&&document.visibilityState!=='hidden')openNav()});
 });
 window.addEventListener('pagehide',()=>{clearNav();downloadController?.abort();clearDownload()});window.addEventListener('pageshow',clearNav);
}
export const brandMotionScript='('+client.toString()+')('+JSON.stringify(brandMotionPolicy)+','+confirmedBrandProgress.toString()+');';
export const brandMotionCSS=`
/* Official HC motion, scoped and non-blocking. The browser owns navigation and saving. */
.hc-motion-mark{display:inline-block;vertical-align:middle;width:2.15rem;height:2.15rem;flex:none;margin-inline-end:.55rem;pointer-events:none;line-height:0}
.hc-motion-mark svg{display:block;width:100%;height:100%;overflow:visible}
.hc-motion-mark[data-state=success]{animation:hc-motion-success 390ms cubic-bezier(.22,.61,.36,1) both;transform-origin:center}
.hc-motion-phase{opacity:0;animation:hc-motion-highlight 1650ms linear infinite}
.hc-motion-phase-0{animation-delay:0ms}
.hc-motion-phase-1{animation-delay:-1375ms}
.hc-motion-phase-2{animation-delay:-1100ms}
.hc-motion-phase-3{animation-delay:-825ms}
.hc-motion-phase-4{animation-delay:-550ms}
.hc-motion-phase-5{animation-delay:-275ms}
@keyframes hc-motion-highlight{0%,100%{opacity:1}16.6667%,83.3333%{opacity:0}}
@keyframes hc-motion-success{from{transform:scale(.92);opacity:.68}to{transform:scale(1);opacity:1}}
.hc-motion-navigation{position:fixed;z-index:100;inset-block-start:max(.75rem,env(safe-area-inset-top));inset-inline-end:.75rem;max-width:calc(100% - 1.5rem);padding:.45rem .7rem;border:1px solid var(--studio-line,var(--hc-border,#dce5ed));background:var(--studio-surface,var(--hc-card,#fff));color:var(--studio-ink,var(--hc-ui-ink,#071a31));border-radius:12px;box-shadow:0 3px 14px #071a3126;pointer-events:none}
.hc-motion-navigation p,.hc-motion-download p{margin:0;display:flex;align-items:center;min-width:0;overflow-wrap:anywhere;text-align:start;font-size:.9rem;line-height:1.45}
.hc-motion-download{display:flex;flex-wrap:wrap;align-items:center;gap:.65rem;margin-block:.7rem}
.hc-motion-download p{flex:1 1 14rem}
@media(prefers-reduced-motion:reduce){.hc-motion-mark[data-state=success],.hc-motion-phase{animation:none}.hc-motion-phase-0{opacity:1}.hc-motion-phase:not(.hc-motion-phase-0){opacity:0}}
`;
