import { academySearchTitle, academySearchPositioning, academyFaqEntities } from './five-axis-content.mjs';
/** Indexable public academy surfaces only. No user records, grading data, account
 * identifiers, private curriculum, or arbitrary request parameters are serialized. */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const PUBLIC_SEO_PATHS=Object.freeze(['/','/courses','/about','/practice','/pricing']);
const brand='Harrab Cloud Academy';
const pages=Object.freeze({
 '/':{
  ar:['أكاديمية Harrab Cloud | تعلّم بايثون والبرمجة من الصفر','تعلّم Python بالعربية والإنجليزية عبر دروس منظمة وتمارين عملية ومختبر برمجة في المتصفح، وتابع تقدمك ومشاريعك في أكاديمية Harrab Cloud.'],
  en:['Harrab Cloud Academy | Learn Python in Arabic and English','Learn Python from the fundamentals with structured lessons, practical exercises, a browser-based coding workspace and learning progress in Arabic and English.']
 },
 '/courses':{
  ar:['دورات بايثون ومسارات تعلّم البرمجة | Harrab Cloud Academy','استكشف مسار تعلّم بايثون: وحدات منظمة، مفاهيم البرمجة، التطبيق العملي والتقييمات ضمن منهج الأكاديمية.'],
  en:['Python Courses and Learning Paths | Harrab Cloud Academy','Explore structured Python learning paths, course modules, coding practice and assessments in the Academy curriculum.']
 },
 '/about':{
  ar:['عن أكاديمية Harrab Cloud | تعلّم البرمجة عبر الإنترنت','تعرّف إلى أكاديمية Harrab Cloud، منصة تعليم البرمجة التي تجمع بين الشرح والتطبيق ومتابعة التقدم ضمن منظومة Harrab Cloud.'],
  en:['About Harrab Cloud Academy | Online Python Learning','Discover Harrab Cloud Academy, a programming education platform combining structured reading, practice and progress tracking within the Harrab Cloud ecosystem.']
 },
 '/pricing':{
  ar:['خطط وأسعار الأكاديمية | Harrab Cloud Academy','راجع الخطط التعليمية المنشورة والمعتمدة وأسعار العضوية في أكاديمية Harrab Cloud.'],
  en:['Academy Plans and Pricing | Harrab Cloud Academy','Review published learning plans and owner-managed membership prices at Harrab Cloud Academy.']
 },
 '/practice':{
  ar:['تمارين بايثون مجانية للمبتدئين | Harrab Cloud Academy','جرّب تمارين توقع مخرجات Python مع تغذية راجعة مباشرة في متصفحك، دون تسجيل الدخول أو إرسال إجاباتك.'],
  en:['Free Python Practice Exercises | Harrab Cloud Academy','Try beginner Python output-prediction questions with immediate browser-only feedback, without signing in or uploading answers.']
 }
});
const localeOf=v=>v==='en'?'en':'ar';
const pathOf=v=>{if(!PUBLIC_SEO_PATHS.includes(v))throw Error('PUBLIC_SEO_PATH_NOT_ALLOWED');return v};
const originOf=v=>{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('PUBLIC_SEO_ORIGIN_INVALID');return u.origin};
export function publicLocalePath(path,locale){return pathOf(path)+'?lang='+localeOf(locale)}
export function publicSeoUrl(origin,path,locale){return originOf(origin)+publicLocalePath(path,locale)}
// Maintenance and a concealed catalogue do not advertise unavailable course pages.
export function publicIndexPaths(runtime){
 if(!runtime?.enabled)return PUBLIC_SEO_PATHS;
 const settings=runtime.engine.settings;
 if(settings.availability==='maintenance')return ['/practice'];
 if(settings.catalog!=='visible')return ['/','/about','/practice'];
 return PUBLIC_SEO_PATHS;
}
const alternateLinks=(origin,path,defaultLocale,element=false)=>['ar','en','x-default'].map(code=>{
 const href=publicSeoUrl(origin,path,code==='x-default'?defaultLocale:code);
 const attrs='rel="alternate" hreflang="'+code+'" href="'+esc(href)+'"';
 return element?'<xhtml:link '+attrs+'/>':'<link '+attrs+'>';
}).join('');
export function academySitemap(origin,paths=PUBLIC_SEO_PATHS,defaultLocale='ar'){
 const safe=[...new Set(paths)].filter(p=>PUBLIC_SEO_PATHS.includes(p));
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+safe.flatMap(path=>['ar','en'].map(locale=>'<url><loc>'+esc(publicSeoUrl(origin,path,locale))+'</loc>'+alternateLinks(origin,path,defaultLocale,true)+'</url>')).join('')+'</urlset>';
}
export function academyRobots(origin){
 // Authentication and noindex headers remain authoritative. Robots alone are not security.
 // Keep public HTML, favicon, styles and script assets crawlable, including ?lang= variants.
 const privatePaths=['/api/','/admin','/login','/register','/logout','/password/','/security/','/sessions/','/learn','/dashboard','/account','/settings','/profile','/u/','/verify-certificate','/certificates','/notifications','/achievements','/help','/ide','/lab','/study','/roadmap','/portfolio','/exams','/library','/reference','/challenges','/course.js','/app.js'];
 return 'User-agent: *\nAllow: /\n'+privatePaths.map(path=>'Disallow: '+path).join('\n')+'\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: Google-Extended\nDisallow: /\n\nSitemap: '+originOf(origin)+'/sitemap.xml\n';
}
const safeJson=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
export function academyMetadata(origin,path,locale,{indexable=true,visible=true,defaultLocale='ar'}={}){
 origin=originOf(origin);path=pathOf(path);locale=localeOf(locale);
 const search=academySearchTitle(path,locale);
 const [title,description]=visible||path==='/practice'?(search?[search.title,search.desc]:pages[path][locale]):locale==='en'?[brand+' | Programming education','Learn about Harrab Cloud Academy and its programming education platform. Current catalogue availability is controlled by the Academy owner.']:['أكاديمية Harrab Cloud | تعليم البرمجة','تعرّف إلى أكاديمية Harrab Cloud ومنصة تعليم البرمجة. تتحكم الإدارة في إتاحة المنهج العام.'];
 const url=publicSeoUrl(origin,path,locale);
 const tags='<title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><meta name="robots" content="'+(indexable?'index, follow':'noindex, follow')+'">';
 if(!indexable)return tags;
 const website={'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:brand,alternateName:['Academy Harrab','Harrab Academy','أكاديمية Harrab Cloud'],inLanguage:['ar','en'],publisher:{'@id':origin+'/#organization'}};
 const org={'@type':'Organization','@id':origin+'/#organization',url:origin+'/',name:brand,alternateName:['Academy Harrab','أكاديمية Harrab Cloud'],logo:{'@type':'ImageObject',url:origin+'/academy-icon.svg'},parentOrganization:{'@type':'Organization',name:'Harrab Cloud',url:'https://harrab-cloud.space/','@id':'https://harrab-cloud.space/#organization'}};
 const page={'@type':'WebPage','@id':url+'#webpage',url,name:title,description,inLanguage:locale,isPartOf:{'@id':website['@id']},about:{'@id':org['@id']}};
 const graph=[website,org,page];
 if(visible){
  const service={'@type':'Service','@id':origin+'/#service',name:brand,url:publicSeoUrl(origin,'/',locale),description:academySearchPositioning(locale),provider:{'@id':org['@id']}};
  graph.push(service); page.about={'@id':service['@id']};
  if(path==='/'){page['@type']='FAQPage';page.mainEntity=academyFaqEntities(locale);}
  if(path==='/courses'){
   const course={'@type':'Course','@id':origin+'/courses#python-course',name:locale==='ar'?'مسار تعلم Python':'Python learning path',description,url,provider:{'@id':org['@id']},inLanguage:['ar','en']};
   page.mainEntity={'@id':course['@id']};graph.push(course);
  }
 }
 if(path!=='/')graph.push({'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:brand,item:publicSeoUrl(origin,'/',locale)},{'@type':'ListItem',position:2,name:title,item:url}]});
 return tags+'<link rel="canonical" href="'+esc(url)+'">'+alternateLinks(origin,path,defaultLocale)+'<meta property="og:type" content="website"><meta property="og:site_name" content="'+brand+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:image" content="'+esc(origin)+'/academy-icon.svg"><meta property="og:locale" content="'+(locale==='ar'?'ar_MA':'en_US')+'"><script type="application/ld+json">'+safeJson({'@context':'https://schema.org','@graph':graph})+'</script>';
}
/** GET links supplement the preference-saving POST form. Only fixed public
 * navigation and sign-in entry anchors are rewritten; no form or private URL. */
export function publicLocaleLinks(html,path,locale,origin){
 path=pathOf(path);locale=localeOf(locale);origin=originOf(origin);
 const indexable=new Set(PUBLIC_SEO_PATHS.concat('/login','/register'));
 html=html.replace(/href="([^"]+)"/g,(all,href)=>{
  // Metadata, canonical URLs, and external links remain unchanged except the
  // fixed Academy brand link to its own homepage.
  if(indexable.has(href))return 'href="'+href+'?lang='+locale+'"';
  if(href===origin+'/')return 'href="'+publicLocalePath('/',locale)+'"';
  return all;
 });
 const nav='<nav class="academySeoLanguages" aria-label="'+(locale==='en'?'Page language':'لغة الصفحة')+'"><a href="'+publicLocalePath(path,'ar')+'" hreflang="ar" lang="ar"'+(locale==='ar'?' aria-current="page"':'')+'>العربية</a><a href="'+publicLocalePath(path,'en')+'" hreflang="en" lang="en"'+(locale==='en'?' aria-current="page"':'')+'>English</a></nav>';
 return html.replace('</footer>',nav+'</footer>');
}

// Optional IndexNow ownership proof. The operator supplies a distinct public
// verification key. The route cannot read disk or return any other env value.
// No automatic external HTTP submission is made by the Academy.
export function indexNowProof(path,method,key){
 if(typeof key!=='string'||!/^[A-Za-z0-9-]{8,128}$/.test(key)||path!=='/'+key+'.txt')return null;
 if(!['GET','HEAD'].includes(method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
 return new Response(method==='HEAD'?null:key,{status:200,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}});
}
