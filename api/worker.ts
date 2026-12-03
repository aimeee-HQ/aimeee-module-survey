import {features,ageOptions} from '../src/survey-data';
import {admin} from './admin';
async function save(request:Request,env:any){
 const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'https://aimeee-hq.github.io','Vary':'Origin'}});
 const origin=request.headers.get('origin');if(origin&&origin!=='https://aimeee-hq.github.io')return json({error:'Invalid origin'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Expected JSON'},415);
 try{
  const body=await request.text();if(body.length>12000)return json({error:'Too large'},413);
  const d=JSON.parse(body);const ids=features.map(f=>f.id);
  const validArray=(v:unknown,allowed:string[],max:number):v is string[]=>Array.isArray(v)&&v.length<=max&&new Set(v).size===v.length&&v.every(x=>typeof x==='string'&&allowed.includes(x));
  if (d?.version === 3) {
   const scores = d.ratings;
   const validScores = scores && typeof scores === 'object' && !Array.isArray(scores)
    && Object.keys(scores).length === ids.length
    && ids.every(id => Object.hasOwn(scores, id) && Number.isInteger(scores[id]) && scores[id] >= 1 && scores[id] <= 5);
   if (typeof d.responseId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(d.responseId)
    || !validScores || !validArray(d.ages, ageOptions, 6) || typeof d.missing !== 'string' || d.missing.length > 2000) {
    return json({error: 'Invalid ratings'}, 400);
   }
   const ratings = Object.fromEntries(ids.map(id => [id, scores[id]]));
   await env.DB.prepare('INSERT INTO survey_responses (id,created_at,selected,unneeded,ages,priority,missing,reason,none,version) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
    .bind(d.responseId, new Date().toISOString(), JSON.stringify(ratings), '[]', JSON.stringify(d.ages), '', d.missing.trim(), '', 'false', '3').run();
   return json({ok: true});
  }
  if(typeof d.responseId!=='string'||!/^[-a-f0-9]{36}$/i.test(d.responseId)||!validArray(d.selected,ids,5)||!validArray(d.unneeded,ids,features.length)||!validArray(d.ages,ageOptions,6)||typeof d.none!=='boolean'||(d.none?d.selected.length!==0:d.selected.length===0)||d.unneeded.some((id:string)=>d.selected.includes(id))||typeof d.priority!=='string'||(d.priority&&!d.selected.includes(d.priority))||typeof d.missing!=='string'||d.missing.length>2000||typeof d.reason!=='string'||d.reason.length>1000)return json({error:'Invalid response'},400);
  await env.DB.prepare('INSERT INTO survey_responses (id,created_at,selected,unneeded,ages,priority,missing,reason,none,version) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(d.responseId,new Date().toISOString(),JSON.stringify(d.selected),JSON.stringify(d.unneeded),JSON.stringify(d.ages),d.priority,d.missing.trim(),d.reason.trim(),String(d.none),'2').run();
  return json({ok:true});
 }catch(error){if(error instanceof SyntaxError)return json({error:'Invalid JSON'},400);return json({error:'Could not save response'},503)}
}

export default {async fetch(request:Request,env:any){
 if(new URL(request.url).pathname.startsWith('/admin'))return admin(request,env);
 if(new URL(request.url).pathname!=='/api/responses')return new Response('Not found',{status:404});
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'https://aimeee-hq.github.io','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'}});
 if(request.method!=='POST')return new Response('Method not allowed',{status:405});
 return save(request,env);
}};
