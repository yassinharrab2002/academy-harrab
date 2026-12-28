export const locales=['ar','en']
export function localeOf(req,defaultLocale='ar'){
 const url=new URL(req.url)
 const requested=url.searchParams.get('lang')
 if(locales.includes(requested))return requested
 const cookie=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('academy_lang='))?.slice(13)
 return locales.includes(cookie)?cookie:locales.includes(defaultLocale)?defaultLocale:'ar'
}
export const direction=locale=>locale==='en'?'ltr':'rtl'
const dictionary={
 home:['الرئيسية','Home'],courses:['الدورات','Courses'],about:['عن الأكاديمية','About the academy'],dashboard:['لوحة التعلم','Dashboard'],study:['مركز الدراسة','Study hub'],library:['المكتبة','Library'],exams:['الاختبارات','Exams'],roadmap:['خارطة التعلم','Learning roadmap'],portfolio:['المشاريع','Projects'],certificates:['الشهادات','Certificates'],account:['الحساب','Account'],settings:['الإعدادات','Settings'],notifications:['الإشعارات','Notifications'],achievements:['الإنجازات','Achievements'],help:['المساعدة','Help'],login:['تسجيل الدخول','Sign in'],register:['إنشاء حساب','Create account'],logout:['تسجيل الخروج','Sign out'],security:['الأمان','Security'],admin:['الإدارة','Administration'],language:['اللغة','Language'],email:['البريد الإلكتروني','Email'],password:['كلمة المرور','Password'],forgot:['نسيت كلمة المرور؟','Forgot password?'],save:['حفظ','Save'],cancel:['إلغاء','Cancel'],loading:['جارٍ التحميل…','Loading…'],learning:['التعلم','Learning'],assessment:['التقييم','Assessment']
}
export function t(locale,key){
 const pair=dictionary[key]
 if(!pair)throw Error('Unknown translation key: '+key)
 return pair[locale==='en'?1:0]
}
const languagePaths=new Set(['/','/courses','/about','/practice','/login','/register','/logout','/dashboard','/profile','/learn','/study','/study/calendar','/roadmap','/challenges','/ide','/lab','/library','/reference','/portfolio','/exams','/certificates','/account','/settings','/notifications','/achievements','/help','/admin','/admin/overview','/admin/product/overview','/admin/product/analytics','/admin/product/security','/admin/product/lab','/admin/product/health','/admin/product/localization','/admin/product/curriculum-builder','/admin/product/notices','/admin/product/media-library','/admin/product/content-schedule','/admin/analytics','/admin/certificates','/admin/v2/overview','/admin/v2/students','/admin/v2/access','/admin/v2/plans','/admin/v2/curriculum-import','/admin/v2/releases','/admin/v2/activation','/admin/v2/subscriptions','/admin/v2/support','/admin/v2/platform-settings','/admin/v2/curriculum','/admin/v2/curriculum/node','/admin/v2/student','/admin/v2/access-preview','/admin/password-reset','/password/recover','/security/totp','/verify-certificate']);
const permittedQueries=Object.freeze({'/admin/product/content-schedule':['release'],'/verify-certificate':['token'],'/admin/product/curriculum-builder':['parent'],'/admin/product/localization':['page'],'/learn':['lesson'],'/lab':['project'],'/ide':['project'],'/reference':['id'],'/library':['q'],'/admin/v2/students':['q','limit','cursor'],'/admin/v2/student':['id'],'/admin/v2/curriculum':['q','page','nodePage'],'/admin/v2/curriculum/node':['id'],'/admin/v2/activation':['release'],'/admin/v2/access-preview':['uid','release']});
export function safeLanguageReturn(value){
 if(typeof value!=='string'||value.length>1024||!value.startsWith('/')||value.startsWith('//')||value.includes('\\')||/[\r\n\u0000]/.test(value))return '/';
 let url;try{url=new URL(value,'https://academy.invalid')}catch{return '/'}
 if(url.origin!=='https://academy.invalid'||!languagePaths.has(url.pathname)||url.hash)return '/';
 const permitted=permittedQueries[url.pathname]||[],query=new URLSearchParams();
 for(const [key,val] of url.searchParams){if(key==='lang')continue;if(!permitted.includes(key)||query.has(key)||val.length>400||/[\r\n\u0000]/.test(val))return '/';if(url.pathname==='/verify-certificate'&&key==='token'&&!/^[a-f0-9]{48}$/.test(val))return '/verify-certificate';query.append(key,val)}
 return url.pathname+(query.size?'?'+query.toString():'');
}
export function languageResponse(req){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin)return new Response('Forbidden',{status:403})
 return req.text().then(body=>{
 const form=new URLSearchParams(body),lang=form.get('lang')
 if(!locales.includes(lang))return new Response('Invalid language',{status:400})
 const destination=safeLanguageReturn(form.get('returnTo'));
 return new Response(null,{status:303,headers:{Location:destination,'Set-Cookie':'academy_lang='+lang+'; Path=/; Secure; SameSite=Lax; Max-Age=31536000','Cache-Control':'no-store'}})
 })
}
