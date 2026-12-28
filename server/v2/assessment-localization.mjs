import {englishDisplayText,lessonLanguage} from './lesson-localization.mjs';
import {createHash} from 'node:crypto';
export function questionFingerprint(q){return createHash('sha256').update(JSON.stringify([q.id,q.title,q.question,q.code,[...q.options]])).digest('hex')}
export function validEnglishOption(value,original){return englishDisplayText(value,original)||typeof value==='string'&&value===original&&/^(?:['"]|\[|\{|\()/.test(value)&&/['"\]\}\)]$/.test(value)}
export function englishQuestion(q,entry){
 if(!entry||entry.source!==questionFingerprint(q)||typeof entry.title!=='string'||!entry.title.trim()||entry.title.length>160||typeof entry.question!=='string'||!entry.question.trim()||entry.question.length>8000||!Array.isArray(entry.options)||entry.options.length!==q.options.length||new Set(entry.options).size!==entry.options.length||!entry.options.every(v=>typeof v==='string'&&v.trim()&&v.length<=2000))return null;
 if(!englishDisplayText(entry.title,q.title)||!englishDisplayText(entry.question,q.question)||!entry.options.every((v,i)=>validEnglishOption(v,q.options[i])))return null;
 return {title:entry.title,question:entry.question,options:[...entry.options]};
}
export function visibleAssessmentQuestion(q,locale,entry){
 const en=locale==='en'?englishQuestion(q,entry):null;
 const out={id:q.id,title:en?.title??q.title,question:en?.question??q.question,code:q.code,options:en?.options??[...q.options]};
 if(locale==='en')out.translationFallback=!en&&[q.title,q.question,...q.options].some(v=>lessonLanguage(v)==='ar');
 return out;
}
export function localizedReview(question,review,locale,entry){
 const en=locale==='en'?englishQuestion(question,entry):null;
 if(!en)return review;
 const original=question.options;
 return {...review,title:en.title,chosen:en.options[original.indexOf(review.chosen)]??review.chosen,answer:en.options[original.indexOf(review.answer)]??review.answer};
}
