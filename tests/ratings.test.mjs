import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {build} from 'esbuild';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'aimeee-ratings-'));
await build({entryPoints:['api/worker.ts'],bundle:true,format:'esm',platform:'neutral',outfile:join(dir,'worker.mjs')});
const {default:worker}=await import(pathToFileURL(join(dir,'worker.mjs')));
await rm(dir,{recursive:true,force:true});
const schema=await readFile('api/schema.sql','utf8');
const migration=await readFile('api/ratings-migration.sql','utf8');
function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(schema.replace(",\n\t`ratings` text NOT NULL DEFAULT '{}'",''));
 db.exec(migration);
 const DB={prepare(sql){let args=[];return {bind(...values){args=values;return this},async run(){return db.prepare(sql).run(...args)},async first(){return db.prepare(sql).get(...args)},async all(){return {results:db.prepare(sql).all(...args)}}}}};
 return {db,env:{DB}};
}
const id=()=>crypto.randomUUID();
const payload=(ratings={talent:10},extra={})=>({version:3,responseId:id(),ratings,ages:[],missing:'private feedback',reason:'private reason',none:false,...extra});
const post=(env,data)=>worker.fetch(new Request('https://example.test/api/responses',{method:'POST',headers:{Origin:'https://aimeee-hq.github.io','Content-Type':'application/json'},body:JSON.stringify(data)}),env);
const get=(env,path='/api/rankings')=>worker.fetch(new Request('https://example.test'+path),env);
test('legacy clients still submit without heart conversion',async t=>{
 const {db,env}=fixture(t);
 const data={responseId:id(),selected:['talent'],unneeded:[],ages:['3–5 歲'],priority:'talent',missing:'original',reason:'',none:false};
 assert.equal((await post(env,data)).status,200);
 const row=db.prepare('SELECT * FROM survey_responses').get();assert.equal(row.version,'2');assert.equal(row.selected,'["talent"]');assert.equal(row.ratings,'{}');
 const result=await (await get(env)).json();assert.equal(result.modules.length,16);assert.ok(result.modules.every(x=>x.average===null&&x.count===0));
});
test('all 16 modules can be rated, scores 0 and 10 work, retries are idempotent',async t=>{
 const {db,env}=fixture(t);const modules=(await (await get(env)).json()).modules;
 const data=payload(Object.fromEntries(modules.map((f,i)=>[f.id,i%2?0:10])));
 assert.equal((await post(env,data)).status,200);assert.equal((await post(env,data)).status,200);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM survey_responses').get().n,1);
 const rows=(await (await get(env)).json()).modules;assert.ok(rows.every((r,i)=>r.count===1&&r.average===(i%2?0:10)));
});
test('average includes explicit zero, excludes missing scores, and returns only aggregates',async t=>{
 const {env}=fixture(t);await post(env,payload({talent:10,tasks:8}));await post(env,payload({talent:0}));
 const response=await get(env);assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://aimeee-hq.github.io');
 const body=await response.json();assert.deepEqual(Object.keys(body),['modules']);
 for(const r of body.modules)assert.deepEqual(Object.keys(r).sort(),['average','count','id']);
 assert.deepEqual(body.modules.find(x=>x.id==='talent'),{id:'talent',average:5,count:2});
 assert.deepEqual(body.modules.find(x=>x.id==='tasks'),{id:'tasks',average:8,count:1});
 assert.ok(!JSON.stringify(body).includes('private'));
});
test('invalid ratings and contradictory no-fit choices cannot be saved',async t=>{
 const {db,env}=fixture(t);
 for(const data of [payload({talent:11}),payload({talent:-1}),payload({talent:1.5}),payload({talent:'10'}),payload({bogus:7}),payload({}),payload(null),payload([]),payload({talent:10},{none:true}),null])assert.equal((await post(env,data)).status,400);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM survey_responses').get().n,0);
 assert.equal((await post(env,payload({},{none:true}))).status,200);
 assert.ok((await (await get(env)).json()).modules.every(x=>x.count===0));
});
test('admin shows new scores, retains legacy statistics, and exports both formats',async t=>{
 const {env}=fixture(t);await post(env,payload({talent:10}));await post(env,{responseId:id(),selected:['tasks'],unneeded:[],ages:[],priority:'tasks',missing:'',reason:'',none:false});
 const auth={key:'test-only-signing-key',salt:'test-salt',hash:'test-hash'};env.ADMIN_AUTH=JSON.stringify(auth);
 const expiry=Math.floor(Date.now()/1000)+3600;const value=expiry+'.test-nonce';
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(auth.key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value))).toString('hex');
 const request=path=>new Request('https://example.test'+path,{headers:{cookie:'__Host-aimeee-admin='+value+'.'+signature}});
 const html=await (await worker.fetch(request('/admin'),env)).text();assert.ok(html.includes('十心評分排行榜'));assert.ok(html.includes('舊版功能剔選排名'));assert.ok(html.includes('100%'));assert.ok(html.includes('10/10'));
 const csv=await (await worker.fetch(request('/admin/export.csv'),env)).text();assert.ok(csv.includes('十心評分'));assert.ok(csv.includes('10/10'));
 assert.equal((await get(env,'/admin/export.csv')).status,401);
});
test('ranking failures are explicit and unsupported methods are rejected',async()=>{
 const broken={DB:{prepare(){throw new Error('offline')}}};assert.equal((await get(broken)).status,503);
 assert.equal((await worker.fetch(new Request('https://example.test/api/rankings',{method:'POST'}),broken)).status,405);
});

test('migration preserves a pre-existing response byte for byte',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec(schema.replace(",\n\t`ratings` text NOT NULL DEFAULT '{}'",''));
  db.prepare('INSERT INTO survey_responses VALUES (?,?,?,?,?,?,?,?,?,?)').run(id(),'2026-12-01T00:00:00Z','["tasks"]','["travel"]','["3–5 歲"]','tasks','original feedback','original reason','false','2');
  const before={...db.prepare('SELECT * FROM survey_responses').get()};db.exec(migration);
  const after={...db.prepare('SELECT * FROM survey_responses').get()};assert.equal(after.ratings,'{}');delete after.ratings;assert.deepEqual(after,before);
 }finally{db.close()}
});
