import {productAuthCSS,productAuthScript} from './product/auth-ui.mjs';
import {renderContentSchedule,contentScheduleScript} from './product/content-schedule-ui.mjs';
import {MEDIA_LIMIT,readMediaLibrary,storeMedia,getMedia,deleteMedia} from './product/media-library.mjs';
import {renderMediaLibrary,mediaLibraryScript} from './product/media-library-ui.mjs';
import {ownerNotices,ownerNoticeAction,studentNotices,markNoticeRead} from './product/notices.mjs';
import {renderOwnerNotices,renderStudentNotices,noticesScript,noticesCSS} from './product/notices-ui.mjs';
import {referenceEnglish} from './product/reference-en.mjs';
import {readStudyCalendar,saveStudyCalendar,renderStudyCalendar,studyCalendarScript,studyCalendarCSS} from './product/study-calendar.mjs';
import {telemetryStatus,recordTelemetry,saveTelemetryPolicy} from './product/ide-telemetry.mjs';
import {readCurriculumBuilder,renderCurriculumBuilder,curriculumBuilderScript,curriculumBuilderCSS} from './product/curriculum-builder.mjs';
import {adminSections,readAdminProduct} from './product/admin-intelligence.mjs';
import {renderAdminProduct,adminProductCSS,adminTitles,ownerTelemetryScript} from './product/admin-intelligence-ui.mjs';
import {ownChallengeStatus,recordChallengePractice,renderDailyChallenge,challengeCSS,challengeScript} from './product/challenges.mjs';
import {renderLessonStudio,lessonStudioCSS,lessonStudioScript} from './product/lesson-studio.mjs';
import {ownIDEWorkspace,saveIDEWorkspace} from './product/ide-storage.mjs';
import {renderLocalIDE,ideScript,ideCSS} from './product/ide-ui.mjs';
import {ownDeveloperProfile,saveDeveloperProfile,publicDeveloperProfile} from './product/developer-profile.mjs';
import {renderPrivateCareer,renderPublicCareer,careerScript,careerCSS} from './product/developer-profile-ui.mjs';
import {readLearnerInsights} from './product/learner-insights.mjs';
import {renderProductDashboard,productDashboardCSS} from './product/learner-dashboard.mjs';
import {renderStudioOperations,studioOperationsScript} from './studio-operations.mjs';
import {studioCSS,studioScript} from './studio-shell.mjs';
import {brandMotionCSS,brandMotionScript} from './brand-motion.mjs';
import {renderSupport,supportScript} from './v2/support-ui.mjs'
import {activationReview,contentScheduleView,contentSchedulePreview,scheduleContentRelease,cancelContentSchedule,executeDueContentSchedule} from './v2/activation.mjs'
import {subscriptionState,requestSubscription,ownerSubscriptions,decideSubscription,ownerStudentControls} from './v2/subscriptions.mjs'
import {syncPaddleCatalog} from './v2/paddle-catalog-sync.mjs'
import {academyBillingPreference} from './v2/billing-preferences.mjs';
import {ownerAcademyPaddlePolicy} from './v2/paddle-owner-policy.mjs';
import {academyBillingEmailState,changeAcademyBillingEmail,renderAcademyBillingEmail} from './v2/billing-email.mjs';
import {academyBillingNoticeMessages} from './v2/billing-reminders.mjs';
import {studentPayments,ownerPaymentSettings,academyCheckoutAction,academyPaddleCheckoutAction,academyPaddleInvoice,academyPaddlePortal,academyPaddleRefundStatus,academyPaddleCreditNote,publicPaymentPricing} from './v2/payment-checkout.mjs'
import {renderStudentPayments,renderOwnerPaymentSettings,renderAcademyInvoice,academyPaymentScript} from './v2/payment-ui.mjs'
import {renderActivation,renderSubscription,renderOwnerSubscriptions,renderStudentControls,releaseControlScript} from './v2/release-control-ui.mjs'
import {ownNotes,saveStudyGoal,referenceAccess,scopedReferenceMark,studyToolsAccess,certificateState,issueActiveCertificate} from './v2/study-tools.mjs'
import {renderStudyHub,renderReferenceLibrary,renderCertificatePage,renderLearningAchievements,studyHubScript} from './v2/study-tools-ui.mjs'
import {activeLabPolicy} from './v2/active-tools.mjs'
import {activeLearningSummary,activeReaderCatalog,activeReaderLesson,activeReaderProgress} from './v2/active-learning.mjs'
import {reserveV2StudyLease} from './v2/study-lease.mjs'
import {publicReleaseModel,renderPublicRelease,renderAcademyPublicPricing} from './v2/public-runtime.mjs'
import {PUBLIC_SEO_PATHS,academyMetadata,academyRobots,academySitemap,publicIndexPaths,publicLocaleLinks,indexNowProof} from './public-seo.mjs';
import {academyLlms} from './five-axis-content.mjs';
import {readRuntimeConfig,learningRuntimeHeld,readAccessPreview} from './v2/runtime-access.mjs'
import {renderAccessPreview} from './v2/access-preview-ui.mjs'
import {projectId,projectView,projectOverview,activeProjectOverview,ownProject,ownDraft,recordProjectReview} from './v2/project-workspace.mjs'
import {renderProjectOverview,projectOverviewScript,renderProjectSession,projectSessionScript,projectCSS} from './v2/project-ui.mjs'
import {assessmentOverview,activeAssessmentOverview,startAssessment,submitAssessment} from './v2/assessment.mjs'
import {renderAssessmentCenter,assessmentScript,assessmentCSS} from './v2/assessment-ui.mjs'
import {renderPythonLab,pythonLabScript,pythonLabCSS} from './v2/lab-ui.mjs'
import {validateLessonId,projectLesson,readerCatalog,validateReaderProgress} from './v2/lesson-reader.mjs'
import {renderLessonReader,lessonReaderScript,lessonReaderCSS} from './v2/lesson-reader-ui.mjs'
import {readLearningModel} from './v2/student-learning.mjs'
import {renderStudentDashboard,renderLearningRoadmap,learningRoadmapScript,studentLearningCSS} from './v2/student-learning-ui.mjs'
import {curriculumImport} from './v2/curriculum-import.mjs'
import {renderCurriculumImport,curriculumImportScript} from './v2/curriculum-import-ui.mjs'
import {nativeTrackChoices,reviewRelease} from './v2/release-candidate.mjs'
import {renderReleaseReview,releaseReviewScript} from './v2/release-ui.mjs'
import {readPlatformSettings,savePlatformSettings} from './v2/platform-settings.mjs'
import {renderPlatformSettings,platformSettingsScript} from './v2/platform-settings-ui.mjs'
import {localeOf} from './i18n.mjs'
import {readAccessFoundation,renderAccessFoundationBody,draftEditorScript} from './v2/admin-access.mjs'
import {curriculumTrackChoices,saveDraftPolicy,DraftPolicyError} from './v2/draft-policy.mjs'
import {saveCommercialDraft,listCommercialDrafts} from './v2/commercial-plans.mjs'
import {renderCommercialPlans,commercialEditorScript} from './v2/commercial-ui.mjs'
import {saveEnrollmentReview} from './v2/enrollment-review.mjs'
import {readOwnerOverview,readStudentDirectory,readStudentReview} from './v2/owner-directory.mjs'
import {renderOwnerOverview,renderStudentDirectory,renderStudentReview,enrollmentReviewScript} from './v2/owner-ui.mjs'
import {currentLessonInventory,saveCurriculumDraft,reorderCurriculumDraft} from './v2/curriculum-draft.mjs'
import {readCurriculumOverview,readCurriculumNode} from './v2/curriculum-read.mjs'
import {renderCurriculumOverview,renderCurriculumNode,curriculumEditorScript} from './v2/curriculum-ui.mjs'
import {harrabBrandSvg,academyBrand,workspaceMenu,renderHomeBody,renderPublicBody,decorateAcademyDocument,academyRedesignCSS} from './academy-design.mjs'
import {ecosystemBar,ecosystemFooter,academyPathways,academyTechnology,academyPlatformCards,localPractice,practiceScript,academyEcosystemCSS} from './ecosystem-ui.mjs'
import {randomBytes} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const runQR=promisify(execFile)
import payload from './content.mjs'
const {assets,course:C}=payload
export const runDueContentSchedule=(db,now)=>executeDueContentSchedule(db,C,now);
const source=Object.fromEntries(C.parts.flat().map(l=>[l.id,l]))
const bilingualCourse=Object.keys(C.translations?.en?.lessons||{}).length===C.parts.flat().length&&C.parts.flat().length>0;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const base={title:'تعلّم بايثون',subtitle:'من الصفر إلى الاحتراف',description:'تعلّم البرمجة بالعربية من أول حرف إلى بناء تطبيقات الويب والخوادم. اكتب بايثون في المتصفح، وتتبع القيم خطوة بخطوة واختبر حلولك.',minutes:15,open:true}
const login='/login'
const shell=assets['index.html']
const orbit=assets['motion.js'].match(/<div class="universe".*?<\/i><\/div>/)[0]
const responsiveCSS=".academyWorkspace{display:grid;grid-template-columns:220px minmax(0,1fr);gap:1.5rem;align-items:start}.academySidebar{position:sticky;top:1rem;padding:1rem;border:1px solid #8885;border-radius:16px}.academySidebar a{display:block;padding:.7rem;border-radius:8px}.academySidebar a:hover,.academySidebar a:focus-visible{background:#8882}.academyWorkspace main{min-width:0}@media(max-width:900px){.academyWorkspace{grid-template-columns:minmax(0,1fr)}.academySidebar{display:none}}.academyMobileNav{display:none}@media(max-width:768px){.academyMobileNav{display:flex;position:fixed;inset-inline:0;bottom:0;z-index:110;background:Canvas;color:CanvasText;border-top:1px solid #8885;padding:.4rem .25rem calc(.4rem + env(safe-area-inset-bottom,0px));justify-content:space-around;gap:.15rem}.academyMobileNav a{display:flex;align-items:center;justify-content:center;flex:1;min-width:0;min-height:44px;text-align:center;font-size:.75rem;line-height:1.3;color:inherit;text-decoration:none}.academyMobileNav a:focus-visible{outline:2px solid currentColor}body:has(.academyMobileNav){padding-bottom:calc(72px + env(safe-area-inset-bottom,0px))}}.academyHeader .academyNavigation{display:flex;align-items:center;flex-wrap:wrap;gap:.75rem;overflow:visible}.academyNavGroup{position:relative}.academyNavGroup summary{cursor:pointer;padding:.6rem;list-style:revert}.academyNavMenu{position:absolute;inset-inline-start:0;top:100%;z-index:100;min-width:190px;background:Canvas;color:CanvasText;border:1px solid currentColor;border-radius:12px;padding:.5rem;box-shadow:0 8px 24px #0002}.academyNavMenu a{display:block;padding:.65rem;white-space:normal}.academyNavigation a:focus-visible,.academyNavGroup summary:focus-visible{outline:2px solid currentColor;outline-offset:3px}@media(max-width:768px){.academyHeader .academyNavigation{width:100%;gap:.4rem}.academyNavMenu{position:static;min-width:0;box-shadow:none}.academyNavGroup{flex:1 1 100px}}.referenceLayout{display:grid;grid-template-columns:minmax(180px,260px) minmax(0,1fr);gap:1.5rem}.referenceLayout aside{min-width:0}.referenceLayout aside a[aria-current=page]{font-weight:bold;text-decoration:underline}.referenceLayout article{min-width:0}@media(max-width:768px){.referenceLayout{grid-template-columns:minmax(0,1fr)}}html[data-academy-theme=dark]{color-scheme:dark}html[data-academy-theme=dark] body{background:#0b1220;color:#e2e8f0}html[data-academy-theme=dark] .portal article,html[data-academy-theme=dark] .portal details,html[data-academy-theme=dark] header{background:#172236;color:#e2e8f0;border-color:#334155}html[data-academy-theme=dark] .portal p{color:#cbd5e1}html[data-academy-theme=dark] .portal a:not(.btn),html[data-academy-theme=dark] header a:not(.btn){color:#93c5fd}html[data-academy-theme=light]{color-scheme:light}html[data-academy-theme=light] body{background:#f8fafc;color:#172033}html[data-academy-theme=light] .portal article,html[data-academy-theme=light] .portal details{background:#fff;color:#172033;border-color:#dbe3ef}.academyHero{padding-block:clamp(2rem,7vw,6rem);background:linear-gradient(145deg,#0b1630,#172c55);color:#fff}.academyHeroGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:clamp(1.5rem,5vw,5rem)}.academyHero .heroCopy p{color:#dbeafe}.academyHero h1 span{color:#93c5fd}.academyCode{min-width:0;background:#101827;border:1px solid #475569;border-radius:18px;overflow:hidden;box-shadow:0 20px 50px #0003;text-align:left;color:#e2e8f0}.academyCode pre{padding:1.5rem;margin:0;font-size:clamp(.8rem,1.5vw,1rem);line-height:1.9;white-space:pre;overflow:auto}.academyCode code span{color:#94a3b8}.codeTitle,.codeOutput{padding:1rem;background:#1e293b}.codeTitle span{margin-left:1rem}.codeOutput{color:#86efac}.academyMeta{font-size:.9rem!important}@media(max-width:768px){.academyHeroGrid{grid-template-columns:minmax(0,1fr)}}.academyBanner{padding:clamp(1.5rem,5vw,4rem);border-radius:24px;background:linear-gradient(135deg,#14254a,#263b70);color:#fff}.academyBanner h1{font-size:clamp(2rem,5vw,3.5rem);line-height:1.2}.academyBanner p{color:#e2e8f0;overflow-wrap:anywhere}.portal progress{display:block;width:100%;margin-block:1rem;accent-color:#6366f1}.portal article strong{font-size:clamp(1.4rem,3vw,2.3rem)}*,*::before,*::after{box-sizing:border-box}html{scroll-padding-top:5rem}body{margin:0;min-width:0}img,svg,video,canvas{max-width:100%}input,select,textarea,button{max-width:100%;font:inherit}a,button,summary{touch-action:manipulation}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #60a5fa;outline-offset:3px}.wrap{width:min(100% - 2rem,1280px);margin-inline:auto}.bar,.actions{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center}.bar nav{display:flex;flex-wrap:wrap;gap:.75rem;min-width:0}.portal{min-width:0;padding-block:clamp(1rem,3vw,3rem)}.portal section{margin-block:clamp(1.5rem,4vw,4rem)}.portal .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1rem}.portal article{min-width:0;overflow-wrap:anywhere;border-radius:1rem;padding:clamp(1rem,2vw,1.75rem)}.heroCopy{min-width:0}.heroCopy h1{font-size:clamp(2rem,5vw,4.5rem);line-height:1.2;overflow-wrap:anywhere}.heroCopy p{font-size:clamp(1rem,1.5vw,1.2rem);line-height:1.8}.intro>*{min-width:0}.portal pre,pre{max-width:100%;overflow:auto;direction:ltr}.portal table{display:block;max-width:100%;overflow-x:auto}.portal input:not([type=checkbox]):not([type=radio]),.portal select,.portal textarea{min-height:44px}.btn,.progress,.portal button{min-height:44px}.portal details{overflow-wrap:anywhere}.portal h1,.portal h2,.portal h3{overflow-wrap:anywhere}@media(max-width:768px){.wrap{width:calc(100% - 1.5rem)}.intro{display:flex;flex-direction:column;align-items:stretch}.intro .universe{width:100%;max-height:320px;min-height:180px}.bar nav{order:3;flex-basis:100%;justify-content:center}.heroCopy .actions>a{flex:1 1 180px;text-align:center}.portal .grid{grid-template-columns:minmax(0,1fr)}input,select,textarea{font-size:16px}.portal{padding-inline:0}}@media(max-width:360px){.wrap{width:calc(100% - 1rem)}.bar{gap:.5rem}.heroCopy .actions>a{flex-basis:100%}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}"
const top=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/modern.css"><link rel="stylesheet" href="/portal.css"><link rel="stylesheet" href="/responsive.css"><link rel="stylesheet" href="/ecosystem.css"><script src="/theme.js"></script><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#0b1220"><link rel="icon" href="/academy-icon.svg" type="image/svg+xml"><script src="/pwa.js" defer></script>`
function landing(cfg,plans,logged,url,locale='ar'){
 const en=locale==='en';
 const head=en?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
 const metadata=academyMetadata(url,'/',locale,{indexable:!logged});
 return head+metadata+'</head><body>'+nav(logged)+'<a class="hc-skip-link" href="#hc-academy-main">'+(en?'Skip to content':'انتقل إلى المحتوى')+'</a>'+renderHomeBody(cfg,plans,logged,C.parts,locale,bilingualCourse)+ecosystemFooter(locale)+'</body></html>';
}

const page=(admin=false)=>top+`<title>${admin?'إدارة الأكاديمية':'حسابي'} | Academy Harrab</title></head><body>${nav(true)}<section class="wrap academyBanner"><h1>${admin?'إدارة الأكاديمية':'حسابي واشتراكي'}</h1><p>${admin?'إدارة الطلاب والمحتوى والاشتراكات':'إدارة عضويتك واشتراكك وطلبات الدعم'}</p><a class="btn" href="${admin?'/admin/overview':'/settings'}">${admin?'نظرة عامة':'إعدادات الحساب'}</a> <a class="btn" href="/logout">تسجيل الخروج</a></section><main class="wrap portal"><p role="status">جارٍ تحميل الحساب…</p></main><script src="/portal.js"></script></body></html>`

const pageEnglish=(admin=false)=>top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">')+`<title>${admin?'Academy administration':'My account'} | Academy Harrab</title></head><body>${nav(true)}<section class="wrap academyBanner"><h1>${admin?'Academy administration':'My account and subscription'}</h1><p>${admin?'Manage students, content and subscriptions':'Manage membership, subscription and support requests'}</p><a class="btn" href="${admin?'/admin/overview':'/settings'}">${admin?'Overview':'Account settings'}</a> <a class="btn" href="/logout">Sign out</a></section><main class="wrap portal"><p role="status">Loading account…</p></main><script src="/portal.js"></script></body></html>`


function translateNavigation(html){
 return html.replace(/(<a class="btn primary" href="\/(?:learn|login)">)(ابدأ التعلم|تسجيل الدخول)(<\/a>)/g,(_,a,b,c)=>a+(b==='ابدأ التعلم'?'Start learning':'Sign in')+c).replace(/<nav class="academy(?:Navigation|MobileNav)[^"]*"[^>]*>[\s\S]*?<\/nav>/g,nav=>{
 const labels={'الرئيسية':'Home','المسارات':'Courses','الخطط والأسعار':'Pricing','تدريب محلي':'Local practice','لوحة التعلم':'Dashboard','التعلم':'Learning','مركز الدراسة':'Study hub','خارطة التعلم':'Roadmap','المكتبة والمرجع':'Library','مشاريعي':'Projects','التقييم':'Assessment','الاختبارات':'Exams','الإنجازات':'Achievements','الشهادات':'Certificates','حسابي':'My account','الحساب':'Account','الإعدادات':'Settings','الإشعارات':'Notifications','المساعدة':'Help','عن الأكاديمية':'About','الدراسة':'Study','المرجع':'Reference'}
 return nav.replace(/>([^<>]+)</g,(all,label)=>Object.hasOwn(labels,label)?'>'+labels[label]+'<':all).replace('التنقل الرئيسي','Main navigation').replace('اختصارات الهاتف','Mobile navigation')
 })
}
const navGroup=(label,links)=>'<details class="academyNavGroup"><summary>'+esc(label)+'</summary><div class="academyNavMenu">'+links.map(([href,title])=>'<a href="'+href+'">'+esc(title)+'</a>').join('')+'</div></details>'
const navigationLinks=logged=>'<a href="/">الرئيسية</a><a href="/courses">المسارات</a><a href="/pricing">الخطط والأسعار</a><a href="/practice">تدريب محلي</a>'+(logged?'<a href="/dashboard">لوحة التعلم</a>'+navGroup('التعلم',[['/study','مركز الدراسة'],['/roadmap','خارطة التعلم'],['/library','المكتبة والمرجع'],['/portfolio','مشاريعي']])+navGroup('التقييم',[['/exams','الاختبارات'],['/achievements','الإنجازات'],['/certificates','الشهادات']])+navGroup('حسابي',[['/account','الحساب'],['/settings','الإعدادات'],['/notifications','الإشعارات'],['/help','المساعدة'],['/about','عن الأكاديمية']]):'<a href="/about">عن الأكاديمية</a>')
const nav=(logged)=>`<header class="academyHeader">${ecosystemBar()}<div class="wrap bar">${academyBrand()}<nav class="academyNavigation hc-desktop-navigation" aria-label="التنقل الرئيسي">${navigationLinks(logged)}</nav><div class="hc-header-actions"><form method="post" action="/language" class="academyLanguage" aria-label="Language"><button class="btn" name="lang" value="ar" lang="ar">العربية</button><button class="btn" name="lang" value="en" lang="en">English</button></form><button type="button" class="btn" data-academy-theme-toggle aria-label="Dark mode / الوضع الداكن" aria-pressed="false">◐</button><a class="btn primary hc-header-cta" href="${logged?'/learn':'/login'}">${logged?'ابدأ التعلم':'تسجيل الدخول'}</a><details class="hc-mobile-menu"><summary aria-label="القائمة / Menu">☰</summary><nav class="academyNavigation" aria-label="التنقل الرئيسي">${navigationLinks(logged)}<a class="btn primary" href="${logged?'/learn':'/login'}">${logged?'ابدأ التعلم':'تسجيل الدخول'}</a></nav></details></div></div></header>${logged?'<nav class="academyMobileNav" aria-label="اختصارات الهاتف"><a href="/dashboard">لوحة التعلم</a><a href="/study">الدراسة</a><a href="/library">المرجع</a><a href="/exams">الاختبارات</a><a href="/account">حسابي</a></nav>':''}`


function publicPage(path,logged,origin,locale='ar'){
 const en=locale==='en',head=en?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
 return head+academyMetadata(origin,'/'+path,locale,{indexable:!logged})+'</head><body>'+nav(logged)+renderPublicBody(path,logged,C.parts,locale,bilingualCourse)+ecosystemFooter(locale)+'</body></html>';

}

const workspaceSidebar=admin=>workspaceMenu('ar',admin)
const workspaceSidebarEnglish=admin=>workspaceMenu('en',admin)


function dashboard(email,admin,limit,spent,activity,count){
 const done=activity.filter(x=>x.kind==='done').length,percent=count?Math.min(100,Math.round(done/count*100)):0
 return top+`<title>لوحة التعلم | Academy Harrab</title></head><body>${nav(true)}<div class="wrap academyWorkspace">${workspaceSidebar(admin)}<main class="portal"><section class="academyBanner"><div class="tag">مساحة الطالب</div><h1>مرحبًا بعودتك</h1><p>${esc(email)}</p><a class="btn primary" href="/learn">متابعة التعلم</a></section><section><h2>تقدمك الدراسي</h2><div class="grid"><article><h3>الدروس المكتملة</h3><strong>${done} / ${count}</strong><progress max="100" value="${percent}">${percent}%</progress><p>${percent}%</p></article><article><h3>الوقت المتبقي اليوم</h3><strong>${admin?'غير محدود':Math.max(0,Math.floor((limit-spent)/60))+' دقيقة'}</strong></article><article><h3>حسابك</h3><a class="btn" href="/account">الاشتراك والإعدادات</a></article></div></section><section><h2>روابط سريعة</h2><div class="grid"><article><h3>مشاريعي</h3><a href="/portfolio">المشاريع والمسودات</a></article><article><h3>خارطة التعلم</h3><a href="/roadmap">متابعة الوحدات والدروس</a></article><article><h3>مركز الاختبارات</h3><a href="/exams">النتائج والمحاولات</a></article><article><h3>مركز الدراسة</h3><a href="/study">النشاط والملاحظات والمسودات</a></article><article><h3>الإشعارات</h3><a href="/notifications">عرض الرسائل</a></article><article><h3>الإنجازات</h3><a href="/achievements">عرض تقدمك</a></article><article><h3>المساعدة</h3><a href="/help">مركز المساعدة</a></article><article><h3>المسارات التعليمية</h3><a href="/courses">استكشف المسارات</a></article><article><h3>الدعم والاشتراك</h3><a href="/account">إدارة الحساب</a></article>${admin?'<article><h3>الإدارة</h3><a href="/admin/overview">لوحة الإدارة</a></article>':''}</div></section></main></div><footer>Academy Harrab</footer></body></html>`
}

function dashboardEnglish(email,admin,limit,spent,activity,count){
 const done=activity.filter(x=>x.kind==='done').length,percent=count?Math.min(100,Math.round(done/count*100)):0
 return top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">')+`<title>Dashboard | Academy Harrab</title></head><body>${nav(true)}<div class="wrap academyWorkspace">${workspaceSidebarEnglish(admin)}<main class="portal"><section class="academyBanner"><div class="tag">Student workspace</div><h1>Welcome back</h1><p>${esc(email)}</p><a class="btn primary" href="/learn">Continue learning</a></section><section><h2>Your learning progress</h2><div class="grid"><article><h3>Completed lessons</h3><strong>${done} / ${count}</strong><progress max="100" value="${percent}">${percent}%</progress><p>${percent}%</p></article><article><h3>Time remaining today</h3><strong>${admin?'Unlimited':Math.max(0,Math.floor((limit-spent)/60))+' minutes'}</strong></article><article><h3>Your account</h3><a class="btn" href="/account">Subscription and settings</a></article></div></section><section><h2>Quick links</h2><div class="grid"><article><h3>My projects</h3><a href="/portfolio">Projects and drafts</a></article><article><h3>Learning roadmap</h3><a href="/roadmap">Track units and lessons</a></article><article><h3>Exam center</h3><a href="/exams">Results and attempts</a></article><article><h3>Study hub</h3><a href="/study">Activity, notes and drafts</a></article><article><h3>Notifications</h3><a href="/notifications">View messages</a></article><article><h3>Achievements</h3><a href="/achievements">View progress</a></article><article><h3>Help</h3><a href="/help">Help center</a></article><article><h3>Learning paths</h3><a href="/courses">Explore courses</a></article><article><h3>Support and subscription</h3><a href="/account">Manage account</a></article>${admin?'<article><h3>Administration</h3><a href="/admin/overview">Admin dashboard</a></article>':''}</div></section></main></div><footer>Academy Harrab</footer></body></html>`
}

function notificationsPage(email,messages,announcement,locale,notices=[]){
 const en=locale==='en',t=(e,a)=>en?e:a,head=en?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
 const title=t('Notifications','الإشعارات');
 const content='<div class="hc-notifications"><header class="hc-notification-heading"><div><span class="hc-academy-eyebrow">HARRAB CLOUD ACADEMY</span><h1>'+title+'</h1><p>'+t('Account updates and Academy announcements.','تحديثات الحساب وإعلانات الأكاديمية.')+'</p></div><a class="btn" href="/dashboard">'+t('Dashboard','لوحة التعلم')+'</a></header>'+(announcement?.text?'<section class="hc-notification-announcement"><span class="hc-hero-pill">'+t('Academy announcement','إعلان الأكاديمية')+'</span><p>'+esc(announcement.text)+'</p></section>':'')+'<section class="hc-notification-feed"><h2>'+t('Recent notifications','آخر الإشعارات')+'</h2>'+(messages.length?messages.map(m=>'<article class="hc-notification-item"><span aria-hidden="true" class="hc-notification-icon">◉</span><div><p>'+esc(m.details)+'</p><small>'+esc(new Date(m.stamp*1000).toLocaleDateString(en?'en-GB':'ar-MA'))+'</small></div></article>').join(''):'<div class="hc-notification-empty"><span aria-hidden="true">◉</span><p>'+t('No new messages.','لا توجد رسائل جديدة.')+'</p></div>')+'</section></div>';
 return head+'<title>'+title+' | Harrab Cloud Academy</title><link rel="stylesheet" href="/academy-product-dashboard.css"><link rel="stylesheet" href="/academy-notices.css"></head><body>'+nav(true)+'<main class="wrap portal">'+content+'<div class="product-dashboard">'+renderStudentNotices(notices,locale)+'</div></main><script src="/academy-notices.js" defer></script>'+ecosystemFooter(locale)+'</body></html>';
}

function settingsPage(email,admin,plan,joined,sessions,changed=false){
 return top+`<title>إعدادات الحساب | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><div class="tag">ACCOUNT</div><h1>إعدادات الحساب</h1><p>معلومات عضويتك وتفضيلات العرض</p></section><section><h2>الملف الشخصي</h2><div class="grid"><article><h3>البريد الإلكتروني</h3><p>${esc(email)}</p><h3>نوع الحساب</h3><p>${admin?'مالك الأكاديمية':'طالب'}</p><h3>تاريخ الانضمام</h3><p>${esc(new Date(joined*1000).toLocaleDateString('ar-MA'))}</p></article><article><h3>الاشتراك</h3><p>${esc(plan?.name||'الحساب المجاني')}</p><a class="btn" href="/account">إدارة الاشتراك</a></article><article><h3>المظهر</h3><label for="academyTheme">اختر مظهر الواجهة</label><select id="academyTheme"><option value="system">حسب الجهاز</option><option value="light">فاتح</option><option value="dark">داكن</option></select><p>يحفظ الاختيار على هذا المتصفح.</p></article></div></section><section><h2>الجلسة والأمان</h2>${changed?'<p role="status">يمكنك تسجيل الدخول باستخدام كلمة المرور الجديدة إذا اكتملت عملية التغيير.</p>':''}${admin?'<p>كلمة مرور المالك تدار من إعدادات النشر.</p>':'<article><h3>تغيير كلمة المرور</h3><form method="post" action="/password/change"><label>كلمة المرور الحالية<input type="password" name="current" required minlength="12" maxlength="160" autocomplete="current-password"></label><label>كلمة المرور الجديدة<input type="password" name="password" required minlength="12" maxlength="160" autocomplete="new-password"></label><label>تأكيد كلمة المرور<input type="password" name="confirm" required minlength="12" maxlength="160" autocomplete="new-password"></label><button class="btn primary" type="submit">تغيير كلمة المرور</button></form></article>'}<article><h2>المصادقة الثنائية</h2><p>أضف طبقة حماية باستخدام تطبيق Authenticator.</p><a class="btn primary" href="/security/totp">إدارة المصادقة الثنائية</a></article><article><p>سجّل الخروج عند استخدام جهاز مشترك.</p><form method="post" action="/sessions/revoke-others"><p>الجلسات النشطة: <strong>${esc(sessions)}</strong></p><p>إنهاء الجلسات الأخرى مع الاحتفاظ بالجلسة الحالية.</p><button class="btn" type="submit">إنهاء الجلسات الأخرى</button></form><a class="btn" href="/logout">تسجيل الخروج</a></article></section><a href="/dashboard">العودة إلى لوحة التعلم</a></main></body></html>`
}
function settingsPageEnglish(email,admin,plan,joined,sessions,changed=false){
 return top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">')+`<title>Account settings | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><div class="tag">ACCOUNT</div><h1>Account settings</h1><p>Membership and display preferences</p></section><section><h2>Profile</h2><div class="grid"><article><h3>Email</h3><p>${esc(email)}</p><h3>Account type</h3><p>${admin?'Academy owner':'Student'}</p><h3>Joined</h3><p>${esc(new Date(joined*1000).toLocaleDateString('en-GB'))}</p></article><article><h3>Subscription</h3><p>${esc(plan?.name||'Free account')}</p><a class="btn" href="/account">Manage subscription</a></article><article><h3>Appearance</h3><label for="academyTheme">Choose a theme</label><select id="academyTheme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select><p>Your choice is saved in this browser.</p></article></div></section><section><h2>Sessions and security</h2>${changed?'<p role="status">If your password was changed successfully, use the new password to sign in.</p>':''}${admin?'<p>The owner password is managed through deployment settings.</p>':'<article><h3>Change password</h3><form method="post" action="/password/change"><label>Current password<input type="password" name="current" required minlength="12" maxlength="160" autocomplete="current-password"></label><label>New password<input type="password" name="password" required minlength="12" maxlength="160" autocomplete="new-password"></label><label>Confirm password<input type="password" name="confirm" required minlength="12" maxlength="160" autocomplete="new-password"></label><button class="btn primary" type="submit">Change password</button></form></article>'}<article><h2>Two-factor authentication</h2><p>Add a layer of protection with an authenticator app.</p><a class="btn primary" href="/security/totp">Manage two-factor authentication</a></article><article><p>Sign out when using a shared device.</p><form method="post" action="/sessions/revoke-others"><p>Active sessions: <strong>${esc(sessions)}</strong></p><p>End other sessions while keeping this session.</p><button class="btn" type="submit">End other sessions</button></form><a class="btn" href="/logout">Sign out</a></article></section><a href="/dashboard">Back to dashboard</a></main></body></html>`
}
const themeJS=`(()=>{let mode='system';try{const saved=localStorage.getItem('academy-theme');if(['system','light','dark'].includes(saved))mode=saved}catch{};const media=matchMedia('(prefers-color-scheme: dark)');function apply(){const dark=mode==='dark'||(mode==='system'&&media.matches);document.documentElement.dataset.academyTheme=dark?'dark':'light';document.documentElement.dataset.academyThemeMode=mode;document.querySelectorAll('[data-studio-theme]').forEach(el=>el.value=mode);document.querySelectorAll('[data-academy-theme-toggle]').forEach(b=>{b.setAttribute('aria-pressed',String(dark));b.textContent=dark?'☀':'◐'});const el=document.getElementById('academyTheme');if(el)el.value=mode}function set(next){if(!['system','light','dark'].includes(next))return;mode=next;try{localStorage.setItem('academy-theme',mode)}catch{}apply()}apply();media.addEventListener('change',apply);document.addEventListener('DOMContentLoaded',()=>{apply();const el=document.getElementById('academyTheme');if(el)el.addEventListener('change',()=>set(el.value));document.querySelectorAll('[data-studio-theme]').forEach(el=>el.addEventListener('change',()=>set(el.value)));document.querySelectorAll('[data-academy-theme-toggle]').forEach(b=>b.addEventListener('click',()=>set(document.documentElement.dataset.academyTheme==='dark'?'light':'dark')))})})()`

