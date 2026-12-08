import {ageOptions,features} from './survey-data';
export type Ratings=Record<string,number>;
// Preserve the current module in drafts saved before the survey was reordered.
const legacyOrder=['talent','tasks','video','courses','schools','school','contest','assistant','calendar','activities','travel','expo','baby','budget','health','rewards'];
export function restoreSurveyDraft(value:unknown){
 const d=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
 const raw=d.ratings&&typeof d.ratings==='object'&&!Array.isArray(d.ratings)?d.ratings as Record<string,unknown>:{};
 const ratings:Ratings=Object.fromEntries(Object.entries(raw).filter(([id,n])=>features.some(f=>f.id===id)&&Number.isInteger(n)&&Number(n)>=0&&Number(n)<=10)) as Ratings;
 const moduleId=typeof d.moduleId==='string'&&features.some(f=>f.id===d.moduleId)?d.moduleId:Number.isInteger(d.index)?legacyOrder[Number(d.index)]:undefined;
 return {ratings,none:d.none===true&&Object.keys(ratings).length===0,index:Math.max(0,features.findIndex(f=>f.id===moduleId)),ages:[...new Set(Array.isArray(d.ages)?d.ages.filter((x):x is string=>typeof x==='string'&&ageOptions.includes(x)):[])],missing:typeof d.missing==='string'?d.missing.slice(0,2000):'',reason:typeof d.reason==='string'?d.reason.slice(0,1000):'',responseId:typeof d.responseId==='string'&&/^[a-f0-9-]{36}$/i.test(d.responseId)?d.responseId:crypto.randomUUID()};
}
