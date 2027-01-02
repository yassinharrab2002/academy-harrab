import { renderAcademySearchFaqItems } from './five-axis-content.mjs';
import {renderStudioDocument} from './studio-shell.mjs';
import {brandMotionHead} from './brand-motion.mjs';
import { academyHeroBackdrop, academyHeroMotionControl, academyHeroAtmosphereCSS } from './hero-atmosphere.mjs';
/** Harrab Cloud Academy: local full redesign. Original HC icon copied verbatim from Cloud. */
import {ecosystemBar,academyPathways,academyTechnology,academyPlatformCards,ecosystemFooter} from './ecosystem-ui.mjs';
export const harrabBrandSvg="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 128 128\" width=\"128\" height=\"128\">\n  <defs>\n    <linearGradient id=\"bg\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#071a35\"/>\n      <stop offset=\"1\" stop-color=\"#030914\"/>\n    </linearGradient>\n    <linearGradient id=\"cloud\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\">\n      <stop offset=\"0\" stop-color=\"#0877e8\"/>\n      <stop offset=\".52\" stop-color=\"#00a8ff\"/>\n      <stop offset=\"1\" stop-color=\"#73e4ff\"/>\n    </linearGradient>\n    <filter id=\"glow\" x=\"-40%\" y=\"-40%\" width=\"180%\" height=\"180%\">\n      <feGaussianBlur stdDeviation=\"2.8\" result=\"blur\"/>\n      <feMerge><feMergeNode in=\"blur\"/><feMergeNode in=\"SourceGraphic\"/></feMerge>\n    </filter>\n  </defs>\n  <rect width=\"128\" height=\"128\" rx=\"29\" fill=\"url(#bg)\"/>\n  <circle cx=\"64\" cy=\"61\" r=\"48\" fill=\"#087bff\" opacity=\".09\"/>\n  <path d=\"M27 83h74a16 16 0 0 0-4-31 14 14 0 0 0-22-14 21 21 0 0 0-39 3 14 14 0 0 0-9 26z\"\n        fill=\"none\" stroke=\"url(#cloud)\" stroke-width=\"4.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" filter=\"url(#glow)\"/>\n  <path d=\"M47 50v27m0-13.5h17M64 50v27\" fill=\"none\" stroke=\"#eaf8ff\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n  <path d=\"M84 55a12 13 0 1 0 0 17\" fill=\"none\" stroke=\"#72e5ff\" stroke-width=\"5.5\" stroke-linecap=\"round\" filter=\"url(#glow)\"/>\n  <circle cx=\"99\" cy=\"94\" r=\"2.4\" fill=\"#5ee4ff\"/>\n</svg>";
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const t=(locale,en,ar)=>locale==='en'?en:ar;
export const brandContents='<img class="hc-academy-brand-icon" src="/academy-icon.svg" width="34" height="34" alt="Harrab Cloud"><span class="hc-academy-brand-text">Harrab Cloud <span class="hc-academy-brand-sub">Academy</span></span>';
export const academyBrand=()=>'<a href="/" class="hc-academy-brand" aria-label="Harrab Cloud Academy">'+brandContents+'</a>';
const themeButton='<button type="button" class="hc-theme-button" data-academy-theme-toggle aria-label="Dark mode / الوضع الداكن" aria-pressed="false">◐</button>';
export function academyAuthHeader(locale){
 return '<header class="academyHeader hc-auth-header">'+ecosystemBar(locale)+'<div class="wrap bar">'+academyBrand()+'<div class="hc-auth-header-actions"><form method="post" action="/language" class="academyLanguage" aria-label="Language"><button class="btn" name="lang" value="ar" lang="ar">العربية</button><button class="btn" name="lang" value="en" lang="en">English</button></form>'+themeButton+'</div></div></header>';
}
export function workspaceMenu(locale,admin=false,current='/dashboard',ownerView=false){
 const groups=ownerView?[
  ['Overview','نظرة عامة',[['/admin/v2/overview','Control center 2.0','مركز تحكم 2.0'],['/admin/v2/students','Students & enrollment','الطلاب والاشتراكات'],['/admin/overview','Legacy overview','نظرة عامة حالية'],['/admin/analytics','Analytics','التحليلات'],['/admin/v2/access','Access policies 2.0','صلاحيات الولوج 2.0'],['/admin/v2/plans','Plan catalogue 2.0','كتالوج الخطط 2.0']]],
  ['Administration','الإدارة',[['/admin/v2/curriculum-import','Import curriculum','استيراد المنهج'],['/admin/v2/releases','Release review','تجهيز الإصدار'],['/admin/v2/activation','Activate release','تفعيل الإصدار'],['/admin/v2/subscriptions','Subscriptions','الاشتراكات'],['/admin/v2/support','Support','الدعم'],['/admin/v2/platform-settings','Platform settings','إعدادات المنصة'],['/admin/v2/curriculum','Curriculum studio','استوديو المنهج'],['/admin','Admin tools','أدوات الإدارة'],['/admin/certificates','Certificates','الشهادات'],['/admin/password-reset','Account recovery','استعادة الحساب']]],
  ['Workspace','مساحة العمل',[['/dashboard','Student dashboard','لوحة الطالب'],['/settings','Settings','الإعدادات']]],
 ]:[
  ['Workspace','مساحة العمل',[['/dashboard','Dashboard','لوحة التعلم'],['/learn','Lessons','الدروس'],['/study','Study hub','مركز الدراسة'],['/roadmap','Roadmap','خارطة التعلم']]],
  ['Learning tools','أدوات التعلم',[['/lab','Python lab','مختبر بايثون'],['/library','Reference','المرجع'],['/practice','Local practice','تدريب محلي'],['/portfolio','Projects','المشاريع'],['/exams','Exams','الاختبارات'],['/certificates','Certificates','الشهادات']]],
  ['My account','حسابي',[['/account','Subscription','الاشتراك'],['/settings','Settings','الإعدادات'],['/notifications','Notifications','الإشعارات'],['/achievements','Achievements','الإنجازات'],['/help','Help','المساعدة']]],
  ...(admin?[['Owner tools','أدوات المالك',[['/admin/overview','Administration','الإدارة'],['/admin/analytics','Analytics','التحليلات'],['/admin/certificates','Manage certificates','إدارة الشهادات']]]]:[])
 ];
 const currentSection=current==='/admin/v2/student'?'/admin/v2/students':current==='/admin/v2/curriculum/node'?'/admin/v2/curriculum':current;
 const navigation=routeNavigation(groups,locale,currentSection);
 return '<aside class="academySidebar hc-academy-sidebar"><div class="hc-side-heading"><span class="hc-hero-pill">'+t(locale,ownerView?'Owner':'My Academy',ownerView?'المالك':'أكاديميتي')+'</span></div><div class="hc-side-desktop">'+navigation+'</div><details class="hc-side-mobile"><summary>'+routeIcon('/dashboard')+'<span>'+t(locale,ownerView?'Administration sections':'Learning sections',ownerView?'أقسام الإدارة':'أقسام التعلم')+'</span></summary>'+navigation+'</details></aside>';
}
const sectionTitle=(label,title,desc)=>'<div class="hc-academy-section-heading"><span class="hc-academy-eyebrow">'+esc(label)+'</span><h2>'+esc(title)+'</h2>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div>';
const counts=parts=>({units:Array.isArray(parts)?parts.filter(Array.isArray).length:0,lessons:Array.isArray(parts)?parts.filter(Array.isArray).reduce((n,p)=>n+p.length,0):0});
const action=(href,label,primary=false)=>'<a class="hc-academy-button'+(primary?' primary':'')+'" href="'+esc(href)+'">'+esc(label)+'</a>';
export function renderHomeBody(cfg,plans,logged,parts,locale,bilingual=false){
 const x=(en,ar)=>t(locale,en,ar),n=counts(parts),href=logged?'/dashboard':'/login';
 // Keep the owner-defined Arabic copy and actual configured plans; no invented pricing or learner counts.
 const title=x('Learn Python from scratch.',''+(cfg.title||'تعلّم بايثون'));
 const subtitle=x('Build real skills.',''+(cfg.subtitle||'من الصفر إلى الاحتراف'));
 const description=x('Learn programming online through structured Python lessons, practical coding exercises and progress tracking in Harrab Cloud Academy.',cfg.description||'تعلّم البرمجة عبر الإنترنت ضمن منهج بايثون المنظم والتمارين العملية في أكاديمية Harrab Cloud.');
 const features=[
  ['01',x('Learn at your level','تعلّم حسب مستواك'),x('Follow the actual curriculum from fundamentals to practical concepts.','اتبع المنهج الفعلي من الأساسيات إلى المفاهيم العملية.')],
  ['02',x('Practice with feedback','طبّق وتحقق'),x('Use the existing learning workspace or try the local practice examples.','استخدم مساحة التعلّم الحالية أو جرّب أمثلة التدريب المحلي.')],
  ['03',x('Track your progress','تابع تقدمك'),x('Review saved progress, assessments and projects in your student account.','راجع تقدمك المسجل والتقييمات والمشاريع داخل حساب الطالب.')],
 ];
 return '<main id="hc-academy-main" class="hc-academy-public"><section class="hc-academy-hero academyHero hc-atmosphere">'+academyHeroBackdrop+'<div class="hc-academy-wrap hc-hero-grid hc-atmosphere-content"><div class="hc-hero-copy"><span class="hc-hero-pill">Harrab Cloud · Academy</span><h1>'+esc(title)+'<span>'+esc(subtitle)+'</span></h1><p>'+esc(description)+'</p><div class="hc-actions">'+(logged?action(href,x('Open dashboard','افتح لوحة التعلم'),true)+action('/courses',x('Explore paths','استكشف المسارات')):action('/courses',x('Explore learning paths','استكشف مسار التعلم'),true)+action('/practice',x('Try a free exercise','جرّب تمريناً مجانياً')))+'</div><div class="hc-hero-meta"><span>'+n.lessons+' '+x('lessons','درساً')+'</span><span>'+n.units+' '+x('units','وحدة')+'</span><span>'+(bilingual?x('Arabic & English','العربية والإنجليزية'):x('Structured curriculum','منهج منظم'))+'</span></div></div><div class="hc-hero-preview"><div class="hc-preview-head"><strong>Harrab Cloud Academy</strong><span>'+x('Illustrative lesson','درس توضيحي')+'</span></div><div class="hc-preview-caption"><span>01 · Python</span><strong>'+x('Your first program','برنامجك الأول')+'</strong></div><pre dir="ltr"><code>def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("Academy"))</code></pre><details class="hc-preview-result"><summary>'+x('Reveal example output','اعرض الناتج التوضيحي')+'</summary><code dir="ltr">Hello, Academy!</code></details>'+action('/practice',x('Try a local exercise','جرّب تمريناً محلياً'))+'</div></div>'+academyHeroMotionControl(locale)+'</section><div class="hc-academy-wrap hc-public-sections">'+academyTechnology(locale)+academyPathways(locale,logged,parts,bilingual)+(bilingual?'<section class="hc-public-section">'+sectionTitle(x('Learn in your language','تعلّم بلغتك'),x('Python learning in Arabic and English','تعلّم بايثون بالعربية والإنجليزية'),x('Choose Arabic or English explanations and use the same practical Python workspace. Start with public practice questions or follow the available course after signing in.','اختر الشرح بالعربية أو الإنجليزية واستخدم مساحة بايثون العملية نفسها. جرّب التمارين العامة أو تابع المنهج المتاح بعد تسجيل الدخول.'))+'</section>':'')+'<section class="hc-public-section">'+sectionTitle(x('Your workspace','مساحة التعلم'),x('Learn. Practice. Progress.','تعلّم. طبّق. تقدّم.'),x('Everything you need to follow the current learning program.','مساحة منظمة لمتابعة البرنامج التعليمي الحالي.'))+'<div class="hc-feature-grid">'+features.map(([num,name,description])=>'<article class="hc-academy-card"><span class="hc-number-icon">'+num+'</span><h3>'+esc(name)+'</h3><p>'+esc(description)+'</p></article>').join('')+'</div></section>'+academyPlatformCards(locale)+'<section id="plans" class="hc-public-section">'+sectionTitle(x('Plans','الخطط'),x('Choose your learning plan','اختر خطة التعلم'),x('Plan availability and prices are configured by the Academy owner.','تُحدّد إدارة الأكاديمية الخطط والأسعار المتاحة.'))+'<div class="hc-feature-grid"><article class="hc-academy-card hc-plan-card"><span class="hc-hero-pill">'+x('Get started','البداية')+'</span><h3>'+x('Free account','الحساب المجاني')+'</h3><strong class="hc-plan-value">'+esc(cfg.minutes)+' <small>'+x('min/day','دقيقة يومياً')+'</small></strong>'+action(href,x('Open account','افتح حسابك'),true)+'</article>'+plans.filter(p=>p.active).map(p=>'<article class="hc-academy-card hc-plan-card"><h3>'+esc(p.name)+'</h3><strong class="hc-plan-value">'+esc(p.price)+' <small>'+esc(p.currency)+' / '+esc(p.days)+' '+x('days','يوم')+'</small></strong><p>'+esc(p.minutes)+' '+x('minutes per day','دقيقة يومياً')+' · '+esc(p.description)+'</p>'+action(href,x('Request plan','اطلب الخطة'),true)+'</article>').join('')+'</div></section><section id="faq" class="hc-public-section">'+sectionTitle(x('Help','المساعدة'),x('Frequently asked questions','أسئلة شائعة'),'')+'<div class="hc-faq-grid">'+renderAcademySearchFaqItems(locale)+'<details><summary>'+x('How is study time measured?','كيف يحسب وقت الدراسة؟')+'</summary><p>'+x('Open study sessions are measured in 15-second intervals; allowance resets at midnight in Morocco.','يحتسب وقت الدراسة بفترات من 15 ثانية وتتجدد الحصة عند منتصف الليل بتوقيت المغرب.')+'</p></details><details><summary>'+x('How do I subscribe?','كيف أشترك؟')+'</summary><p>'+x('Request a configured plan from your account. Owner approval is manual; no automatic website payment is claimed.','اطلب خطة متاحة من حسابك. الموافقة يدوية ولا يتم خصم مبلغ تلقائياً.')+'</p></details></div></section><section class="hc-academy-cta"><div><h2>'+x('Start your next learning step','ابدأ خطوتك التعليمية التالية')+'</h2><p>'+x('Your Academy account remains independent of Cloud and Developers.','حساب الأكاديمية مستقل عن Cloud وDevelopers.')+'</p></div>'+action(href,x('Continue to Academy','تابع إلى الأكاديمية'),true)+'</section></div></main>';
}
export function renderPublicBody(path,logged,parts,locale,bilingual=false){
 const x=(en,ar)=>t(locale,en,ar),n=counts(parts),href=logged?'/learn':'/login',course=path==='courses';
 return '<main id="hc-academy-main" class="hc-academy-public"><section class="hc-academy-hero hc-public-compact"><div class="hc-academy-wrap"><span class="hc-hero-pill">Harrab Cloud · Academy</span><h1>'+ (course?x('Choose your Python learning path','اختر مسارك في بايثون'):x('Learn by doing','تعلّم بالممارسة'))+'</h1><p>'+ (course?x('Explore the structured Python course and practical learning activities.','استكشف منهج بايثون المنظم وأنشطة التعلم العملية.'):x('Academy connects explanations, practice and your own learning progress.','تجمع الأكاديمية الشرح والتطبيق وتقدمك الدراسي.'))+'</p><div class="hc-actions">'+action(href,x('Start learning','ابدأ التعلم'),true)+action('/practice',x('Local practice','تدريب محلي'))+'</div></div></section><div class="hc-academy-wrap hc-public-sections">'+(course?academyPathways(locale,logged,parts,bilingual):academyPlatformCards(locale))+'<section class="hc-public-section">'+sectionTitle(x('Actual curriculum','المنهج الفعلي'),x('Structured learning','تعلم منظم'),n.lessons+' '+x('lessons in','درساً في')+' '+n.units+' '+x('units','وحدة'))+'<div class="hc-feature-grid">'+[[x('Fundamentals','الأساسيات'),x('Variables, conditions and loops.','المتغيرات والشروط والحلقات.')],[x('Build skills','تطوير المهارات'),x('Functions and data structures.','الدوال وهياكل البيانات.')],[x('Apply knowledge','التطبيق العملي'),x('Follow the available projects and exercises.','تابع المشاريع والتمارين المتاحة.')]].map(([a,b])=>'<article class="hc-academy-card"><h3>'+esc(a)+'</h3><p>'+esc(b)+'</p></article>').join('')+'</div></section>'+academyTechnology(locale)+'</div></main>';
}
const routeIcons=Object.freeze({
 '/dashboard':'home','/learn':'book','/roadmap':'path','/study':'clock','/lab':'code','/library':'book','/practice':'code','/portfolio':'folder','/exams':'check','/certificates':'award','/account':'card','/settings':'gear','/notifications':'bell','/achievements':'award','/help':'help',
 '/admin/v2/overview':'home','/admin/v2/students':'users','/admin/overview':'home','/admin/analytics':'chart','/admin/v2/access':'gear','/admin/v2/plans':'card','/admin/v2/curriculum-import':'folder','/admin/v2/releases':'check','/admin/v2/activation':'check','/admin/v2/subscriptions':'card','/admin/v2/support':'help','/admin/v2/platform-settings':'gear','/admin/v2/curriculum':'book','/admin':'gear','/admin/certificates':'award','/admin/password-reset':'gear'
});
const iconPaths={
 home:'M3 10 12 3l9 7v10h-6v-7H9v7H3z',book:'M12 6C8 3 5 4 3 5v15c3-2 6-2 9 0 3-2 6-2 9 0V5c-2-1-5-2-9 1zm0 0v14',path:'M5 5h14M5 12h14M5 19h14M3 5h.01M3 12h.01M3 19h.01',clock:'M12 7v5l3 3M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',code:'M8 6 2 12l6 6m8-12 6 6-6 6M14 4l-4 16',folder:'M3 6h7l2 2h9v12H3z',check:'M4 12l5 5L20 6',award:'M8 15 5 22l7-3 7 3-3-7M20 9a8 8 0 1 1-16 0 8 8 0 0 1 16 0',card:'M2 5h20v14H2zm0 5h20',gear:'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2m0-12-2 2M8 16l-2 2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',bell:'M5 17h14l-2-4V9A5 5 0 0 0 7 9v4zM10 20h4',help:'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 4m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',users:'M16 21v-3a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v3m20 0v-3a5 5 0 0 0-4-5M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4-4a4 4 0 0 1 0 8',chart:'M3 3v18h18M7 16V9m5 7V6m5 10V3'
};
const routeIcon=href=>'<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+iconPaths[routeIcons[href]||'path']+'"/></svg>';
const routeNavigation=(groups,locale,current)=>groups.map(([en,ar,links])=>'<nav aria-label="'+esc(t(locale,en,ar))+'"><h3>'+esc(t(locale,en,ar))+'</h3>'+links.map(([href,a,b])=>'<a href="'+href+'"'+(href===current?' aria-current="page"':'')+'>'+routeIcon(href)+'<span>'+esc(t(locale,a,b))+'</span></a>').join('')+'</nav>').join('');
const authRoutes=new Set(['/login','/register','/logout','/password/recover','/admin/password-reset','/security/totp']);
const studentRoutes=new Set(['/lab','/dashboard','/account','/settings','/study','/roadmap','/library','/reference','/portfolio','/exams','/certificates','/notifications','/achievements','/help']);
const ownerRoutes=new Set(['/admin/v2/support','/admin/v2/activation','/admin/v2/subscriptions','/admin','/admin/overview','/admin/analytics','/admin/certificates','/admin/v2/access','/admin/v2/plans','/admin/v2/overview','/admin/v2/students','/admin/v2/student','/admin/v2/curriculum','/admin/v2/curriculum/node','/admin/v2/platform-settings','/admin/v2/releases','/admin/v2/curriculum-import','/admin/v2/access-preview']);
/** Presentation-only transformation; never changes data, handlers, form actions or authorization. */
export function decorateAcademyDocument(html,path,{signedIn=false,locale='ar',status=200,ownerAccess=false}={}){
 if(typeof html!=='string'||!/^\s*<!doctype html>/i.test(html))return html;
 if(html.includes('data-hc-academy="true"'))return html;
 const studio=renderStudioDocument(html,path,{signedIn,locale,status,ownerAccess});if(studio)return studio;
 const htmlLocale=html.match(/<html\b[^>]*\blang="(ar|en)"/i)?.[1];if(htmlLocale)locale=htmlLocale;
 const safePath=String(path).split('?')[0],auth=authRoutes.has(safePath),owner=ownerRoutes.has(safePath);
 const modernReader=safePath==='/learn'&&html.includes('data-lesson-reader');
 const classic=safePath==='/learn'&&!modernReader;
 if(safePath==='/certificates/print'){
  return html.includes('alt="Harrab Cloud" width="64"')?html:html.replace('<main>','<main><img src="/academy-icon.svg" alt="Harrab Cloud" width="64" height="64">');
 }
 if(html.includes('data-hc-academy="true"'))return html;
 // The shared service header is rendered before locale decoration; resolve the App Center link here.
 html=html.replaceAll(ecosystemBar(),ecosystemBar(locale));
 html=html.replaceAll('<footer>Academy Harrab</footer>',ecosystemFooter(locale)).replaceAll('<strong>Academy Harrab</strong>',academyBrand());
 html=html.replace(/<html\b([^>]*)>/i,(_,attrs)=>'<html'+attrs+' data-hc-academy="true" data-hc-academy-page="'+(auth?'auth':safePath==='/learn'?'learn':safePath==='/'||safePath==='/courses'||safePath==='/about'||safePath==='/practice'?'public':'workspace')+'">');
 const css='<link rel="stylesheet" href="/academy-redesign.css">'+brandMotionHead;
 const js=html.includes('/theme.js')?'':'<script src="/theme.js"></script>';
 if(/<\/head>/i.test(html))html=html.replace(/<\/head>/i,css+js+'</head>');
 else if(/<(?:body|header|main)\b/i.test(html))html=html.replace(/<(?:body|header|main)\b/i,a=>css+js+a);
 else html=html.replace(/<html\b[^>]*>/i,a=>a+css+js);
 if(auth){
  const header=academyAuthHeader(locale);
  if(/<header><div class="wrap bar"><a href="\/" class="logo">Academy Harrab<\/a><\/div><\/header>/.test(html))html=html.replace(/<header><div class="wrap bar"><a href="\/" class="logo">Academy Harrab<\/a><\/div><\/header>/,header);
  else if(!/<header\b/i.test(html))html=html.replace(/<main\b/i,header+'<main');
  if((safePath==='/login'||safePath==='/register')&&html.includes('<form action="'+safePath+'"')){
   const signup=safePath==='/register';
   const panel='<aside class="hc-auth-welcome"><img src="/academy-icon.svg" width="56" height="56" alt="Harrab Cloud"><span class="hc-auth-kicker">Harrab Cloud · Academy</span><h1>'+t(locale,signup?'Start your learning journey':'Continue your learning journey',signup?'ابدأ رحلتك التعليمية':'واصل رحلتك التعليمية')+'</h1><p>'+t(locale,'Learn, practice and manage your progress in your own Academy account.','تعلّم وطبّق وتابع تقدمك في حسابك الخاص بالأكاديمية.')+'</p><div class="hc-auth-points"><span>'+routeIcon('/learn')+t(locale,'Structured lessons','دروس منظمة')+'</span><span>'+routeIcon('/lab')+t(locale,'Python workspace','مساحة بايثون')+'</span><span>'+routeIcon('/dashboard')+t(locale,'Personal progress','تقدم شخصي')+'</span></div><p class="hc-auth-private">'+t(locale,'Academy accounts are independent of Cloud and Developers.','حساب الأكاديمية مستقل عن Cloud وDevelopers.')+'</p></aside>';
   html=html.replace(/<main\b[^>]*>/i,'<main class="wrap hc-auth-layout">'+panel+'<div class="hc-auth-form-panel">').replace('</main>','</div></main>');
  }
 }
 if(classic){
  html=html.replace('data-hc-academy="true"','data-hc-academy="true" data-hc-classic="true"');
  // Preserve legacy anchor, IDs, scripts and application controls. Only replace the fixed brand contents.
  html=html.replace(/(<a href="#home"[^>]*>)[\s\S]*?(<\/a>)/,(_,a,b)=>a+brandContents+b);
 }
 if(status===200&&signedIn&&(studentRoutes.has(safePath)||owner)&&!html.includes('class="wrap academyWorkspace"')){
  const target='<main class="wrap portal">';
  // Account and legacy Admin use a separate banner ahead of the dynamic main.
  // Fold the fixed banner into the workspace without changing its original links.
  if(safePath==='/account'||safePath==='/admin')html=html.replace(/(<section class="wrap academyBanner">[\s\S]*?<\/section>)<main class="wrap portal">/,(_,banner)=>target+banner.replace('class="wrap academyBanner"','class="academyBanner"'));
  if(html.includes(target))html=html.replace(target,'<div class="wrap academyWorkspace">'+workspaceMenu(locale,false,safePath,owner)+'<main class="portal">').replace('</main>','</main></div>');
 }
 // Explicit same-origin locale return paths only; no arbitrary redirect parameters.
 if(!classic&&/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(safePath))html=html.replaceAll('<form method="post" action="/language" class="academyLanguage" aria-label="Language">','<form method="post" action="/language" class="academyLanguage" aria-label="Language"><input type="hidden" name="returnTo" value="'+esc(safePath)+'">');
 if(auth&&!html.includes('academyEcosystemFooter')&&/<\/html>/i.test(html)&&!/<body\b/i.test(html))html=html.replace(/<\/html>/i,ecosystemFooter(locale)+'</html>');
 // The old encrypted shell uses a fixed footer; public and modern pages must not inherit it.
 if(!classic&&/<body\b/i.test(html)){
  if(!html.includes('academyEcosystemFooter')&&/<\/body>/i.test(html))html=html.replace(/<\/body>/i,ecosystemFooter(locale)+'</body>');
  if(owner)html=html.replace('data-hc-academy="true"','data-hc-academy="true" data-hc-workspace="owner"');
  else if(signedIn&&status===200&&(studentRoutes.has(safePath)||modernReader))html=html.replace('data-hc-academy="true"','data-hc-academy="true" data-hc-workspace="student"');
  if(signedIn&&status===200&&(owner||studentRoutes.has(safePath)||modernReader)){
   // Role-specific mobile tabs are nav shortcuts only, never permissions.
   const navStart=html.indexOf('<nav class="academyMobileNav"');
   if(navStart!==-1){const navEnd=html.indexOf('</nav>',navStart);if(navEnd!==-1)html=html.slice(0,navStart)+'<nav class="academyMobileNav" aria-label="'+t(locale,owner?'Owner shortcuts':'Learning shortcuts',owner?'اختصارات الإدارة':'اختصارات التعلم')+'">'+(owner?[
    ['/admin/v2/overview','Overview','الرئيسية'],['/admin/v2/students','Students','الطلاب'],['/admin/v2/curriculum','Curriculum','المنهج'],['/admin/v2/support','Support','الدعم'],['/admin/v2/platform-settings','Settings','الإعدادات']
   ]:[
    ['/dashboard','Home','الرئيسية'],['/learn','Lessons','الدروس'],['/lab','Lab','المختبر'],['/study','Study','الدراسة'],['/account','Account','حسابي']
   ]).map(([href,en,ar])=>'<a href="'+href+'"'+(safePath===href?' aria-current="page"':'')+'>'+routeIcon(href)+'<span>'+t(locale,en,ar)+'</span></a>').join('')+'</nav>'+html.slice(navEnd+6);}
  }
 }
 return html;
}