function adminAnalytics(days,stats){
 const max=Math.max(1,...days.map(d=>Number(d.seconds)||0))
 return top+`<title>تحليلات الأكاديمية | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>تحليلات الأكاديمية</h1><p>مؤشرات مجمعة من قاعدة البيانات، متاحة للمالك فقط.</p><a href="/admin/overview">العودة إلى الإدارة</a></section><section class="grid">${[['محاولات الامتحانات',stats.attempts],['المحاولات الناجحة',stats.passed],['طلاب شاركوا في الامتحانات',stats.students],['علامات قراءة المرجع',stats.reads],['المفضلة المحفوظة',stats.stars]].map(([label,value])=>'<article><h3>'+label+'</h3><strong>'+esc(value)+'</strong></article>').join('')}</section><section><h2>وقت الدراسة خلال آخر سبعة أيام</h2>${days.map(d=>'<article><p>'+esc(d.day)+' · '+Math.floor(Number(d.seconds||0)/60)+' دقيقة</p><progress aria-label="'+esc(d.day)+'" max="'+max+'" value="'+Number(d.seconds||0)+'"></progress></article>').join('')}</section></main></body></html>`
}

function adminAnalyticsEnglish(days,stats){
 const max=Math.max(1,...days.map(d=>Number(d.seconds)||0))
 return top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">')+`<title>Academy analytics | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>Academy analytics</h1><p>Aggregated database metrics, available only to the owner.</p><a href="/admin/overview">Back to administration</a></section><section class="grid">${[['Exam attempts',stats.attempts],['Successful attempts',stats.passed],['Students taking exams',stats.students],['Reference reading marks',stats.reads],['Saved bookmarks',stats.stars]].map(([label,value])=>'<article><h3>'+label+'</h3><strong>'+esc(value)+'</strong></article>').join('')}</section><section><h2>Study time over the last seven days</h2>${days.map(d=>'<article><p>'+esc(d.day)+' · '+Math.floor(Number(d.seconds||0)/60)+' minutes</p><progress aria-label="'+esc(d.day)+'" max="'+max+'" value="'+Number(d.seconds||0)+'"></progress></article>').join('')}</section></main></body></html>`
}


function adminOverview(users,plans,requests,blocked){
 return top+`<title>إدارة الأكاديمية | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><div class="tag">OWNER CONSOLE</div><h1>إدارة الأكاديمية</h1><p>نظرة عامة على المنصة وإدارة العمليات.</p><a class="btn primary" href="/admin">فتح أدوات الإدارة</a> <a class="btn" href="/admin/analytics">تحليلات الأكاديمية</a> <a class="btn" href="/admin/v2/access">الولوج والخطط 2.0</a> <a class="btn primary" href="/admin/v2/overview">مركز تحكم 2.0</a></section><section><h2>مؤشرات المنصة</h2><div class="grid">${[['الطلاب',users],['الخطط النشطة',plans],['طلبات الاشتراك',requests],['الحسابات الموقوفة',blocked]].map(([label,value])=>'<article><h3>'+label+'</h3><strong>'+esc(value)+'</strong></article>').join('')}</div></section><section><h2>إدارة العمليات</h2><div class="grid"><article><h3>المحتوى والمناهج</h3><p>إدارة الدروس والوحدات والاختبارات.</p><a href="/admin">أدوات الإدارة</a></article><article><h3>الطلاب والاشتراكات</h3><p>مراجعة الطلبات وإدارة الحسابات.</p><a href="/admin">أدوات الإدارة</a></article><article><h3>الدعم والإعلانات</h3><p>متابعة الرسائل وطلبات المساعدة.</p><a href="/admin">أدوات الإدارة</a></article></div></section></main></body></html>`
}

function adminOverviewEnglish(users,plans,requests,blocked){
 return top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">')+`<title>Academy administration | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><div class="tag">OWNER CONSOLE</div><h1>Academy administration</h1><p>Platform overview and operations.</p><a class="btn primary" href="/admin">Open admin tools</a> <a class="btn" href="/admin/analytics">Academy analytics</a> <a class="btn" href="/admin/v2/access">Access and plans 2.0</a> <a class="btn primary" href="/admin/v2/overview">Owner control center 2.0</a></section><section><h2>Platform metrics</h2><div class="grid">${[['Students',users],['Active plans',plans],['Subscription requests',requests],['Suspended accounts',blocked]].map(([label,value])=>'<article><h3>'+label+'</h3><strong>'+esc(value)+'</strong></article>').join('')}</div></section><section><h2>Operations</h2><div class="grid"><article><h3>Content and curriculum</h3><p>Manage lessons, units and exams.</p><a href="/admin">Admin tools</a></article><article><h3>Students and subscriptions</h3><p>Review requests and manage accounts.</p><a href="/admin">Admin tools</a></article><article><h3>Support and announcements</h3><p>Review messages and support requests.</p><a href="/admin">Admin tools</a></article></div></section></main></body></html>`
}


