import {createHash} from 'node:crypto';
// Translation of display fields is separate from the Arabic original and grading keys.
// A translation is usable only if the exact source text it translates still matches.
export const learnerTextFields=Object.freeze(['title','info','depth','tip','task']);
const sourceValue=(l,k)=>typeof l?.[k]==='string'?l[k]:'';
export function learnerTextFingerprint(lesson){
 return createHash('sha256').update(JSON.stringify(learnerTextFields.map(k=>[k,sourceValue(lesson,k)]))).digest('hex');
}
export function englishTranslation(lesson,entry){
 if(!entry||entry.source!==learnerTextFingerprint(lesson)||!entry.text||typeof entry.text!=='object')return null;
 const result={};
 for(const key of learnerTextFields){
  const val=entry.text[key],original=sourceValue(lesson,key);
  if(typeof val!=='string'||val.length>(key==='title'?160:12000)||(original.trim()&&!val.trim())||(!original.trim()&&val.trim()))return null;
  result[key]=val;
 }
 return result;
}
export function lessonLanguage(text){return typeof text==='string'&&/\p{Script=Arabic}/u.test(text)?'ar':'en'}
export function localizedDisplayFields(lesson,locale,entry){
 const translated=locale==='en'?englishTranslation(lesson,entry):null;
 const display=translated?{...lesson,...translated}:lesson;
 const languages=Object.fromEntries(learnerTextFields.map(k=>[k,lessonLanguage(display[k])]));
 const fallback=locale==='en'&&learnerTextFields.some(k=>display[k]?.trim()&&languages[k]==='ar');
 return {display,languages,fallback};
}

export function localizedUnitTitle(course,index,locale){
 const original=course?.units?.[index]?.[0],entry=course?.translations?.en?.units?.[index];
 return locale==='en'&&entry&&entry.source===original&&typeof entry.text==='string'&&entry.text.trim()&&entry.text.length<=160?entry.text:original;
}