const baseAcademyRedesignCSS="/* Local Harrab Cloud design system v2027 — loaded last, no remote fonts or scripts. */\nhtml[data-hc-academy] {\n --hc-ui-action:#075d99;--hc-ui-action-hover:#064d81;--hc-ui-ink:#071a31;--hc-ui-line:#dce5ed;--hc-ui-radius:1.25rem;--hc-ui-panel:#f3f8fc;\n --hc-bg:#fff;--hc-card:#fff;--hc-muted:#475569;--hc-soft:#f3f8fc;--hc-border:#dce5ed;--hc-blue-soft:#eaf4fc;--hc-shadow:0 8px 28px rgb(7 26 49 / 6%);\n color-scheme:light;scroll-padding-top:7rem;\n}\nhtml[data-hc-academy][data-academy-theme=dark]{\n --hc-ui-ink:#e8f3ff;--hc-ui-line:#33465e;--hc-ui-panel:#17263a;--hc-bg:#101e30;--hc-card:#17263a;--hc-muted:#b7c7da;--hc-soft:#142338;--hc-border:#33465e;--hc-blue-soft:#17334d;--hc-shadow:none;color-scheme:dark;\n}\nhtml[data-hc-academy] body{margin:0;min-width:0;background:var(--hc-bg)!important;color:var(--hc-ui-ink)!important;font:inherit;font-family:system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",Arial,sans-serif;line-height:1.6}\nhtml[data-hc-academy] *,html[data-hc-academy] *::before,html[data-hc-academy] *::after{box-sizing:border-box}\nhtml[data-hc-academy] :is(a,button,summary,input,select,textarea):focus-visible{outline:2px solid #1686c4!important;outline-offset:3px}\nhtml[data-hc-academy] a{color:var(--hc-ui-action);text-decoration-thickness:1px;text-underline-offset:3px}\nhtml[data-hc-academy][data-academy-theme=dark] a:not(.primary):not(.hc-academy-button):not(.academyAction){color:#9bcfff}\nhtml[data-hc-academy] .wrap,html[data-hc-academy] .hc-academy-wrap{width:min(100% - 2rem,1280px);margin-inline:auto}\nhtml[data-hc-academy] .academyHeader{position:relative;inset:auto;z-index:30;background:var(--hc-card)!important;border:0;border-block-end:1px solid var(--hc-border);box-shadow:none;backdrop-filter:none;overflow:visible;padding:0}\nhtml[data-hc-academy] .academyEcosystemBar{background:var(--hc-soft)!important;border-block-end:1px solid var(--hc-border);padding:0;position:relative}\nhtml[data-hc-academy] .academyEcosystemBar .wrap{display:flex;justify-content:flex-start;align-items:center;flex-wrap:wrap;gap:.25rem}\nhtml[data-hc-academy] .academyEcosystemBar a{min-height:44px;display:inline-flex;align-items:center;padding:0 .85rem;font-size:.78rem;font-weight:750;text-decoration:none;color:var(--hc-muted);border-block-end:2px solid transparent;border-radius:0}\nhtml[data-hc-academy] .academyEcosystemBar a[aria-current=true]{color:var(--hc-ui-action);border-color:var(--hc-ui-action)}\nhtml[data-hc-academy][data-academy-theme=dark] .academyEcosystemBar a[aria-current=true]{color:#9bcfff;border-color:#9bcfff}\nhtml[data-hc-academy] .academyHeader .bar{min-height:64px;display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding-block:.35rem;flex-wrap:wrap}\nhtml[data-hc-academy] .hc-academy-brand{display:inline-flex;align-items:center;gap:.65rem;flex-shrink:0;color:var(--hc-ui-ink)!important;text-decoration:none;line-height:1.15}\nhtml[data-hc-academy] .hc-academy-brand-icon{display:block;width:34px;height:34px;object-fit:contain;border-radius:10px;flex-shrink:0}\nhtml[data-hc-academy] .hc-academy-brand-text{display:inline-flex;align-items:center;gap:.45rem;flex-wrap:wrap;font-size:.95rem;font-weight:800;letter-spacing:-.02em;color:var(--hc-ui-ink)}\nhtml[data-hc-academy] .hc-academy-brand-sub{display:inline-flex;align-items:center;min-height:24px;background:var(--hc-blue-soft);color:var(--hc-ui-action);font-size:.68rem;line-height:1.1;border-radius:99px;padding:.2rem .5rem}\nhtml[data-hc-academy][data-academy-theme=dark] .hc-academy-brand-sub{color:#9bcfff}\nhtml[data-hc-academy] .academyNavigation{display:flex;align-items:center;gap:.3rem;flex-wrap:wrap;margin:0}\nhtml[data-hc-academy] .academyNavigation a,html[data-hc-academy] .academyNavGroup summary{display:inline-flex;align-items:center;min-height:44px;padding:.45rem .75rem;border-radius:.65rem;font-size:.83rem;font-weight:650;text-decoration:none;color:var(--hc-muted);border:0;background:transparent;cursor:pointer}\nhtml[data-hc-academy] .academyNavigation a:hover,html[data-hc-academy] .academyNavGroup summary:hover{background:var(--hc-soft);color:var(--hc-ui-ink)}\nhtml[data-hc-academy] .academyNavGroup{margin:0;padding:0;border:0;background:transparent;box-shadow:none}\nhtml[data-hc-academy] .academyNavMenu{min-width:205px;padding:.45rem;background:var(--hc-card);border:1px solid var(--hc-border);border-radius:.85rem;box-shadow:var(--hc-shadow)}\nhtml[data-hc-academy] .academyNavMenu a{display:flex}\nhtml[data-hc-academy] .academyLanguage{display:flex;gap:.3rem;margin:0;padding:0;border:0;background:transparent}\nhtml[data-hc-academy] .academyLanguage button,html[data-hc-academy] [data-academy-theme-toggle]{display:inline-flex;align-items:center;justify-content:center;min-height:42px;min-width:42px;padding:.45rem .6rem;border:1px solid var(--hc-border);border-radius:.65rem;background:var(--hc-card);color:var(--hc-ui-ink);font-size:.78rem;font-weight:650}\nhtml[data-hc-academy] .hc-auth-header-actions{display:flex;align-items:center;gap:1rem}\nhtml[data-hc-academy] .hc-academy-button,html[data-hc-academy] .academyAction,html[data-hc-academy] .btn,html[data-hc-academy] .portal button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.6rem 1rem;gap:.35rem;border:1px solid var(--hc-border);border-radius:.75rem;background:var(--hc-card);color:var(--hc-ui-ink);font-weight:650;font-size:.88rem;line-height:1.35;text-decoration:none;box-shadow:none;cursor:pointer;max-width:100%;white-space:normal;text-align:center}\nhtml[data-hc-academy] :is(.hc-academy-button.primary,.academyAction,.btn.primary,.portal button.primary){background:var(--hc-ui-action);color:#fff!important;border-color:var(--hc-ui-action)}\nhtml[data-hc-academy] :is(.hc-academy-button.primary,.academyAction,.btn.primary,.portal button.primary):hover{background:var(--hc-ui-action-hover);border-color:var(--hc-ui-action-hover)}\nhtml[data-hc-academy] :is(button,.btn)[disabled]{opacity:.5;cursor:not-allowed}\nhtml[data-hc-academy] .hc-academy-public{display:block;min-width:0;padding:0;background:var(--hc-bg)}\nhtml[data-hc-academy] .hc-academy-public .hc-academy-hero{background:linear-gradient(135deg,#f3f8fc,#fff 63%,#eaf7ff);border-block-end:1px solid var(--hc-border);padding:clamp(2.5rem,6vw,5rem) 0;margin:0;overflow:hidden}\nhtml[data-hc-academy][data-academy-theme=dark] .hc-academy-public .hc-academy-hero{background:linear-gradient(135deg,#142338,#101e30 60%,#17334d)}\nhtml[data-hc-academy] .hc-hero-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(1.5rem,4vw,4rem)}\nhtml[data-hc-academy] .hc-hero-copy{min-width:0}\nhtml[data-hc-academy] .hc-hero-pill{display:inline-flex;align-items:center;border:1px solid var(--hc-border);background:var(--hc-card);color:var(--hc-ui-action);border-radius:999px;font-weight:750;font-size:.76rem;padding:.35rem .7rem}\nhtml[data-hc-academy] .hc-academy-hero h1{font-size:clamp(2.35rem,4.5vw,3.85rem);font-weight:800;line-height:1.14;letter-spacing:-.035em;color:var(--hc-ui-ink);margin:1.25rem 0 0;text-align:start;overflow-wrap:anywhere}\nhtml[data-hc-academy] .hc-academy-hero h1 span{display:block;color:var(--hc-ui-action);margin-top:.35rem}\nhtml[data-hc-academy][data-academy-theme=dark] .hc-academy-hero h1 span,html[data-hc-academy][data-academy-theme=dark] .hc-hero-pill{color:#9bcfff}\nhtml[data-hc-academy] .hc-academy-hero p{font-size:clamp(1rem,1.4vw,1.14rem);line-height:1.85;color:var(--hc-muted);max-width:56ch;margin:1.25rem 0 0}\nhtml[data-hc-academy] .hc-actions{display:flex;flex-wrap:wrap;gap:.7rem;margin-top:1.5rem;align-items:center}\nhtml[data-hc-academy] .hc-hero-meta{display:flex;gap:.55rem 1rem;flex-wrap:wrap;margin-top:1.4rem;color:var(--hc-muted);font-size:.8rem;font-weight:650}\nhtml[data-hc-academy] .hc-hero-meta span{display:inline-flex;align-items:center;gap:.4rem}\nhtml[data-hc-academy] .hc-hero-meta span::before{content:'';width:7px;height:7px;border-radius:100%;background:var(--hc-ui-action)}\nhtml[data-hc-academy] .hc-hero-preview{min-width:0;padding:clamp(1rem,2.5vw,1.5rem);border:1px solid var(--hc-border);border-radius:1.5rem;background:var(--hc-card);box-shadow:var(--hc-shadow);display:grid;gap:1rem}\nhtml[data-hc-academy] .hc-preview-head{display:flex;align-items:center;justify-content:space-between;gap:.65rem;flex-wrap:wrap}\nhtml[data-hc-academy] .hc-preview-head strong{font-size:1rem;color:var(--hc-ui-ink)}\nhtml[data-hc-academy] .hc-preview-head span{font-size:.75rem;padding:.3rem .65rem;border-radius:999px;color:var(--hc-ui-action);background:var(--hc-blue-soft);font-weight:750}\nhtml[data-hc-academy] .hc-preview-caption{display:grid;gap:.25rem}\nhtml[data-hc-academy] .hc-preview-caption span{font-size:.8rem;color:var(--hc-muted)}\nhtml[data-hc-academy] .hc-preview-caption strong{font-size:1.2rem}\nhtml[data-hc-academy] .hc-hero-preview pre,html[data-hc-academy] .academyPathCard pre{direction:ltr;text-align:left;border-radius:.85rem;background:#071a31!important;color:#e9f5ff!important;font:500 .85rem/1.7 ui-monospace,SFMono-Regular,Consolas,monospace;padding:1rem;margin:0;overflow:auto;max-width:100%;white-space:pre}\nhtml[data-hc-academy] .hc-preview-result{padding:.7rem;border:1px solid var(--hc-border);border-radius:.75rem;background:var(--hc-soft);margin:0}\nhtml[data-hc-academy] .hc-preview-result summary{font-size:.9rem;color:var(--hc-ui-ink);font-weight:700;cursor:pointer}\nhtml[data-hc-academy] .hc-preview-result code{display:block;color:var(--hc-muted);margin-top:.5rem}\nhtml[data-hc-academy] .hc-public-sections{display:block;padding-bottom:3rem}\nhtml[data-hc-academy] .hc-public-section,html[data-hc-academy] .hc-public-sections>.academyEcosystemSection{margin-block:clamp(2.5rem,5vw,4.5rem)}\nhtml[data-hc-academy] .hc-academy-section-heading,.hc-academy-public .academyEcosystemSection>h2{margin-bottom:1.1rem}\nhtml[data-hc-academy] .hc-academy-eyebrow,html[data-hc-academy] .academyEcosystemEyebrow{color:var(--hc-ui-action);font-size:.75rem;font-weight:750;letter-spacing:.035em}\nhtml[data-hc-academy][data-academy-theme=dark] :is(.hc-academy-eyebrow,.academyEcosystemEyebrow,.hc-preview-head span){color:#9bcfff}\nhtml[data-hc-academy] .hc-academy-public h2{font-size:clamp(1.6rem,3vw,2.15rem);letter-spacing:-.025em;color:var(--hc-ui-ink);line-height:1.25;margin:.45rem 0 .7rem;text-align:start}\nhtml[data-hc-academy] .hc-academy-section-heading p,html[data-hc-academy] .hc-public-sections>section>p{font-size:.98rem;max-width:65ch;line-height:1.75;color:var(--hc-muted);margin:0}\nhtml[data-hc-academy] .hc-feature-grid,html[data-hc-academy] .academyPathGrid,html[data-hc-academy] .academyTechGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:1rem;align-items:stretch;margin-block:1rem;min-width:0}\nhtml[data-hc-academy] .hc-academy-card,html[data-hc-academy] .academyPathCard,html[data-hc-academy] .academyTechGrid details{display:flex;flex-direction:column;align-items:stretch;gap:.7rem;min-width:0;border:1px solid var(--hc-border);border-radius:1rem;padding:1.25rem;background:var(--hc-card);color:var(--hc-ui-ink);box-shadow:none;overflow-wrap:anywhere}\nhtml[data-hc-academy] :is(.hc-academy-card,.academyPathCard) h3{font-size:1.05rem;font-weight:750;line-height:1.4;margin:.15rem 0;color:var(--hc-ui-ink)}\nhtml[data-hc-academy] :is(.hc-academy-card,.academyPathCard,.academyTechGrid details) p{font-size:.88rem;line-height:1.7;margin:0;color:var(--hc-muted);flex:1}\nhtml[data-hc-academy] .hc-number-icon{width:42px;height:42px;display:grid;place-items:center;background:var(--hc-blue-soft);color:var(--hc-ui-action);border-radius:12px;font-size:.82rem;font-weight:800}\nhtml[data-hc-academy][data-academy-theme=dark] .hc-number-icon{color:#9bcfff}\nhtml[data-hc-academy] .hc-plan-value{font-size:1.55rem;font-weight:800;line-height:1.35}\nhtml[data-hc-academy] .hc-plan-value small{font-size:.78rem;color:var(--hc-muted)}\nhtml[data-hc-academy] .hc-plan-card .hc-academy-button{margin-top:auto}\nhtml[data-hc-academy] .hc-faq-grid{display:grid;gap:.75rem}\nhtml[data-hc-academy] .hc-faq-grid details{background:var(--hc-card);border:1px solid var(--hc-border);border-radius:1rem;padding:1rem}\nhtml[data-hc-academy] .hc-faq-grid summary{font-weight:750;cursor:pointer}\nhtml[data-hc-academy] .hc-faq-grid p{margin:.65rem 0 0;color:var(--hc-muted);font-size:.9rem}\nhtml[data-hc-academy] .hc-academy-cta{display:flex;align-items:center;justify-content:space-between;gap:1.5rem;flex-wrap:wrap;background:#071a31;color:#e8f3ff;border-radius:1.5rem;padding:clamp(1.25rem,3vw,2rem);margin-top:2rem}\nhtml[data-hc-academy] .hc-academy-cta h2{color:white}\nhtml[data-hc-academy] .hc-academy-cta p{color:#b7c7da;margin:0}\nhtml[data-hc-academy] .hc-academy-cta .hc-academy-button{background:#fff;color:#071a31!important;border-color:#fff}\nhtml[data-hc-academy] .academyEcosystemFooter,html[data-hc-academy] body>footer{background:#071a31!important;color:#cbd5e1;padding:1.8rem 0;border-block-start:1px solid #24384f;font-size:.85rem}\nhtml[data-hc-academy] .academyEcosystemFooter strong{color:#fff}\nhtml[data-hc-academy] .academyEcosystemFooter a{color:#dbeafe!important}\nhtml[data-hc-academy][data-hc-academy-page=workspace] body{background:var(--hc-soft)!important}\nhtml[data-hc-academy] .academyWorkspace{display:grid;grid-template-columns:225px minmax(0,1fr);gap:1.25rem;align-items:start;padding-block:1.25rem;max-width:1280px}\nhtml[data-hc-academy] .academySidebar{position:sticky;top:1rem;max-height:calc(100vh - 2rem);overflow:auto;background:var(--hc-card);border:1px solid var(--hc-border);border-radius:1rem;padding:.7rem;box-shadow:none}\nhtml[data-hc-academy] .academySidebar nav{display:grid;gap:.15rem;margin-bottom:.65rem}\nhtml[data-hc-academy] .academySidebar h3{font-size:.72rem;letter-spacing:.035em;text-transform:uppercase;color:var(--hc-muted);padding:.45rem .55rem;margin:0}\nhtml[data-hc-academy] .academySidebar a{display:flex;min-height:44px;align-items:center;padding:.55rem .65rem;border-radius:.65rem;text-decoration:none;font-size:.84rem;font-weight:650;color:var(--hc-muted);border:1px solid transparent}\nhtml[data-hc-academy] .academySidebar a[aria-current=page]{background:var(--hc-blue-soft);color:var(--hc-ui-action);font-weight:750;border-color:var(--hc-border)}\nhtml[data-hc-academy][data-academy-theme=dark] .academySidebar a[aria-current=page]{color:#9bcfff}\nhtml[data-hc-academy] .academySidebar a:hover{background:var(--hc-soft)}\nhtml[data-hc-academy] .portal{min-width:0;padding-block:1.2rem;color:var(--hc-ui-ink)}\nhtml[data-hc-academy] .academyWorkspace .portal{padding:0}\nhtml[data-hc-academy] .portal .academyBanner{background:var(--hc-card)!important;border:1px solid var(--hc-border);border-radius:1.25rem;padding:clamp(1rem,3vw,1.75rem);color:var(--hc-ui-ink);box-shadow:none;margin:0 0 1.25rem}\nhtml[data-hc-academy] .academyBanner .tag{color:var(--hc-ui-action);font-size:.78rem;background:transparent;border:0;padding:0}\nhtml[data-hc-academy] .academyBanner h1{font-size:clamp(1.6rem,3vw,2.35rem);font-weight:800;line-height:1.25;letter-spacing:-.025em;color:var(--hc-ui-ink);margin:.3rem 0}\nhtml[data-hc-academy] .academyBanner p{color:var(--hc-muted);font-size:.95rem;line-height:1.6;margin:.35rem 0 1rem}\nhtml[data-hc-academy] .portal section{margin:1.25rem 0;min-width:0}\nhtml[data-hc-academy] .portal h1,html[data-hc-academy] .portal h2,html[data-hc-academy] .portal h3{color:var(--hc-ui-ink);overflow-wrap:anywhere;line-height:1.35;letter-spacing:-.015em}\nhtml[data-hc-academy] .portal h2{font-size:clamp(1.25rem,2vw,1.6rem);margin:0 0 .65rem}\nhtml[data-hc-academy] .portal h3{font-size:1.05rem;margin:.2rem 0 .5rem}\nhtml[data-hc-academy] .portal .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:.85rem;align-items:stretch}\nhtml[data-hc-academy] .portal article,html[data-hc-academy] .portal details,html[data-hc-academy] .portal fieldset{min-width:0;overflow-wrap:anywhere;border:1px solid var(--hc-border);border-radius:1rem;padding:1rem;background:var(--hc-card);box-shadow:none;color:var(--hc-ui-ink)}\nhtml[data-hc-academy] .portal article strong{font-size:clamp(1.25rem,2.5vw,1.85rem);font-weight:800}\nhtml[data-hc-academy] .portal p,html[data-hc-academy] .portal small{color:var(--hc-muted);line-height:1.65}\nhtml[data-hc-academy] .portal label{display:grid;gap:.35rem;color:var(--hc-ui-ink);font-size:.88rem;font-weight:650;margin:.6rem 0}\nhtml[data-hc-academy] .portal label:has(input[type=radio]),html[data-hc-academy] .portal label:has(input[type=checkbox]){display:flex;align-items:center;gap:.5rem}\nhtml[data-hc-academy] :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea){min-height:44px;max-width:100%;border:1px solid var(--hc-border);border-radius:.7rem;padding:.55rem .75rem;background:var(--hc-card);color:var(--hc-ui-ink);font:inherit;font-size:.9rem}\nhtml[data-hc-academy] input::placeholder{color:var(--hc-muted)}\nhtml[data-hc-academy] .portal :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea){width:100%;min-width:0}\nhtml[data-hc-academy] .portal table{max-width:100%;overflow-x:auto;border-collapse:separate;border-spacing:0;border:1px solid var(--hc-border);border-radius:.8rem;background:var(--hc-card)}\nhtml[data-hc-academy] .portal td,html[data-hc-academy] .portal th{padding:.65rem .75rem;border-block-end:1px solid var(--hc-border);text-align:start;font-size:.86rem}\nhtml[data-hc-academy] .portal progress{width:100%;height:.65rem;accent-color:var(--hc-ui-action);margin:.75rem 0}\nhtml[data-hc-academy] .portal pre{background:#071a31;color:#e8f3ff;border-radius:.8rem;padding:1rem;overflow:auto}\nhtml[data-hc-academy] .academyMobileNav{background:var(--hc-card);color:var(--hc-ui-ink);border-color:var(--hc-border)}\nhtml[data-hc-academy] .academyMobileNav a{color:var(--hc-ui-ink);font-size:.73rem}\nhtml[data-hc-academy][data-hc-academy-page=auth] body{background:var(--hc-soft)!important}\nhtml[data-hc-academy][data-hc-academy-page=auth] main{width:min(100% - 2rem,540px);margin:clamp(1.5rem,6vw,4rem) auto!important;background:var(--hc-card);border:1px solid var(--hc-border);border-radius:1.4rem;padding:clamp(1rem,4vw,2rem)!important;box-shadow:var(--hc-shadow)}\nhtml[data-hc-academy][data-hc-academy-page=auth] main form{padding:0;border:0;background:transparent;box-shadow:none}\nhtml[data-hc-academy][data-hc-academy-page=auth] main label{display:grid;gap:.35rem;margin:1rem 0;font-weight:650;color:var(--hc-ui-ink)}\nhtml[data-hc-academy][data-hc-academy-page=auth] main input{width:100%}\nhtml[data-hc-academy][data-hc-academy-page=auth] main form :is(button,.btn.primary){width:100%;min-height:44px;margin:.5rem 0;background:var(--hc-ui-action);color:#fff}\nhtml[data-hc-academy][data-hc-academy-page=auth] main [role=alert]:empty{display:none}\nhtml[data-hc-academy][data-hc-academy-page=auth] main [role=alert]:not(:empty){background:#fff1f2;color:#9f1239;border:1px solid #fecdd3;border-radius:.65rem;padding:.65rem;font-size:.86rem}\nhtml[data-hc-academy][data-hc-academy-page=learn] .hc-academy-brand-icon{display:inline-block}\nhtml[data-hc-academy][data-hc-academy-page=learn] :is(header,.bar){background:var(--hc-card);color:var(--hc-ui-ink);border-color:var(--hc-border)}\nhtml[data-hc-academy][data-hc-academy-page=learn] .btn.primary{background:var(--hc-ui-action);color:white}\n@media (hover:hover){html[data-hc-academy] :is(.hc-academy-card,.academyPathCard):hover{border-color:#9bbad1;box-shadow:var(--hc-shadow)}}\n@media(max-width:900px){html[data-hc-academy] .academyWorkspace{grid-template-columns:minmax(0,1fr)}html[data-hc-academy] .academySidebar{display:none}html[data-hc-academy] .academyHeader .academyNavigation{order:3;flex-basis:100%;justify-content:flex-start;overflow:visible}}\n@media(max-width:700px){html[data-hc-academy] .wrap,html[data-hc-academy] .hc-academy-wrap{width:calc(100% - 1.5rem)}html[data-hc-academy] .hc-hero-grid{grid-template-columns:minmax(0,1fr)}html[data-hc-academy] .hc-hero-preview{padding:1rem}html[data-hc-academy] .hc-feature-grid,html[data-hc-academy] .academyPathGrid,html[data-hc-academy] .academyTechGrid{grid-template-columns:minmax(0,1fr)}html[data-hc-academy] .academyNavGroup{flex:1 1 92px}html[data-hc-academy] .academyNavMenu{position:static;min-width:0;box-shadow:none}html[data-hc-academy] .academyHeader .bar{gap:.45rem}html[data-hc-academy] .hc-academy-brand-sub{display:none}html[data-hc-academy] :is(input,select,textarea){font-size:16px}}\n@media(prefers-reduced-motion:reduce){html[data-hc-academy] *,html[data-hc-academy] *::before,html[data-hc-academy] *::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}\n\nhtml[data-hc-academy] .hc-header-actions{display:flex;align-items:center;gap:.35rem;flex-wrap:nowrap}\nhtml[data-hc-academy] .hc-mobile-menu{display:none;border:0;margin:0;padding:0;background:transparent}\nhtml[data-hc-academy] .hc-mobile-menu summary{display:grid;place-items:center;min-width:44px;min-height:44px;border:1px solid var(--hc-border);border-radius:.7rem;background:var(--hc-card);cursor:pointer;list-style:none}\nhtml[data-hc-academy] .hc-mobile-menu summary::-webkit-details-marker{display:none}\nhtml[data-hc-academy] .hc-mobile-menu .academyNavigation{position:absolute;inset-inline:0;top:100%;z-index:40;padding:1rem;background:var(--hc-card);border-block-end:1px solid var(--hc-border);box-shadow:var(--hc-shadow);display:grid;grid-template-columns:minmax(0,1fr)}\nhtml[data-hc-academy] .hc-mobile-menu:not([open]) .academyNavigation{display:none}\nhtml[data-hc-academy] .hc-mobile-menu .academyNavGroup{min-width:0}\nhtml[data-hc-academy] .hc-mobile-menu .academyNavMenu{position:static;box-shadow:none}\n@media(max-width:900px){html[data-hc-academy] .academyHeader .hc-desktop-navigation{display:none}html[data-hc-academy] .hc-mobile-menu{display:block}html[data-hc-academy] .hc-header-cta{display:none}html[data-hc-academy] .academyHeader .bar{flex-wrap:nowrap;min-width:0}html[data-hc-academy] .hc-header-actions{flex-shrink:0}html[data-hc-academy] .hc-header-actions .academyLanguage button{min-width:30px;padding:.35rem;font-size:.68rem}html[data-hc-academy] .hc-academy-brand{min-width:0;flex-shrink:1}html[data-hc-academy] .hc-academy-brand-text{font-size:.84rem}html[data-hc-academy] .hc-academy-brand-icon{width:32px;height:32px}}\n@media(max-width:350px){html[data-hc-academy] .hc-academy-brand-text{font-size:.72rem}html[data-hc-academy] .hc-header-actions{gap:.15rem}}\n\nhtml[data-hc-academy] .hc-skip-link{position:absolute;top:0;inset-inline-start:1rem;z-index:60;padding:.6rem 1rem;background:var(--hc-card);color:var(--hc-ui-ink);border:1px solid var(--hc-border);border-radius:.7rem;transform:translateY(-200%)}html[data-hc-academy] .hc-skip-link:focus{transform:none}";

// The skip link is visually hidden until keyboard focus.


export const academyRedesignCSS=baseAcademyRedesignCSS+`
.hc-release-course-list{display:grid;gap:1rem}
.hc-release-course{min-width:0;border:1px solid var(--hc-border);border-radius:20px;background:var(--hc-card);padding:clamp(1rem,3vw,1.6rem)}
.hc-release-course-head{display:flex;align-items:flex-start;gap:1rem}
.hc-release-course-head .hc-number-icon{flex:none}
.hc-release-course-head h3,.hc-release-track h4{margin:0;color:var(--hc-ui-ink);font-size:1.12rem;overflow-wrap:anywhere}
.hc-release-course-head p,.hc-release-track p{margin:.35rem 0 0;color:var(--hc-muted);overflow-wrap:anywhere}
.hc-release-track-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:.65rem;margin-block-start:1rem}
.hc-release-track{display:flex;gap:.75rem;align-items:flex-start;padding:1rem;background:var(--hc-soft);border-radius:12px;min-width:0}
.hc-release-track-id{font:700 .8rem/1.5 system-ui;color:var(--hc-muted);flex:none}
.hc-release-count{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:.5rem 1rem;background:var(--hc-soft);border-radius:14px;padding:1rem;color:var(--hc-ui-ink)}
.hc-release-count strong{font-size:2rem;line-height:1.2}
.hc-release-preview-steps{display:grid;gap:.5rem}
.hc-release-preview-steps span{padding:.7rem;border:1px solid var(--hc-border);border-radius:10px;font-weight:650;color:var(--hc-ui-ink)}
.hc-release-notice{padding:.75rem 1rem;background:var(--hc-card);border:1px solid var(--hc-border);border-inline-start:3px solid var(--hc-accent,#0c81bc);border-radius:12px;overflow-wrap:anywhere}
/* Operational overview: live and draft data stay visually separate. */
.hc-owner-console{display:grid;gap:1rem;min-width:0}
.hc-owner-heading{display:flex;justify-content:space-between;gap:1rem;align-items:end;flex-wrap:wrap}
.hc-owner-heading h1{font-size:clamp(1.75rem,3vw,2.45rem);margin:.35rem 0;letter-spacing:-.035em}
.hc-owner-heading p{margin:.2rem 0}
.hc-owner-heading-date{padding:.55rem .8rem;background:var(--hc-card);border:1px solid var(--hc-border);border-radius:10px;font-size:.84rem;color:var(--hc-muted)}
.hc-owner-priority{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:1rem}
.hc-owner-primary,.hc-owner-rollout{min-width:0;border:1px solid var(--hc-border);border-radius:18px;padding:clamp(1rem,2.5vw,1.5rem);display:grid;gap:.6rem;align-content:start}
.hc-owner-primary{background:linear-gradient(135deg,#071a31,#114d77);color:#f6fbff}
html[data-hc-academy] .portal .hc-owner-primary :is(h2,p,strong){color:#f6fbff}
.hc-owner-primary .hc-hero-pill{justify-self:start;background:#ffffff1c;color:white;border-color:#ffffff44}
.hc-owner-primary-value{display:flex;gap:.65rem;align-items:baseline;flex-wrap:wrap}
.hc-owner-primary-value strong{font-size:clamp(2.5rem,5vw,4rem);line-height:1}
.hc-owner-primary .btn,.hc-owner-rollout .btn{justify-self:start}
.hc-owner-rollout{background:var(--hc-card)}
.hc-owner-rollout .hc-hero-pill{justify-self:start}
.hc-owner-draft-counts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.hc-owner-draft-counts>div,.hc-owner-metrics article{display:grid;gap:.4rem;border-radius:12px;background:var(--hc-soft);border:1px solid var(--hc-border);padding:.75rem;min-width:0}
.hc-owner-draft-counts strong{font-size:1.45rem;line-height:1.15}
.hc-owner-draft-counts span,.hc-owner-metrics span{font-size:.78rem;color:var(--hc-muted);overflow-wrap:anywhere}
.hc-owner-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.65rem}
html[data-hc-academy] .portal .hc-owner-console section{margin:0}
.hc-owner-modules{display:grid;gap:.9rem}
.hc-owner-group{background:var(--hc-card);border:1px solid var(--hc-border);border-radius:17px;padding:1rem}
.hc-owner-module-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}
.hc-owner-module{display:grid;grid-template-columns:36px minmax(0,1fr) auto;align-items:start;gap:.75rem;padding:.85rem;border:1px solid var(--hc-border);border-radius:11px;text-decoration:none;background:var(--hc-soft);min-width:0}
.hc-owner-module>span:nth-child(2){display:grid;gap:.35rem}
.hc-owner-module strong{font-size:.96rem;color:var(--hc-ui-ink);overflow-wrap:anywhere}
.hc-owner-module small{font-size:.8rem;color:var(--hc-muted);overflow-wrap:anywhere}
.hc-owner-module-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:9px;background:var(--hc-blue-soft);color:var(--hc-ui-ink);font:700 1.1rem/1 system-ui}
@media(max-width:850px){.hc-owner-priority{grid-template-columns:1fr}.hc-owner-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.hc-owner-module-grid{grid-template-columns:1fr}.hc-owner-group{padding:.75rem}.hc-owner-module{padding:.65rem}.hc-owner-draft-counts>div{padding:.55rem}}
html[data-hc-academy][data-hc-academy-page=auth] .hc-auth-layout{width:min(100% - 2rem,1040px);max-width:1040px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0;padding:0!important;background:var(--hc-card);border-radius:22px;overflow:hidden}
.hc-auth-welcome{background:linear-gradient(135deg,#071a31,#0b4674);color:#f7fcff;display:flex;flex-direction:column;align-items:flex-start;gap:.9rem;padding:clamp(1.4rem,4vw,2.8rem)}
.hc-auth-welcome h1{font-size:clamp(1.65rem,3vw,2.55rem);line-height:1.25;letter-spacing:-.03em;color:#f7fcff;margin:0}
.hc-auth-kicker{font-size:.8rem;color:#c7e7fb;font-weight:700}
.hc-auth-welcome p{color:#c7e7fb;line-height:1.65;margin:0}
.hc-auth-points{display:grid;gap:.65rem;width:100%;margin:.4rem 0}
.hc-auth-points span{display:flex;align-items:center;gap:.6rem;border:1px solid #ffffff38;border-radius:11px;padding:.75rem}
.hc-auth-private{font-size:.8rem;margin-block-start:auto!important}
.hc-auth-form-panel{padding:clamp(1.25rem,4vw,2.5rem);min-width:0;align-self:center}
.hc-auth-form-panel h2{font-size:clamp(1.65rem,3vw,2rem);margin:0 0 1.1rem;color:var(--hc-ui-ink)}
html[data-hc-academy] .hc-auth-header-actions{display:flex;align-items:center;gap:.4rem}
html[data-hc-academy] .hc-auth-header-actions .academyLanguage{display:flex}
@media(max-width:700px){
 html[data-hc-academy][data-hc-academy-page=auth] .hc-auth-layout{grid-template-columns:1fr;width:calc(100% - 1.5rem);margin-block:1.1rem!important}
 .hc-auth-welcome{padding:1.1rem;gap:.5rem}
 .hc-auth-welcome img{width:38px;height:38px}
 .hc-auth-welcome h1{font-size:1.5rem}
 .hc-auth-points,.hc-auth-private{display:none!important}
 .hc-auth-form-panel{padding:1.2rem}
}
html[data-hc-academy] .academyHeader .academyEcosystemBar{display:block!important;position:static!important;inset:auto!important;box-shadow:none!important;border-radius:0!important;padding:0!important}
html[data-hc-academy] .academyHeader .academyEcosystemBar .wrap{display:flex!important;flex-wrap:wrap;gap:.15rem;align-items:center;justify-content:flex-start}
html[data-hc-academy] .academyHeader .academyEcosystemBar a{flex:none;min-height:40px;padding:.3rem .65rem;color:var(--hc-muted)}
html[data-hc-academy] .academyHeader .academyEcosystemBar a[aria-current=true]{color:var(--hc-ui-action)}
html[data-hc-academy][data-academy-theme=dark] .academyHeader .academyEcosystemBar a[aria-current=true]{color:#9bcfff}
html[data-hc-academy] .academyEcosystemFooter nav{display:flex!important;position:static!important;inset:auto!important;background:none!important;padding:0!important;box-shadow:none!important;border-radius:0!important}
html[data-hc-academy] .hc-academy-sidebar nav{position:static;inset:auto;background:transparent;padding:0;border-radius:0;box-shadow:none}
html[data-hc-academy] .portal :is(.hc-dashboard-heading,.hc-ide-heading,.hc-owner-heading){position:static;background:transparent!important;color:var(--hc-ui-ink);border:0;box-shadow:none;z-index:auto;padding:.2rem 0}
html[data-hc-academy] .portal :is(.hc-dashboard-heading,.hc-ide-heading,.hc-owner-heading) :is(h1,p){color:var(--hc-ui-ink)}
html[data-hc-academy] .portal :is(.hc-dashboard-heading,.hc-ide-heading,.hc-owner-heading) p{color:var(--hc-muted)}
html[data-hc-academy] .hc-side-mobile summary{color:var(--hc-ui-ink)!important}
html[data-hc-academy] .hc-mobile-menu summary,html[data-hc-academy] .hc-theme-button{color:var(--hc-ui-ink)}
html[data-hc-academy] .academyMobileNav{inset: auto 0 0;border-radius:0;padding-block:.25rem calc(.25rem + env(safe-area-inset-bottom,0px));box-shadow:0 -3px 16px #071a3110}
@media(max-width:900px){
 html[data-hc-academy] .academyHeader .hc-academy-brand-sub{display:block!important;font-size:.7rem;line-height:1.1;color:var(--hc-muted)}
 html[data-hc-academy] .academyHeader .hc-academy-brand-text{line-height:1.1;white-space:nowrap}
 html[data-hc-academy] .academyHeader .hc-academy-brand{gap:.4rem}
}
@media(max-width:350px){
 html[data-hc-academy] .academyHeader .academyEcosystemBar .wrap{gap:0}
 html[data-hc-academy] .academyHeader .academyEcosystemBar a{font-size:.72rem;padding:.25rem .5rem}
 html[data-hc-academy] .academyHeader .hc-academy-brand-text{font-size:.7rem}
 html[data-hc-academy] .academyHeader .hc-academy-brand-icon{width:27px;height:27px}
}
 html[data-hc-academy] .portal :is(.hc-dashboard-continue,.hc-dashboard-time,.hc-owner-primary,.hc-owner-rollout){padding:clamp(1rem,3vw,1.65rem)!important}
html[data-hc-academy] .portal .hc-owner-group{padding:clamp(.9rem,2vw,1.2rem)!important}
html[data-hc-academy] .portal .hc-ide-frame{padding:0!important}
html[data-hc-academy] .portal .hc-dashboard-continue .hc-learn-btn.primary{background:#fff;color:#075d99;border-color:#fff}
html[data-hc-academy] .portal .hc-dashboard-continue .hc-learn-btn:not(.primary){background:transparent;color:#fff;border-color:#b1d5f4}
html[data-hc-academy] .portal .hc-dashboard-progress-row progress{appearance:none;-webkit-appearance:none;border:0;height:.55rem;border-radius:999px;background:#ffffff30;overflow:hidden}
html[data-hc-academy] .portal .hc-dashboard-progress-row progress::-webkit-progress-bar{background:#ffffff30;border-radius:999px}
html[data-hc-academy] .portal .hc-dashboard-progress-row progress::-webkit-progress-value{background:#73e4ff;border-radius:999px}
html[data-hc-academy] .portal .hc-dashboard-progress-row progress::-moz-progress-bar{background:#73e4ff;border-radius:999px}
html[data-hc-academy][data-hc-workspace=owner] .portal>section:not(.academyBanner),
html[data-hc-academy][data-hc-workspace=student] .portal>section:not(.academyBanner){background:var(--hc-card);border:1px solid var(--hc-border);border-radius:16px;padding:clamp(1rem,2vw,1.35rem);min-width:0}
html[data-hc-academy] .academyWorkspace .portal>section .grid{margin-block-start:.9rem}
html[data-hc-academy] .academyWorkspace .portal>section form:not(.academyLanguage){padding:clamp(.8rem,2vw,1.1rem);border-radius:12px;border:1px solid var(--hc-border);background:var(--hc-soft)}
html[data-hc-academy] .academyWorkspace .portal>section form fieldset{border:1px solid var(--hc-border);background:var(--hc-card)}
html[data-hc-academy] .academyWorkspace .portal .grid article:has(>form){display:grid;align-content:start;gap:.5rem}
html[data-hc-academy] .portal :is(.hc-learn-panel,.hc-reader-body,.hc-reader-session){min-width:0}
html[data-hc-academy] .portal .hc-learn-panel{padding:clamp(.95rem,2.5vw,1.35rem)}
html[data-hc-academy] .academyMobileNav a{padding:.25rem;line-height:1.15}
html[data-hc-academy] .academyMobileNav a svg{width:19px;height:19px}
html[data-hc-academy] .academyMobileNav a span{font-size:.68rem;line-height:1.1}
 html[data-hc-academy] .portal .hc-owner-directory-search form{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:end;gap:.55rem}
html[data-hc-academy] .portal .hc-owner-directory-search label{margin:0}
.hc-owner-student-list{display:grid;gap:.65rem}
html[data-hc-academy] .portal .hc-owner-student-row{display:grid;grid-template-columns:42px minmax(0,1fr) minmax(0,1fr) auto;gap:.75rem;align-items:center;background:var(--hc-card);padding:1rem}
.hc-owner-avatar{width:42px;height:42px;display:grid;place-items:center;border-radius:11px;background:var(--hc-blue-soft);color:var(--hc-ui-ink);font-size:1.2rem;font-weight:800}
.hc-owner-student-identity{min-width:0}
.hc-owner-student-meta{display:grid;gap:.2rem}
.hc-owner-student-meta p{margin:.15rem 0;font-size:.85rem}
.hc-owner-student-actions{display:grid;gap:.5rem;justify-items:start}
html[data-hc-academy] .portal .hc-owner-composer{padding:.65rem 1rem;background:var(--hc-soft)}
html[data-hc-academy] .portal .hc-owner-composer summary{min-height:44px;display:flex;align-items:center;justify-content:space-between;font-weight:750;cursor:pointer;list-style:none}
html[data-hc-academy] .portal .hc-owner-composer summary:after{content:'+';font-size:1.35rem}
html[data-hc-academy] .portal .hc-owner-composer[open] summary:after{content:'−'}
html[data-hc-academy] .portal .hc-owner-composer form{margin:.6rem 0 0}
.hc-support-grid{display:grid;grid-template-columns:minmax(220px,.8fr) minmax(0,1.4fr);gap:.75rem;align-items:start}
html[data-hc-academy] .portal .hc-support-inbox,html[data-hc-academy] .portal .hc-support-conversation{display:grid;gap:.6rem;padding:1rem;min-width:0}
[data-support-list]{display:grid;gap:.45rem}
html[data-hc-academy] .portal [data-support-list] button{width:100%;justify-content:flex-start;text-align:start;overflow-wrap:anywhere;white-space:normal}
[data-support-messages]{display:grid;gap:.55rem;min-height:100px}
html[data-hc-academy] .portal .hc-support-message{max-width:88%;justify-self:start;border:1px solid var(--hc-border);border-radius:14px;padding:.75rem;background:var(--hc-soft);color:var(--hc-ui-ink);white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
html[data-hc-academy] .portal .hc-support-staff{background:var(--hc-blue-soft);justify-self:end}
@media(max-width:800px){
 html[data-hc-academy] .portal .hc-owner-student-row{grid-template-columns:36px minmax(0,1fr);gap:.6rem}
 .hc-owner-student-meta,.hc-owner-student-actions{grid-column:2}
 .hc-owner-student-actions{justify-items:stretch}
 .hc-owner-avatar{width:36px;height:36px}
 .hc-support-grid{grid-template-columns:1fr}
}
@media(max-width:500px){html[data-hc-academy] .portal .hc-owner-directory-search form{grid-template-columns:1fr 1fr}html[data-hc-academy] .portal .hc-owner-directory-search form label{grid-column:1/-1}}
 html[data-hc-academy] .portal .hc-notification-heading{display:flex;align-items:end;justify-content:space-between;gap:1rem;flex-wrap:wrap;position:static;background:transparent!important;border:0;color:var(--hc-ui-ink);box-shadow:none}
html[data-hc-academy] .portal .hc-notification-heading h1{font-size:clamp(1.75rem,3vw,2.4rem);margin:.25rem 0}
.hc-notifications{display:grid;gap:.9rem;min-width:0}
html[data-hc-academy] .portal .hc-notifications section{margin:0;padding:1rem;min-width:0;background:var(--hc-card);border:1px solid var(--hc-border);border-radius:16px}
html[data-hc-academy] .portal .hc-notification-announcement{background:var(--hc-blue-soft)!important}
html[data-hc-academy] .portal .hc-notification-item{display:flex;align-items:start;gap:.75rem;border:0;border-block-start:1px solid var(--hc-border);border-radius:0;padding:.9rem .25rem}
.hc-notification-item>div{min-width:0}
.hc-notification-item p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 .35rem}
.hc-notification-icon{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--hc-blue-soft);color:var(--hc-ui-ink)}
.hc-notification-empty{text-align:center;padding:1.3rem;color:var(--hc-muted)}
 /* Workspace 2.0: fixed layout roles, static footer, compact responsive navigation. */
html[data-hc-academy] { --hc-ui-radius:18px; --hc-accent:#0c81bc; --hc-ui-action:#075d99; }
html[data-hc-academy]:not([data-hc-classic]) body { min-height:100dvh; display:flex;flex-direction:column; }
html[data-hc-academy]:not([data-hc-classic]) body > .academyEcosystemFooter {
 position:relative!important; inset:auto!important; z-index:auto!important; margin-block-start:auto;
 display:block; inline-size:100%; block-size:auto!important; flex:none; overflow:visible;
}
html[data-hc-academy] .academyEcosystemFooter .wrap{display:flex;gap:1.5rem;justify-content:space-between;flex-wrap:wrap}
html[data-hc-academy] .academyEcosystemFooter nav{display:flex;flex-wrap:wrap;gap:.65rem 1rem}
html[data-hc-academy] .academyEcosystemFooter a{display:inline-flex;align-items:center;min-height:44px}
html[data-hc-academy] .academyHeader{flex:none}
html[data-hc-academy] .academyWorkspace{width:min(100% - 2rem,1440px);grid-template-columns:230px minmax(0,1fr);gap:1.4rem;flex:1}
html[data-hc-academy] .hc-side-heading{padding:.55rem .6rem .85rem;border-block-end:1px solid var(--hc-border);margin-block-end:.65rem}
html[data-hc-academy] .hc-academy-sidebar{border-radius:17px;padding:.7rem;max-height:calc(100dvh - 2rem);background:var(--hc-card)}
html[data-hc-academy] .hc-academy-sidebar a{gap:.65rem;min-height:44px;color:var(--hc-muted);font-weight:650}
html[data-hc-academy] .hc-academy-sidebar a svg{flex:none}
html[data-hc-academy] .hc-academy-sidebar a[aria-current=page]{border:0;border-inline-start:3px solid var(--hc-accent);color:var(--hc-ui-ink);background:var(--hc-blue-soft)}
html[data-hc-academy] .hc-side-mobile{display:none}
html[data-hc-academy] .academyWorkspace>.portal{display:grid;align-content:start;gap:1rem}
html[data-hc-academy] .academyWorkspace>.portal>section{margin:0;min-width:0}
html[data-hc-academy] .portal :is(.btn,.hc-learn-btn,.academyAction){min-height:44px;border-radius:10px;padding:.6rem .95rem;font-weight:700;box-shadow:none}
html[data-hc-academy] .portal :is(.btn,.hc-learn-btn):not(.primary){background:var(--hc-card);border:1px solid var(--hc-border);color:var(--hc-ui-ink)}
html[data-hc-academy] .portal :is(.btn,.hc-learn-btn).primary{color:#fff;background:var(--hc-ui-action);border:1px solid var(--hc-ui-action)}
html[data-hc-academy] .portal button:disabled{opacity:.55;cursor:not-allowed}
html[data-hc-academy] .portal [hidden]{display:none!important}
html[data-hc-academy] .portal .academyBanner{background:linear-gradient(125deg,var(--hc-card),var(--hc-blue-soft))!important;border-radius:20px;min-height:0;margin:0;box-shadow:none}
html[data-hc-academy] .portal table{display:block;max-width:100%;overflow-x:auto}
html[data-hc-academy] .portal form{min-width:0;max-width:100%}
html[data-hc-academy] .portal .grid>article{border-radius:14px}
html[data-hc-academy] .portal .grid>article>.btn{align-self:start}
html[data-hc-academy] .academyMobileNav a{display:grid;place-items:center;align-content:center;gap:.18rem;min-height:52px}
html[data-hc-academy] .academyMobileNav a[aria-current=page]{background:var(--hc-blue-soft);color:var(--hc-ui-action);border-radius:10px}
html[data-hc-academy][data-academy-theme=dark] .academyMobileNav a[aria-current=page]{color:#9bcfff}
@media(max-width:900px){
 html[data-hc-academy] .academyWorkspace{width:calc(100% - 1.5rem);grid-template-columns:minmax(0,1fr);gap:.75rem;padding-block:.85rem}
 html[data-hc-academy] .hc-academy-sidebar{display:block;position:relative;inset:auto;max-height:none;overflow:visible;padding:.45rem;border-radius:12px}
 html[data-hc-academy] .hc-side-desktop,html[data-hc-academy] .hc-side-heading{display:none}
 html[data-hc-academy] .hc-side-mobile{display:block;margin:0;padding:.15rem;border:0}
 html[data-hc-academy] .hc-side-mobile summary{display:flex;align-items:center;gap:.6rem;min-height:44px;padding:.4rem .65rem;list-style:none;cursor:pointer;font-weight:700}
 html[data-hc-academy] .hc-side-mobile summary:after{content:'+';margin-inline-start:auto}
 html[data-hc-academy] .hc-side-mobile[open] summary:after{content:'−'}
 html[data-hc-academy] .hc-side-mobile:not([open]) nav{display:none}
 html[data-hc-academy] .hc-side-mobile[open] nav{padding-block:.35rem;border-block-start:1px solid var(--hc-border)}
 html[data-hc-academy] .academyWorkspace>.portal{gap:.75rem}
 html[data-hc-academy] body:has(.academyMobileNav){padding-block-end:calc(66px + env(safe-area-inset-bottom,0px));}
 html[data-hc-academy] body>.academyEcosystemFooter{margin-block-end:0}
}

/* Compact public/compatibility presentation, scoped outside the Studio shell. */
html[data-hc-academy]:not([data-hc-studio]){font-size:14px;--hc-ui-radius:10px}
html[data-hc-academy]:not([data-hc-studio]):not([data-academy-theme=dark]){--hc-bg:#f5f7fa;--hc-card:#fff;--hc-ui-ink:#182237;--hc-muted:#526176;--hc-border:#dbe2eb;--hc-ui-line:#dbe2eb;--hc-soft:#f0f3f7;--hc-ui-panel:#f0f3f7;--hc-blue-soft:#eaf0fa;--hc-ui-action:#394b93;--hc-ui-action-hover:#2e3e7d;--hc-shadow:0 3px 12px #18223706}
html[data-hc-academy]:not([data-hc-studio]) .portal :is(.btn,.hc-learn-btn,.academyAction){min-height:40px;padding:.35rem .65rem;border-radius:7px}
html[data-hc-academy]:not([data-hc-studio]) .portal :is(input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea){min-height:40px;padding:.35rem .55rem}
html[data-hc-academy]:not([data-hc-studio]) .portal .grid{gap:.6rem}
html[data-hc-academy]:not([data-hc-studio]) .portal .grid>article{padding:.8rem;border-radius:9px}
@media(max-width:900px){html[data-hc-academy]:not([data-hc-studio]) .portal :is(input,select,textarea){font-size:16px}html[data-hc-academy]:not([data-hc-studio]) .academyWorkspace{width:calc(100% - 1rem);gap:.5rem;padding-block:.5rem}}

/* Scoped checkout surfaces: no change to payment routes, methods, or policies. */
html[data-hc-academy] .hc-academy-billing{display:grid;gap:1rem;min-width:0}
html[data-hc-academy] .hc-academy-billing .hc-billing-header{border:1px solid var(--hc-border);background:var(--hc-card);padding:1rem;border-radius:12px}
html[data-hc-academy] .hc-academy-billing .hc-billing-header h2{margin:.35rem 0;font-size:1.55rem}
html[data-hc-academy] .hc-academy-billing .hc-billing-eyebrow{display:flex;align-items:center;gap:.45rem;font-size:.8rem;font-weight:700}
html[data-hc-academy] .hc-academy-billing .hc-billing-icon{width:1.2rem;height:1.2rem;flex:none}
html[data-hc-academy] .hc-academy-billing .hc-billing-columns{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:1rem;align-items:start}
html[data-hc-academy] .hc-academy-billing .hc-billing-main{display:grid;gap:1rem;min-width:0}
html[data-hc-academy] .hc-academy-billing .hc-billing-plan{border-radius:12px;padding:1rem;background:linear-gradient(140deg,#2855c2,#17317e);color:#fff}
html[data-hc-academy] .hc-academy-billing .hc-billing-plan :is(h3,p,strong){color:#fff;margin:.35rem 0}
html[data-hc-academy] .hc-academy-billing .hc-billing-plan strong{font-size:1.6rem;font-variant-numeric:tabular-nums}
html[data-hc-academy] .hc-academy-billing .hc-billing-panel{min-width:0;border:1px solid var(--hc-border);background:var(--hc-card);padding:1rem;border-radius:12px}
html[data-hc-academy] .hc-academy-billing :is(.hc-billing-panel,.hc-billing-history)>h3{display:flex;gap:.5rem;align-items:center;margin:0 0 .75rem}
html[data-hc-academy] .hc-academy-billing .hc-billing-methods{display:grid;gap:.6rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))}
html[data-hc-academy] .hc-academy-billing .hc-billing-methods button{width:100%;min-height:44px}
html[data-hc-academy] .hc-academy-billing .hc-billing-history-grid{display:grid;gap:.75rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
html[data-hc-academy] .hc-academy-billing [data-payment-result][hidden]{display:none!important}
html[data-hc-academy] .hc-academy-billing [data-payment-result] :is(input,select,dd){max-width:100%;overflow-wrap:anywhere;min-width:0}
@media(max-width:760px){html[data-hc-academy] .hc-academy-billing .hc-billing-columns{grid-template-columns:minmax(0,1fr)}html[data-hc-academy] .hc-academy-billing .hc-billing-history-grid{grid-template-columns:minmax(0,1fr)}}
`+academyHeroAtmosphereCSS+`\nhtml[data-hc-academy] .hc-academy-billing .hc-paypal-mark{display:inline-block;vertical-align:middle;margin-inline-end:.45rem;background:#fff;border-radius:4px;padding:2px;box-sizing:content-box}\n`;

// The original encrypted shell's global mobile nav/header rules are deliberately
// overridden only for the new, presentation-owned surfaces.