function studyPage(names,activity,days,drafts){
 const completed=new Set(activity.filter(x=>x.kind==='done').map(x=>x.item))
 const notes=activity.filter(x=>x.kind==='note'&&names.has(x.item))
 const total=days.reduce((n,d)=>n+Number(d.seconds||0),0)
 const goal=Number(activity.find(x=>x.kind==='goal'&&x.item==='weekly')?.value)||120
 const minutes=Math.floor(total/60),percent=Math.min(100,Math.floor(minutes/goal*100))
 return top+`<title>مركز الدراسة | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>مركز الدراسة</h1><p>تابع نشاطك وملاحظاتك وأعمالك المحفوظة.</p><a class="btn primary" href="/learn">متابعة التعلم</a></section><section><h2>هدفي الدراسي</h2><p>${minutes} من ${goal} دقيقة خلال آخر سبعة أيام</p><progress max="100" value="${percent}"></progress><p>${percent}% · ${minutes>=goal?'حققت هدفك':'متبقي '+(goal-minutes)+' دقيقة'}</p><form id="studyGoal"><label for="goalMinutes">هدف الدقائق لكل سبعة أيام</label><input id="goalMinutes" type="number" min="1" max="10080" required value="${goal}"><button class="btn primary" type="submit">حفظ الهدف</button><p id="goalStatus" role="status"></p></form></section><section><h2>نشاط آخر سبعة أيام</h2><p>إجمالي وقت الدراسة: ${Math.floor(total/60)} دقيقة</p><div class="grid">${days.map(d=>'<article><h3>'+esc(d.day)+'</h3><strong>'+Math.floor(Number(d.seconds||0)/60)+' دقيقة</strong></article>').join('')}</div></section><section><h2>الدروس التالية</h2><div class="grid">${[...names].filter(([id])=>!completed.has(id)).slice(0,6).map(([id,title])=>'<article><h3>'+esc(title)+'</h3><a href="/learn">فتح مساحة التعلم</a></article>').join('')||'<p>أكملت جميع الدروس المتاحة.</p>'}</div></section><section><h2>ملاحظاتي</h2><div class="grid">${notes.map(n=>'<article><h3>'+esc(names.get(n.item))+'</h3><p style="white-space:pre-wrap">'+esc(n.value)+'</p></article>').join('')||'<p>لا توجد ملاحظات محفوظة.</p>'}</div></section><section><h2>مسودات الكود</h2><div class="grid">${drafts.map(d=>'<article><h3>'+esc(names.get(d.item)||d.item)+'</h3><p>'+esc(d.n)+' نسخ محفوظة</p><a href="/learn?mode=classic">فتح المختبر</a></article>').join('')||'<p>لا توجد مسودات محفوظة.</p>'}</div></section></main><script src="/study-goal.js"></script></body></html>`
}

function certificateCenter(scores,certificate){
 const passed=new Set(scores.filter(x=>Number(x.score)>=Number(x.threshold)).map(x=>Number(x.unit)).filter(n=>Number.isInteger(n)&&n>=0&&n<C.parts.length))
 const total=C.parts.length,ready=total>0&&passed.size===total
 return top+`<title>مركز الإنجاز | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>مركز الإنجاز والشهادات</h1><p>متابعة أهلية إتمام المنهج بناءً على نتائج اختبارات الوحدات المسجلة.</p></section><article><h2>Python — Academy Harrab</h2><p>${passed.size} / ${total} وحدة مجتازة</p><progress max="${total||1}" value="${passed.size}"></progress><p>${ready?'استوفيت شرط اجتياز اختبارات الوحدات':'أكمل اختبارات الوحدات المتبقية'}</p>${certificate?'<p>رقم شهادة الإتمام: <strong>'+esc(certificate.token)+'</strong></p>'+(certificate.revoked?'<p>الشهادة ملغاة</p>':'<a class="btn primary" href="/certificates/print">عرض وطباعة الشهادة</a> <a class="btn" href="/certificates/pdf">تنزيل PDF</a>')+'<a class="btn" href="/verify-certificate?token='+encodeURIComponent(certificate.token)+'">التحقق من الشهادة</a><p>شهادة إتمام داخلية من الأكاديمية وليست اعتمادًا حكوميًا.</p>':ready?'<p>أنت مؤهل لإصدار شهادة إتمام داخلية.</p><button class="btn primary" id="issueCertificate">إصدار شهادة الإتمام</button><p id="certificateStatus" role="status"></p><script src="/certificate.js"></script>':'<p>لم تصدر شهادة بعد.</p>'}<a class="btn primary" href="/exams">نتائج الاختبارات</a></article><section><h2>حالة الوحدات</h2><div class="grid">${C.parts.map((_,i)=>'<article><h3>الوحدة '+(i+1)+'</h3><p>'+(passed.has(i)?'مجتازة':'لم تجتز بعد')+'</p></article>').join('')}</div></section></main></body></html>`
}

function examCenter(scores){
 const passed=new Set(scores.filter(x=>Number(x.score)>=Number(x.threshold)).map(x=>x.unit))
 const average=scores.length?Math.round(scores.reduce((n,x)=>n+Number(x.score),0)/scores.length):0
 return top+`<title>مركز الاختبارات | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>مركز الاختبارات</h1><p>تابع نتائجك الفعلية وتقدمك في تقييمات الوحدات.</p><a class="btn primary" href="/learn?mode=classic">فتح مساحة الاختبارات</a> <a class="btn" href="/certificates">مركز الإنجاز والشهادات</a></section><section class="grid"><article><h3>المحاولات</h3><strong>${scores.length}</strong></article><article><h3>الوحدات المجتازة</h3><strong>${passed.size}</strong></article><article><h3>متوسط المحاولات</h3><strong>${average}%</strong></article></section><section><h2>سجل النتائج</h2><div class="grid">${scores.map(x=>'<article><h3>الوحدة '+(Number(x.unit)+1)+'</h3><p>المحاولة '+esc(x.attempt)+'</p><strong>'+esc(x.score)+'%</strong><progress max="100" value="'+esc(x.score)+'"></progress><p>'+(Number(x.score)>=Number(x.threshold)?'مجتاز':'لم يجتز')+' · حد النجاح '+esc(x.threshold)+'%</p><small>'+esc(new Date(x.stamp*1000).toLocaleDateString('ar-MA'))+'</small></article>').join('')||'<p>لم تسجل أي محاولة بعد.</p>'}</div></section></main></body></html>`
}

function roadmap(names,activity){
 const completed=new Set(activity.filter(x=>x.kind==='done').map(x=>x.item))
 const units=C.parts.map((part,i)=>({i,lessons:part.filter(l=>names.has(l.id))})).filter(u=>u.lessons.length)
 return top+`<title>خارطة التعلم | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>خارطة التعلم</h1><p>تابع تقدمك عبر وحدات المنهج الفعلية.</p><a class="btn primary" href="/learn">متابعة التعلم</a></section><section><h2>الوحدات الدراسية</h2><div class="grid">${units.map(u=>{const done=u.lessons.filter(l=>completed.has(l.id)).length;return '<article><h3>الوحدة '+(u.i+1)+'</h3><p>'+done+' / '+u.lessons.length+' دروس مكتملة</p><progress max="'+u.lessons.length+'" value="'+done+'"></progress><details><summary>عرض الدروس</summary><ul>'+u.lessons.map(l=>'<li>'+esc(names.get(l.id))+' — '+(completed.has(l.id)?'مكتمل':'متبقٍ')+'</li>').join('')+'</ul></details></article>'}).join('')}</div></section></main></body></html>`
}

function portfolio(activity,drafts){
 const completed=new Set(activity.filter(x=>x.kind==='passed').map(x=>String(x.item)))
 return top+`<title>مشاريعي | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>معرض مشاريعي</h1><p>مساحة خاصة لمتابعة المشاريع والتطبيقات البرمجية.</p><a class="btn primary" href="/learn?mode=classic">فتح المختبر</a></section><section><h2>مشاريع المنهج</h2><div class="grid">${Object.keys(C.projects).map(k=>{const d=drafts.find(x=>x.item==='p'+k);return '<article><h3>مشروع الوحدة '+(Number(k)+1)+'</h3><p>'+(completed.has(k)?'إنجاز مسجل':'قيد التعلم')+'</p><p>'+esc(d?.n||0)+' مسودات محفوظة</p><a href="/learn?mode=classic">مساحة التطبيق</a></article>'}).join('')}</div></section><p>الإنجازات هنا سجل شخصي وليست شهادة تقييم مستقلة.</p></main></body></html>`
}

const referenceTopics=[["المتغيرات والأنواع","تربط المتغيرات أسماء بقيم. تحدد القيمة نوعها، ويمكن استخدام type لمعرفة النوع.","name = 'Harrab'\nlessons = 12\nprint(type(lessons).__name__)","أنشئ متغيرًا لعدد ساعات دراستك."],["الشروط","تختار if مسار التنفيذ بناءً على شرط منطقي. استخدم elif لشروط إضافية وelse للحالة المتبقية.","score = 75\nif score >= 60:\n    print('Passed')\nelse:\n    print('Try again')","غيّر النتيجة إلى 45 ولاحظ المخرجات."],["الحلقات","تكرر for التنفيذ على عناصر قابلة للتكرار. لا تتضمن range قيمة النهاية.","for day in range(1, 8):\n    print(day)","احسب مجموع الأعداد من 1 إلى 10."],["الدوال","تجمع الدالة منطقًا قابلًا لإعادة الاستخدام، وتعيد return نتيجة إلى المستدعي.","def minutes(hours):\n    return hours * 60\n\nprint(minutes(2))","أضف دالة تحول الدقائق إلى ثوانٍ."],["القوائم والقواميس","القائمة تسلسل قابل للتعديل، والقاموس يربط مفاتيح فريدة بقيم.","student = {'name': 'Ali', 'scores': [70, 90]}\nprint(sum(student['scores']) / len(student['scores']))","أضف نتيجة جديدة واحسب المتوسط."],["معالجة الأخطاء","تتيح try وexcept التعامل مع استثناء محدد دون إخفاء الأخطاء الأخرى.","try:\n    number = int('abc')\nexcept ValueError:\n    print('Invalid number')","جرّب تحويل النص 42 بدلًا من abc."],["الملفات","يضمن with إغلاق الملف عند انتهاء الكتلة، حتى عند وقوع استثناء.","with open('notes.txt', 'w', encoding='utf-8') as file:\n    file.write('Python notes')","اقرأ الملف باستخدام الوضع r."],["البيئات الافتراضية والحزم","تعزل البيئة الافتراضية اعتماديات المشروع عن المشاريع الأخرى. نفّذ الأوامر التالية في الطرفية.","python -m venv .venv\n# Linux / macOS\nsource .venv/bin/activate\npython -m pip --version","أنشئ بيئة مستقلة لمشروعك التالي."],["البرمجة الكائنية","تجمع الفئة البيانات والسلوك. يمثل self الكائن الحالي.","class Course:\n    def __init__(self, name):\n        self.name = name\n\ncourse = Course('Python')\nprint(course.name)","أضف خاصية duration ودالة لعرضها."],["الوراثة","تتيح الوراثة تخصيص سلوك فئة أساسية. استخدم super لاستدعاء تنفيذ الفئة الأب.","class User:\n    def role(self):\n        return 'user'\n\nclass Student(User):\n    def role(self):\n        return 'student'\n\nprint(Student().role())","أنشئ فئة Teacher."],["JSON","يحول json البيانات بين نص JSON وكائنات Python المتوافقة معه.","import json\nstudent = {'name': 'Sara', 'score': 90}\ntext = json.dumps(student, ensure_ascii=False)\nprint(json.loads(text)['score'])","أضف قائمة الدروس المكتملة."],["اختبارات الوحدات","تتحقق اختبارات الوحدات من السلوك المتوقع للدوال بصورة قابلة للتكرار.","import unittest\n\ndef add(a, b):\n    return a + b\n\nclass TestAdd(unittest.TestCase):\n    def test_sum(self):\n        self.assertEqual(add(2, 3), 5)\n\nif __name__ == '__main__':\n    unittest.main()","أضف اختبارًا للأعداد السالبة."],["SQL الآمن","استخدم معاملات الاستعلام بدل دمج مدخلات المستخدم في نص SQL.","import sqlite3\nwith sqlite3.connect(':memory:') as db:\n    db.execute('CREATE TABLE students (name TEXT)')\n    db.execute('INSERT INTO students VALUES (?)', ('Sara',))\n    print(db.execute('SELECT * FROM students WHERE name = ?', ('Sara',)).fetchall())","أضف عمودًا للنتيجة واستعلم عنه."],["المسارات والملفات","توفر pathlib واجهة للتعامل مع المسارات دون تركيب الفواصل يدويًا.","from pathlib import Path\npath = Path('notes.txt')\npath.write_text('Academy Harrab', encoding='utf-8')\nprint(path.read_text(encoding='utf-8'))","اعرض امتداد الملف باستخدام suffix."],["التعبيرات الاستيعابية","تنشئ list comprehension قائمة من عناصر مصدر مع تحويل أو شرط اختياري.","scores = [45, 80, 95, 55]\npassed = [s for s in scores if s >= 60]\nprint(passed)","أنشئ قائمة بمربعات الأعداد الزوجية."],["التكرار الكسول","ينتج المولد القيم عند طلبها باستخدام yield بدل تخزينها كلها في الذاكرة.","def countdown(n):\n    while n > 0:\n        yield n\n        n -= 1\n\nfor value in countdown(3):\n    print(value)","أنشئ مولدًا للأعداد الزوجية."],["HTTP وواجهات الويب","يرسل العميل طلب HTTP ويعيد الخادم استجابة تتضمن رمز الحالة والترويسات والمحتوى.","from http import HTTPStatus\nprint(HTTPStatus.OK.value)\nprint(HTTPStatus.NOT_FOUND.value)","اشرح الفرق بين GET وPOST."],["Flask","يربط Flask مسارات HTTP بدوال Python. يتطلب المثال تثبيت Flask في بيئة افتراضية.","from flask import Flask\napp = Flask(__name__)\n\n@app.get('/health')\ndef health():\n    return {'ok': True}","أضف مسارًا يعرض اسم الأكاديمية."],["FastAPI","تستخدم FastAPI تلميحات الأنواع للتحقق من مدخلات واجهات API. يتطلب المثال تثبيت fastapi وuvicorn.","from fastapi import FastAPI\napp = FastAPI()\n\n@app.get('/lessons/{lesson_id}')\ndef lesson(lesson_id: int):\n    return {'id': lesson_id}","أضف معامل استعلام اختياريًا."],["Django","يفصل Django توجيه الطلبات عن منطق العرض. المثال التالي ملف urls.py داخل مشروع Django مهيأ.","from django.urls import path\nfrom django.http import JsonResponse\n\ndef health(request):\n    return JsonResponse({'ok': True})\n\nurlpatterns = [path('health/', health)]","أضف مسارًا لصفحة ترحيب."],["Git وإدارة الإصدارات","يحفظ Git تاريخ تغييرات المشروع. راجع الفرق قبل تسجيل التعديلات. الأوامر التالية داخل مستودع Git.","git status\ngit diff\ngit add README.md\ngit diff --cached\ngit commit -m 'Update documentation'","أنشئ فرعًا تجريبيًا باستخدام git switch -c practice."],["Linux وإدارة الملفات","تتيح أوامر الطرفية معرفة المجلد الحالي وفحص الملفات دون تعديلها.","pwd\nls -la\ndu -sh .\ndf -h","قارن حجم المجلد بالمساحة المتاحة على القرص."],["Docker","تحدد صورة الحاوية بيئة تشغيل التطبيق. المثال Dockerfile لتطبيق Python مستقل.","FROM python:3.13-slim\nWORKDIR /app\nCOPY app.py .\nUSER 65534:65534\nCMD [\"python\", \"app.py\"]","أنشئ app.py يطبع رسالة ترحيب ثم ابن الصورة محليًا."],["أمان الأسرار","اقرأ الأسرار من بيئة التشغيل بدل كتابتها في المستودع. لا تطبع قيمة السر في السجلات.","import os\nsecret = os.environ.get('APP_SECRET')\nif not secret:\n    raise RuntimeError('APP_SECRET is required')","اشرح لماذا يجب استبعاد ملفات الأسرار من Git."]]
const referenceTips=[["لا تستخدم أسماء مثل list أو str للمتغيرات.","استخدم أسماء واضحة مثل lesson_count."],["انتبه للفرق بين = للإسناد و == للمقارنة.","اختبر الحالات الحدية مثل درجة 60."],["تجنب تعديل القائمة أثناء المرور عليها.","أنشئ قائمة جديدة عند التصفية."],["لا تستخدم قائمة قابلة للتعديل كقيمة افتراضية للمعامل.","استخدم None وأنشئ القائمة داخل الدالة."],["قد يؤدي الوصول إلى مفتاح غير موجود إلى KeyError.","استخدم get عندما يكون غياب المفتاح متوقعًا."],["لا تلتقط جميع الاستثناءات دون سبب.","حدد نوع الاستثناء المتوقع."],["الوضع w يستبدل محتوى الملف.","استخدم a للإضافة أو x للإنشاء دون استبدال."],["لا تخلط حزم المشاريع المختلفة.","أنشئ بيئة افتراضية لكل مشروع."],["لا تضع حالة كل كائن في متغير فئة مشترك دون قصد.","هيئ خصائص الكائن داخل __init__."],["لا تستخدم الوراثة لمجرد إعادة استخدام سطر واحد.","فضل التركيب عندما لا توجد علاقة نوعية واضحة."],["JSON لا يدعم جميع أنواع Python مباشرة.","حوّل الأنواع غير المدعومة إلى تمثيل مناسب."],["لا تجعل الاختبار يعتمد على ترتيب اختبارات أخرى.","اجعل كل اختبار مستقلاً."],["لا تدمج مدخلات المستخدم داخل نص SQL.","مرر القيم كمعاملات منفصلة."],["لا تفترض أن المسار موجود أو قابل للكتابة.","تعامل مع أخطاء الملفات المتوقعة."],["تجنب التعبيرات الاستيعابية المعقدة جدًا.","استخدم حلقة واضحة عندما يتحسن الفهم."],["المولد المستنفد لا يعيد القيم تلقائيًا.","أنشئ مولدًا جديدًا عند الحاجة."],["لا تستخدم GET لتنفيذ تغييرات حساسة.","استخدم طريقة HTTP المناسبة وتحقق من الصلاحيات."],["لا تستخدم خادم التطوير في الإنتاج.","استخدم خادم WSGI مناسبًا وإعدادات آمنة."],["التحقق من النوع لا يعوض التحقق من الصلاحيات.","افحص ملكية المورد قبل إرجاعه."],["لا تترك DEBUG مفعلاً في الإنتاج.","اضبط الأسرار والمضيفين المسموحين."],["لا تضف ملفات الأسرار إلى Git.","راجع git diff --cached قبل الالتزام."],["لا تنفذ أوامر الحذف بصلاحيات مرتفعة دون تحديد الهدف.","افحص المسار والصلاحيات أولاً."],["لا تشغل الحاوية بصلاحيات root دون حاجة.","استخدم مستخدمًا محدود الصلاحيات."],["لا تطبع الأسرار في السجلات.","دوّر السر فور الاشتباه في تسريبه."]]
const referenceQuiz=[["ما نوع القيمة 12؟","int","str","int يمثل عددًا صحيحًا."],["ما معامل المقارنة للمساواة؟","==","=","== يقارن القيم بينما = يسند قيمة."],["هل range(1,8) تشمل 8؟","لا","نعم","قيمة النهاية مستبعدة."],["ما الكلمة التي تعيد نتيجة الدالة؟","return","print","return تعيد القيمة للمستدعي."],["ما البنية التي تربط مفتاحًا بقيمة؟","dict","list","القاموس يربط المفاتيح بالقيم."],["ما الاستثناء المتوقع عند int('abc')؟","ValueError","KeyError","النص لا يمثل عددًا صحيحًا."],["أي وضع يضيف إلى الملف؟","a","w","a يضيف دون استبدال المحتوى."],["هل البيئة الافتراضية تعزل الحزم؟","نعم","لا","تعزل اعتماديات المشروع."],["ماذا يمثل self؟","الكائن الحالي","الفئة الأب","يشير إلى الكائن الذي استدعيت عليه الدالة."],["ما وظيفة super؟","الوصول إلى التنفيذ التالي في ترتيب الوراثة","حذف الفئة الأب","يساعد في استدعاء تنفيذ الفئات الأساسية."],["ما الدالة التي تقرأ نص JSON؟","json.loads","json.dumps","loads تحلل النص إلى قيمة Python."],["هل ينبغي أن تعتمد الاختبارات على ترتيب التنفيذ؟","لا","نعم","الاستقلال يجعل الاختبارات قابلة للتكرار."],["كيف تمرر قيمة المستخدم إلى SQL؟","معامل منفصل","دمج نصي","المعاملات تفصل البيانات عن بنية الاستعلام."],["ما الخاصية التي تعرض امتداد المسار؟","suffix","parent","suffix تعرض الامتداد الأخير."],["هل يمكن تصفية العناصر في list comprehension؟","نعم","لا","يمكن استخدام شرط if."],["ما الكلمة التي تنتج قيمة من مولد؟","yield","import","yield توقف التنفيذ مؤقتًا وتنتج قيمة."],["ما رمز HTTP لعدم وجود المورد؟","404","200","404 يعني أن المورد غير موجود."],["هل خادم Flask التطويري مناسب للإنتاج؟","لا","نعم","يجب استخدام خادم إنتاج مناسب."],["هل التحقق من النوع يكفي للتحقق من الملكية؟","لا","نعم","الملكية تتطلب تحققًا مستقلاً من الصلاحيات."],["هل ينبغي تفعيل DEBUG في إنتاج Django؟","لا","نعم","قد يكشف معلومات حساسة."],["ما الأمر الذي يعرض التغييرات المجهزة للالتزام؟","git diff --cached","git init","يعرض الفرق الموجود في منطقة التجهيز."],["ما الأمر الذي يعرض المساحة المتاحة؟","df -h","pwd","df يعرض استخدام أنظمة الملفات."],["هل يجب تشغيل كل حاوية بصلاحيات root؟","لا","نعم","الأفضل تقليل الصلاحيات."],["هل ينبغي طباعة الأسرار في السجلات؟","لا","نعم","قد يؤدي ذلك إلى تسريبها."]]
const referenceGroups=[['أساسيات Python',0,8],['Python المتقدم',8,16],['تطوير الويب',16,20],['الأنظمة والأمان',20,24]];
const referenceTopicsFor=locale=>locale==='en'?referenceTopics.map((r,i)=>[referenceEnglish[i][0],referenceEnglish[i][1],r[2],referenceEnglish[i][2]]):referenceTopics;
function selfQuiz(index,locale){const t=(en,ar)=>locale==='en'?en:ar,[q,a,b,why]=locale==='en'?referenceEnglish[index].slice(5):referenceQuiz[index];const choices=index%2?[b,a]:[a,b];return '<section><h2>'+t('Check your understanding','اختبر فهمك')+'</h2><fieldset id="referenceQuiz"><legend>'+esc(q)+'</legend>'+choices.map(v=>'<label><input type="radio" name="answer" value="'+(v===a?'1':'0')+'"> '+esc(v)+'</label>').join('')+'<button type="button" class="btn" id="checkReference">'+t('Check answer','تحقق من الإجابة')+'</button><p id="quizResult" role="status"></p><details id="quizExplanation"><summary>'+t('Explanation','شرح الإجابة')+'</summary><p>'+esc(a)+' — '+esc(why)+'</p></details></fieldset><small>'+t('Ungraded self-check; it does not affect official assessment results.','تقييم ذاتي غير معتمد ولا يؤثر على نتائج الاختبارات الرسمية.')+'</small></section>'}
function referencePage(index,logged,marks=[],locale='ar'){
 const t=(en,ar)=>locale==='en'?en:ar,marked=kind=>marks.some(x=>x.kind===kind&&x.item===String(index)&&x.value==='1'),topics=referenceTopicsFor(locale),topic=topics[index],tips=locale==='en'?referenceEnglish[index].slice(3,5):referenceTips[index],groups=locale==='en'?[['Python fundamentals',0,8],['Advanced Python',8,16],['Web development',16,20],['Systems & security',20,24]]:referenceGroups,link=i=>'/reference?id='+i;
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
 return head+'<title>'+esc(topic[0])+' | Academy</title></head><body>'+nav(logged)+'<main class="wrap portal"><section class="academyBanner"><div class="tag">ACADEMY HARRAB DOCUMENTATION</div><h1>'+esc(topic[0])+'</h1><p>'+t('Topic ','الموضوع ')+(index+1)+' / '+topics.length+'</p></section><div class="referenceLayout"><aside aria-label="'+t('Reference index','فهرس المرجع')+'"><details><summary>'+t('Topic index','فهرس الموضوعات')+'</summary>'+groups.map(([name,a,b])=>'<details open><summary>'+esc(name)+'</summary><ul>'+topics.slice(a,b).map((v,j)=>'<li><a '+(a+j===index?'aria-current="page" ':'')+'href="'+link(a+j)+'">'+esc(v[0])+'</a></li>').join('')+'</ul></details>').join('')+'</details></aside><article><div id="referenceMarks" data-index="'+index+'">'+[['ref_read',t('Read','تمت القراءة')],['ref_star',t('Favorite','المفضلة')]].map(([kind,label])=>'<button type="button" class="btn" data-mark="'+kind+'" aria-pressed="'+marked(kind)+'">'+esc(label)+(marked(kind)?' ✓':'')+'</button>').join('')+'<p id="markStatus" role="status"></p></div><h2>'+t('Explanation','الشرح')+'</h2><p>'+esc(topic[1])+'</p><h2>'+t('Example','مثال تطبيقي')+'</h2><pre dir="ltr"><code id="referenceCode">'+esc(topic[2])+'</code></pre><button class="btn" id="copyReference" type="button">'+t('Copy code','نسخ الكود')+'</button><p id="copyStatus" role="status"></p><h2>'+t('Practical exercise','تمرين عملي')+'</h2><p>'+esc(topic[3])+'</p><h2>'+t('Common mistakes','أخطاء شائعة')+'</h2><p>'+esc(tips[0])+'</p><h2>'+t('Best practices','أفضل الممارسات')+'</h2><p>'+esc(tips[1])+'</p>'+selfQuiz(index,locale)+'<div class="actions">'+(index>0?'<a class="btn" href="'+link(index-1)+'">'+t('Previous','السابق')+'</a>':'')+(index+1<topics.length?'<a class="btn primary" href="'+link(index+1)+'">'+t('Next','التالي')+'</a>':'')+'<a href="/library">'+t('Library','المكتبة')+'</a></div></article></div></main><script src="/reference.js"></script></body></html>';
}
const referenceJS="document.getElementById('referenceMarks')?.addEventListener('click',async e=>{const b=e.target.closest('button[data-mark]');if(!b||b.disabled)return;const active=b.getAttribute('aria-pressed')==='true';const status=document.getElementById('markStatus');b.disabled=true;try{const res=await fetch('/api/reference-mark',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:b.dataset.mark,item:document.getElementById('referenceMarks').dataset.index,value:active?'':'1'})});if(!res.ok)throw Error();b.setAttribute('aria-pressed',String(!active));b.textContent=b.textContent.replace(/ ✓$/,'')+(!active?' ✓':'');status.textContent=(document.documentElement.lang==='en'?'Saved':'تم الحفظ')}catch{status.textContent=(document.documentElement.lang==='en'?'Could not save. Try again.':'تعذر الحفظ، حاول مجددًا')}finally{b.disabled=false}});document.addEventListener('click',e=>{if(e.target.id!=='checkReference')return;const selected=document.querySelector('#referenceQuiz input:checked');document.getElementById('quizResult').textContent=!selected?(document.documentElement.lang==='en'?'Choose an answer first':'اختر إجابة أولًا'):selected.value==='1'?(document.documentElement.lang==='en'?'Correct answer':'إجابة صحيحة'):(document.documentElement.lang==='en'?'Incorrect answer':'إجابة غير صحيحة');if(selected)document.getElementById('quizExplanation').open=true});document.getElementById('copyReference')?.addEventListener('click',async()=>{const status=document.getElementById('copyStatus');try{await navigator.clipboard.writeText(document.getElementById('referenceCode').textContent);status.textContent=(document.documentElement.lang==='en'?'Code copied':'تم نسخ الكود')}catch{status.textContent=(document.documentElement.lang==='en'?'Could not copy automatically; select the code and copy it.':'تعذر النسخ التلقائي، حدد النص وانسخه يدويًا')}})"

