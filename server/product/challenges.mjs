import {DraftPolicyError} from '../v2/draft-policy.mjs';
import {verifyStudyActor} from '../v2/assessment.mjs';
import {trackAllowed} from '../v2/active-tools.mjs';
import {renderLocalIDE} from './ide-ui.mjs';
const fail=(code,status=400)=>{throw new DraftPolicyError(code,status)};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tasks=[
 {id:'sum-squares',en:'Sum of squares',ar:'مجموع المربعات',promptEn:'Return the sum of the squares of the integers in a list. An empty list returns 0.',promptAr:'أرجع مجموع مربعات الأعداد الصحيحة داخل قائمة. القائمة الفارغة تُرجع 0.',name:'sum_squares',args:'values',tests:[['[1, 2, 3]','14'],['[-2, 0, 4]','20'],['[]','0']]},
 {id:'count-vowels',en:'Count vowels',ar:'عدّ حروف العلة',promptEn:'Count a, e, i, o, u in a string, ignoring case.',promptAr:'احسب عدد حروف a وe وi وo وu في سلسلة نصية دون التمييز بين حالة الحروف.',name:'count_vowels',args:'text',tests:[["'Python Academy'",'4'],["'AEIOUaeiou'",'10'],["''",'0']]},
 {id:'reverse-words',en:'Reverse words',ar:'عكس ترتيب الكلمات',promptEn:'Reverse the order of words. Separate output words with one space.',promptAr:'اعكس ترتيب الكلمات في النص، وافصل بينها بمسافة واحدة في المخرجات.',name:'reverse_words',args:'text',tests:[["'learn Python today'","'today Python learn'"],["'  one   two  '","'two one'"],["''","''"]]},
 {id:'unique-order',en:'Unique in order',ar:'العناصر الفريدة بالترتيب',promptEn:'Return unique list elements while preserving the order of first occurrence.',promptAr:'أرجع العناصر الفريدة من القائمة مع الحفاظ على ترتيب أول ظهور لكل عنصر.',name:'unique_order',args:'values',tests:[['[2, 1, 2, 3, 1]','[2, 1, 3]'],['[]','[]'],['[0, 0, 0]','[0]']]},
 {id:'word-frequency',en:'Word frequency',ar:'تكرار الكلمات',promptEn:'Return a dictionary counting whitespace-separated words without changing case.',promptAr:'أرجع قاموسًا يحسب تكرار الكلمات المفصولة بمسافات دون تغيير حالة الحروف.',name:'word_frequency',args:'text',tests:[["'a b a'","{'a': 2, 'b': 1}"],["'Python python'","{'Python': 1, 'python': 1}"],["''",'{}']]},
 {id:'is-palindrome',en:'Palindrome check',ar:'اختبار التناظر',promptEn:'Return True if the text is the same forward and backward, ignoring spaces and case.',promptAr:'أرجع True إذا كان النص متماثلًا في الاتجاهين مع تجاهل المسافات وحالة الحروف.',name:'is_palindrome',args:'text',tests:[["'Never odd or even'",'True'],["'Python'",'False'],["''",'True']]},
 {id:'second-largest',en:'Second-largest distinct value',ar:'ثاني أكبر قيمة مختلفة',promptEn:'Return the second-largest distinct integer, or None if fewer than two distinct integers exist.',promptAr:'أرجع ثاني أكبر عدد صحيح مختلف، أو None إذا لم توجد قيمتان مختلفتان على الأقل.',name:'second_largest',args:'values',tests:[['[3, 5, 5, 2]','3'],['[-1, -2, -3]','-2'],['[4, 4]','None']]}
];
export function dailyChallenge(day){if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))fail('INVALID_CHALLENGE_DAY');const n=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==day)fail('INVALID_CHALLENGE_DAY');return tasks[((Math.floor(n/86400000)%tasks.length)+tasks.length)%tasks.length]}
export function challengeFiles(c){
 const code='def '+c.name+'('+c.args+'):\n    # Write your solution here\n    pass\n';
 const tests='import unittest\nfrom main import '+c.name+'\n\nclass ChallengeTest(unittest.TestCase):\n'+c.tests.map(([args,expected],i)=>'    def test_'+(i+1)+'(self):\n        self.assertEqual('+c.name+'('+args+'), '+expected+')\n').join('\n');
 return [{name:'main.py',code},{name:'test_challenge.py',code:tests},{name:'README.md',code:'# '+c.en+'\n'+c.promptEn+'\n\n'+c.ar+'\n'+c.promptAr+'\n'}];
}
export async function ownChallengeStatus(db,actor,day){
 const challenge=dailyChallenge(day),row=await db.prepare("SELECT value FROM activity WHERE uid=? AND kind='challenge_practice' AND item=?").bind(actor,day).first();return {challenge,recorded:row?.value===challenge.id}
}
export async function recordChallengePractice(db,ctx,body){
 const challenge=dailyChallenge(ctx.day);if(!body||Object.keys(body).length!==1||body.id!==challenge.id)fail('INVALID_CHALLENGE');
 if(typeof db.withTransaction!=='function')fail('ATOMIC_STORAGE_UNAVAILABLE',503);
 return db.withTransaction(async tx=>{const access=await verifyStudyActor(tx,ctx);if(access&&!trackAllowed(access,['catalog','lab'],ctx.now))fail('LAB_SCOPE_DENIED',403);
 await tx.prepare("INSERT INTO activity(uid,kind,item,value,stamp) VALUES(?,'challenge_practice',?,?,?) ON CONFLICT(uid,kind,item) DO UPDATE SET value=EXCLUDED.value,stamp=EXCLUDED.stamp").bind(ctx.actor,ctx.day,challenge.id,ctx.now).run();return {recorded:true};
 });
}
export function renderDailyChallenge(status,locale,day){const t=(e,a)=>locale==='en'?e:a,c=status.challenge;
 return '<div class="challenge-page" data-challenge-page data-challenge-id="'+esc(c.id)+'"><section class="product-panel"><span class="product-eyebrow">'+t('DAILY PYTHON CHALLENGE','تحدّي بايثون اليومي')+'</span><h1>'+esc(t(c.en,c.ar))+'</h1><span class="product-badge">'+esc(day)+'</span><p>'+esc(t(c.promptEn,c.promptAr))+'</p><p>'+t('Implement the function in main.py and run the visible tests. This is local practice, not a verified exam.','نفّذ الدالة في main.py وشغّل الاختبارات الظاهرة. هذا تدريب محلي وليس اختبارًا معتمدًا.')+'</p><button type="button" class="btn primary" data-challenge-record disabled>'+t('Record practice after local tests pass','سجل التدريب بعد نجاح الاختبارات المحلية')+'</button><p role="status" data-challenge-status>'+ (status.recorded?t('Practice already recorded for this date.','تم تسجيل التدريب لهذا اليوم.'):t('Not recorded yet.','لم يسجّل بعد.'))+'</p></section>'+renderLocalIDE(locale,false,false,challengeFiles(c))+'</div>';
}
function challengeClient(){
 const root=document.querySelector('[data-challenge-page]');if(!root)return;const b=root.querySelector('[data-challenge-record]'),status=root.querySelector('[data-challenge-status]'),t=(e,a)=>document.documentElement.lang==='en'?e:a;let ready=false;
 root.addEventListener('academy:ide-tested',e=>{ready=e.detail?.ok===true;b.disabled=!ready;status.textContent=ready?t('Local tests passed. You can record this practice.','نجحت الاختبارات المحلية. يمكنك تسجيل التدريب.'):t('Run all local tests successfully before recording.','شغّل الاختبارات المحلية بنجاح قبل التسجيل.')});
 b.addEventListener('click',async()=>{if(!ready||b.disabled||!window.confirm(t('Reserve study time and record this as self-reported local practice?','هل تريد تخصيص وقت الدراسة وتسجيل هذا كتدريب محلي؟')))return;b.disabled=true;
  try{const time=await fetch('/api/time',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'});if(!time.ok)throw Error();const r=await fetch('/api/product/challenge-practice',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:root.dataset.challengeId})});const result=await r.json();if(!r.ok||result.recorded!==true)throw Error();status.textContent=t('Practice recorded. This is not an exam result.','تم تسجيل التدريب. ليس نتيجة اختبار معتمدة.')}catch{status.textContent=t('Practice was not confirmed. Try again.','لم يتأكد التسجيل. حاول مجددًا.');b.disabled=false}
 });
}
export const challengeScript='('+challengeClient.toString()+')();';
export const challengeCSS='.challenge-page{display:grid;gap:1rem;min-width:0}.challenge-page>section{border:1px solid var(--studio-line);border-radius:12px;background:var(--studio-surface);padding:1rem;display:grid;gap:.5rem}.challenge-page>section button{justify-self:start}';
