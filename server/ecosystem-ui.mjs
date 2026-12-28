/** Versioned visual primitives from Harrab Cloud Phase 1, hosted by Academy. */
export const academyEcosystemLinks=Object.freeze({
 cloud:'https://harrab-cloud.space/',
 developers:'https://developers.harrab-cloud.space/',
 docs:'https://developers.harrab-cloud.space/docs',
 academy:'https://academy.harrab-cloud.space/',
 apps:'https://harrab-cloud.space/apps',
});
const e=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const text=(locale,en,ar)=>locale==='en'?en:ar;
/** Fixed first-party App Center URL; never forwards account, route or token parameters. */
export const applicationCenterHref=locale=>academyEcosystemLinks.apps+'?lang='+(locale==='en'?'en':'ar');
export function ecosystemBar(locale='ar'){
 return '<nav class="academyEcosystemBar" aria-label="Harrab Cloud products"><div class="wrap"><a href="'+academyEcosystemLinks.cloud+'">Cloud</a><a href="'+academyEcosystemLinks.developers+'">Developers</a><a href="'+academyEcosystemLinks.academy+'" aria-current="true">Academy</a><a class="academyAppsLink" href="'+applicationCenterHref(locale)+'" referrerpolicy="no-referrer">'+text(locale,'Applications','التطبيقات')+'</a></div></nav>';
}
export function ecosystemFooter(locale){
 const suffix='?lang='+ (locale==='en'?'en':'ar');
 return '<footer class="academyEcosystemFooter"><div class="wrap"><div><strong>Harrab Cloud Academy</strong><p>'+text(locale,'Learn Python, then explore the wider Harrab Cloud ecosystem. Accounts remain independent.','تعلّم بايثون واستكشف منظومة Harrab Cloud الأوسع. تبقى الحسابات مستقلة.')+'</p></div><nav aria-label="Harrab Cloud"><a href="'+academyEcosystemLinks.cloud+suffix+'">'+text(locale,'Harrab Cloud · Cloud storage','Harrab Cloud · التخزين السحابي')+'</a><a href="'+academyEcosystemLinks.developers+suffix+'">'+text(locale,'Harrab Cloud Developers · REST API','Harrab Cloud Developers · واجهات API')+'</a><a href="'+academyEcosystemLinks.docs+suffix+'">'+text(locale,'API docs','توثيق API')+'</a><a class="academyAppsLink" href="'+applicationCenterHref(locale)+'" referrerpolicy="no-referrer">'+text(locale,'Applications','التطبيقات')+'</a><a href="/courses">'+text(locale,'Learning paths','المسارات التعليمية')+'</a></nav></div></footer>';
}
export function academyPathways(locale,logged,parts,bilingual=false){
 const units=Array.isArray(parts)?parts.filter(Array.isArray):[];
 const total=units.reduce((n,part)=>n+part.length,0);
 const t=(en,ar)=>text(locale,en,ar);
 const cards=[
  [t('Start learning Python','ابدأ تعلم بايثون'),(bilingual?t('Explore the current Python curriculum with Arabic and English explanations, starting with the fundamentals.','استكشف منهج بايثون الحالي بشرح عربي وإنجليزي بدءًا من الأساسيات.'):t('Explore the current Python course, beginning with the fundamentals.','استكشف منهج بايثون الحالي بدءًا من الأساسيات.')),'/courses',t('Explore courses','استكشف المسارات')],
  [t('Practice a concept','تدرّب على مفهوم'),t('Try lightweight, browser-only questions and get immediate feedback.','جرّب أسئلة خفيفة داخل المتصفح واحصل على تغذية راجعة فورية.'),'/practice',t('Try a local exercise','جرّب تمريناً محلياً')],
  [t('Track your progress','تابع تقدمك'),t('Your existing student roadmap shows real lessons and progress after signing in.','تعرض خارطة الطالب الحالية الدروس والتقدم الفعلي بعد تسجيل الدخول.'),logged?'/roadmap':'/login',logged?t('Open roadmap','افتح خارطة التعلم'):t('Sign in to Academy','سجّل الدخول إلى Academy')],
  [t('Build an integration','ابنِ تطبيقاً متكاملاً'),t('When ready, explore Harrab Cloud Developers API examples and its separate access rules.','عندما تصبح جاهزاً، استكشف أمثلة API للمطورين وقواعد الوصول المستقلة.'),academyEcosystemLinks.docs+'#playground',t('Explore developer examples','استكشف أمثلة المطورين')],
 ];
 return '<section id="academy-pathways" class="academyEcosystemSection"><div class="academyEcosystemEyebrow">'+t('Choose your journey','اختر رحلتك')+'</div><h2>'+t('From learning to building','من التعلّم إلى بناء المشاريع')+'</h2><p>'+t('Current curriculum: ','المنهج الحالي: ')+e(total)+t(' lessons in ',' درساً ضمن ')+e(units.length)+t(' units.',' وحدة.')+'</p><div class="academyPathGrid">'+cards.map(([title,desc,href,cta])=>'<article class="academyPathCard"><h3>'+e(title)+'</h3><p>'+e(desc)+'</p><a class="academyAction" href="'+e(href)+'">'+e(cta)+'</a></article>').join('')+'</div></section>';
}
export function academyTechnology(locale){
 const t=(en,ar)=>text(locale,en,ar);
 const items=[
  ['Python',t('The programming language taught by the current course.','اللغة البرمجية التي يدرّسها المنهج الحالي.')],
  ['Algorithms',t('Think in steps and practice solving problems.','فكّر بالخطوات وتدرّب على حل المشكلات.')],
  ['JSON',t('A common data format in API integrations. Learn more in Developers.','تنسيق بيانات شائع في تكامل API. تعرّف عليه في Developers.')],
  ['REST API',t('An integration pathway to Developer documentation, not a new Academy course.','مسار للتكامل عبر توثيق المطورين، وليس دورة أكاديمية جديدة.')],
 ];
 return '<section class="academyEcosystemSection"><div class="academyEcosystemEyebrow">'+t('Technology bar','شريط التقنيات')+'</div><div class="academyTechGrid">'+items.map(([label,desc])=>'<details><summary>'+e(label)+'</summary><p>'+e(desc)+'</p></details>').join('')+'</div></section>';
}
export function academyPlatformCards(locale){
 const t=(en,ar)=>text(locale,en,ar);
 return '<section class="academyEcosystemSection"><h2>'+t('Explore the Harrab Cloud ecosystem','استكشف منظومة Harrab Cloud')+'</h2><div class="academyPathGrid"><article class="academyPathCard"><h3>Harrab Cloud</h3><p>'+t('Explore personal storage and file organization. Cloud accounts and plans remain separate.','استكشف التخزين الشخصي وتنظيم الملفات. حسابات وخطط Cloud مستقلة.')+'</p><a class="academyAction" href="'+academyEcosystemLinks.cloud+'explore">'+t('Explore Cloud','استكشف Cloud')+'</a></article><article class="academyPathCard"><h3>Harrab Cloud Developers</h3><p>'+t('Discover REST API, authentication and example integrations.','اكتشف REST API والمصادقة وأمثلة التكامل.')+'</p><a class="academyAction" href="'+academyEcosystemLinks.developers+'">'+t('Explore Developers','استكشف Developers')+'</a></article></div></section>';
}
const quiz=[
 {code:'x = 3\nprint(x * 2)',options:['3','6','9'],answer:1,en:'Multiplication gives 6.',ar:'ناتج ضرب 3 في 2 هو 6.'},
 {code:'for n in range(3):\n    print(n)',options:['1, 2, 3','0, 1, 2','0, 1, 2, 3'],answer:1,en:'range(3) starts at zero and stops before 3.',ar:'تبدأ range(3) من الصفر وتنتهي قبل 3.'},
 {code:'def add(a, b):\n    return a + b\nprint(add(2, 5))',options:['25','7','None'],answer:1,en:'The function returns the sum of the two arguments.',ar:'تعيد الدالة مجموع الوسيطين.'},
 {code:'names = ["Ali", "Sara"]\nprint(len(names))',options:['2','4','1'],answer:0,en:'len counts the two list elements.',ar:'تعدّ len العنصرين في القائمة.'},
];
export function localPractice(locale){
 const t=(en,ar)=>text(locale,en,ar);
 return '<section class="academyEcosystemSection"><div class="academyEcosystemEyebrow">'+t('Local practice','تدريب محلي')+'</div><h1>'+t('Predict the Python output','توقّع ناتج كود بايثون')+'</h1><p>'+t('Choose an answer. These four illustrative questions are checked in your browser; no Python is executed, no results are uploaded, and this is not a graded examination.','اختر إجابة. تُصحح هذه الأسئلة التوضيحية الأربعة داخل متصفحك؛ لا يُنفّذ كود Python ولا تُرفع النتائج وليست اختباراً رسمياً.')+'</p><div class="academyPathGrid">'+quiz.map((q,i)=>'<article class="academyPathCard" data-practice data-answer="'+q.answer+'" data-right="'+e(t('Correct. ','صحيح. '))+'" data-wrong="'+e(t('Try again. ','حاول مجدداً. '))+'" data-explanation="'+e(locale==='en'?q.en:q.ar)+'"><h2>'+t('Question ','السؤال ')+(i+1)+'</h2><pre dir="ltr"><code>'+e(q.code)+'</code></pre><fieldset><legend>'+t('Select the output','اختر الناتج')+'</legend>'+q.options.map((value,j)=>'<label><input type="radio" name="q'+i+'" value="'+j+'"> <span dir="ltr">'+e(value)+'</span></label>').join('')+'</fieldset><button type="button" class="academyAction" data-check>'+t('Check answer','تحقق من الإجابة')+'</button><p role="status" data-feedback></p></article>').join('')+'</div><a class="academyAction" href="/courses">'+t('Continue to learning paths','تابع إلى المسارات التعليمية')+'</a></section><section class="academyEcosystemSection"><h2>'+t('How to approach Python practice questions','كيف تتعامل مع تمارين بايثون؟')+'</h2><p>'+t('Predict the result before running code. Write down the value of each variable and follow each statement in order. This helps you understand execution instead of memorizing outputs.','توقّع النتيجة قبل تشغيل الكود. اكتب قيمة كل متغير وتتبّع التعليمات بالترتيب؛ فهذا يساعدك على فهم التنفيذ بدل حفظ المخرجات.')+'</p><ul><li>'+t('Variables: track when a value is assigned or changed.','المتغيرات: تتبّع وقت إسناد القيمة أو تعديلها.')+'</li><li>'+t('Loops: list the values visited in each iteration.','الحلقات: اكتب القيم التي تمر بها كل دورة.')+'</li><li>'+t('Functions: distinguish a returned value from printed output.','الدوال: ميّز بين القيمة المعادة والناتج المطبوع.')+'</li><li>'+t('Lists: count individual elements, not the characters in their names.','القوائم: عُدّ العناصر نفسها لا الحروف في أسمائها.')+'</li></ul><p>'+t('After each question, change a value in your own Python workspace and predict the new result. The public questions are for practice, not official grades.','بعد كل سؤال، غيّر قيمة في مساحة بايثون الخاصة بك وتوقع النتيجة الجديدة. الأسئلة العامة للتدريب وليست درجات رسمية.')+'</p></section>';
}
export const practiceScript=`document.querySelectorAll('[data-practice]').forEach(card=>{const feedback=card.querySelector('[data-feedback]');card.querySelector('[data-check]').addEventListener('click',()=>{const choice=card.querySelector('input:checked');if(!choice){feedback.textContent=document.documentElement.lang==='en'?'Choose an answer first.':'اختر إجابة أولاً.';return;}const correct=choice.value===card.dataset.answer;feedback.textContent=(correct?card.dataset.right:card.dataset.wrong)+card.dataset.explanation;feedback.dataset.correct=correct?'yes':'no';});});`;
export const academyEcosystemCSS=`
:root{--hc-ui-action:#075d99;--hc-ui-ink:#071a31;--hc-ui-line:#dce5ed;--hc-ui-radius:1.25rem;--hc-ui-panel:#f3f8fc}
.academyEcosystemBar{background:#f3f8fc;border-block-end:1px solid var(--hc-ui-line)}
.academyEcosystemBar .wrap{display:flex;flex-wrap:wrap;gap:.25rem}
.academyEcosystemBar a{min-height:44px;display:inline-flex;align-items:center;padding:0 .85rem;font-size:.83rem;font-weight:750;text-decoration:none;color:#475569;border-block-end:2px solid transparent}
.academyEcosystemBar a[aria-current=true]{color:var(--hc-ui-action);border-color:var(--hc-ui-action)}
.academyEcosystemSection{margin-block:clamp(2rem,5vw,4rem);min-width:0}
.academyEcosystemEyebrow{font-size:.75rem;font-weight:750;color:var(--hc-ui-action);letter-spacing:.035em}
.academyPathGrid,.academyTechGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin-block:1rem}
.academyPathCard,.academyTechGrid details{display:flex;flex-direction:column;gap:.75rem;background:#fff;border:1px solid var(--hc-ui-line);border-radius:var(--hc-ui-radius);padding:1rem;min-width:0}
.academyPathCard p{flex:1;line-height:1.7}.academyPathCard h2,.academyPathCard h3{margin:0;font-size:1.15rem;line-height:1.5}
.academyAction{align-self:start;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.65rem 1rem;border-radius:.8rem;background:var(--hc-ui-action);color:#fff!important;text-decoration:none;font-weight:700;border:0;cursor:pointer;text-align:center}
.academyTechGrid summary{cursor:pointer;font-weight:700;min-height:30px}.academyTechGrid p{line-height:1.65}
.academyEcosystemFooter{border-block-start:1px solid var(--hc-ui-line);padding:1.5rem 0;background:#f3f8fc;color:#475569}
.academyEcosystemFooter .wrap{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem}
.academyEcosystemFooter nav{display:flex;flex-wrap:wrap;gap:1rem;align-items:center}
.academyPathCard pre{max-width:100%;overflow:auto;background:#071a31;color:#e8f3ff;padding:1rem;border-radius:.8rem;white-space:pre}
.academyPathCard fieldset{border:0;min-width:0;padding:0}.academyPathCard fieldset label{display:flex;align-items:center;min-height:44px;gap:.5rem}.academyPathCard [data-feedback]{min-height:1.5rem}
.academyPathCard [data-correct=yes]{color:#047857;font-weight:700}.academyPathCard [data-correct=no]{color:#9a3412;font-weight:700}
.academyEcosystemBar a:focus-visible,.academyAction:focus-visible,.academyTechGrid summary:focus-visible{outline:2px solid var(--hc-ui-action);outline-offset:3px}
html[data-academy-theme=dark]{--hc-ui-ink:#e8f3ff;--hc-ui-line:#33465e;--hc-ui-panel:#17263a}
html[data-academy-theme=dark] :is(.academyEcosystemBar,.academyEcosystemFooter,.academyPathCard,.academyTechGrid details){background:#17263a;color:#e8f3ff;border-color:var(--hc-ui-line)}
html[data-academy-theme=dark] :is(.academyEcosystemBar a,.academyEcosystemEyebrow,.academyEcosystemFooter a){color:#9bcfff}
html[data-academy-theme=dark] .academyPathCard [data-correct=yes]{color:#9be6cd}html[data-academy-theme=dark] .academyPathCard [data-correct=no]{color:#ffda9b}
@media(max-width:640px){.academyPathGrid,.academyTechGrid{grid-template-columns:minmax(0,1fr)}}
@media(prefers-reduced-motion:reduce){.academyPathCard,.academyAction{transition:none}}
`;