function library(names,query,marks=[]){
 const read=marks.filter(x=>x.kind==='ref_read'&&x.value==='1').length,stars=marks.filter(x=>x.kind==='ref_star'&&x.value==='1'&&referenceTopics[Number(x.item)])
 const term=query.trim().slice(0,120),matches=term?[...names].filter(([id,title])=>String(title).toLowerCase().includes(term.toLowerCase())):[...names].slice(0,24)
 return top+`<title>مكتبة التعلم | Academy Harrab</title></head><body>${nav(true)}<main class="wrap portal"><section class="academyBanner"><h1>مكتبة التعلم</h1><p>ابحث في عناوين الدروس واستكشف مرجع الأكاديمية العربي.</p></section><section><h2>البحث في المنهج</h2><form action="/library" method="get"><label for="lessonSearch">عنوان الدرس أو موضوع المرجع</label><input id="lessonSearch" name="q" maxlength="120" value="${esc(term)}" type="search"><button class="btn primary">بحث</button></form><p>${term?matches.length+' نتيجة':'أحدث قائمة مختصرة من المنهج'}</p><div class="grid">${matches.slice(0,100).map(([id,title])=>'<article><h3>'+esc(title)+'</h3><a href="/learn">فتح مساحة التعلم</a></article>').join('')||'<p>لم نجد نتائج مطابقة.</p>'}</div>${matches.length>100?'<p>ضيّق البحث لعرض نتائج أكثر تحديدًا.</p>':''}</section><section><h2>مرجع Academy Harrab</h2><p>تقدم القراءة: ${read} / ${referenceTopics.length}</p><progress value="${read}" max="${referenceTopics.length}"></progress><h3>المفضلة</h3><ul>${stars.map(x=>'<li><a href="/reference?id='+Number(x.item)+'">'+esc(referenceTopics[Number(x.item)][0])+'</a></li>').join('')||'<li>لم تضف مواضيع بعد.</li>'}</ul><p>شروحات عربية مختصرة مع أمثلة عملية من إعداد الأكاديمية.</p><div class="grid">${referenceTopics.filter(t=>!term||t.join(' ').toLowerCase().includes(term.toLowerCase())).map(t=>'<article><h3>'+esc(t[0])+'</h3><p>'+esc(t[1])+'</p><pre dir="ltr"><code>'+esc(t[2])+'</code></pre><p><b>جرّب بنفسك:</b> '+esc(t[3])+'</p><a class="btn" href="/reference?id='+referenceTopics.indexOf(t)+'">قراءة المرجع</a></article>').join('')}</div></section></main></body></html>`
}

