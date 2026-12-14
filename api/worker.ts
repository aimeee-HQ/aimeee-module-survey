import {features,ageOptions} from '../src/survey-data';
import {admin} from './admin';
async function save(request:Request,env:any){
 const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'https://aimeee-hq.github.io','Vary':'Origin'}});
 const origin=request.headers.get('origin');if(origin&&origin!=='https://aimeee-hq.github.io')return json({error:'Invalid origin'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Expected JSON'},415);
 try{
  const body=await request.text();if(body.length>24000)return json({error:'Too large'},413);
  const d=JSON.parse(body);const ids=features.map(f=>f.id);
  const validArray=(v:unknown,allowed:string[],max:number):v is string[]=>Array.isArray(v)&&v.length<=max&&new Set(v).size===v.length&&v.every(x=>typeof x==='string'&&allowed.includes(x));
  if(!d||typeof d!=='object'||Array.isArray(d))return json({error:'Invalid response'},400);
  if(d.version===3){
   const entries=d.ratings&&typeof d.ratings==='object'&&!Array.isArray(d.ratings)?Object.entries(d.ratings):null;
   const rawComments=d.moduleComments===undefined?{}:d.moduleComments;
   if(!rawComments||typeof rawComments!=='object'||Array.isArray(rawComments))return json({error:'Invalid comments'},400);
   const comments=Object.entries(rawComments);
   if(comments.length>features.length||comments.some(([id,text])=>!ids.includes(id)||typeof text!=='string'||text.length>500))return json({error:'Invalid comments'},400);
   const moduleComments=Object.fromEntries(comments.map(([id,text])=>[id,(text as string).trim()]).filter(([,text])=>text));
   const hasAnswers=!!(entries?.length||Object.keys(moduleComments).length);
   if(typeof d.responseId!=='string'||!/^[-a-f0-9]{36}$/i.test(d.responseId)||!entries||entries.length>features.length||entries.some(([id,n])=>!ids.includes(id)||!Number.isInteger(n)||Number(n)<0||Number(n)>10)||!validArray(d.ages,ageOptions,6)||typeof d.none!=='boolean'||(d.none?hasAnswers:!hasAnswers)||typeof d.missing!=='string'||d.missing.length>2000||typeof d.reason!=='string'||d.reason.length>1000)return json({error:'Invalid response'},400);
   // Keep version-2 selection answers intact; ratings are a separate measurement.
   await env.DB.prepare('INSERT INTO survey_responses (id,created_at,selected,unneeded,ages,priority,missing,reason,none,version,ratings,module_comments) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(d.responseId,new Date().toISOString(),'[]',JSON.stringify(entries.filter(([,n])=>n===0).map(([id])=>id)),JSON.stringify(d.ages),'',d.missing.trim(),d.reason.trim(),String(d.none),'3',JSON.stringify(d.ratings),JSON.stringify(moduleComments)).run();
  }else{
  if(typeof d.responseId!=='string'||!/^[-a-f0-9]{36}$/i.test(d.responseId)||!validArray(d.selected,ids,5)||!validArray(d.unneeded,ids,features.length)||!validArray(d.ages,ageOptions,6)||typeof d.none!=='boolean'||(d.none?d.selected.length!==0:d.selected.length===0)||d.unneeded.some((id:string)=>d.selected.includes(id))||typeof d.priority!=='string'||(d.priority&&!d.selected.includes(d.priority))||typeof d.missing!=='string'||d.missing.length>2000||typeof d.reason!=='string'||d.reason.length>1000)return json({error:'Invalid response'},400);
  await env.DB.prepare('INSERT INTO survey_responses (id,created_at,selected,unneeded,ages,priority,missing,reason,none,version) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(d.responseId,new Date().toISOString(),JSON.stringify(d.selected),JSON.stringify(d.unneeded),JSON.stringify(d.ages),d.priority,d.missing.trim(),d.reason.trim(),String(d.none),'2').run();
  }
  return json({ok:true});
 }catch(error){if(error instanceof SyntaxError)return json({error:'Invalid JSON'},400);return json({error:'Could not save response'},503)}
}

export async function rankings(env:any){
 const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':'https://aimeee-hq.github.io','Vary':'Origin'};
 try{
  const summary=await env.DB.prepare('SELECT COUNT(*) AS total FROM survey_responses').first();
  const {results}=await env.DB.prepare("SELECT j.key AS id,AVG(j.value) AS average,COUNT(*) AS count FROM survey_responses,json_each(survey_responses.ratings) j WHERE version='3' AND j.type='integer' AND j.value BETWEEN 0 AND 10 GROUP BY j.key").all();
  // Explicit allowlist: never return response IDs, timestamps, demographics or free text.
  const modules=features.map(f=>{const r=results.find((row:any)=>row.id===f.id);return {id:f.id,average:r?Number(r.average):null,count:r?Number(r.count):0}});
  return Response.json({modules,totalResponses:Number(summary.total)},{headers});
 }catch{return Response.json({error:'Could not load rankings'},{status:503,headers})}
}

export default {async fetch(request:Request,env:any){
 if(new URL(request.url).pathname.startsWith('/admin'))return admin(request,env);
 if(new URL(request.url).pathname==='/api/rankings'){
  if(request.method!=='GET')return new Response('Method not allowed',{status:405});
  return rankings(env);
 }
 if(new URL(request.url).pathname!=='/api/responses')return new Response('Not found',{status:404});
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'https://aimeee-hq.github.io','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'}});
 if(request.method!=='POST')return new Response('Method not allowed',{status:405});
 return save(request,env);
}};
