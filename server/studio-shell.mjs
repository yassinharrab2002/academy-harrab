import {safeLanguageReturn} from './i18n.mjs';
import {brandMotionHead} from './brand-motion.mjs';
import {applicationCenterHref} from './ecosystem-ui.mjs';
/** Academy Studio: separate rendering boundary for authenticated learning and owner workspaces.
 * No encrypted legacy site stylesheet is loaded here. All links are presentation only;
 * existing service admission/owner checks, forms, API handlers and study leases remain authoritative.
 */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(l,en,ar)=>l==='en'?en:ar;
const glyphs={
 home:'M3 10 12 3l9 7v10h-6v-7H9v7H3z',book:'M12 6C8 3 5 4 3 5v15c3-2 6-2 9 0 3-2 6-2 9 0V5c-2-1-5-2-9 1zm0 0v14',path:'M5 5h14M5 12h14M5 19h14M3 5h.01M3 12h.01M3 19h.01',clock:'M12 7v5l3 3M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',code:'M8 6 2 12l6 6m8-12 6 6-6 6M14 4l-4 16',folder:'M3 6h7l2 2h9v12H3z',check:'M4 12l5 5L20 6',award:'M8 15 5 22l7-3 7 3-3-7M20 9a8 8 0 1 1-16 0 8 8 0 0 1 16 0',card:'M2 5h20v14H2zm0 5h20',gear:'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2m0-12-2 2M8 16l-2 2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',bell:'M5 17h14l-2-4V9A5 5 0 0 0 7 9v4zM10 20h4',help:'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 4m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',users:'M16 21v-3a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v3m20 0v-3a5 5 0 0 0-4-5M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4-4a4 4 0 0 1 0 8',chart:'M3 3v18h18M7 16V9m5 7V6m5 10V3',menu:'M4 6h16M4 12h16M4 18h16',close:'m6 6 12 12M18 6 6 18',arrow:'M7 17 17 7M7 7h10v10',shield:'M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6z',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-4 5-4 15 0 20 4-5 4-15 0-20',logout:'M10 3H4v18h6m1-9h11m-4-4 4 4-4 4'
};
export const studioIcon=id=>'<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(glyphs[id]||glyphs.path)+'"/></svg>';
const entry=(path,icon,en,ar)=>({path,icon,en,ar});
const student=[
 ['Learn','التعلم',[entry('/dashboard','home','Overview','نظرة عامة'),entry('/learn','book','Lessons','الدروس'),entry('/roadmap','path','Learning path','المسار'),entry('/study/calendar','clock','Study calendar','تقويم الدراسة'),entry('/study','clock','Study hub','مركز الدراسة')]],
 ['Practice','التطبيق',[entry('/ide','code','Python IDE','مختبر بايثون'),entry('/challenges','check','Daily challenge','تحدّي اليوم'),entry('/lab','folder','Saved project sessions','جلسات المشاريع'),entry('/portfolio','folder','Projects','المشاريع'),entry('/exams','check','Assessments','الاختبارات'),entry('/library','book','Library','المكتبة'),entry('/achievements','award','Achievements','الإنجازات'),entry('/certificates','award','Certificates','الشهادات')]],
 ['Career','المسار المهني',[entry('/profile','users','My profile','ملفي المهني')]],
 ['Account','الحساب',[entry('/account','card','Membership','العضوية'),entry('/settings','gear','Settings','الإعدادات'),entry('/notifications','bell','Notifications','الإشعارات'),entry('/help','help','Support','الدعم')]]
];
const owner=[
 ['Control center','مركز التحكم',[entry('/admin/product/overview','home','Overview','نظرة عامة'),entry('/admin','gear','Operations','التشغيل'),entry('/admin/product/analytics','chart','Analytics','التحليلات'),entry('/admin/product/lab','code','Lab control','إدارة المختبر'),entry('/admin/product/security','shield','Security & audit','الأمان والتدقيق'),entry('/admin/product/health','gear','System health','حالة النظام'),entry('/admin/product/localization','book','Localization','الترجمة')]],
 ['People & billing','الطلاب والاشتراكات',[entry('/admin/v2/students','users','Students','الطلاب'),entry('/admin/v2/subscriptions','card','Memberships','الاشتراكات'),entry('/admin/v2/plans','card','Plan drafts','مسودات الخطط'),entry('/admin/v2/access','shield','Access policies','صلاحيات الوصول')]],
 ['Learning & publishing','التعليم والنشر',[entry('/admin/product/curriculum-builder','path','Visual builder','منشئ المنهج'),entry('/admin/v2/curriculum','book','Curriculum studio','استوديو المنهج'),entry('/admin/v2/curriculum-import','folder','Import curriculum','استيراد المنهج'),entry('/admin/v2/overview','path','Release center','مركز الإصدار'),entry('/admin/product/content-schedule','clock','Scheduled publishing','النشر المجدول'),entry('/admin/v2/releases','check','Release review','مراجعة الإصدار'),entry('/admin/v2/activation','shield','Activation','التفعيل'),entry('/admin/certificates','award','Certificates','الشهادات')]],
 ['Platform','المنصة',[entry('/admin/v2/platform-settings','gear','Platform settings','إعدادات المنصة'),entry('/admin/product/media-library','folder','Media library','مكتبة الوسائط'),entry('/admin/product/notices','bell','Notices','الإشعارات'),entry('/admin/v2/support','help','Support inbox','مركز الدعم'),entry('/admin/password-reset','shield','Account recovery','استعادة الحساب')]]
];
const studentPaths=new Set(student.flatMap(g=>g[2].map(x=>x.path)).concat('/reference','/security/totp'));
const ownerPaths=new Set(owner.flatMap(g=>g[2].map(x=>x.path)).concat('/admin/overview','/admin/v2/student','/admin/v2/curriculum/node','/admin/v2/access-preview'));
const aliases={'/security/totp':'/settings','/reference':'/library','/admin/overview':'/admin/v2/overview','/admin/v2/student':'/admin/v2/students','/admin/v2/curriculum/node':'/admin/v2/curriculum','/admin/v2/access-preview':'/admin/v2/access'};
const active=(p)=>aliases[p]||p;
const collection=(groups)=>groups.flatMap(g=>g[2]);
const currentItem=(groups,path)=>collection(groups).find(e=>e.path===active(path))||groups[0][2][0];
const link=(e,l,path,extra='')=>'<a class="studio-nav-link '+extra+'" href="'+e.path+'"'+(e.path===active(path)?' aria-current="page"':'')+'>'+studioIcon(e.icon)+'<span>'+esc(tr(l,e.en,e.ar))+'</span></a>';
const sections=(groups,l,path)=>groups.map(([en,ar,entries])=>'<section class="studio-nav-group"><h2>'+esc(tr(l,en,ar))+'</h2>'+entries.map(e=>link(e,l,path)).join('')+'</section>').join('');
const productNav=l=>'<div class="studio-products"><span>'+esc(tr(l,'Harrab ecosystem','منظومة Harrab'))+'</span><div><a href="https://harrab-cloud.space/">Cloud '+studioIcon('arrow')+'</a><a href="https://developers.harrab-cloud.space/">Developers '+studioIcon('arrow')+'</a><a href="/" aria-current="true">Academy '+studioIcon('arrow')+'</a><a href="'+applicationCenterHref(l)+'" referrerpolicy="no-referrer">'+esc(tr(l,'Applications','التطبيقات'))+' '+studioIcon('arrow')+'</a></div></div>';
const brand=(l,isOwner)=>'<a class="studio-brand" href="'+(isOwner?'/admin/product/overview':'/dashboard')+'" aria-label="Harrab Cloud Academy"><img src="/academy-icon.svg" width="36" height="36" alt=""><span><b>Harrab Cloud</b><small>'+esc(tr(l,isOwner?'Academy Admin':'Academy',isOwner?'إدارة الأكاديمية':'Academy'))+'</small></span></a>';
const localeForm=(l,path)=>'<form action="/language" class="studio-language" method="post"><input type="hidden" name="returnTo" value="'+esc(path)+'"><button type="submit" name="lang" value="'+(l==='en'?'ar':'en')+'" aria-label="'+tr(l,'Switch to Arabic','تغيير اللغة إلى الإنجليزية')+'">'+studioIcon('globe')+'<span lang="'+(l==='en'?'ar':'en')+'">'+(l==='en'?'العربية':'EN')+'</span></button></form>';
const shortcuts=(isOwner,l,path)=>{const groups=isOwner?owner:student;const keys=isOwner?['/admin/product/overview','/admin/v2/students','/admin/v2/curriculum','/admin/v2/support']:['/dashboard','/learn','/ide','/profile'];return '<nav class="studio-tabbar" aria-label="'+tr(l,'Workspace shortcuts','اختصارات مساحة العمل')+'">'+keys.map(k=>link(collection(groups).find(e=>e.path===k),l,path)).join('')+'<button type="button" data-studio-open aria-haspopup="dialog" aria-controls="studio-drawer">'+studioIcon('menu')+'<span>'+tr(l,'More','المزيد')+'</span></button></nav>'};
function shellParts(l,path,isOwner,allowOwner,returnPath){
 const groups=isOwner?owner:student,home=currentItem(groups,path),focused=path==='/learn'||path==='/ide';
 const alternate=isOwner?entry('/dashboard','home','Student workspace','مساحة الطالب'):allowOwner?entry('/admin/product/overview','shield','Owner console','لوحة المالك'):null;
 const accountLinks=(alternate?link(alternate,l,path):'')+link(entry('/logout','logout','Sign out','تسجيل الخروج'),l,path);
 const appearance='<div class="studio-appearance"><label>'+tr(l,'Appearance','المظهر')+'<select data-studio-theme aria-label="'+tr(l,'Color theme','مظهر الألوان')+'"><option value="system">'+tr(l,'System','النظام')+'</option><option value="light">'+tr(l,'Light','فاتح')+'</option><option value="dark">'+tr(l,'Dark','داكن')+'</option></select></label></div>';
 const navigation='<nav class="studio-nav" aria-label="'+tr(l,isOwner?'Administration':'Learning workspace',isOwner?'الإدارة':'مساحة التعلم')+'">'+sections(groups,l,path)+'</nav>'+productNav(l)+appearance+'<div class="studio-nav-footer">'+accountLinks+'</div>';
 return {header:'<header class="studio-topbar"><div class="studio-topbar-inner">'+brand(l,isOwner)+'<button type="button" class="studio-collapse studio-icon-button" data-studio-collapse aria-controls="studio-side" aria-label="'+tr(l,'Collapse sidebar','طي القائمة الجانبية')+'" aria-expanded="true">'+studioIcon('menu')+'</button><div class="studio-crumb"><span>'+tr(l,isOwner?'Administration':'Learning workspace',isOwner?'الإدارة':'مساحة التعلم')+'</span><span aria-hidden="true">/</span><strong>'+esc(tr(l,home.en,home.ar))+'</strong></div><div class="studio-top-actions">'+(focused?'<button type="button" class="studio-icon-button studio-workspace-menu" data-studio-open aria-haspopup="dialog" aria-controls="studio-drawer" aria-label="'+tr(l,'Open workspace navigation','فتح قائمة التنقل')+'">'+studioIcon('menu')+'</button>':'')+localeForm(l,returnPath)+'<button type="button" class="studio-icon-button" data-academy-theme-toggle aria-label="'+tr(l,'Toggle color theme','تبديل المظهر')+'" aria-pressed="false">◐</button>'+(isOwner?'':'<a class="studio-icon-button studio-notify" href="/notifications" aria-label="'+tr(l,'Notifications','الإشعارات')+'">'+studioIcon('bell')+'</a>')+'</div></div></header>',
 sidebar:'<aside id="studio-side" class="studio-sidebar">'+navigation+'</aside>',
 drawer:'<dialog id="studio-drawer" class="studio-drawer" aria-labelledby="studio-drawer-title"><div class="studio-drawer-head"><div><small>Harrab Cloud Academy</small><h2 id="studio-drawer-title">'+tr(l,isOwner?'Administration':'Your workspace',isOwner?'الإدارة':'مساحتك')+'</h2></div><button type="button" class="studio-icon-button" data-studio-close aria-label="'+tr(l,'Close navigation','إغلاق القائمة')+'">'+studioIcon('close')+'</button></div>'+navigation+'</dialog>',
 tabs:shortcuts(isOwner,l,path)};
}
export function renderStudioDocument(html,path,{signedIn=false,locale='ar',status=200,ownerAccess=false}={}){
 if(!signedIn||status!==200||typeof html!=='string'||!/^\s*<!doctype html>/i.test(html))return null;
 const returnPath=safeLanguageReturn(String(path));path=String(path).split('?')[0];const isOwner=ownerPaths.has(path);
 if(!studentPaths.has(path)&&!isOwner)return null;
 if(isOwner&&!ownerAccess)return null;
 if(path==='/learn'&&!html.includes('data-lesson-reader'))return null; // original encrypted classic editor is an explicit compatibility mode
 const main=html.match(/<main(?:\s[^>]*)?>([\s\S]*?)<\/main>/i),head=html.match(/<head(?:\s[^>]*)?>([\s\S]*?)<\/head>/i);
 if(!main||!head)return null; // fail to existing presentation, never remove protected content
 const body=main[1],tail=html.slice(main.index+main[0].length);
 // Static legacy Account/Operations templates used a separate title before main.
 const banner=html.match(/<section class="wrap academyBanner">([\s\S]*?)<\/section>\s*<main\b/i);
 const before=banner?'<section class="academyBanner">'+banner[1]+'</section>':'';
 // All existing page-specific scripts are fixed first-party assets. Retain them after main.
 const scripts=[...tail.matchAll(/<script\b[^>]*\bsrc="(\/[a-z0-9-]+\.js)"[^>]*><\/script>/gi)].map(m=>'<script defer src="'+m[1]+'"></script>').join('');
 const header=head[1].replace(/<link\b[^>]*\bhref="\/(?:style|modern|portal|responsive|ecosystem|academy-redesign)\.css"[^>]*>/gi,'').replace(/<script\b[^>]*\bsrc="\/theme\.js"[^>]*><\/script>/gi,'');
 const p=shellParts(locale,path,isOwner,ownerAccess,returnPath);
 return '<!doctype html><html lang="'+locale+'" dir="'+(locale==='en'?'ltr':'rtl')+'" data-hc-academy="true" data-hc-studio="v3" data-studio-role="'+(isOwner?'owner':'student')+'"'+(path==='/learn'?' data-studio-workspace="lesson"':path==='/ide'?' data-studio-workspace="ide"':'')+'><head>'+header+'<link rel="stylesheet" href="/academy-studio.css"><script defer src="/theme.js"></script><script defer src="/academy-studio.js"></script>'+brandMotionHead+'</head><body>'+p.header+'<a class="studio-skip" href="#studio-main">'+tr(locale,'Skip to main content','انتقل إلى المحتوى')+'</a><div class="studio-layout'+(path==='/learn'?' studio-reading':'')+'">'+p.sidebar+'<main id="studio-main" class="studio-main portal" tabindex="-1">'+before+body+'</main></div>'+p.tabs+p.drawer+scripts+'</body></html>';
}
export const studioScript=`(()=>{const dialog=document.getElementById('studio-drawer');if(!dialog)return;let trigger=null;const close=()=>{if(dialog.open)dialog.close()};for(const b of document.querySelectorAll('[data-studio-open]'))b.addEventListener('click',()=>{if(dialog.open)return;trigger=b;dialog.showModal()});dialog.querySelector('[data-studio-close]').addEventListener('click',close);dialog.addEventListener('click',e=>{if(e.target===dialog)close()});dialog.addEventListener('close',()=>{trigger?.focus();trigger=null});dialog.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));const media=matchMedia('(min-width: 1000px)');media.addEventListener('change',e=>{if(e.matches)close()});const toggle=document.querySelector('[data-studio-collapse]');let compact=false;try{compact=localStorage.getItem('academy-rail')==='compact'}catch{}function renderRail(){document.documentElement.dataset.studioRail=compact?'compact':'expanded';toggle?.setAttribute('aria-expanded',String(!compact));toggle?.setAttribute('aria-label',document.documentElement.lang==='en'?(compact?'Expand sidebar':'Collapse sidebar'):(compact?'توسيع القائمة الجانبية':'طي القائمة الجانبية'))}if(toggle){toggle.addEventListener('click',()=>{compact=!compact;try{localStorage.setItem('academy-rail',compact?'compact':'expanded')}catch{}renderRail()});renderRail()}})();`;
export const studioCSS=`
/* Academy Studio system. Self-hosted, versioned, subset WOFF2 fonts. No third-party requests. */
@font-face{font-family:'Academy Inter';src:url('/academy-fonts/v1/inter.woff2') format('woff2');font-style:normal;font-weight:100 900;font-display:swap}
@font-face{font-family:'Academy Plex Arabic';src:url('/academy-fonts/v1/plex-arabic-400.woff2') format('woff2');font-style:normal;font-weight:400 500;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF}
@font-face{font-family:'Academy Plex Arabic';src:url('/academy-fonts/v1/plex-arabic-600.woff2') format('woff2');font-style:normal;font-weight:600;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF}
@font-face{font-family:'Academy Plex Arabic';src:url('/academy-fonts/v1/plex-arabic-700.woff2') format('woff2');font-style:normal;font-weight:700 900;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF}
@font-face{font-family:'Academy JetBrains';src:url('/academy-fonts/v1/jetbrains.woff2') format('woff2');font-style:normal;font-weight:100 800;font-display:swap}
html[lang=ar],html [lang=ar]{font-family:'Academy Plex Arabic','Academy Inter',system-ui,sans-serif}
.studio-main pre,.studio-main code,.studio-main .hc-ide-pane textarea,.studio-main .hc-ide-pane pre{font-family:'Academy JetBrains',ui-monospace,SFMono-Regular,Consolas,monospace;direction:ltr;text-align:left}

:root{
 color-scheme:light;
 --studio-bg:#f8fafc;--studio-surface:#fff;--studio-ink:#0b1120;--studio-muted:#475569;
 --studio-line:#e2e8f0;--studio-blue:#4338ca;--studio-soft:#eef2ff;--studio-navy:#0b1120;
 --studio-sidebar:#fbfcfe;--studio-hover:#f1f5f9;--studio-focus:#4338ca;--studio-radius:12px;
 --hc-bg:var(--studio-bg);--hc-card:var(--studio-surface);--hc-ui-ink:var(--studio-ink);
 --hc-muted:var(--studio-muted);--hc-border:var(--studio-line);--hc-blue-soft:var(--studio-soft);
 --hc-soft:var(--studio-hover);--hc-ui-action:var(--studio-blue);--hc-text:var(--studio-ink);
 --hc-ui-line:var(--studio-line);--hc-ui-panel:var(--studio-hover);
 font-family:'Academy Inter',ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;
 font-size:16px;line-height:1.5;color:var(--studio-ink);background:var(--studio-bg)
}
:root[data-academy-theme=dark]{
 color-scheme:dark;--studio-bg:#0d1725;--studio-surface:#142236;--studio-sidebar:#101e2e;
 --studio-ink:#f0f5fc;--studio-muted:#a9b9cc;--studio-line:#2a3c52;--studio-blue:#a5b4fc;
 --studio-soft:#272b55;--studio-hover:#1a2b40;--studio-focus:#a5b4fc
}
*,*:before,*:after{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;min-width:0;background:var(--studio-bg);color:var(--studio-ink);min-height:100dvh}
a{color:var(--studio-blue);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
button,input,select,textarea{font:inherit;color:inherit}
button,summary,a,input,select,textarea{-webkit-tap-highlight-color:transparent}
button:disabled{opacity:.5;cursor:not-allowed}
button,summary{cursor:pointer}
img,svg{max-width:100%;vertical-align:middle}
h1,h2,h3,h4,p{margin:0}
h1,h2,h3,h4{line-height:1.25;letter-spacing:-.025em}
html[lang=ar] :is(h1,h2,h3,h4){letter-spacing:0}
h1{font-size:clamp(1.6rem,2.5vw,2.2rem);font-weight:740}
h2{font-size:clamp(1.1rem,1.8vw,1.4rem);font-weight:700}
h3{font-size:1rem;font-weight:680}
p,small{color:var(--studio-muted)}
p{overflow-wrap:anywhere}
small{font-size:.8rem}
:focus-visible{outline:3px solid var(--studio-focus)!important;outline-offset:3px}
.studio-skip{position:fixed;z-index:99;inset:8px auto auto 8px;background:var(--studio-surface);padding:.8rem;transform:translateY(-160%)}
.studio-skip:focus{transform:none}
.studio-topbar{position:sticky;top:0;z-index:20;background:var(--studio-surface);border-bottom:1px solid var(--studio-line)}
.studio-topbar-inner{max-width:1920px;margin:auto;display:flex;align-items:center;min-height:64px;gap:1.25rem;padding:0 1.3rem}
.studio-brand{display:flex;align-items:center;gap:.65rem;width:242px;min-width:0;flex:none;color:var(--studio-ink);text-decoration:none!important}
.studio-brand img{width:36px;height:36px;border-radius:10px;flex:none}
.studio-brand span{min-width:0;display:grid;line-height:1.15;gap:.15rem}
.studio-brand b{font-size:.94rem;font-weight:750;white-space:nowrap}
.studio-brand small{font-size:.73rem;font-weight:650;color:var(--studio-muted)}
.studio-crumb{flex:1;min-width:0;display:flex;align-items:center;gap:.6rem;overflow:hidden;font-size:.8rem;white-space:nowrap}
.studio-crumb span{color:var(--studio-muted)}.studio-crumb strong{overflow:hidden;text-overflow:ellipsis;color:var(--studio-ink)}
.studio-top-actions{display:flex;align-items:center;gap:.4rem;margin-inline-start:auto;flex:none}
.studio-icon-button,.studio-language button{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-height:42px;min-width:42px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--studio-ink);text-decoration:none!important;font-size:.8rem;font-weight:660;padding:.4rem .6rem}
.studio-icon-button:hover,.studio-language button:hover{background:var(--studio-hover)}
.studio-language{margin:0;padding:0}
.studio-layout{max-width:1920px;margin:auto;display:grid;grid-template-columns:256px minmax(0,1fr);min-height:calc(100dvh - 64px)}
.studio-sidebar{position:sticky;top:64px;align-self:start;max-height:calc(100dvh - 64px);overflow:auto;scrollbar-width:thin;background:var(--studio-sidebar);border-inline-end:1px solid var(--studio-line);padding:1.05rem .7rem 1.4rem}
.studio-nav{display:grid;gap:1.05rem}
.studio-nav-group{display:grid;gap:.16rem}
.studio-nav-group h2{font-size:.71rem;font-weight:740;text-transform:uppercase;letter-spacing:.055em;color:var(--studio-muted);padding:.25rem .65rem .35rem}
html[lang=ar] .studio-nav-group h2{text-transform:none;letter-spacing:0}
.studio-nav-link{display:flex;align-items:center;gap:.7rem;color:var(--studio-muted);min-height:42px;padding:.55rem .65rem;border-radius:8px;line-height:1.25;font-size:.86rem;font-weight:560;text-decoration:none!important}
.studio-nav-link svg{width:19px;height:19px;flex:none}
.studio-nav-link:hover{background:var(--studio-hover);color:var(--studio-ink)}
.studio-nav-link[aria-current=page]{background:var(--studio-soft);color:var(--studio-blue);font-weight:720;box-shadow:inset 3px 0 var(--studio-blue)}
html[dir=rtl] .studio-nav-link[aria-current=page]{box-shadow:inset -3px 0 var(--studio-blue)}
.studio-products{display:grid;gap:.35rem;padding:1rem .65rem .75rem;border-top:1px solid var(--studio-line);margin-top:1rem}
.studio-products>span{font-size:.73rem;color:var(--studio-muted);font-weight:650}
.studio-products>div{display:grid;gap:.2rem}
.studio-products a{display:flex;align-items:center;justify-content:space-between;padding:.4rem .5rem;color:var(--studio-muted);font-size:.82rem;border-radius:7px;min-height:38px}
.studio-products a svg{width:14px;height:14px}
.studio-products a[aria-current=true]{color:var(--studio-blue);background:var(--studio-soft);font-weight:700}
.studio-nav-footer{border-top:1px solid var(--studio-line);padding-top:.4rem}
.studio-main{min-width:0;width:100%;max-width:1430px;margin-inline:auto;padding:clamp(1.25rem,3vw,2.25rem);display:grid;align-content:start;gap:1.25rem}
.studio-main>header,.studio-main>section,.studio-main>article,.studio-main>form{min-width:0}
.studio-main>section:not(.academyBanner),.studio-main>form,.studio-main>.grid{background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:var(--studio-radius);padding:1.15rem}
.studio-main .academyBanner{padding:0 0 1rem;border-bottom:1px solid var(--studio-line);display:grid;gap:.45rem;background:transparent;color:var(--studio-ink);min-width:0}
.studio-main .academyBanner .tag,.hc-academy-eyebrow,.hc-learn-eyebrow{font-size:.72rem;letter-spacing:.055em;font-weight:750;text-transform:uppercase;color:var(--studio-muted)}
html[lang=ar] .studio-main .academyBanner .tag{letter-spacing:0;text-transform:none}
.studio-main .academyBanner .btn{justify-self:start}
.studio-main h2{margin:0 0 .6rem}
.studio-main h3{margin:.2rem 0 .45rem}
.studio-main p{margin:.35rem 0}
.studio-main section{min-width:0}
.studio-main .grid{display:grid;gap:.85rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,222px),1fr));align-items:start}
.studio-main article,.studio-main fieldset,.studio-main details:not(.studio-drawer){min-width:0;background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:10px;padding:1rem;overflow-wrap:anywhere}
.studio-main fieldset{margin:.65rem 0}
.studio-main legend{font-weight:700;font-size:.9rem;padding:0 .35rem}
.studio-main details>summary{font-weight:680;min-height:44px;display:flex;gap:.6rem;align-items:center;list-style:none;cursor:pointer}
.studio-main details>summary::-webkit-details-marker{display:none}
.studio-main details>summary::after{content:'+';margin-inline-start:auto;color:var(--studio-muted)}
.studio-main details[open]>summary::after{content:'−'}
.studio-main details[open]>summary{margin-bottom:.65rem}
.studio-main .tag,.hc-hero-pill,.studio-badge{display:inline-flex;align-items:center;gap:.3rem;align-self:start;justify-self:start;font-size:.75rem;font-weight:670;color:var(--studio-blue);background:var(--studio-soft);padding:.25rem .55rem;border-radius:5px;line-height:1.35;max-width:100%}
.studio-main .btn,.studio-main .hc-learn-btn,.studio-main button[type=submit]{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:44px;border:1px solid var(--studio-line);border-radius:8px;font-size:.86rem;font-weight:650;padding:.55rem .85rem;background:var(--studio-surface);color:var(--studio-ink);line-height:1.25;text-decoration:none!important;white-space:normal;max-width:100%;cursor:pointer}
.studio-main .btn.primary,.studio-main .hc-learn-btn.primary,.studio-main button[type=submit].primary{background:#4338ca;border-color:#4338ca;color:#fff}
.studio-main :is(.btn,.hc-learn-btn):hover{background:var(--studio-hover)}
.studio-main :is(.btn,.hc-learn-btn).primary:hover{background:#3730a3;color:#fff}
.studio-main label{display:grid;gap:.35rem;color:var(--studio-ink);font-size:.83rem;font-weight:620;margin:.45rem 0}
.studio-main label:has(input[type=radio]),.studio-main label:has(input[type=checkbox]){display:flex;align-items:center;gap:.45rem}
.studio-main :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea){width:100%;min-width:0;min-height:44px;font-size:1rem;border:1px solid var(--studio-line);border-radius:8px;background:var(--studio-surface);padding:.55rem .65rem}
.studio-main textarea{resize:vertical}
.studio-main form{min-width:0}
.studio-main table{border-collapse:collapse;width:100%;font-size:.83rem;text-align:start;display:block;overflow-x:auto}
.studio-main :is(th,td){padding:.75rem;text-align:start;border-bottom:1px solid var(--studio-line);vertical-align:top}
.studio-main th{font-size:.75rem;background:var(--studio-hover);color:var(--studio-muted);font-weight:700}
.studio-main code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}
.studio-main pre{border-radius:8px;background:#0d2034;color:#e6f1ff;padding:1rem;overflow:auto;max-width:100%;font: .88rem/1.65 ui-monospace,SFMono-Regular,Consolas,monospace;text-align:left;direction:ltr}
.studio-main progress{width:100%;height:8px;appearance:none;-webkit-appearance:none;border:0;border-radius:999px;background:var(--studio-line);overflow:hidden;accent-color:#147ebc}.studio-main progress::-webkit-progress-bar{background:var(--studio-line);border-radius:999px}.studio-main progress::-webkit-progress-value{background:#6366f1;border-radius:999px}.studio-main progress::-moz-progress-bar{background:#6366f1;border-radius:999px}
.studio-main [role=alert]{border-inline-start:3px solid #c45a20;background:var(--studio-hover);padding:.65rem}
.studio-main [role=status]:empty{display:none}
.studio-tabbar,.studio-drawer{display:none}
.studio-drawer[open]{display:block}
.studio-drawer{color:var(--studio-ink);background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:18px;padding:1rem;max-height:min(80dvh,700px);width:min(440px,calc(100% - 1.25rem));overflow:auto;overscroll-behavior:contain}
.studio-drawer::backdrop{background:#071a3180;backdrop-filter:blur(2px)}
.studio-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:1rem;border-bottom:1px solid var(--studio-line);padding:.25rem .3rem .85rem;margin-bottom:.85rem}
.studio-drawer-head h2{font-size:1.25rem}.studio-drawer-head small{font-size:.72rem}
.studio-drawer .studio-nav{gap:.85rem}
.studio-drawer .studio-nav-link{min-height:44px}
.studio-main .hc-learning{gap:1rem}
.studio-main .hc-learn-hero{border:0;border-radius:12px;background:var(--studio-surface);color:var(--studio-ink);border:1px solid var(--studio-line);padding:1.25rem;align-items:start}
.studio-main .hc-learn-hero h1{font-size:clamp(1.6rem,2.6vw,2.2rem);color:var(--studio-ink)!important}
.studio-main .hc-learn-hero p{color:var(--studio-muted)!important}
.studio-main .hc-learn-hero-stat{background:var(--studio-hover);border:none;border-radius:9px;color:var(--studio-ink);padding:1rem}
.studio-main .hc-learn-hero-stat strong{font-size:2rem;line-height:1.1}
.studio-main .hc-learn-panel{border:1px solid var(--studio-line);border-radius:12px;background:var(--studio-surface);padding:1.15rem}
.studio-main .hc-learn-tool{min-height:68px;padding:.8rem;border-radius:8px;background:var(--studio-hover);text-decoration:none}
.studio-main .hc-learn-tool strong{font-size:.92rem}
.studio-main .hc-dashboard-heading,.studio-main .hc-owner-heading,.studio-main .hc-ide-heading,.studio-main .hc-notification-heading{display:flex;align-items:end;justify-content:space-between;gap:.75rem;flex-wrap:wrap;padding:0 0 .4rem;border:0;background:transparent;color:var(--studio-ink);position:static}
.studio-main .hc-dashboard-heading h1,.studio-main .hc-owner-heading h1{font-size:clamp(1.65rem,2.8vw,2.2rem)}
.studio-main .hc-dashboard-continue{border-radius:12px;padding:1.2rem;background:linear-gradient(120deg,#0c2947,#084c79);color:#f5faff}
.studio-main .hc-dashboard-continue :is(h2,h3,p,strong){color:#f5faff}
.studio-main .hc-dashboard-continue h3{font-size:1.5rem;margin:.3rem 0}
.studio-main .hc-dashboard-continue .hc-learn-btn.primary{background:#fff;color:#075a98;border-color:#fff}
.studio-main .hc-dashboard-continue .hc-learn-btn:not(.primary){background:#ffffff12;color:#fff;border-color:#ffffff50}
.studio-main .hc-dashboard-continue .hc-hero-pill{background:#ffffff17;color:#e3f5ff}.studio-main .hc-dashboard-continue progress::-webkit-progress-bar{background:#ffffff44}.studio-main .hc-dashboard-continue progress::-webkit-progress-value{background:#70defe}
.studio-main .hc-dashboard-time{padding:1rem;border-radius:12px}
.studio-main .hc-dashboard-metrics article{border-radius:10px;padding:.85rem!important}
.studio-main .hc-dashboard-metric-icon,.studio-main .hc-dashboard-tool-icon{border-radius:8px;width:33px;height:33px}
.studio-main .hc-owner-console{display:grid;gap:1.1rem}
.studio-main .hc-owner-priority{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:1rem}
.studio-main .hc-owner-primary,.studio-main .hc-owner-rollout{min-width:0;border:1px solid var(--studio-line);border-radius:12px;padding:1.2rem;display:grid;gap:.55rem;align-content:start;background:var(--studio-surface)}
.studio-main .hc-owner-primary{border-inline-start:4px solid #147ebc}
.studio-main .hc-owner-primary-value{display:flex;align-items:baseline;gap:.6rem}
.studio-main .hc-owner-primary-value strong{font-size:2.7rem;line-height:1.1}
.studio-main .hc-owner-primary .btn,.studio-main .hc-owner-rollout .btn{justify-self:start}
.studio-main .hc-owner-draft-counts,.studio-main .hc-owner-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.65rem}
.studio-main .hc-owner-metrics{grid-template-columns:repeat(4,minmax(0,1fr))}
.studio-main .hc-owner-draft-counts>div,.studio-main .hc-owner-metrics article{display:grid;gap:.3rem;border-radius:9px;padding:.85rem;background:var(--studio-hover)}
.studio-main .hc-owner-draft-counts strong,.studio-main .hc-owner-metrics strong{font-size:1.5rem;line-height:1.1}
.studio-main .hc-owner-draft-counts span,.studio-main .hc-owner-metrics span{font-size:.8rem;color:var(--studio-muted)}
.studio-main .hc-owner-modules{display:grid;gap:.8rem}
.studio-main .hc-owner-group{border:1px solid var(--studio-line);border-radius:12px;background:var(--studio-surface);padding:1rem}
.studio-main .hc-owner-module-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--studio-line);border:1px solid var(--studio-line);border-radius:8px;overflow:hidden}
.studio-main .hc-owner-module{display:grid;grid-template-columns:38px minmax(0,1fr) auto;align-items:center;gap:.65rem;min-width:0;background:var(--studio-surface);padding:.85rem;color:var(--studio-ink);text-decoration:none!important}
.studio-main .hc-owner-module:hover{background:var(--studio-hover)}
.studio-main .hc-owner-module>span:nth-child(2){display:grid;gap:.2rem}
.studio-main .hc-owner-module-icon{display:grid;place-items:center;min-width:35px;height:35px;background:var(--studio-soft);color:var(--studio-blue);border-radius:8px;font-size:1.1rem}
.studio-main .hc-owner-module strong{font-size:.92rem}
.studio-main .hc-owner-module small{line-height:1.35}
.studio-main .hc-owner-student-list{display:grid;gap:1px;background:var(--studio-line);border:1px solid var(--studio-line);border-radius:9px;overflow:hidden}
.studio-main .hc-owner-student-row{display:grid;grid-template-columns:42px minmax(0,1fr) minmax(0,1fr) auto;gap:.85rem;align-items:center;border:0;border-radius:0}
.studio-main .hc-owner-avatar,.studio-main .hc-notification-icon{display:grid;place-items:center;width:36px;height:36px;background:var(--studio-soft);color:var(--studio-blue);border-radius:8px;font-weight:700}
.studio-main .hc-owner-student-meta p{margin:.2rem 0;font-size:.83rem}
.studio-main .hc-owner-student-actions{display:grid;gap:.4rem;justify-items:start}
.studio-main .hc-owner-directory-search form{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:.6rem;align-items:end}
.studio-main .hc-owner-directory-search label{margin:0}
.studio-main .hc-support-grid{display:grid;grid-template-columns:minmax(200px,.7fr) minmax(0,1.5fr);gap:.8rem}
.studio-main [data-support-list]{display:grid;gap:.35rem}
.studio-main [data-support-list] button{justify-content:flex-start;text-align:start;white-space:normal}
.studio-main [data-support-messages]{display:grid;gap:.55rem;min-height:120px;max-height:440px;overflow:auto}
.studio-main .hc-support-message{padding:.75rem;border-radius:9px;background:var(--studio-hover);max-width:90%;justify-self:start;white-space:pre-wrap}
.studio-main .hc-support-staff{background:var(--studio-soft);justify-self:end}
.studio-main .hc-notifications{display:grid;gap:1rem}
.studio-main .hc-notifications>section{border:1px solid var(--studio-line);background:var(--studio-surface);border-radius:12px;padding:1rem}
.studio-main .hc-notification-item{display:flex;gap:.65rem;align-items:start;border:0;border-top:1px solid var(--studio-line);border-radius:0}
.studio-main .hc-notification-item>div{min-width:0}.studio-main .hc-notification-item p{white-space:pre-wrap}
.studio-main .hc-notification-announcement{border-inline-start:3px solid #147ebc!important}
.studio-main .hc-notification-empty{text-align:center;padding:1.2rem}
.studio-reading .studio-main{max-width:1500px;padding:1.25rem}
.studio-main .hc-reader{margin:0;gap:.85rem}
.studio-main .hc-reader-top{display:flex;align-items:start;gap:.5rem;border:none;background:transparent;padding:.2rem 0}
.studio-main .hc-reader-top h1{font-size:clamp(1.3rem,2.4vw,1.85rem);margin:.2rem 0}
.studio-main .hc-reader-top .hc-learn-actions{margin:0}
.studio-main .hc-reader-session{grid-template-columns:minmax(0,1fr) auto;gap:.35rem;background:var(--studio-surface);padding:.85rem 1rem;border-radius:10px}
.studio-main .hc-reader-session h2{font-size:.98rem;margin:0}
.studio-main .hc-reader-session p{font-size:.82rem;margin:.15rem 0}
.studio-main .hc-reader-session strong{font-size:1.1rem}
.studio-main .hc-reader-session [data-reader-status]:empty{display:none}
.studio-main .hc-reader-grid{grid-template-columns:minmax(210px,255px) minmax(0,1fr);gap:.85rem}
.studio-main .hc-reader-nav{padding:.7rem;max-height:calc(100dvh - 90px);top:80px;border-radius:10px}
.studio-main .hc-reader-nav details{border:0;border-radius:0;border-bottom:1px solid var(--studio-line);padding:.25rem}
.studio-main .hc-reader-nav summary{margin:0!important;font-size:.83rem;line-height:1.35}
.studio-main .hc-reader-lesson{font-size:.85rem;padding:.5rem;min-height:44px}
.studio-main .hc-reader-body{border-radius:12px;padding:clamp(1.1rem,3vw,2.2rem);background:var(--studio-surface)}
.studio-main .hc-reader-body h2{font-size:clamp(1.55rem,3vw,2.15rem);margin:.5rem 0 1.2rem}
.studio-main .hc-reader-section{line-height:1.8;max-width:76ch;margin:1.15rem 0}
.studio-main .hc-reader-section h3{font-size:1rem;margin-bottom:.65rem}
.studio-main .hc-reader-footer{position:static!important;background:transparent;border-top:1px solid var(--studio-line);padding-top:.8rem}
.studio-main .hc-ide-frame{border-radius:10px;border-color:#30475f}
.studio-main .hc-ide-pane label,.studio-main .hc-ide-pane h3{padding:.65rem .8rem;margin:0;background:#112941;color:#d0e7ff}
.studio-main .hc-ide-frame :is(textarea,pre){background:#0b1c30;color:#d4e6fa;border:0;border-radius:0;font-family:ui-monospace,monospace}
.studio-main .hc-ide-status p{color:#c1d8ef}
@media(max-width:1190px){
 .studio-layout{grid-template-columns:222px minmax(0,1fr)}.studio-brand{width:207px}
 .studio-main .hc-owner-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
 .studio-main .hc-owner-module-grid{grid-template-columns:1fr}
 .studio-main .hc-reader-grid{grid-template-columns:minmax(185px,210px) minmax(0,1fr)}
}
@media(max-width:999px){
 body{padding-bottom:calc(62px + env(safe-area-inset-bottom,0px))}
 .studio-topbar-inner{padding:0 .85rem;min-height:58px;gap:.5rem}
 .studio-topbar .studio-brand{width:auto;flex:1;gap:.45rem}
 .studio-brand b{font-size:.83rem}.studio-brand small{font-size:.7rem}
 .studio-brand img{width:32px;height:32px;border-radius:8px}
 .studio-crumb{display:none}.studio-top-actions{gap:.15rem}
 .studio-icon-button,.studio-language button{min-width:40px;min-height:42px;padding:.35rem}
 .studio-language button svg{width:17px;height:17px}.studio-notify{display:none}
 .studio-layout{display:block;min-height:0}.studio-sidebar{display:none}
 .studio-main,.studio-reading .studio-main{padding:.95rem;gap:1rem;max-width:850px}
 .studio-tabbar{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;gap:1px;position:fixed;inset:auto 0 0;z-index:30;min-height:60px;padding:.3rem .45rem calc(.3rem + env(safe-area-inset-bottom,0px));background:var(--studio-surface);border-block-start:1px solid var(--studio-line);box-shadow:0 -4px 16px #00000008}
 .studio-tabbar :is(a,button){display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.23rem;min-width:0;min-height:48px;padding:.3rem .12rem;border:0;border-radius:8px;color:var(--studio-muted);font-size:.69rem;line-height:1.15;font-weight:650;text-align:center;background:transparent;box-shadow:none}
 .studio-tabbar svg{width:21px;height:21px}
 .studio-tabbar a[aria-current=page]{color:var(--studio-blue);background:var(--studio-soft);box-shadow:none}
 .studio-drawer{margin:auto auto 0;max-height:76dvh;width:100%;border-radius:18px 18px 0 0;border-block-end:0;padding-bottom:calc(1rem + env(safe-area-inset-bottom,0px))}
 .studio-main .hc-reader-nav{top:68px}
}
@media(max-width:700px){
 .studio-main,.studio-reading .studio-main{padding:.85rem;gap:.85rem}
 .studio-main>section:not(.academyBanner),.studio-main>form{padding:.9rem}
 .studio-main h1{font-size:1.65rem}.studio-main h2{font-size:1.12rem}
 .studio-main .hc-owner-priority,.studio-main .hc-support-grid{grid-template-columns:1fr;gap:.7rem}
 .studio-main .hc-owner-module-grid{grid-template-columns:1fr}
 .studio-main .hc-owner-draft-counts>div{padding:.55rem}
 .studio-main .hc-owner-student-row{grid-template-columns:36px minmax(0,1fr);gap:.6rem;padding:.8rem}
 .studio-main .hc-owner-student-meta,.studio-main .hc-owner-student-actions{grid-column:2}
 .studio-main .hc-owner-student-actions{display:flex;flex-wrap:wrap}
 .studio-main .hc-owner-directory-search form{grid-template-columns:1fr 1fr}.studio-main .hc-owner-directory-search label{grid-column:1/-1}
 .studio-main .hc-learn-panel,.studio-main .hc-dashboard-time{padding:.9rem}
 .studio-main .hc-reader-grid{grid-template-columns:minmax(0,1fr)}
 .studio-main .hc-reader-nav{position:static;max-height:none}
 .studio-main .hc-reader-body{padding:1.1rem}
 .studio-main .hc-reader-top{align-items:center;gap:.35rem}
 .studio-main .hc-reader-top .hc-learn-actions .hc-learn-btn:first-child{display:none}
 .studio-main .hc-reader-top h1{font-size:1.28rem}
 .studio-main .hc-reader-session{padding:.75rem;grid-template-columns:1fr}
 .studio-main .hc-reader-session strong{display:inline-block;margin-inline-end:.35rem}
 .studio-main .hc-reader-footer button{flex:1 1 auto}
 .studio-main .hc-reader-section{margin:1rem 0}
 .studio-main .hc-reader-outline-toggle{width:100%;min-height:44px}
}
@media(max-width:360px){.studio-brand b{font-size:.74rem}.studio-brand img{width:29px;height:29px}.studio-main{padding:.65rem}.studio-tabbar :is(a,button){font-size:.64rem}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}

.studio-language-notice{border-inline-start:3px solid #d99a38;background:var(--studio-hover);border-radius:7px;padding:.7rem;font-size:.84rem;color:var(--studio-muted);margin-block:.5rem}.studio-main [lang=ar][dir=rtl]{text-align:start}.studio-main [lang=en][dir=ltr]{text-align:start}
/* Operations routes are now real structured views, not the encrypted old portal. */
.studio-page-heading{display:flex;align-items:end;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding:0 0 .6rem}
.studio-kicker{font-size:.71rem;letter-spacing:.055em;color:var(--studio-muted);font-weight:750}
.studio-page-heading h1{margin:.25rem 0}
.studio-operations,.studio-op-stack,.studio-operation-content{display:grid;gap:1rem;min-width:0}
.studio-main .studio-operation-tabs{display:flex;flex-wrap:wrap;gap:.3rem;padding:.35rem;background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:10px}
.studio-main .studio-operation-tabs .btn{border:0;background:transparent;color:var(--studio-muted);min-height:42px;font-size:.82rem}
.studio-main .studio-operation-tabs .btn[aria-pressed=true]{background:var(--studio-soft);color:var(--studio-blue);font-weight:750}
.studio-operation-status{font-size:.84rem;border-inline-start:3px solid #1481ad;padding:.6rem .8rem;background:var(--studio-soft);border-radius:5px}
.studio-operation-status[data-error=true]{border-color:#c45b2a}
.studio-op-panel{display:grid;gap:.85rem;padding:1.1rem;background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:12px;min-width:0}
.studio-op-panel>h2{margin:0}
.studio-op-panel>p{margin:0}
.studio-form-grid,.studio-plan-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:.8rem;min-width:0}
.studio-operation-form{display:grid;gap:.65rem;align-items:start}
.studio-operation-form>button{justify-self:start}
.studio-main .studio-record-details{padding:.75rem .9rem;margin:0;background:var(--studio-surface);border:1px solid var(--studio-line)}
.studio-main .studio-record-details[open]{background:var(--studio-hover)}
.studio-main .studio-person-row{display:grid;gap:.55rem;padding:.75rem 1rem;border:0;border-bottom:1px solid var(--studio-line);border-radius:0}
.studio-people-list{border:1px solid var(--studio-line);border-radius:10px;overflow:hidden}
.studio-person-header{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:.7rem;align-items:center}
.studio-person-meta{display:grid;gap:.18rem;min-width:0}.studio-person-meta strong{font-size:.9rem;overflow-wrap:anywhere}
.studio-avatar{width:36px;height:36px;display:grid;place-items:center;background:var(--studio-soft);color:var(--studio-blue);border-radius:8px;font-weight:750}
.studio-person-expiry{font-size:.78rem;color:var(--studio-muted)}
.studio-person-controls{display:grid;gap:.75rem}
.studio-pending{display:grid;gap:.55rem;border-inline-start:3px solid #1383be;border-radius:6px;padding:.7rem;background:var(--studio-surface)}
.studio-op-pager{display:flex;align-items:center;justify-content:center;gap:.6rem;color:var(--studio-muted);font-size:.85rem}
.studio-warning{padding:.65rem;border-inline-start:3px solid #bc6424;background:var(--studio-hover)}
.studio-op-stat,.studio-plan{display:grid;align-content:start;gap:.55rem}
.studio-week-row{display:grid;grid-template-columns:100px minmax(0,1fr) 65px;align-items:center;gap:.55rem;font-size:.8rem}.studio-op-stat span{font-size:.8rem;color:var(--studio-muted)}
.studio-op-stat strong,.studio-plan strong{font-size:1.55rem;line-height:1.25}
.studio-plan .btn{justify-self:start;margin-top:.4rem}
@media(max-width:700px){.studio-op-panel{padding:.85rem}.studio-main .studio-operation-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.25rem}.studio-main .studio-operation-tabs .btn{min-width:0;min-height:44px;padding:.35rem;font-size:.75rem}.studio-person-header{grid-template-columns:32px minmax(0,1fr)}.studio-person-expiry{grid-column:2}.studio-main .studio-person-row{padding:.7rem}.studio-form-grid,.studio-plan-grid{grid-template-columns:1fr}}

.studio-appearance{padding:.7rem .65rem;border-top:1px solid var(--studio-line);margin-top:.5rem}
.studio-appearance label{display:grid;gap:.3rem;color:var(--studio-muted);font-size:.76rem;font-weight:650}
.studio-appearance select{max-width:100%;min-height:40px;padding:.35rem .5rem;background:var(--studio-surface);border:1px solid var(--studio-line);border-radius:8px;color:var(--studio-ink)}
.studio-collapse{display:flex;flex:none}
@media(min-width:1000px){
 html[data-studio-rail=compact] .studio-layout{grid-template-columns:74px minmax(0,1fr)}
 html[data-studio-rail=compact] .studio-topbar .studio-brand{width:auto;max-width:242px}
 html[data-studio-rail=compact] .studio-sidebar{padding:.65rem .45rem;overflow-x:hidden}
 html[data-studio-rail=compact] .studio-sidebar .studio-nav-group h2,html[data-studio-rail=compact] .studio-sidebar .studio-nav-link span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 html[data-studio-rail=compact] .studio-sidebar .studio-nav-link{justify-content:center;padding:.55rem;gap:0}
 html[data-studio-rail=compact] .studio-sidebar .studio-nav-group{padding-block-end:.5rem;border-bottom:1px solid var(--studio-line)}
 html[data-studio-rail=compact] .studio-sidebar .studio-products,html[data-studio-rail=compact] .studio-sidebar .studio-appearance{display:none}
}
@media(max-width:999px){.studio-collapse{display:none}}
@media(prefers-reduced-motion:no-preference){.studio-nav-link,.studio-icon-button,.product-btn{transition:background-color 160ms ease,color 160ms ease,border-color 160ms ease}}

/* Compact density: responsive sizing, never CSS zoom/transform.
 * Navigation retains touch targets; credential/text inputs retain 16px on phones. */
:root{font-size:14px;line-height:1.48;--studio-radius:9px;--studio-action:#394b93;--studio-action-hover:#2e3e7d;--studio-control:36px;--studio-panel-space:.8rem;--studio-gap:.65rem}
:root:not([data-academy-theme=dark]){--studio-bg:#f5f7fa;--studio-surface:#fff;--studio-sidebar:#f9fafc;--studio-ink:#182237;--studio-muted:#526176;--studio-line:#dbe2eb;--studio-blue:#394b93;--studio-soft:#eaf0fa;--studio-hover:#f0f3f7;--studio-focus:#394b93;--studio-control-line:#7f8c9f}
:root[data-academy-theme=dark]{--studio-action:#4338ca;--studio-action-hover:#3730a3}
.studio-topbar-inner{min-height:54px;gap:.8rem;padding-inline:1rem}
.studio-brand{width:212px;gap:.5rem}.studio-brand img{width:31px;height:31px;border-radius:8px}
.studio-layout{grid-template-columns:228px minmax(0,1fr);min-height:calc(100dvh - 54px)}
.studio-sidebar{top:54px;max-height:calc(100dvh - 54px);padding:.7rem .55rem 1rem}
.studio-nav{gap:.75rem}.studio-nav-group{gap:.08rem}
.studio-nav-link{min-height:36px;padding:.38rem .55rem;gap:.5rem;border-radius:6px}
.studio-nav-link svg{width:17px;height:17px}
.studio-products{margin-top:.65rem;padding:.65rem .5rem}.studio-products a{min-height:32px}
.studio-main,.studio-reading .studio-main{padding:clamp(.8rem,2vw,1.5rem);gap:var(--studio-gap)}
.studio-main>section:not(.academyBanner),.studio-main>form,.studio-main>.grid{padding:var(--studio-panel-space)}
.studio-main :is(article,fieldset,details:not(.studio-drawer)){padding:.7rem;border-radius:8px}
.studio-main fieldset{margin:.45rem 0}
.studio-main details>summary{min-height:var(--studio-control);gap:.4rem}
.studio-main details[open]>summary{margin-bottom:.4rem}
.studio-main .grid{gap:.55rem}
.studio-main h1,.studio-main .product-page-heading h1,.studio-main .hc-dashboard-heading h1,.studio-main .hc-owner-heading h1{font-size:clamp(1.45rem,2vw,1.9rem)}
.studio-main h2{margin:0 0 .4rem}.studio-main h3{margin:.15rem 0 .3rem}
.studio-main p{margin:.2rem 0}
.studio-main :is(.btn,.product-btn,.hc-learn-btn,button[type=submit]){min-height:var(--studio-control);padding:.35rem .65rem;border-radius:7px;font-size:.9rem;line-height:1.25}
.studio-main :is(.btn,.product-btn,.hc-learn-btn,button[type=submit]).primary{background:var(--studio-action);border-color:var(--studio-action);color:#fff}
.studio-main :is(.btn,.product-btn,.hc-learn-btn).primary:hover{background:var(--studio-action-hover)}
:root:not([data-academy-theme=dark]) .studio-main :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea):not(.cloud-ide *):not(.hc-ide-frame *){border-color:var(--studio-control-line)}
:root:not([data-academy-theme=dark]) .studio-main :is(.btn,.product-btn,.hc-learn-btn):not(.primary):not(.cloud-ide *):not(.studio-operation-tabs *){border-color:var(--studio-control-line)}
.studio-main label{gap:.25rem;margin:.3rem 0;font-size:.9rem}
.studio-main :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea){min-height:var(--studio-control);padding:.35rem .55rem;border-radius:7px;font-size:14px}
.studio-main :is(th,td),.studio-main .owner-table :is(th,td){padding:.45rem .55rem}
.studio-main pre{padding:.65rem;font-size:13px;line-height:1.55}
.studio-main :is(.product-dashboard,.product-main-grid,.hc-owner-console,.hc-owner-priority,.studio-operations,.studio-op-stack,.studio-operation-content,.career-profile,.career-profile form,.challenge-page,.hc-notifications){gap:.65rem}
.studio-main :is(.product-panel,.product-resume,.career-panel,.studio-op-panel,.hc-owner-group,.hc-owner-primary,.hc-owner-rollout,.hc-learn-panel,.hc-dashboard-time,.hc-notifications>section,.challenge-page>section){padding:var(--studio-panel-space);gap:.55rem;border-radius:9px}
.studio-main :is(.product-panel,.product-resume,.studio-op-panel)>:is(.product-btn,.btn,.hc-learn-btn){justify-self:start;max-width:100%}
.studio-main :is(.product-page-heading,.product-section-head,.studio-page-heading,.career-head,.career-section-head){gap:.45rem}
.studio-main .product-resume{border-inline-start-width:3px}
.studio-main .product-resume h2{font-size:clamp(1.25rem,2.3vw,1.65rem)}
.studio-main .product-stats{gap:.5rem}
.studio-main .product-stat{padding:.6rem!important;gap:.45rem;border-radius:8px}
.studio-main .product-stat-icon{width:26px;height:26px;border-radius:6px}
.studio-main .product-stat-icon svg{width:16px;height:16px}
.studio-main .product-stat strong{font-size:clamp(1.25rem,2vw,1.6rem)}
.studio-main .product-stat>div{gap:.18rem}.studio-main .product-stat-label{font-size:.84rem}
.studio-main .product-stat small{font-size:.75rem;line-height:1.3}
.studio-main .product-big-number{font-size:1.55rem}
.studio-main .product-actions{gap:.35rem}
.studio-main .product-heatmap{max-width:260px;gap:3px}.studio-main .product-heat-cell{border-radius:3px}
.studio-main .product-recommendation{min-height:42px;padding:.45rem;gap:.45rem;grid-template-columns:25px minmax(0,1fr) 17px}
.studio-main .product-index{width:25px;height:25px;border-radius:5px}
.studio-main .product-toolkit{gap:.35rem}
.studio-main .product-toolkit a{min-height:40px;padding:.45rem;gap:.35rem}
.studio-main .hc-dashboard-continue{background:var(--studio-surface);color:var(--studio-ink);border:1px solid var(--studio-line);border-inline-start:3px solid var(--studio-blue);border-radius:9px;padding:.8rem}
.studio-main .hc-dashboard-continue :is(h2,h3,strong){color:var(--studio-ink)}
.studio-main .hc-dashboard-continue p{color:var(--studio-muted)}
.studio-main .hc-dashboard-continue .hc-learn-btn.primary{background:var(--studio-action);color:#fff;border-color:var(--studio-action)}
.studio-main .hc-dashboard-continue .hc-learn-btn:not(.primary){background:var(--studio-surface);color:var(--studio-ink);border-color:var(--studio-line)}
.studio-main .hc-dashboard-continue .hc-hero-pill{background:var(--studio-soft);color:var(--studio-blue)}
.studio-main .hc-dashboard-continue progress::-webkit-progress-bar{background:var(--studio-line)}
.studio-main .hc-dashboard-continue progress::-webkit-progress-value{background:var(--studio-blue)}
.studio-main .hc-owner-metrics article,.studio-main .hc-owner-draft-counts>div,.studio-main .hc-dashboard-metrics article{padding:.55rem!important;gap:.2rem}
.studio-main .hc-owner-module{padding:.5rem;gap:.45rem;grid-template-columns:28px minmax(0,1fr) auto}
.studio-main .hc-owner-module-icon{height:27px;min-width:27px;border-radius:6px;font-size:.9rem}
.studio-main .hc-owner-primary-value strong{font-size:2rem}
.studio-main .hc-owner-student-row,.studio-main .studio-person-row{padding:.55rem .65rem;gap:.45rem}
.studio-main .studio-form-grid,.studio-main .studio-plan-grid,.studio-main .studio-operation-form,.studio-main .studio-person-controls,.studio-main .career-grid{gap:.45rem}
.studio-main .studio-record-details{padding:.4rem .6rem}
.studio-main .studio-op-stat,.studio-main .studio-plan{gap:.3rem}
.studio-main .studio-op-stat strong,.studio-main .studio-plan strong{font-size:1.15rem;overflow-wrap:anywhere}
.studio-main .studio-operations[data-owner=false] .studio-form-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:720px){.studio-main .studio-operations[data-owner=false] .studio-form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.studio-main .studio-operation-tabs{gap:.2rem;padding:.25rem}.studio-main .studio-operation-tabs .btn{min-height:var(--studio-control)}
.studio-main .owner-chart{height:110px}
.studio-main .builder-row{padding:.45rem;gap:.4rem}
.studio-main .calendar-day{padding:.5rem!important;gap:.25rem}
.studio-main .hc-reader{gap:.55rem}
.studio-main .hc-reader-session{padding:.55rem .7rem}
.studio-main .lesson-studio-grid .hc-reader-body,.studio-main .hc-reader-body{padding:.85rem}
.studio-main .hc-reader-body h2,.studio-main .lesson-studio-grid .hc-reader-body h2{font-size:1.45rem;margin:.35rem 0 .75rem}
.studio-main .hc-reader-section{font-size:15px;line-height:1.65;margin:.7rem 0}
.studio-main .hc-reader-section h3{margin-bottom:.4rem}
.studio-main .lesson-mobile-tabs button,.studio-main .hc-reader-lesson{min-height:40px}
.studio-main .lesson-practice-panel,.studio-main .ide-project-info,.studio-main .ide-tutor,.studio-main .ide-info{padding:.6rem;gap:.4rem}
.studio-main .ide-control,.studio-main .lesson-practice-panel .ide-controls .ide-control{min-height:40px;padding:.3rem .45rem}
.studio-main .ide-terminal pre{min-height:76px}
.studio-main .career-summary{gap:.45rem}.studio-main .career-summary article{padding:.6rem;gap:.25rem}
.studio-main .career-switch{padding:.5rem;gap:.5rem!important}
.studio-main .notice-card{padding:.6rem!important;gap:.35rem}
@media(max-width:1190px) and (min-width:1000px){.studio-layout{grid-template-columns:208px minmax(0,1fr)}.studio-brand{width:192px}}
@media(max-width:999px){
 :root{--studio-control:40px}
 body:has(.studio-layout){padding-bottom:calc(52px + env(safe-area-inset-bottom,0px))}
 .studio-topbar-inner{min-height:50px;padding-inline:.65rem;gap:.35rem}
 .studio-topbar .studio-brand img{width:28px;height:28px}
 .studio-topbar .studio-brand b{font-size:.9rem}.studio-topbar .studio-brand small{font-size:.73rem}
 .studio-topbar .studio-icon-button,.studio-topbar .studio-language button{min-width:44px;min-height:44px}
 .studio-main,.studio-reading .studio-main{padding:.65rem;gap:.6rem}
 .studio-tabbar{min-height:52px;padding:.15rem .3rem calc(.15rem + env(safe-area-inset-bottom,0px))}
 .studio-tabbar :is(a,button){min-height:44px;gap:.12rem;padding:.2rem .1rem;font-size:.75rem}
 .studio-tabbar svg{width:19px;height:19px}
 .studio-drawer .studio-nav-link{min-height:44px}
 .studio-main :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea){font-size:16px}
 .studio-main .ide-source,.studio-main .ide-editor textarea{font-size:14px}
 .studio-main .product-heatmap{max-width:230px}
}
@media(max-width:720px){
 .studio-main .product-page-heading h1,.studio-main h1{font-size:1.5rem}
 .studio-main .product-stat strong{font-size:1.35rem;white-space:normal}
 .studio-main .product-stat-label{line-height:1.25}
 .studio-main .product-stat small{font-size:.76rem}
 .studio-main .product-toolkit{grid-template-columns:repeat(2,minmax(0,1fr))}
 .studio-main .product-toolkit a{grid-template-columns:18px minmax(0,1fr);font-size:.9rem}
 .studio-main .product-toolkit a>svg:last-child{display:none}
 .studio-main .product-toolkit a>span{overflow-wrap:anywhere}
 .studio-main .product-resume h2{font-size:1.35rem}
 .studio-main .studio-operation-tabs .btn{font-size:.85rem;padding:.3rem}
}
@media(max-width:360px){.studio-main,.studio-reading .studio-main{padding:.5rem}.studio-topbar .studio-brand b{font-size:.83rem}.studio-tabbar :is(a,button){font-size:.72rem}.studio-main .product-stat{padding:.5rem!important}}

/* Focused course/IDE surfaces: one workspace, no duplicate global rail. */
html[data-studio-workspace] .studio-layout{display:block;max-width:1600px}
html[data-studio-workspace] .studio-sidebar,html[data-studio-workspace] .studio-collapse{display:none}
html[data-studio-workspace] .studio-tabbar{display:none}
html[data-studio-workspace] body{padding-bottom:0}
html[data-studio-workspace] .studio-topbar .studio-brand{width:auto;min-width:0}
html[data-studio-workspace] .studio-topbar .studio-crumb{flex:1}
html[data-studio-workspace] .studio-main{max-width:1600px}
html[data-studio-workspace] .studio-topbar .studio-notify{display:none}
@media(max-width:999px){html[data-studio-workspace] .studio-topbar .studio-brand{flex:1}html[data-studio-workspace] .studio-topbar .studio-workspace-menu{min-width:44px;min-height:44px}}
`;