const number=(n,max=1440)=>Number.isInteger(n)&&n>=0&&n<=max
const str=(s,n=8000)=>typeof s==='string'&&s.length<=n
const fail=(message,status=400)=>{throw Response.json({message},{status,headers:{'Cache-Control':'no-store'}})}
export async function serve(req,db,identity,now=Math.floor(Date.now()/1000)){
 try{
 const url=new URL(req.url),path=url.pathname.slice(1),key=url.searchParams.get('id'),post=req.method==='POST'
 if(!post&&req.method!=='GET'&&req.method!=='HEAD')fail('طريقة غير مقبولة',405)
 let locale=localeOf(req),verifiedOwner=false,publicIndexable=PUBLIC_SEO_PATHS.includes(url.pathname);
 const send=(s,type='text/html',status=200)=>{
  let body=type==='text/html'?decorateAcademyDocument(locale==='en'?translateNavigation(s):s,url.pathname+url.search,{signedIn:!!identity,locale,status,ownerAccess:verifiedOwner}):s;
  if(type==='text/html'&&status===200&&PUBLIC_SEO_PATHS.includes(url.pathname))body=publicLocaleLinks(body,url.pathname,locale,url.origin);
  const approvedAsset=['robots.txt','sitemap.xml','hero.svg','academy-icon.svg'].includes(path);
  const blockIndex=status!==200||(!approvedAsset&&(!publicIndexable||!!identity||type!=='text/html'));
  return new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',...(blockIndex?{'X-Robots-Tag':'noindex'}:{})}})
 }
 const json=v=>send(JSON.stringify(v),'application/json')
 const proof=indexNowProof(url.pathname,req.method,process.env.ACADEMY_INDEXNOW_KEY);if(proof)return proof;
 if(path==='manifest.webmanifest')return send("{\"id\":\"/\",\"name\":\"Academy Harrab\",\"short_name\":\"Harrab Academy\",\"lang\":\"ar\",\"dir\":\"rtl\",\"start_url\":\"/\",\"scope\":\"/\",\"display\":\"standalone\",\"background_color\":\"#0b1220\",\"theme_color\":\"#0b1220\",\"icons\":[{\"src\":\"/academy-icon.svg\",\"sizes\":\"any\",\"type\":\"image/svg+xml\",\"purpose\":\"any\"}]}",'application/manifest+json')
 if(path==='academy-icon.svg')return send(harrabBrandSvg,'image/svg+xml')
 if(path==='academy-brand-motion.css')return send(brandMotionCSS,'text/css')
 if(path==='academy-brand-motion.js')return send(brandMotionScript,'text/javascript')
 if(path==='academy-redesign.css')return send(academyRedesignCSS,'text/css')
 if(path==='academy-studio.css')return send(studioCSS,'text/css')
 if(path==='academy-curriculum-builder.js')return send(curriculumBuilderScript,'text/javascript')
 if(path==='academy-curriculum-builder.css')return send(curriculumBuilderCSS,'text/css')
 if(path==='academy-product-auth.css')return send(productAuthCSS,'text/css')
 if(path==='academy-product-auth.js')return send(productAuthScript,'text/javascript')
 if(path==='academy-content-schedule.js')return send(contentScheduleScript,'text/javascript')
 if(path==='academy-media-library.js')return send(mediaLibraryScript,'text/javascript')
 if(path==='academy-notices.js')return send(noticesScript,'text/javascript')
 if(path==='academy-notices.css')return send(noticesCSS,'text/css')
 if(path==='academy-study-calendar.js')return send(studyCalendarScript,'text/javascript')
 if(path==='academy-study-calendar.css')return send(studyCalendarCSS,'text/css')
 if(path==='academy-product-admin.js')return send(ownerTelemetryScript,'text/javascript')
 if(path==='academy-product-admin.css')return send(adminProductCSS,'text/css')
 if(path==='academy-product-dashboard.css')return send(productDashboardCSS,'text/css')
 if(path==='academy-career.css')return send(careerCSS,'text/css')
 if(path==='academy-ide.css')return send(ideCSS,'text/css')
 if(path==='academy-challenges.css')return send(challengeCSS,'text/css')
 if(path==='academy-challenges.js')return send(challengeScript,'text/javascript')
 if(path==='academy-lesson-studio.css')return send(lessonStudioCSS,'text/css')
 if(path==='academy-lesson-studio.js')return send(lessonStudioScript,'text/javascript')
 if(path==='academy-ide.js')return send(ideScript,'text/javascript')
 if(path==='academy-career.js')return send(careerScript,'text/javascript')
 if(path==='academy-studio.js')return send(studioScript,'text/javascript')
 if(path==='academy-studio-operations.js')return send(studioOperationsScript,'text/javascript')
 if(path==='academy-v2-support.js')return send(supportScript,'text/javascript')
 if(path==='academy-v2-release-control.js')return send(releaseControlScript,'text/javascript')
 if(path==='academy-v2-payments.js')return send(academyPaymentScript,'text/javascript')
 if(path==='academy-v2-drafts.js')return send(draftEditorScript,'text/javascript')
 if(path==='academy-v2-plans.js')return send(commercialEditorScript,'text/javascript')
 if(path==='academy-v2-enrollment.js')return send(enrollmentReviewScript,'text/javascript')
 if(path==='academy-v2-study.js')return send(studyHubScript,'text/javascript')
 if(path==='academy-v2-projects.js')return send(projectOverviewScript,'text/javascript')
 if(path==='academy-v2-project-session.js')return send(projectSessionScript,'text/javascript')
 if(path==='academy-v2-project.css')return send(projectCSS,'text/css')
 if(path==='academy-v2-assessment.js')return send(assessmentScript,'text/javascript')
 if(path==='academy-v2-assessment.css')return send(assessmentCSS,'text/css')
 if(path==='academy-v2-lab.js')return send(pythonLabScript,'text/javascript')
 if(path==='academy-v2-lab.css')return send(pythonLabCSS,'text/css')
 if(path==='academy-v2-reader.css')return send(lessonReaderCSS,'text/css')
 if(path==='academy-v2-reader.js')return send(lessonReaderScript,'text/javascript')
 if(path==='academy-v2-learning.css')return send(studentLearningCSS,'text/css')
 if(path==='academy-v2-roadmap.js')return send(learningRoadmapScript,'text/javascript')
 if(path==='academy-v2-import.js')return send(curriculumImportScript,'text/javascript')
 if(path==='academy-v2-release.js')return send(releaseReviewScript,'text/javascript')
 if(path==='academy-v2-platform-settings.js')return send(platformSettingsScript,'text/javascript')
 if(path==='academy-v2-curriculum.js')return send(curriculumEditorScript,'text/javascript')
 if(path==='academy-sw.js')return send("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate'||e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang=\"ar\" dir=\"rtl\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>Academy Harrab</title><h1>لا يوجد اتصال بالإنترنت</h1><p>أعد الاتصال لمتابعة التعلم بأمان.</p><a href=\"/\">إعادة المحاولة</a></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})))});",'text/javascript')
 if(path==='pwa.js')return send("if('serviceWorker' in navigator&&window.isSecureContext)window.addEventListener('load',()=>navigator.serviceWorker.register('/academy-sw.js').catch(()=>{}));",'text/javascript')
 if(path==='study-goal.js')return send("document.getElementById('studyGoal')?.addEventListener('submit',async e=>{e.preventDefault();const form=e.target,b=form.querySelector('button'),status=document.getElementById('goalStatus');if(b.disabled)return;b.disabled=true;try{const r=await fetch('/api/activity',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'goal',item:'weekly',value:document.getElementById('goalMinutes').value})});if(!r.ok)throw Error();location.reload()}catch{status.textContent='تعذر حفظ الهدف';b.disabled=false}})",'text/javascript')
 if(path==='certificate-admin.js')return send("document.querySelectorAll('[data-revoke-certificate]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm(document.documentElement.lang==='en'?'Permanently revoke this certificate?':'إلغاء هذه الشهادة نهائيًا؟'))return;b.disabled=true;try{const r=await fetch('/admin/certificates/revoke',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:b.dataset.revokeCertificate})});if(!r.ok)throw Error();location.reload()}catch{document.getElementById('revokeStatus').textContent=document.documentElement.lang==='en'?'Could not revoke certificate.':'تعذر إلغاء الشهادة';b.disabled=false}}))",'text/javascript')
 if(path==='certificate.js')return send("document.getElementById('issueCertificate')?.addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;try{const r=await fetch('/certificates/issue',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error();location.reload()}catch{document.getElementById('certificateStatus').textContent='تعذر إصدار الشهادة';b.disabled=false}})",'text/javascript')
 if(path==='reference.js')return send(referenceJS,'text/javascript')
 if(path==='theme.js')return send(themeJS,'text/javascript')
 if(path==='responsive.css')return send(responsiveCSS,'text/css')
 if(path==='ecosystem.css')return send(academyEcosystemCSS,'text/css')
 if(path==='practice.js')return send(practiceScript,'text/javascript')
 if(path==='practice'){
  if(post)fail('طريقة غير مقبولة',405)
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
  return send(head+academyMetadata(url.origin,'/practice',locale,{indexable:!identity})+'</head><body>'+nav(!!identity)+'<main class="wrap portal">'+localPractice(locale)+'</main>'+ecosystemFooter(locale)+'<script src="/practice.js" defer></script></body></html>')
 }

 if(path.startsWith('u/')){
  if(post)fail('طريقة غير مقبولة',405);
  const profile=await publicDeveloperProfile(db,path.slice(2));
  if(!profile)fail('Profile unavailable',404);
  return send(renderPublicCareer(profile,locale));
 }
 if(['style.css','modern.css','portal.css','hero.svg','sky.svg'].includes(path))return send(assets[path],path.endsWith('svg')?'image/svg+xml':'text/css')
 if(path==='robots.txt'){if(post)fail('طريقة غير مقبولة',405);return send(academyRobots(url.origin),'text/plain')}
 if(path==='llms.txt'){
  if(post)fail('طريقة غير مقبولة',405);
  const runtime=await readRuntimeConfig(db);
  return send(academyLlms(publicIndexPaths(runtime)),'text/plain');
 }
 if(path==='sitemap.xml'){
  if(post)fail('طريقة غير مقبولة',405);
  const runtime=await readRuntimeConfig(db),paths=publicIndexPaths(runtime),fallback=runtime.enabled?runtime.engine.settings.default_locale:'ar';
  return send(academySitemap(url.origin,paths,fallback),'application/xml');
 }
 const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql),rows=async(...args)=>(await q(...args).all()).results
 const list=async kind=>(await rows('SELECT id,data FROM records WHERE kind=?',kind)).map(r=>({...JSON.parse(r.data),id:r.id}))
 const put=(kind,id,v)=>q('INSERT INTO records VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=EXCLUDED.data',kind,id,JSON.stringify(v)).run()
 const cfg={...base,...(await list('settings'))[0]},plans=await list('plan')
 if(path==='verify-certificate'&&!post){
 const token=url.searchParams.get('token')||''
 const record=/^[a-f0-9]{48}$/.test(token)?await q("SELECT data FROM records WHERE kind='certificate' AND data::jsonb->>'token'=? LIMIT 1",token).first():null
 const cert=record?JSON.parse(record.data):null
 const valid=cert&&!cert.revoked
 const t=(en,ar)=>locale==='en'?en:ar,head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
 return send(head+'<title>'+t('Verify certificate','التحقق من الشهادة')+' | Academy</title></head><body>'+nav(!!identity)+'<main class="wrap portal"><section class="academyBanner"><h1>'+t('Verify a completion certificate','التحقق من شهادة الإتمام')+'</h1><p>'+t('Check the Academy issuance record.','تحقق من سجل الإصدار لدى الأكاديمية.')+'</p></section><form method="get" action="/verify-certificate"><input type="hidden" name="lang" value="'+locale+'"><label>'+t('Certificate number','رقم الشهادة')+'<input name="token" dir="ltr" maxlength="48" required value="'+esc(token.slice(0,48))+'"></label><button class="btn primary">'+t('Verify','تحقق')+'</button></form>'+(valid?'<article><h2>'+t('Valid completion certificate','شهادة إتمام صالحة')+'</h2><p>'+esc(cert.course)+'</p><p>'+t('Units passed: ','الوحدات المجتازة: ')+esc(cert.units)+'</p><p>'+t('Issued: ','تاريخ الإصدار: ')+esc(new Date(cert.issued*1000).toISOString().slice(0,10))+'</p><p>'+t('This page does not disclose the student’s identity or email.','لا تعرض هذه الصفحة هوية الطالب أو بريده الإلكتروني.')+'</p></article>':token?'<p role="status">'+t('Certificate not found or revoked.','الشهادة غير موجودة أو ملغاة.')+'</p>':'')+'</main></body></html>');

 }
 if(!path||['courses','about','pricing'].includes(path)){
  if(post)fail('طريقة غير مقبولة',405);
  let publicRuntime;try{publicRuntime=await readRuntimeConfig(db)}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
  if(publicRuntime.enabled){
   try{
    locale=localeOf(req,publicRuntime.engine.settings.default_locale);
    const model=publicReleaseModel(publicRuntime,locale,await publicPaymentPricing(db)),head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
    publicIndexable=publicIndexPaths(publicRuntime).includes(url.pathname);
    const meta=academyMetadata(url.origin,url.pathname,locale,{indexable:publicIndexable&&!identity,visible:model.visible,defaultLocale:publicRuntime.engine.settings.default_locale});
    return send(head+meta+'</head><body>'+nav(!!identity)+(path==='pricing'?renderAcademyPublicPricing(model.plans,!!identity,model.registration,locale):renderPublicRelease(model,path,!!identity,locale))+ecosystemFooter(locale)+'</body></html>');
   }catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
  }
 }
 if(path==='pricing'){const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;return send(head+academyMetadata(url.origin,'/pricing',locale,{indexable:!identity})+'</head><body>'+nav(!!identity)+renderAcademyPublicPricing(plans.filter(p=>p.active===true),!!identity,cfg.open!==false,locale)+ecosystemFooter(locale)+'</body></html>');}
 if(!path)return send(landing(cfg,plans,!!identity,url.origin,locale))
 if(['courses','about'].includes(path))return send(publicPage(path,!!identity,url.origin,locale))
 if(!identity)return (path.startsWith('admin/product/')||['learn','challenges','ide','lab','account','profile','admin','dashboard','notifications','achievements','help','settings','admin/v2/access','admin/v2/plans','admin/v2/overview','admin/v2/students','admin/v2/student','admin/v2/curriculum','admin/v2/curriculum/node','admin/v2/platform-settings','admin/v2/releases','admin/v2/curriculum-import','admin/v2/access-preview','admin/v2/activation','admin/v2/subscriptions','admin/v2/payments','account/payment-invoice','account/paddle-invoice','account/paddle-portal','account/paddle-credit-note','account/billing-email','admin/v2/support','admin/overview','admin/analytics','study','exams','roadmap','portfolio','library','reference','certificates','study/calendar'].includes(path))?Response.redirect(url.origin+login,302):fail('سجّل الدخول',401)
 const {userId:id,email}=identity
 const admin=(await list('owner'))[0]?.uid===id
 verifiedOwner=admin
 if(!admin&&(path==='admin'||path.startsWith('admin/')||path==='api/admin'||path.startsWith('api/admin/')))fail('للإدارة فقط',403)
 let user=await q('SELECT * FROM users WHERE id=?',id).first()
 if(!user){
 if((await readRuntimeConfig(db)).enabled)fail('ACCOUNT_UNAVAILABLE',403);
 if(!cfg.open&&!admin)fail('التسجيل متوقف مؤقتًا',403)
 await q('INSERT INTO users(id,email,joined) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING',id,email,now).run()
 user=await q('SELECT * FROM users WHERE id=?',id).first()
 }
 if(user.blocked&&!admin)fail('الحساب موقوف من الإدارة',403)
 // This candidate has no activation writer. Fail closed if an operator enables V2 before all learning routes are integrated.
 let runtime=null
 if(!admin){
  try{runtime=await readRuntimeConfig(db);if(runtime.enabled)locale=localeOf(req,runtime.engine.settings.default_locale);if(learningRuntimeHeld(runtime,path,admin))fail('Academy 2.0 runtime integration pending',503)}
  catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }

 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Casablanca'}).format(now*1000)
 let plan=plans.find(p=>p.id===user.plan&&p.active&&user.expires>now)
 if(runtime?.enabled&&path==='settings'){const membership=await subscriptionState(db,id,now);if(membership.mode==='native')plan=runtime.engine.nativePlans.get(membership.profile.slice(5));else if(membership.profile==='free')plan=null}
 const limit=((plan?.minutes??cfg.minutes)+user.bonus)*60
 const used=()=>q('SELECT * FROM usage WHERE uid=? AND day=?',id,day).first()
 if(path==='api/admin/product/media-upload'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(req.headers.get('origin')!==url.origin)fail('Forbidden',403);
  if(!post||req.headers.get('content-type')!=='application/octet-stream'||url.searchParams.getAll('filename').length!==1||[...url.searchParams.keys()].some(k=>k!=='filename'))fail('INVALID_MEDIA',400);
  if(Number(req.headers.get('content-length')||0)>MEDIA_LIMIT)fail('MEDIA_TOO_LARGE',413);
  try{return json(await storeMedia(db,id,now,url.searchParams.get('filename'),Buffer.from(await req.arrayBuffer())))}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='api/admin/product/media-download'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(post||url.searchParams.getAll('id').length!==1||[...url.searchParams.keys()].some(k=>k!=='id'))fail('INVALID_QUERY',400);
  try{const m=await getMedia(db,id,key);return new Response(req.method==='HEAD'?null:m.data,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(m.filename),'Content-Length':String(m.bytes),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='account/billing-email'){
  if(admin||process.env.ACADEMY_BILLING_EMAIL_ENABLED!=='true')fail('ACADEMY_EMAIL_DISABLED',503);
  if(url.searchParams.size)fail('INVALID_QUERY',400);
  let notice='';
  if(post){
   if(req.headers.get('origin')!==url.origin||req.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')fail('Forbidden',403);
   const raw=await req.text();if(raw.length>512)fail('INVALID_REQUEST',400);
   const form=new URLSearchParams(raw),keys=[...form.keys()];
   if(new Set(keys).size!==keys.length||keys.some(k=>!['action','code'].includes(k)))fail('INVALID_REQUEST',400);
   try{notice=(await changeAcademyBillingEmail(db,id,email,locale,Object.fromEntries(form))).state;}catch(e){if(e instanceof DraftPolicyError)notice='error';else throw e;}
  }
  const state=await academyBillingEmailState(db,id,email),head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
  return send(head+'<title>Billing email | Academy</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderAcademyBillingEmail(state,locale,notice)+'</main>'+ecosystemFooter(locale)+'</body></html>');
 }
 let body={}
 if(post){
 if(req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')fail('طلب غير مسموح',403)
 const s=await req.text();if(s.length>(path==='api/v2/payments/proof'?1500000:path==='api/product/ide-workspace'?200000:50000))fail('النص طويل جدًا')
 try{body=JSON.parse(s)}catch{fail('طلب غير صالح')}
 if(!body||typeof body!=='object'||Array.isArray(body))fail('بيانات غير صالحة')
 }
 if(path==='api/product/challenge-practice'){
  if(!post)fail('طريقة غير مقبولة',405);
  try{return json(await recordChallengePractice(db,{actor:id,admin,day,now,active:runtime?.enabled===true},body))}
  catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(path==='challenges'){
  if(post)fail('طريقة غير مقبولة',405);
  if(runtime?.enabled){try{await activeLabPolicy(db,id,null,now)}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}}
  const state=await ownChallengeStatus(db,id,day),head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
  return send(head+'<title>Academy | Daily Python challenge</title><link rel="stylesheet" href="/academy-challenges.css"><link rel="stylesheet" href="/academy-ide.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderDailyChallenge(state,locale,day)+'</main><script src="/academy-challenges.js" defer></script><script src="/academy-ide.js" defer></script></body></html>');
 }
 if(path==='api/product/ide-telemetry'){
  if(url.search)fail('INVALID_QUERY',400);
  try{if(post){if(runtime?.enabled)await activeLabPolicy(db,id,null,now);return json(await recordTelemetry(db,id,now,body))}return json(await telemetryStatus(db))}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='api/admin/product/ide-telemetry-policy'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(!post||url.search)fail('INVALID_QUERY',400);
  try{return json({success:true,data:await saveTelemetryPolicy(db,id,body)})}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='api/product/ide-workspace'){
  try{
   const version=url.searchParams.get('version'),project=url.searchParams.get('project');
   if([...url.searchParams.keys()].some(k=>!['version','project'].includes(k)||url.searchParams.getAll(k).length!==1)||post&&version!==null)fail('طلب غير صالح',400);
   const ctx={actor:id,admin,day,now,active:runtime?.enabled===true};
   return post?json({success:true,data:await saveIDEWorkspace(db,ctx,body,{project,course:C})}):json(await ownIDEWorkspace(db,ctx,version,{project,course:C}));
  }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(path==='api/product/profile'){
  try{if(post)return json({success:true,data:await saveDeveloperProfile(db,id,body,now)});return json(await ownDeveloperProfile(db,id))}
  catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(path==='profile'){
  if(post)fail('طريقة غير مقبولة',405);
  const profile=await ownDeveloperProfile(db,id);
  let learning=null;try{learning=runtime?.enabled?await activeLearningSummary(db,id,now,locale):await readLearningModel(db,{id,course:C,limit,admin,plan,day,locale,spent:(await used())?.spent||0})}catch(e){if(!(e instanceof DraftPolicyError))throw e}
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
  return send(head+'<title>Academy | '+(locale==='en'?'My developer profile':'ملفي المهني')+'</title><link rel="stylesheet" href="/academy-career.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderPrivateCareer(profile,learning,locale)+'</main><script defer src="/academy-career.js"></script></body></html>');
 }
 const controlPage=(title,html)=>send((locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top)+'<title>'+esc(title)+' | Academy Harrab</title></head><body>'+nav(true)+'<main class="wrap portal">'+html+'</main><script src="/academy-v2-release-control.js" defer></script><script src="/academy-v2-payments.js" defer></script>'+ecosystemFooter(locale)+'</body></html>');
 if(path==='api/admin/v2/student-controls'){
  if(!admin||user.blocked)fail('للإدارة فقط',403);
  if(url.searchParams.getAll('uid').length!==1||[...url.searchParams.keys()].some(k=>k!=='uid'))fail('طلب غير صالح',400);
  try{const v=await ownerStudentControls(db,id,url.searchParams.get('uid'),post?body:null,now);return post?json({success:true,data:v}):json(v)}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(path==='admin/v2/payments'||path==='api/admin/v2/payments'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(post&&path!=='api/admin/v2/payments')fail('طريقة غير مقبولة',405);
  try{const v=post&&body?.action==='paddle_policy'?await ownerAcademyPaddlePolicy(db,id,body):post&&body?.action==='paddle_catalog_sync'?await syncPaddleCatalog(db,id,body):await ownerPaymentSettings(db,id,post?body:null);return post?json({success:true,data:v}):path.startsWith('api/')?json(v):controlPage('Payments',renderOwnerPaymentSettings(v,locale));}
  catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['api/v2/payments','api/v2/payments/proof','account/payment-invoice','account/paddle-invoice','account/paddle-portal','account/paddle-credit-note'].includes(path)){
  if(admin||runtime?.enabled!==true)fail('PAYMENT_RUNTIME_UNAVAILABLE',503);
  try{
   if(path==='account/paddle-credit-note'){
    if(post||url.searchParams.getAll('orderId').length!==1||url.searchParams.getAll('refundId').length!==1||[...url.searchParams.keys()].some(k=>!['orderId','refundId','lang'].includes(k)))fail('PAYMENT_ORDER_INVALID',400);
    const note=await academyPaddleCreditNote(db,id,url.searchParams.get('orderId'),url.searchParams.get('refundId'));
    return new Response(null,{status:303,headers:{Location:note,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
   }
   if(path==='account/paddle-portal'){
    if(post||url.searchParams.getAll('orderId').length!==1||[...url.searchParams.keys()].some(k=>!['orderId','lang'].includes(k)))fail('PAYMENT_ORDER_INVALID',400);
    const portal=await academyPaddlePortal(db,id,url.searchParams.get('orderId'));
    return new Response(null,{status:303,headers:{Location:portal,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
   }
   if(path==='account/paddle-invoice'){
    if(post||url.searchParams.getAll('orderId').length!==1||[...url.searchParams.keys()].some(k=>!['orderId','lang'].includes(k)))fail('PAYMENT_ORDER_INVALID',400);
    const invoice=await academyPaddleInvoice(db,id,url.searchParams.get('orderId'));
    return new Response(null,{status:303,headers:{Location:invoice,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
   }
   if(path==='account/payment-invoice'){
    if(post||url.searchParams.getAll('orderId').length!==1||[...url.searchParams.keys()].some(k=>!['orderId','lang'].includes(k)))fail('PAYMENT_ORDER_INVALID',400);
    const v=await academyCheckoutAction(db,id,{action:'invoice',orderId:url.searchParams.get('orderId')},{now});
    return controlPage('Academy invoice',renderAcademyInvoice(v.invoice,locale));
   }
   if(!post||url.searchParams.size!==0||(path==='api/v2/payments/proof')!==(body.action==='proof'))fail('PAYMENT_ACTION_INVALID',400);
   if(body.action==='save_billing_preference'){if(Object.keys(body).sort().join(',')!=='action,provider,revision')fail('PAYMENT_ACTION_INVALID',400);return json({success:true,data:await academyBillingPreference(db,id,{provider:body.provider,revision:body.revision})});}
   if(body.action==='paddle_refund_status'){if(Object.keys(body).sort().join(',')!=='action,orderId')fail('PAYMENT_ACTION_INVALID',400);return json({success:true,data:await academyPaddleRefundStatus(db,id,body.orderId)});}
   const isPaddle=['paddle_prepare','paddle_start','paddle_status','paddle_cancel'].includes(body.action);
   const v=isPaddle?await academyPaddleCheckoutAction(db,id,{...body,action:body.action.slice(7)},{now}):await academyCheckoutAction(db,id,body,{now});
   return json({success:true,data:v});
  }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['admin/v2/activation','api/admin/v2/activation','admin/v2/subscriptions','api/admin/v2/subscriptions'].includes(path)){
  if(!admin||user.blocked)fail('للإدارة فقط',403);
  if(post&&!path.startsWith('api/'))fail('طريقة غير مقبولة',405);
  try{
   if(path.endsWith('/activation')){
    if([...url.searchParams.keys()].some(k=>!['release','lang'].includes(k))||url.searchParams.getAll('release').length>1)fail('طلب غير صالح',400);
    const v=await activationReview(db,id,C,url.searchParams.get('release'),post?body:null,now);
    return post?json({success:true,data:v}):path.startsWith('api/')?json(v):controlPage('Release activation',renderActivation(v,locale));
   }
   const v=post?await decideSubscription(db,id,body,now):await ownerSubscriptions(db,id);
   return post?json({success:true,data:v}):path.startsWith('api/')?json(v):controlPage('Subscriptions',renderOwnerSubscriptions(v,locale));
  }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(!admin&&runtime?.enabled&&(path==='account'||path==='api/v2/subscription')){
  try{
   if(post&&path==='account')fail('طريقة غير مقبولة',405);
   const v=post?await requestSubscription(db,id,body,now):await subscriptionState(db,id,now);
   if(post)return json({success:true,data:v});if(path.startsWith('api/'))return json(v);
   const payments=await studentPayments(db,id);
   return controlPage('My membership',renderSubscription({...v,payments},locale)+renderStudentPayments(v,{...payments,preference:await academyBillingPreference(db,id)},locale)+(process.env.ACADEMY_BILLING_EMAIL_ENABLED==='true'?'<p><a class="btn" href="/account/billing-email">'+(locale==='en'?'Verify billing email':'تأكيد بريد الاشتراك')+'</a></p>':''));
  }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(path==='api/v2/subscription')fail('SUBSCRIPTION_RUNTIME_UNAVAILABLE',503);
 if(!admin&&runtime?.enabled&&path==='api/request')fail('USE_V2_SUBSCRIPTION',409);
 if(admin&&post&&['api/admin/decision','api/admin/settings','api/admin/track','api/admin/unit','api/admin/plan','api/admin/user','api/admin/lesson','api/admin/project','api/admin/grades'].includes(path)){
  if((await readRuntimeConfig(db)).enabled)fail('LEGACY_ADMIN_WRITES_DISABLED',409);
 }
 if(['admin/v2/access-preview','api/admin/v2/access-preview'].includes(path)){
 if(!admin||user.blocked)fail('للإدارة فقط',403)
 if(post)fail('طريقة غير مقبولة',405)
 try{
  if(url.searchParams.getAll('uid').length!==1||url.searchParams.getAll('release').length>1||[...url.searchParams.keys()].some(k=>!['uid','release','lang'].includes(k)))fail('طلب غير صالح',400)
  const state=await readAccessPreview(db,id,url.searchParams.get('uid'),url.searchParams.get('release'),now)
  if(path.startsWith('api/'))return json(state)
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
  return send(head+'<title>Academy 2.0 | Access preview</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderAccessPreview(state,locale)+'</main></body></html>')
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['admin/v2/curriculum-import','api/admin/v2/curriculum-import'].includes(path)){
 if(!admin||user.blocked)fail('للإدارة فقط',403)
 try{
  if([...url.searchParams.keys()].some(k=>k!=='lang'))fail('طلب غير صالح',400)
  if(post){
   if(!path.startsWith('api/'))fail('طريقة غير مقبولة',405)
   return json({success:true,data:await curriculumImport(db,id,C,body)})
  }
  const state=await curriculumImport(db,id,C)
  if(path.startsWith('api/'))return json(state)
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
  return send(head+'<title>Academy 2.0 | Import studio</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderCurriculumImport(state,locale)+'</main><script src="/academy-v2-import.js" defer></script></body></html>')
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['admin/v2/releases','api/admin/v2/releases'].includes(path)){
 if(!admin||user.blocked)fail('للإدارة فقط',403)
 try{
  if([...url.searchParams.keys()].some(k=>k!=='lang'))fail('طلب غير صالح',400)
  if(post){
   if(!path.startsWith('api/'))fail('طريقة غير مقبولة',405)
   return json({success:true,data:await reviewRelease(db,id,C,body)})
  }
  const state=await reviewRelease(db,id,C)
  if(path.startsWith('api/'))return json(state)
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
  return send(head+'<title>Academy 2.0 | Release review</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderReleaseReview(state,locale)+'</main><script src="/academy-v2-release.js" defer></script></body></html>')
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['admin/v2/platform-settings','api/admin/v2/platform-settings'].includes(path)){
 if(!admin||user.blocked)fail('للإدارة فقط',403)
 try{
  if([...url.searchParams.keys()].some(k=>k!=='lang'))fail('طلب غير صالح',400)
  if(post){
   if(!path.startsWith('api/'))fail('طريقة غير مقبولة',405)
   return json({success:true,data:await savePlatformSettings(db,id,body)})
  }
  const state=await readPlatformSettings(db,cfg)
  if(path.startsWith('api/'))return json(state)
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
  return send(head+'<title>Academy 2.0 | Platform settings</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderPlatformSettings({...state,editable:state.enabled===true&&(await readRuntimeConfig(db)).enabled},locale)+'</main><script src="/academy-v2-platform-settings.js" defer></script></body></html>')
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['admin/v2/curriculum','admin/v2/curriculum/node','api/admin/v2/curriculum','api/admin/v2/curriculum/node'].includes(path)){
 if(!admin)fail('للإدارة فقط',403)
 try{
  if(path.endsWith('/node')){
   if(post)fail('طريقة غير مقبولة',405)
   if(url.searchParams.getAll('id').length!==1||[...url.searchParams.keys()].some(k=>!['id','lang'].includes(k)))fail('طلب غير صالح',400)
   const state=await readCurriculumNode(db,key)
   if(path.startsWith('api/'))return json(state)
   const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
   return send(head+'<title>Academy 2.0 | Curriculum draft</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderCurriculumNode({...state,editable:state.enabled===true&&(await readRuntimeConfig(db)).enabled},locale)+'</main><script src="/academy-v2-curriculum.js" defer></script></body></html>')
  }
  if(post&&path!=='api/admin/v2/curriculum')fail('طريقة غير مقبولة',405)
  const edits=await rows("SELECT id,data::jsonb->>'title' title,(data::jsonb->>'unit')::int unit,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='lesson' ORDER BY id LIMIT 5001")
  const inventory=currentLessonInventory(C.parts,edits)
  if(post)return json({success:true,data:await saveCurriculumDraft(db,id,body,new Set(inventory.map(l=>l.id)))})
  const state=await readCurriculumOverview(db,inventory,url.searchParams)
  if(path.startsWith('api/'))return json(state)
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
  return send(head+'<title>Academy 2.0 | Curriculum studio</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderCurriculumOverview({...state,editable:state.enabled===true&&(await readRuntimeConfig(db)).enabled},locale)+'</main><script src="/academy-v2-curriculum.js" defer></script></body></html>')
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);if(e?.code==='23505')return send(JSON.stringify({success:false,error:'DUPLICATE_SOURCE_LESSON'}),'application/json',409);throw e}
 }
 if(['api/admin/product/content-schedule','api/admin/product/content-schedule-cancel'].includes(path)){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(!post||url.search)fail('INVALID_QUERY',400);
  try{return json(path.endsWith('-cancel')?await cancelContentSchedule(db,id,body,now):await scheduleContentRelease(db,id,C,body,now))}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='admin/product/content-schedule'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(post||[...url.searchParams.keys()].some(k=>!['lang','release'].includes(k)||url.searchParams.getAll(k)!==1))fail('INVALID_QUERY',400);
  try{const state=await contentScheduleView(db,id),list=await activationReview(db,id,C,null,null,now),release=url.searchParams.get('release'),review=release?await contentSchedulePreview(db,id,C,release,now):null;
   const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
   return send(head+'<title>Academy | Scheduled publication</title><link rel="stylesheet" href="/academy-product-dashboard.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderContentSchedule(state,review,list.candidates,locale,now)+'</main><script src="/academy-content-schedule.js" defer></script></body></html>');
  }catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='api/admin/product/media-delete'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(!post||url.search)fail('INVALID_QUERY',400);
  try{return json(await deleteMedia(db,id,now,body))}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='admin/product/media-library'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(post||[...url.searchParams.keys()].some(k=>k!=='lang'||url.searchParams.getAll(k)!==1))fail('INVALID_QUERY',400);
  try{const m=await readMediaLibrary(db,id),head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
  return send(head+'<title>Academy | Media library</title><link rel="stylesheet" href="/academy-product-dashboard.css"><link rel="stylesheet" href="/academy-notices.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderMediaLibrary(m,locale)+'</main><script src="/academy-media-library.js" defer></script></body></html>')}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='api/admin/product/notices'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(!post||url.search)fail('INVALID_QUERY',400);
  try{return json(await ownerNoticeAction(db,id,now,body))}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='admin/product/notices'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(post||[...url.searchParams.keys()].some(k=>k!=='lang'||url.searchParams.getAll(k)!==1))fail('INVALID_QUERY',400);
  try{const notices=await ownerNotices(db,id),head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;return send(head+'<title>Academy | Notices</title><link rel="stylesheet" href="/academy-product-dashboard.css"><link rel="stylesheet" href="/academy-notices.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderOwnerNotices(notices,locale,now)+'</main><script src="/academy-notices.js" defer></script></body></html>')}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='api/product/notice-read'){
  if(!post||url.search)fail('INVALID_QUERY',400);
  try{return json(await markNoticeRead(db,id,now,body))}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='api/admin/product/curriculum-order'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(!post||url.search)fail('INVALID_QUERY',400);
  try{return json({success:true,data:await reorderCurriculumDraft(db,id,body)})}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='admin/product/curriculum-builder'){
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(post||[...url.searchParams.keys()].some(k=>!['parent','lang'].includes(k)||url.searchParams.getAll(k).length!==1))fail('INVALID_QUERY',400);
  try{const m=await readCurriculumBuilder(db,id,url.searchParams.get('parent'));const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
   return send(head+'<title>Academy | Curriculum builder</title><link rel="stylesheet" href="/academy-product-dashboard.css"><link rel="stylesheet" href="/academy-curriculum-builder.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderCurriculumBuilder(m,locale)+'</main><script defer src="/academy-curriculum-builder.js"></script></body></html>');
  }catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path.startsWith('admin/product/')){
  const section=path.slice('admin/product/'.length);
  if(!adminSections.includes(section))fail('Not found',404);
  if(!admin||user.blocked!==0)fail('OWNER_REQUIRED',403);
  if(post)fail('Method not allowed',405);
  if([...url.searchParams.keys()].some(k=>!['lang',...(section==='localization'?['page']:[])].includes(k)||url.searchParams.getAll(k).length!==1))fail('INVALID_QUERY',400);
  const pageText=url.searchParams.get('page')||'1';
  if(!/^[1-9][0-9]{0,3}$/.test(pageText))fail('INVALID_PAGE',400);
  try{
   const snapshot=await readAdminProduct(db,id,{section,day,now,course:C,page:Number(pageText)});
   const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
   return send(head+'<title>'+adminTitles[section][locale==='en'?0:1]+' | Academy</title><link rel="stylesheet" href="/academy-product-dashboard.css"><link rel="stylesheet" href="/academy-product-admin.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderAdminProduct(section,snapshot,locale)+'</main>'+(section==='lab'?'<script defer src="/academy-product-admin.js"></script>':'')+'</body></html>');
  }catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(['admin/v2/overview','api/admin/v2/overview','admin/v2/students','api/admin/v2/students','admin/v2/student','api/admin/v2/student','api/admin/v2/enrollment-review'].includes(path)){
 if(!admin)fail('للإدارة فقط',403)
 try{
  if(path==='api/admin/v2/enrollment-review'){
   if(!post)fail('طريقة غير مقبولة',405)
   return json({success:true,data:await saveEnrollmentReview(db,id,body,now)})
  }
  if(post)fail('طريقة غير مقبولة',405)
  let snapshot,html
  if(path.endsWith('/overview')){snapshot=await readOwnerOverview(db,id,day,now);html=()=>renderOwnerOverview(snapshot,locale)}
  else if(path.endsWith('/students')){snapshot=await readStudentDirectory(db,id,day,url.searchParams);html=()=>renderStudentDirectory(snapshot,locale)}
  else {
   if(url.searchParams.getAll('id').length!==1||[...url.searchParams.keys()].some(k=>!['id','lang'].includes(k)))fail('طلب غير صالح',400)
   snapshot=await readStudentReview(db,id,day,key)
   const state=await q('SELECT enabled FROM v2_access_config WHERE singleton').first()
   if(!state||typeof state.enabled!=='boolean')fail('التحكم غير متاح',503)
   const controls=state.enabled?await ownerStudentControls(db,id,key,null,now):null;
   if(controls)snapshot.controls=controls;
   html=()=>renderStudentReview(snapshot,locale,state.enabled===false)+(controls?renderStudentControls(controls,key,locale):'')
  }
  if(path.startsWith('api/'))return json(snapshot)
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
  return send(head+'<title>Academy 2.0 | Owner control center</title></head><body>'+nav(true)+'<main class="wrap portal">'+html()+'</main><script src="/academy-v2-enrollment.js" defer></script><script src="/academy-v2-release-control.js" defer></script></body></html>')
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(path==='admin/v2/plans'||path==='api/admin/v2/plans'){
 if(!admin)fail('للإدارة فقط',403)
 if(post){
 if(path!=='api/admin/v2/plans')fail('طريقة غير مقبولة',405)
 try{return json({success:true,data:await saveCommercialDraft(db,id,body)})}
 catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 const state=await q('SELECT enabled FROM v2_access_config WHERE singleton').first()
 if(!state||typeof state.enabled!=='boolean')fail('التحكم غير متاح',503)
 const snapshot={enabled:state.enabled,drafts:await listCommercialDrafts(db),legacy:plans.map(p=>({id:p.id,name:p.name,price:p.price,currency:p.currency,days:p.days,active:p.active===true}))}
 if(path==='api/admin/v2/plans')return json(snapshot)
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy 2.0 | Plans</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderCommercialPlans({...snapshot,editable:snapshot.enabled===true&&(await readRuntimeConfig(db)).enabled},locale)+'</main><script src="/academy-v2-plans.js" defer></script></body></html>')
 }
 if(path==='api/admin/v2/access/draft'){
 if(!admin)fail('للإدارة فقط',403)
 if(!post)fail('طريقة غير مقبولة',405)
 try{
 const tracks=[...curriculumTrackChoices(C.tracks||[],await list('track')),...await nativeTrackChoices(db)]
 return json({success:true,data:await saveDraftPolicy(db,id,body,tracks)})
 }catch(e){
 if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status)
 throw e
 }
 }
 if(path==='admin/v2/access'||path==='api/admin/v2/access'){
 if(!admin)fail('للإدارة فقط',403)
 if(post)fail('الواجهة للقراءة فقط حاليًا',405)
 const tracks=[...curriculumTrackChoices(C.tracks||[],await list('track')),...await nativeTrackChoices(db)]
 const state=await readAccessFoundation(db,plans,tracks)
 if(path==='api/admin/v2/access')return json(state)
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy 2.0 | Harrab Cloud Academy</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderAccessFoundationBody({...state,editable:state.enabled===true&&(await readRuntimeConfig(db)).enabled},locale)+'</main><script src="/academy-v2-drafts.js" defer></script></body></html>')
 }
 if(path==='admin'&&!admin)fail('للإدارة فقط',403)
 if(path==='account'||path==='admin'){
  if(post)fail('طريقة غير مقبولة',405);
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
  const activated=admin&&path==='admin'?(await readRuntimeConfig(db)).enabled:false;
  return send(head+'<title>Academy | '+(path==='admin'?'Operations':'Membership')+'</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderStudioOperations(locale,path==='admin',activated)+'</main><script src="/academy-studio-operations.js" defer></script></body></html>');
 }
 if(path==='portal.js'||path==='gate.js')return send(assets[path],'text/javascript')
 const log=(action,target,details='')=>q('INSERT INTO journal(stamp,actor,action,target,details) VALUES(?,?,?,?,?)',now,id,action,target,details).run()
 const history=()=>rows('SELECT kind,item,value,stamp FROM activity WHERE uid=? ORDER BY stamp DESC',id)
 const week=async total=>{
 const dates=Array.from({length:7},(_,i)=>new Date(Date.parse(day+'T12:00:00Z')-(6-i)*86400000).toISOString().slice(0,10))
 const data=await rows('SELECT day,sum(spent) seconds FROM usage WHERE day BETWEEN ? AND ? '+(total?'':'AND uid=? ')+'GROUP BY day',dates[0],day,...(total?[]:[id]))
 return dates.map(day=>data.find(x=>x.day===day)||{day,seconds:0})
 }
 const titles=async()=>{
 const names=new Map(Object.values(source).map(l=>[l.id,l.title]))
 for(const l of await rows("SELECT id,(data::jsonb->>'title') title,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='lesson'"))if(l.hidden)names.delete(l.id);else names.set(l.id,l.title)
 return names
 }
 if(path==='api/help'||path==='api/admin/help'){
 const staff=path==='api/admin/help'
 if(staff&&!admin)fail('للإدارة فقط',403)
 const scope=staff?'':' AND t.uid=?',args=staff?[]:[id]
 if(!post&&!key){
 const list=await rows(`SELECT t.id,t.subject,t.lesson,t.revision,t.updated,t.status,${staff?'u.email':'NULL'} email FROM threads t JOIN users u ON u.id=t.uid WHERE 1=1${scope} ORDER BY t.status='closed', t.updated DESC`,...args)
 return json(list)
 }
 if(post&&!key){
 const {subject,lesson='',text}=body
 if(staff||runtime?.enabled&&lesson!==''||!str(subject,120)||!subject.trim()||!str(text,1800)||!text.trim()||!str(lesson,90)||lesson&&!(await titles()).has(lesson))fail('اكتب عنوانًا وسؤالًا واضحًا')
 const ticket=crypto.randomUUID()
 const r=await q("INSERT INTO threads SELECT ?,?,?,?,'open',?,1,? WHERE (SELECT count(*) FROM threads WHERE uid=? AND status!='closed')<10 RETURNING id",ticket,id,subject.trim(),lesson,JSON.stringify([{staff:false,text:text.trim(),at:now}]),now,id).first()
 if(!r)fail('لديك عشرة طلبات مفتوحة. أغلق طلبًا منتهيًا أولًا')
 return json(r)
 }
 const t=await q('SELECT t.* FROM threads t WHERE t.id=?'+scope,key,...args).first()
 if(!t)fail('الطلب غير موجود',404)
 t.messages=JSON.parse(t.messages)
 if(!post)return json(t)
 const {revision,action,text}=body
 if(revision!==t.revision)fail('تغيّرت المحادثة. أعد فتحها لقراءة آخر رد',409)
 let status=t.status
 if(action==='close'&&status!=='closed')status='closed'
 else if(action==='reopen'&&status==='closed'&&staff)status='open'
 else if(action==='reply'&&status!=='closed'&&str(text,1800)&&text.trim()&&t.messages.length<60){
 status=staff?'answered':'open'
 t.messages.push({staff,text:text.trim(),at:now})
 }else fail('راجع الرسالة وحالة الطلب. الحد الأقصى 60 رسالة')
 const updated=await q('UPDATE threads SET status=?,messages=?,revision=revision+1,updated=? WHERE id=? AND revision=? RETURNING id',status,JSON.stringify(t.messages),now,key,revision).first()
 if(!updated)fail('تغيّرت المحادثة. افتحها من جديد',409)
 if(staff)await log('support',t.uid,t.subject)
 return json(updated)
 }
 if(path==='api/drafts'){
 if(!key&&!post){
 const names=await titles()
 return json((await rows("SELECT item,updated,json_array_length(versions::json) n FROM drafts WHERE uid=? ORDER BY updated DESC",id)).map(d=>({...d,title:names.get(d.item)||(d.item==='lab'?'المختبر':d.item.startsWith('debug')?'ورشة التصحيح '+(Number(d.item.slice(5))+1):/^p\d+$/.test(d.item)?'مشروع الوحدة '+(Number(d.item.slice(1))+1):'درس غير متاح')})))
 }
 if(!str(key,90)||!key)fail('معرف غير صالح')
 const draft=await q('SELECT versions FROM drafts WHERE uid=? AND item=?',id,key).first()
 const versions=JSON.parse(draft?.versions||'[]')
 if(!post)return json(versions)
 if(body.action==='delete'){
 await q('DELETE FROM drafts WHERE uid=? AND item=?',id,key).run()
 return json(true)
 }
 if(!admin){const u=await used();if(!u||u.until<=now||u.spent>limit)fail('ابدأ جلسة الدراسة أولًا',402)}
 if(key!=='lab'&&!/^debug(?:[0-9]|1[0-9]|2[0-3])$/.test(key)&&!(/^p\d{1,2}$/.test(key)&&C.projects[key.slice(1)])&&!(await titles()).has(key))fail('المحتوى غير متاح')
 if(!str(body.code,12000)||!body.code.trim())fail('اكتب كودًا من حرف إلى 12000 حرف')
 if(versions[0]?.code===body.code)return json(versions)
 const next=[{code:body.code,at:now},...versions].slice(0,3)
 const saved=await q('INSERT INTO drafts VALUES(?,?,?,?) ON CONFLICT(uid,item) DO UPDATE SET versions=excluded.versions,updated=excluded.updated WHERE drafts.versions=? RETURNING item',id,key,JSON.stringify(next),now,draft?.versions||'[]').first()
 if(!saved)fail('تغيّرت المسوّدة من جهاز آخر، حاول مجددًا',409)
 return json(next)
 }
 if(path==='api/activity'&&post){
 const {kind,item,value}=body
 if(!str(item,90)||!str(value,2500))fail('راجع البيانات')
 if(kind==='goal'){
 if(item!=='weekly'||!number(+value,10080)||+value<1)fail('اختر من دقيقة إلى 10080 دقيقة')
 }else if(kind==='passed'){
 if(!/^\d{1,2}$/.test(item)||!C.projects[item]||value!=='1')fail('مشروع غير صالح')
 }else{
 if(!['stars','practice','done','note','last'].includes(kind)||!(await titles()).has(kind==='last'?value:item))fail('الدرس غير متاح')
 if(kind==='last'&&item!=='current'||['practice','done'].includes(kind)&&value!=='1'||kind==='stars'&&!['1',''].includes(value))fail('قيمة غير صالحة')
 }
 if(value)await q('INSERT INTO activity VALUES(?,?,?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp',id,kind,item,value,now).run()
 else await q('DELETE FROM activity WHERE uid=? AND kind=? AND item=?',id,kind,item).run()
 return json(true)
 }
 if(path==='achievements'){const model=runtime?.enabled?await activeLearningSummary(db,id,now,locale):await readLearningModel(db,{id,course:C,limit,admin,plan,day,locale,spent:(await used())?.spent||0});const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;return send(head+'<title>Academy Harrab | Achievements</title><link rel="stylesheet" href="/academy-v2-learning.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderLearningAchievements(model,locale)+'</main>'+ecosystemFooter(locale)+'</body></html>')}
 if(path==='help'||path==='admin/v2/support'){if(post)fail('طريقة غير مقبولة',405);if(path==='admin/v2/support'&&!admin)fail('للإدارة فقط',403);const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;return send(head+'<title>Academy Harrab | Support</title></head><body>'+nav(true)+'<main class="wrap portal">'+renderSupport(locale,path==='admin/v2/support')+'</main><script src="/academy-v2-support.js" defer></script></body></html>')}
 if(path==='notifications'){const messages=await rows("SELECT stamp,details FROM journal WHERE target=? AND action IN ('accepted','declined','message') ORDER BY seq DESC LIMIT 20",id);return send(notificationsPage(email,[...await academyBillingNoticeMessages(db,id,locale,now),...messages].sort((a,b)=>Number(b.stamp)-Number(a.stamp)).slice(0,20),(await list('announcement'))[0],locale,await studentNotices(db,id,now)))}
 if(path==='admin/analytics'){if(!admin)fail('للإدارة فقط',403);const exams=await q('SELECT count(*) AS attempts,count(*) FILTER (WHERE score>=threshold) AS passed,count(DISTINCT uid) AS students FROM attempts WHERE uid<>?',id).first();const marks=await q("SELECT count(*) FILTER (WHERE kind='ref_read') AS reads,count(*) FILTER (WHERE kind='ref_star') AS stars FROM activity WHERE uid<>? AND value='1'",id).first();return send((locale==='en'?adminAnalyticsEnglish:adminAnalytics)(await week(true),{...exams,...marks}))}
 if(path==='admin/overview'){if(!admin)fail('للإدارة فقط',403);const stats=await q("SELECT count(*) FILTER (WHERE id<>?) AS students,count(*) FILTER (WHERE request<>'') AS requests,count(*) FILTER (WHERE blocked<>0) AS blocked FROM users",id).first();return send((locale==='en'?adminOverviewEnglish:adminOverview)(stats.students,plans.filter(p=>p.active).length,stats.requests,stats.blocked))}
 if(path==='api/reference-mark'&&post){const {kind,item,value}=body;if(!['ref_read','ref_star'].includes(kind)||typeof item!=='string'||!/^[0-9]+$/.test(item)||String(Number(item))!==item||!referenceTopics[Number(item)]||!['','1'].includes(value))fail('بيانات غير صالحة');if(runtime?.enabled){try{return json(await scopedReferenceMark(db,id,now,{kind,item,value}))}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}}if(value)await q('INSERT INTO activity VALUES(?,?,?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp',id,kind,item,value,now).run();else await q('DELETE FROM activity WHERE uid=? AND kind=? AND item=?',id,kind,item).run();return json(true)}
 if(path==='reference'){if(runtime?.enabled&&!await referenceAccess(db,id,now))fail('Reference unavailable for this plan',403);if(!/^[0-9]+$/.test(key||'')||!referenceTopics[Number(key)])fail('موضوع غير موجود',404);return send(referencePage(Number(key),true,await rows("SELECT kind,item,value FROM activity WHERE uid=? AND kind IN ('ref_read','ref_star')",id),locale))}
 if(path==='library'){
 if(post)fail('طريقة غير مقبولة',405)
 const model=runtime?.enabled?await activeLearningSummary(db,id,now,locale):await readLearningModel(db,{id,course:C,limit,admin,plan,day,locale,spent:(await used())?.spent||0})
 const allowed=!runtime?.enabled||await referenceAccess(db,id,now),marks=allowed?await rows("SELECT kind,item,value FROM activity WHERE uid=? AND kind IN ('ref_read','ref_star')",id):[]
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy Harrab | Library</title><link rel="stylesheet" href="/academy-v2-learning.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderReferenceLibrary(model.units.flatMap(u=>u.lessons),referenceTopicsFor(locale),marks,url.searchParams.get('q')||'',locale,allowed)+'</main>'+ecosystemFooter(locale)+'</body></html>')
 }
 if(path==='portfolio'){
 if(post)fail('طريقة غير مقبولة',405)
 let state;try{state=runtime?.enabled?await activeProjectOverview(db,C,id,now,locale):await projectOverview(db,C,id,locale)}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy Harrab | Projects</title><link rel="stylesheet" href="/academy-v2-learning.css"><link rel="stylesheet" href="/academy-v2-project.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderProjectOverview(state,locale)+'</main><script src="/academy-v2-projects.js" defer></script>'+ecosystemFooter(locale)+'</body></html>')
 }
 if(path==='dashboard'||path==='roadmap'){
 if(post)fail('طريقة غير مقبولة',405)
 let state;try{state=runtime?.enabled?await activeLearningSummary(db,id,now,locale):await readLearningModel(db,{id,course:C,limit,admin,plan,day,locale,spent:(await used())?.spent||0})}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 const body=path==='dashboard'?renderProductDashboard(state,await readLearnerInsights(db,{id,day:state.day||day,learning:state}),locale):renderLearningRoadmap(state,locale)
 return send(head+'<title>Academy Harrab | '+(path==='dashboard'?'Learning dashboard':'Learning path')+'</title><link rel="stylesheet" href="/academy-v2-learning.css">'+(path==='dashboard'?'<link rel="stylesheet" href="/academy-product-dashboard.css">':'')+'</head><body>'+nav(true)+'<main class="wrap portal">'+body+'</main>'+(path==='roadmap'?'<script src="/academy-v2-roadmap.js" defer></script>':'')+ecosystemFooter(locale)+'</body></html>')
 }
 if(path==='admin/certificates/revoke'&&post){
 if(!admin)fail('للإدارة فقط',403)
 const token=body.token
 if(typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token))fail('رقم غير صالح')
 const result=await q("UPDATE records SET data=(data::jsonb || jsonb_build_object('revoked',true,'revokedAt',?::bigint))::text WHERE kind='certificate' AND data::jsonb->>'token'=? AND COALESCE((data::jsonb->>'revoked')::boolean,false)=false",now,token).run()
 if(result.rowCount)await log('certificate_revoked',id,'Certificate revoked')
 return json({ok:true})
 }
 if(path==='admin/certificates'&&!post){
 if(!admin)fail('للإدارة فقط',403)
 const certs=await rows("SELECT r.data,u.email FROM records r JOIN users u ON u.id=r.id WHERE r.kind='certificate' ORDER BY (r.data::jsonb->>'issued')::bigint DESC LIMIT 200")
 const t=(en,ar)=>locale==='en'?en:ar,head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
 return send(head+'<title>'+t('Certificate management','إدارة الشهادات')+' | Harrab Cloud Academy</title></head><body>'+nav(true)+'<main class="wrap portal"><section class="academyBanner"><h1>'+t('Certificate management','إدارة الشهادات')+'</h1><p>'+t('Review issued certificates and revoke only when necessary.','راجع الشهادات الصادرة وألغها عند الضرورة فقط.')+'</p><a class="btn" href="/admin/v2/overview">'+t('Control center','مركز التحكم')+'</a></section><section><div class="grid">'+(certs.map(row=>{const c=JSON.parse(row.data);return '<article><h3 dir="ltr">'+esc(row.email)+'</h3><p><code dir="ltr">'+esc(c.token)+'</code></p><p>'+ (c.revoked?t('Revoked','ملغاة'):t('Valid','صالحة'))+'</p>'+(c.revoked?'':'<button class="btn" data-revoke-certificate="'+esc(c.token)+'">'+t('Revoke certificate','إلغاء الشهادة')+'</button>')+'</article>'}).join('')||'<p>'+t('No certificates issued.','لا توجد شهادات.')+'</p>')+'</div><p id="revokeStatus" role="status"></p></section></main><script src="/certificate-admin.js" defer></script></body></html>');

 }
 if(path==='certificates/pdf'&&!post){
 const record=await q("SELECT data FROM records WHERE kind='certificate' AND id=?",id).first()
 if(!record)fail('لم تصدر شهادة',404)
 const c=JSON.parse(record.data)
 if(c.revoked)fail('الشهادة ملغاة',403)
 const {stdout}=await runQR('/usr/bin/python3',[new URL('./certificate-pdf.py',import.meta.url).pathname,c.token,String(c.issued),String(c.units),url.origin],{encoding:'buffer',timeout:10000,maxBuffer:1048576})
 return new Response(stdout,{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="academy-harrab-certificate.pdf"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
 }
 if(path==='certificates/qr'&&!post){
 const record=await q("SELECT data FROM records WHERE kind='certificate' AND id=?",id).first()
 if(!record)fail('لم تصدر شهادة',404)
 const c=JSON.parse(record.data)
 if(c.revoked)fail('الشهادة ملغاة',403)
 if(!/^[a-f0-9]{48}$/.test(c.token))fail('رقم غير صالح',500)
 const verification=url.origin+'/verify-certificate?token='+c.token
 const {stdout}=await runQR('/usr/bin/qrencode',['-t','PNG','-o','-','-l','M','-s','5','-m','4','--',verification],{encoding:'buffer',timeout:3000,maxBuffer:262144})
 return new Response(stdout,{headers:{'Content-Type':'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
 }
 if(path==='certificates/print'&&!post){
 const record=await q("SELECT data FROM records WHERE kind='certificate' AND id=?",id).first()
 if(!record)fail('لم تصدر شهادة',404)
 const c=JSON.parse(record.data)
 if(c.revoked)fail('الشهادة ملغاة',403)
 const verification=url.origin+'/verify-certificate?token='+encodeURIComponent(c.token)
 return send(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>شهادة الإتمام | Academy Harrab</title><style>body{margin:0;background:#eef2f7;color:#172b4d;font-family:system-ui,sans-serif}main{box-sizing:border-box;max-width:1000px;margin:32px auto;padding:clamp(20px,5vw,64px);border:8px double #b08a42;background:white;text-align:center}h1{font-size:clamp(28px,5vw,52px)}h2{font-size:clamp(20px,4vw,36px)}p{line-height:1.8}code,a{overflow-wrap:anywhere}button{padding:12px 24px;cursor:pointer}nav{text-align:center;padding:16px}@page{size:A4 landscape;margin:12mm}@media print{nav{display:none}body{background:white}main{margin:0;max-width:none;break-inside:avoid}}</style></head><body><nav><a href="/certificates">العودة</a> <button onclick="window.print()">طباعة / حفظ PDF</button></nav><main><p>ACADEMY HARRAB</p><h1>شهادة إتمام</h1><p>تشهد الأكاديمية بإتمام اختبارات المنهج</p><h2 dir="ltr">${esc(c.course)}</h2><p>عدد الوحدات المجتازة: ${esc(c.units)}</p><p>تاريخ الإصدار: ${esc(new Date(c.issued*1000).toISOString().slice(0,10))}</p><p>رقم الشهادة</p><code dir="ltr">${esc(c.token)}</code><p><img src="/certificates/qr" width="150" height="150" alt="رمز التحقق من الشهادة"></p><p><a href="${esc(verification)}">التحقق من سجل الشهادة</a></p><small>شهادة إتمام داخلية غير معتمدة حكوميًا. لا تتضمن إثبات هوية حاملها.</small></main></body></html>`)
 }
 if(path==='certificates/issue'&&post){
 if(runtime?.enabled){try{return json(await issueActiveCertificate(db,id,C.parts.length,now))}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}}
 const total=C.parts.length
 const passed=await q('SELECT count(DISTINCT unit) AS n FROM attempts WHERE uid=? AND score>=threshold AND unit>=0 AND unit<?',id,total).first()
 if(!total||Number(passed.n)!==total)fail('أكمل جميع اختبارات الوحدات أولًا',403)
 const certificate={token:randomBytes(24).toString('hex'),issued:now,units:total,course:'Python — Academy Harrab'}
 await q("INSERT INTO records VALUES('certificate',?,?) ON CONFLICT(kind,id) DO NOTHING",id,JSON.stringify(certificate)).run()
 const record=await q("SELECT data FROM records WHERE kind='certificate' AND id=?",id).first()
 return json({certificate:JSON.parse(record.data)})
 }
 if(path==='certificates'){
 if(post)fail('طريقة غير مقبولة',405)
 const state=await certificateState(db,id,C.parts.length,now,runtime?.enabled===true),head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy Harrab | Certificates</title><link rel="stylesheet" href="/academy-v2-learning.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderCertificatePage(state,locale)+'</main>'+ecosystemFooter(locale)+'</body></html>')
 }
 if(path==='exams'){
 if(post)fail('طريقة غير مقبولة',405)
 let state;try{state=runtime?.enabled?await activeAssessmentOverview(db,C,id,now,locale):await assessmentOverview(db,C,id,locale)}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy Harrab | Assessment center</title><link rel="stylesheet" href="/academy-v2-learning.css"><link rel="stylesheet" href="/academy-v2-assessment.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderAssessmentCenter(state,locale)+'</main><script src="/academy-v2-assessment.js" defer></script>'+ecosystemFooter(locale)+'</body></html>')
 }
 if(path==='api/product/study-calendar'){
  if(!post||url.search)fail('INVALID_QUERY',400);
  try{return json(await saveStudyCalendar(db,id,day,now,body))}catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='study/calendar'){
  if(post||[...url.searchParams.keys()].some(k=>k!=='lang'||url.searchParams.getAll(k)!==1))fail('INVALID_QUERY',400);
  try{const calendar=await readStudyCalendar(db,id,day),head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
   return send(head+'<title>Academy | Study calendar</title><link rel="stylesheet" href="/academy-product-dashboard.css"><link rel="stylesheet" href="/academy-study-calendar.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderStudyCalendar(calendar,locale)+'</main><script src="/academy-study-calendar.js" defer></script></body></html>');
  }catch(e){if(e instanceof DraftPolicyError)fail(e.message,e.status);throw e}
 }
 if(path==='study'){
 if(post)fail('طريقة غير مقبولة',405)
 const model=runtime?.enabled?await activeLearningSummary(db,id,now,locale):await readLearningModel(db,{id,course:C,limit,admin,plan,day,locale,spent:(await used())?.spent||0});
 const access=runtime?.enabled?await studyToolsAccess(db,id,now):{notes:true},head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy Harrab | Study hub</title><link rel="stylesheet" href="/academy-v2-learning.css"></head><body>'+nav(true)+'<main class="wrap portal">'+renderStudyHub(model,access,locale)+'</main><script src="/academy-v2-study.js" defer></script>'+ecosystemFooter(locale)+'</body></html>')
 }
 if(path==='api/v2/study/goal'){
 if(!post)fail('طريقة غير مقبولة',405)
 try{return json(await saveStudyGoal(db,id,body,now))}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(path==='settings'){const sessions=await q('SELECT count(*) AS n FROM sessions WHERE uid=? AND expires>extract(epoch from now())',id).first();return send((locale==='en'?settingsPageEnglish:settingsPage)(email,admin,plan,user.joined,sessions.n,new URL(req.url).searchParams.get('password')==='changed'))}

 if(path==='api/profile'){
 const names=await titles(),activity=(await history()).filter(r=>['goal','passed'].includes(r.kind)||names.has(r.kind==='last'?r.value:r.item))
 const titleMap=Object.fromEntries(activity.map(r=>r.kind==='last'?r.value:r.item).filter(k=>names.has(k)).map(k=>[k,names.get(k)]))
 const messages=await rows("SELECT stamp,action,details FROM journal WHERE target=? AND action IN ('accepted','declined','message') ORDER BY seq DESC LIMIT 8",id)
 return json({activity,titleMap,count:names.size,week:await week(false),announcement:(await list('announcement'))[0],messages})
 }
 if(path==='api/admin/stats'&&!post){
 if(!admin)fail('للإدارة فقط',403)
 return json({week:await week(true),announcement:(await list('announcement'))[0],events:await rows('SELECT j.*,u.email FROM journal j LEFT JOIN users u ON j.target=u.id ORDER BY seq DESC LIMIT 60'),progress:await rows("SELECT uid,kind,count(*) n,max(stamp) stamp FROM activity WHERE kind IN ('done','practice','passed','last') GROUP BY uid,kind")})
 }
 if(path==='api/admin/decision'&&post){
 if(!admin)fail('للإدارة فقط',403)
 const {uid,request,accept}=body
 if(!str(uid,256)||!str(request,100)||!request||uid===id||typeof accept!=='boolean')fail('طلب غير صالح')
 const p=plans.find(p=>p.id===request)
 if(accept&&!p?.active)fail('الخطة غير متاحة')
 const updated=await q(accept?"UPDATE users SET expires=CASE WHEN plan=? AND expires>? THEN expires+? ELSE ? END,plan=?,request='' WHERE id=? AND request=? AND blocked=0 RETURNING id":"UPDATE users SET request='' WHERE id=? AND request=? RETURNING id",...(accept?[request,now,p.days*86400,now+p.days*86400,request]:[]),uid,request).first()
 if(!updated)fail('تغيّر الطلب أو الحساب موقوف، حدّث الصفحة',409)
 await log(accept?'accepted':'declined',uid,p?.name||request)
 return json(true)
 }
 if(path==='api/me'&&runtime?.enabled){
  const state=await subscriptionState(db,id,now);
  return json({id,email,admin:false,membership:state,day,now});
 }
 if(path==='api/me')return json({id,email,admin,plans:plans.filter(p=>p.active),plan,expires:user.expires,request:user.request,limit,spent:(await used())?.spent||0,day,now})
 if(path==='api/request'&&post){
 if(body.plan&&!plans.some(p=>p.id===body.plan&&p.active))fail('الخطة غير متاحة')
 await q('UPDATE users SET request=? WHERE id=?',body.plan||'',id).run();return json(true)
 }
 const item=async(kind,k)=>JSON.parse((await q('SELECT data FROM records WHERE kind=? AND id=?',kind,k).first())?.data||'{}')
 const directory=async(safe=false)=>{
 const units=C.units.map(x=>[...x]),tracks=C.tracks.map(x=>[...x])
 for(const {id,fields} of await list('unit'))units[id].splice(0,4,...(safe?fields.map(esc):fields))
 for(const {id,fields} of await list('track'))tracks[id].splice(0,3,...(safe?fields.map(esc):fields))
 return {units,tracks}
 }
 const readLesson=async k=>{
 const edit=await item('lesson',k),l={...source[k],...edit,id:k}
 if(!Object.hasOwn(source,k)&&!edit.title)fail('غير موجود',404);if(!l.title)fail('غير موجود',404)
 if(source[k]?.src!==l.src||source[k]?.out!==l.out){delete l.trace;delete l.variants}
 if(l.tests!==source[k]?.tests)delete l.cases
 if(l.q!==source[k]?.q)l.customQuestion=true
 return l
 }
 const defaults={enabled:true,threshold:70,tries:0}
 const policy=async unit=>({...defaults,...await item('exam',String(unit))})
 if(path==='api/admin/grades'){
 if(!admin)fail('للإدارة فقط',403)
 if(post){
 const {unit,threshold,tries,enabled}=body
 if(!number(unit,61)||!number(threshold,100)||!threshold||!number(tries,100)||typeof enabled!=='boolean')fail('راجع إعدادات الاختبار')
 await put('exam',String(unit),{threshold,tries,enabled})
 await log('exam',String(unit+1),enabled?'نسبة النجاح '+threshold+'%':'إيقاف الاختبار')
 return json(true)
 }
 if(key!==null){
 if(!/^\d{1,2}$/.test(key)||!C.units[key])fail('وحدة غير صالحة')
 const unit=+key
 const scores=await rows('SELECT u.email,a.attempt,a.stamp,a.score,a.threshold FROM attempts a JOIN users u ON a.uid=u.id WHERE a.unit=? ORDER BY a.stamp DESC',unit)
 const errors=await rows("SELECT (j.value::jsonb->>'id') id,(j.value::jsonb->>'title') title,count(*) n,sum((j.value::jsonb->>'ok')::boolean::int) correct FROM attempts a,jsonb_array_elements(a.detail::jsonb) j WHERE a.unit=? GROUP BY 1,2 ORDER BY 1.0*sum((j.value::jsonb->>'ok')::boolean::int)/count(*)",unit)
 return json({policy:await policy(unit),scores,errors})
 }
 return json(await rows('SELECT unit,count(*) attempts,count(distinct uid) students,round(avg(score),1) average,count(*) FILTER (WHERE score>=threshold) passed FROM attempts GROUP BY unit ORDER BY unit'))
 }
 if(path==='api/scores')return json(await rows('SELECT unit,attempt,stamp,score,threshold FROM attempts WHERE uid=? ORDER BY stamp DESC,attempt DESC',id))

 if(path==='admin'||path.startsWith('api/admin')){
 if(!admin)fail('للإدارة فقط',403)
 if(path==='api/admin/database'&&!post)return json(await q("SELECT current_database() AS database,current_setting('server_version') AS version,pg_size_pretty(pg_database_size(current_database())) AS size,count(*) AS migrations FROM schema_history").first())
 if(path==='api/admin'&&!post){
 const edits=await rows("SELECT id,(data::jsonb->>'title') title,(data::jsonb->>'unit')::int unit,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='lesson'")
 return json({cfg,plans,...await directory(),lessons:C.parts.map(p=>p.map(l=>({id:l.id,title:l.title}))),edits,users:await rows('SELECT u.*,coalesce(t.spent,0) spent FROM users u LEFT JOIN usage t ON t.uid=u.id AND t.day=? ORDER BY u.joined DESC',day)})
 }
 const kind=path.split('/')[2]
 if(!post){
 if(kind==='lesson')return json(await readLesson(key))
 if(kind==='project'&&C.projects[key])return json({...C.projects[key],...await item(kind,key)})
 fail('مسار غير موجود',404)
 }
 const b=body,k=b.id||crypto.randomUUID()
 if(!str(k,256))fail('معرف غير صالح');if(kind!=='user'&&(!str(k,90)||!/^[\w-]+$/.test(k)))fail('معرّف غير صالح')
 if(kind==='announcement'){
 if(!str(b.text,700))fail('النص طويل')
 await put(kind,'main',{text:b.text.trim(),stamp:now})
 }else if(kind==='message'){
 if(!str(b.uid,256)||!str(b.text,700)||!b.text.trim()||!await q('SELECT id FROM users WHERE id=?',b.uid).first())fail('راجع الرسالة')
 await log('message',b.uid,b.text.trim())
 return json(true)
 }else if(kind==='settings'){
 if(!number(b.minutes)||!str(b.title,65)||!b.title.trim()||!str(b.subtitle,100)||!str(b.description,300))fail('راجع الحقول والدقائق')
 await put(kind,'main',{title:b.title,subtitle:b.subtitle,description:b.description,minutes:b.minutes,open:!!b.open})
 }else if(kind==='track'||kind==='unit'){
 const count=kind==='unit'?4:3
 if(!/^\d+$/.test(k)||String(+k)!==k||!number(+k,count===4?61:11)||!Array.isArray(b.fields)||b.fields.length!==count||!b.fields.every(x=>str(x,700)&&x.trim()))fail('راجع حقول الوصف')
 await put(kind,k,{fields:b.fields})
 }else if(kind==='plan'){
 if(!str(b.name,80)||!b.name.trim()||!str(b.description,400)||!['MAD','USD','EUR','SAR'].includes(b.currency)||!number(b.days,3650)||!b.days||!number(b.minutes)||!Number.isFinite(b.price)||b.price<0||b.price>1e7)fail('راجع بيانات الخطة')
 await put(kind,k,{name:b.name,description:b.description,price:b.price,currency:b.currency,days:b.days,minutes:b.minutes,active:!!b.active})
 }else if(kind==='user'){
 if(k===id||!number(b.bonus)||!number(b.days,3650)||b.plan&&!plans.some(p=>p.active&&p.id===b.plan)||b.plan&&!b.days)fail('راجع الصلاحية ومدة الخطة')
 const old=await q('SELECT * FROM users WHERE id=?',k).first()
 if(!old)fail('مستخدم غير موجود')
 const expires=b.plan?(b.plan===old.plan&&b.days===Math.ceil((old.expires-now)/86400)?old.expires:now+b.days*86400):0
 await q('UPDATE users SET blocked=?,plan=?,expires=?,bonus=?,request=? WHERE id=?',+!!b.blocked,b.plan||'',expires,b.bonus,b.clear?'':old.request,k).run()
 if(b.reset)await q('DELETE FROM usage WHERE uid=? AND day=?',k,day).run()
 }else if(kind==='lesson'||kind==='project'){
 if(!number(b.unit,61))fail('اختر الوحدة')
 const v={unit:b.unit,hidden:!!b.hidden}
 if(kind==='lesson'){
 if(source[k]&&!C.parts[b.unit].some(l=>l.id===k))fail('وحدة غير صحيحة')
 for(const field of ['title','info','depth','tip','src','out','task','solution','q','answer','why','starter','target','tests']){
 if(!str(b[field]))fail('راجع طول النصوص')
 v[field]=b[field]
 }
 if(!v.title.trim()||!v.info.trim()||!Array.isArray(b.opts)||b.opts.length!==3||new Set(b.opts).size!==3||!b.opts.every(o=>str(o,1000)&&o.trim())||!b.opts.includes(v.answer))fail('يلزم عنوان وشرح وثلاثة اختيارات مختلفة تشمل الجواب الصحيح')
 v.opts=b.opts;v.symbols=source[k]?.symbols||[]
 }else{
 if(String(b.unit)!==k)fail('وحدة غير صحيحة')
 for(const field of ['desc','starter','solution','tests']){if(!str(b[field]))fail('راجع طول النصوص');v[field]=b[field]}
 }
 await put(kind,k,v)
 }else if(kind==='restore'){
 if(!['lesson','project'].includes(b.kind))fail('نوع غير صالح')
 await q('DELETE FROM records WHERE kind=? AND id=?',b.kind,k).run()
 }else fail('عملية غير متاحة')
 await log(kind,kind==='settings'||kind==='announcement'?'main':k,kind==='user'?[b.blocked?'تعليق':'نشط',b.reset?'تصفير الدقائق':'',b.plan?plans.find(p=>p.id===b.plan)?.name:'مجاني'].filter(Boolean).join(' · '):String(b.name||b.title||b.fields?.[0]||'').slice(0,120))
 return json(true)
 }
 if(path==='api/time'&&post){
 if(admin)return json({admin:true})
 if(runtime?.enabled){try{return json(await reserveV2StudyLease(db,id,now))}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}}
 if(!limit)fail('لا تتوفر دقائق اليوم',402)
 const u=await q(`INSERT INTO usage(uid,day,spent,until) VALUES(?,?,15,?)
 ON CONFLICT(uid,day) DO UPDATE SET spent=usage.spent+15,until=excluded.until
 WHERE usage.until<=? AND usage.spent+15<=? RETURNING *`,id,day,now+15,now,limit).first()||await used()
 if(u.until<=now||u.spent>limit)fail('انتهت حصتك اليومية',402)
 return json({remaining:limit-u.spent+u.until-now,seconds:u.until-now})
 }
 if(path==='ide'){
  if(post)fail('طريقة غير مقبولة',405);
  const project=url.searchParams.get('project');
  if([...url.searchParams.keys()].some(k=>!['project','lang'].includes(k)||url.searchParams.getAll(k).length!==1))fail('INVALID_QUERY',400);
  let canSave=true;
  try{
   if(project!==null){projectId(C,project);const row=await q("SELECT data FROM records WHERE kind='project' AND id=?",project).first();projectView(C,project,row?JSON.parse(row.data):{});}
   if(runtime?.enabled)canSave=(await activeLabPolicy(db,id,project,now)).canSave;
  }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
  const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top;
  const seed=project===null?null:[{name:'main.py',code:'# Project '+project+'\n'}];
  const instructions=project===null?'':'<section class="product-panel"><p>'+ (locale==='en'?'Project #':'المشروع رقم ')+esc(project)+'</p><a href="/lab?project='+esc(project)+'">'+(locale==='en'?'Project instructions and earlier drafts':'تعليمات المشروع والمسودات السابقة')+'</a></section>';
  return send(head+'<title>Academy | Python IDE</title><link rel="stylesheet" href="/academy-ide.css"></head><body>'+nav(true)+'<main class="wrap portal">'+instructions+renderLocalIDE(locale,canSave,false,seed,project)+'</main><script src="/academy-ide.js" defer></script></body></html>');

 }
 if(path==='lab'){
 if(post)fail('طريقة غير مقبولة',405)
 const project=url.searchParams.get('project')
 if(project!==null){if(url.searchParams.getAll('project').length!==1)fail('مشروع غير صالح');try{projectId(C,project)}catch{fail('المشروع غير متاح',404)}}
 let labPolicy={canSave:true};if(runtime?.enabled){try{labPolicy=await activeLabPolicy(db,id,project,now)}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}}
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 return send(head+'<title>Academy Harrab | Python Lab</title><link rel="stylesheet" href="/academy-v2-learning.css"><link rel="stylesheet" href="/academy-v2-lab.css"><link rel="stylesheet" href="/academy-v2-project.css"></head><body>'+nav(true)+'<main class="wrap portal">'+(project!==null||labPolicy.canSave?renderProjectSession(locale,project,labPolicy.canSave):'')+renderPythonLab(locale)+'</main><script src="/academy-v2-lab.js" defer></script><script src="/academy-v2-project-session.js" defer></script>'+ecosystemFooter(locale)+'</body></html>')
 }
 if(path==='learn'){
 if(post)fail('طريقة غير مقبولة',405)
 if(url.searchParams.get('mode')==='classic'){if(runtime?.enabled||admin&&(await readRuntimeConfig(db)).enabled)fail('Legacy workspace unavailable for active release',403);return send(shell.replace('</head>','<link rel="stylesheet" href="/responsive.css"></head>'))}
 const wanted=url.searchParams.get('lesson')
 if(wanted!==null&&(!/^[A-Za-z0-9_-]{1,90}$/.test(wanted)||url.searchParams.getAll('lesson').length!==1))fail('درس غير صالح')
 const head=locale==='en'?top.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">'):top
 let canPractice=true;if(runtime?.enabled){try{await activeLabPolicy(db,id,null,now)}catch(e){if(e instanceof DraftPolicyError)canPractice=false;else throw e}}
 return send(head+'<title>Academy Harrab | Learning workspace</title><link rel="stylesheet" href="/academy-v2-learning.css"><link rel="stylesheet" href="/academy-v2-reader.css"><link rel="stylesheet" href="/academy-lesson-studio.css">'+(canPractice?'<link rel="stylesheet" href="/academy-ide.css">':'')+'</head><body>'+nav(true)+'<main class="wrap">'+renderLessonStudio(locale,wanted,runtime?.enabled===true,canPractice)+'</main><script src="/academy-v2-reader.js" defer></script><script src="/academy-lesson-studio.js" defer></script>'+(canPractice?'<script src="/academy-ide.js" defer></script>':'')+ecosystemFooter(locale)+'</body></html>')
 }
 if(['api/v2/study/notes','api/v2/study/note'].includes(path)){
 try{
  const ctx={actor:id,admin,day,now,active:runtime?.enabled===true}
  if(path.endsWith('/notes')){if(post)fail('طريقة غير مقبولة',405);return json(await ownNotes(db,C,ctx,locale))}
  if(url.searchParams.getAll('id').length!==1)fail('معرف غير صالح',400)
  return json(await ownNotes(db,C,ctx,locale,key,post?body:null))
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(runtime?.enabled&&path==='api/v2/lesson-download'){
 if(post||url.searchParams.getAll('id').length!==1)fail('طلب غير صالح',400)
 try{const l=await activeReaderLesson(db,C,id,key,now,locale,['downloads']);return new Response([l.title,l.info,l.depth,l.tip,l.code,l.output,l.task].filter(Boolean).join('\n\n'),{headers:{'Content-Type':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="academy-lesson.txt"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(runtime?.enabled&&['api/v2/learning-catalog','api/v2/lesson','api/v2/learning-progress'].includes(path)){
 try{
  if(path==='api/v2/learning-catalog'){if(post)fail('طريقة غير مقبولة',405);return json(await activeReaderCatalog(db,id,now,locale))}
  if(path==='api/v2/lesson'){if(post||url.searchParams.getAll('id').length!==1)fail('طلب غير صالح',400);return json(await activeReaderLesson(db,C,id,key,now,locale))}
  if(!post)fail('طريقة غير مقبولة',405);return json(await activeReaderProgress(db,C,id,body,now))
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 const meter=await used()
 if(!admin&&!runtime?.enabled&&(!meter||!Number.isSafeInteger(Number(meter.until))||!Number.isSafeInteger(Number(meter.spent))||meter.until<=now||meter.spent<0||meter.spent>limit))fail('ابدأ جلسة الدراسة من حسابك',402)
 if(['api/v2/project','api/v2/drafts','api/v2/project-review'].includes(path)){
 try{
  if(url.searchParams.getAll('id').length!==1)fail('معرف غير صالح',400)
  const ctx={actor:id,admin,day,now,active:runtime?.enabled===true}
  if(path==='api/v2/project'){if(post)fail('طريقة غير مقبولة',405);return json(await ownProject(db,C,{...ctx,locale},key))}
  if(path==='api/v2/project-review'){if(!post)fail('طريقة غير مقبولة',405);return json(await recordProjectReview(db,C,ctx,key,body))}
  return json(await ownDraft(db,C,ctx,key,post?body:null))
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['api/v2/assessment/start','api/v2/assessment/submit'].includes(path)){
 if(!post)fail('طريقة غير مقبولة',405)
 try{
  const context={actor:id,admin,day,now,locale,active:runtime?.enabled===true}
  return json(await (path.endsWith('/start')?startAssessment(db,C,context,body):submitAssessment(db,C,context,body)))
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }
 if(['api/v2/learning-catalog','api/v2/lesson','api/v2/learning-progress'].includes(path)){
 try{
  if(path==='api/v2/learning-catalog'){
   if(post)fail('طريقة غير مقبولة',405)
   const edits=await rows("SELECT id,data::jsonb->>'title' title,(data::jsonb->>'unit')::int unit,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='lesson' ORDER BY id LIMIT 5001")
   const units=await rows("SELECT id,data::jsonb->'fields'->>0 title FROM records WHERE kind='unit' ORDER BY id LIMIT 501")
   const activity=await rows("SELECT kind,item,value FROM activity WHERE uid=? AND kind IN ('done','last') ORDER BY stamp DESC,item LIMIT 6002",id)
   return json(readerCatalog(C.parts,C.units,edits,units,activity,locale,C.translations?.en))
  }
  if(path==='api/v2/lesson'){
   if(post)fail('طريقة غير مقبولة',405)
   if(url.searchParams.getAll('id').length!==1)fail('درس غير صالح')
   const lessonId=validateLessonId(key)
   if(!(await titles()).has(lessonId))fail('الدرس غير متاح',404)
   return json(projectLesson(await readLesson(lessonId),lessonId,locale,C.translations?.en?.lessons?.[lessonId]))
  }
  if(!post)fail('طريقة غير مقبولة',405)
  const input=validateReaderProgress(body)
  if(!(await titles()).has(input.id))fail('الدرس غير متاح',404)
  if(input.action==='uncomplete')await q("DELETE FROM activity WHERE uid=? AND kind='done' AND item=?",id,input.id).run()
  else await q('INSERT INTO activity VALUES(?,?,?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=excluded.value,stamp=excluded.stamp',id,input.action==='last'?'last':'done',input.action==='last'?'current':input.id,input.action==='last'?input.id:'1',now).run()
  return json({success:true})
 }catch(e){if(e instanceof DraftPolicyError)return send(JSON.stringify({success:false,error:e.message}),'application/json',e.status);throw e}
 }

 if(path==='api/exam'){
 if(!/^\d{1,2}$/.test(key)||!C.units[key])fail('وحدة غير صالحة')
 const unit=+key,settings=await policy(unit)
 if(!settings.enabled)fail('الاختبار متوقف حاليًا',403)
 const prior=await q('SELECT max(attempt) n FROM attempts WHERE uid=? AND unit=?',id,unit).first()
 const attempt=(prior.n||0)+1
 if(settings.tries&&attempt>settings.tries)fail('استُنفدت المحاولات المسموحة لهذه الوحدة',409)
 const bank=new Map(C.parts[unit].map(l=>[l.id,l]))
 for(const r of await rows("SELECT id,data FROM records WHERE kind='lesson' AND (data::jsonb->>'unit')::int=?",unit)){
 const edit=JSON.parse(r.data)
 if(edit.hidden)bank.delete(r.id)
 else bank.set(r.id,{...source[r.id],...edit})
 }
 const questions=[...bank.values()].filter(l=>l.q&&l.opts?.length===3&&l.opts.includes(l.answer))
 if(!questions.length)fail('لا توجد أسئلة متاحة في الوحدة')
 const version=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([unit,attempt,settings,questions]))))).join('.')
 const visible=questions.map(({id,title,src,q,opts})=>({id,title,src,q,opts:[...opts].sort()}))
 if(!post)return json({questions:visible,attempt,version,settings})
 const {answers}=body
 if(body.version!==version)fail('تغيّر الاختبار أو تم تسليم محاولة أخرى. افتح الاختبار مجددًا',409)
 if(!Array.isArray(answers)||answers.length!==questions.length||answers.some(n=>!number(n,2)))fail('أجب عن كل الأسئلة')
 const detail=questions.map((l,i)=>({id:l.id,title:l.title,ok:visible[i].opts[answers[i]]===l.answer}))
 const score=Math.round(100*detail.filter(x=>x.ok).length/detail.length)
 const result=await q('INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING attempt',id,unit,attempt,version,now,score,settings.threshold,JSON.stringify(detail)).first()
 if(!result)fail('سبق تسجيل هذه المحاولة',409)
 return json({score,attempt,threshold:settings.threshold,review:detail.map((v,i)=>({...v,why:questions[i].why,answer:questions[i].answer,chosen:visible[i].opts[answers[i]]}))})
 }
 if(path==='api/revise'){
 const latest=await rows("SELECT a.detail FROM attempts a JOIN (SELECT unit,max(attempt) n FROM attempts WHERE uid=? GROUP BY unit) t ON a.unit=t.unit AND t.n=a.attempt WHERE a.uid=? ORDER BY stamp DESC",id,id)
 const names=await titles()
 return json(latest.flatMap(r=>JSON.parse(r.detail)).filter(v=>!v.ok&&names.has(v.id)).map(v=>({id:v.id,title:names.get(v.id)})))
 }
 if(['repairs.js','tools.js','reference.js','app.js','motion.js','worker.js'].includes(path)){if(admin&&(await readRuntimeConfig(db)).enabled)fail('LEGACY_WORKSPACE_DISABLED',403);return send(assets[path],'text/javascript')}
 if(path==='api/catalog'){
 const parts=C.parts.map(p=>p.map(({id,title})=>({id,title})))
 for(const r of await rows("SELECT id,(data::jsonb->>'title') title,(data::jsonb->>'unit')::int unit,(data::jsonb->>'hidden')::boolean hidden FROM records WHERE kind='lesson'")){
 let p=parts[r.unit],i=p.findIndex(l=>l.id===r.id)
 if(i>=0)p.splice(i,1)
 if(!r.hidden)p.splice(i<0?p.length:i,0,{id:r.id,title:r.title})
 }
 return json({activity:await history(),...await directory(true),parts,symbols:C.symbols,uid:id,hidden:(await list('project')).filter(p=>p.hidden).map(p=>p.unit)})
 }
 if(path==='api/lesson'){const l=await readLesson(key);if(!l.hidden)return json(l)}
 if(path==='api/project'&&/^\d+$/.test(key)&&C.projects[key]){const p={...C.projects[key],...await item('project',key)};if(!p.hidden)return json(p)}
 fail('المحتوى غير متاح',404)
 }catch(e){if(e instanceof Response)return e;console.error('academy error',e.message);return Response.json({message:'تعذر الاتصال بقاعدة البيانات'},{status:500})}
}
