import {features} from '../src/survey-data';
const enc=new TextEncoder();
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const digest=async(s:string)=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const equal=(a:string,b:string)=>{if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;};
async function sign(s:string,key:string){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(s)));}
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const cookie=(value:string,age=28800)=>`__Host-aimeee-admin=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const redirect=(path:string,c?:string)=>new Response(null,{status:303,headers:{...headers,Location:path,...(c?{'Set-Cookie':c}:{})}});
function page(body:string,status=200){return new Response(`<!doctype html><html lang="zh-HK"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aimeee · 問卷結果</title><style>
*{box-sizing:border-box}body{margin:0;background:#fffaf7;color:#504456;font:15px/1.7 'PingFang HK','Microsoft JhengHei',sans-serif}header{background:#8056ac;color:white;padding:24px max(24px,calc((100vw - 1120px)/2));display:flex;gap:15px;justify-content:space-between;align-items:center}header b{font-size:24px}main{max-width:1168px;padding:30px 24px;margin:auto}h1{font-size:28px;line-height:1.4;margin:0 0 10px}h2{font-size:21px;margin:0 0 16px}p{margin:8px 0 20px}.muted,small{color:#8b7c91}.panel{background:white;border:1px solid #eadfea;border-radius:18px;padding:24px;margin-bottom:25px}.login{max-width:440px;margin:9vh auto}.login label{display:block;font-weight:bold}.login input{margin:10px 0 20px;padding:13px;width:100%;border:1px solid #cfbdd5;border-radius:9px;font:inherit}button,.button{display:inline-block;background:#8056ac;color:white;border:0;border-radius:30px;padding:12px 22px;font:inherit;text-decoration:none;cursor:pointer;min-height:44px}header button{background:#ffffff20;border:1px solid #ffffff70}.error{background:#fff0ee;color:#a63c34;padding:12px;border-radius:9px}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.metric b{display:block;font-size:34px;color:#a368a4}.tools{display:flex;gap:12px;justify-content:space-between;align-items:center;margin:16px 0 22px;flex-wrap:wrap}.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:11px 12px;text-align:left;border-bottom:1px solid #eee4ef}th{font-size:12px;color:#947c9e;font-weight:600}td:first-child{min-width:180px}.bar{width:100%;height:5px;border-radius:5px;background:#f3eaf5;margin-top:6px}.bar i{display:block;background:#c191bf;height:5px;border-radius:5px}.reply{border-top:1px solid #eee4ef;padding:22px 0}.reply:first-of-type{border-top:0}.tags{display:flex;gap:6px;flex-wrap:wrap}.tag{background:#f3e9f6;color:#7b568c;border-radius:20px;padding:4px 10px;font-size:12px}.reply dl{display:grid;grid-template-columns:120px 1fr;gap:9px;font-size:14px}.reply dt{color:#937f9a}.reply dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.empty{text-align:center;padding:40px 10px}.pager{display:flex;justify-content:space-between}.pager a{color:#8056ac}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #edac69;outline-offset:3px}@media(max-width:600px){main{padding:20px 14px}.panel{padding:18px}.metrics{gap:8px}.metric{padding:14px 10px}.metric b{font-size:27px}.metric span{font-size:12px}.reply dl{grid-template-columns:1fr;gap:3px}.reply dd{margin-bottom:10px}h1{font-size:24px}header{padding:18px}}
</style></head><body><header><b>Aimeee</b><span>媽媽功能心願單 · 管理後台</span></header><main>${body}</main></body></html>`,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});}
function login(error='',status=200){return page(`<section class="panel login"><h1>查看問卷結果</h1><p class="muted">只有管理員可以查看回覆及匯出資料。</p>${error?`<p class="error" role="alert">${esc(error)}</p>`:''}<form method="post" action="/admin/login"><label for="password">管理員密碼</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="200"><button type="submit">登入後台</button></form></section>`,status);}
const parse=(s:string)=>{try{return JSON.parse(s)||[];}catch{return [];}};
const title=(id:string)=>features.find(f=>f.id===id)?.title||id;
const isRating = (response: {version: string | number}) => String(response.version) === '3';
const legacyChoices = (response: {version: string | number; selected: string}) => isRating(response) ? [] : parse(response.selected);
const ratingSummary = (response: {version: string | number; selected: string}) =>
 isRating(response) ? features.map(f => f.title + ' ' + parse(response.selected)[f.id] + ' 星').join('；') : '';
export async function admin(request:Request,env:any){
 const url=new URL(request.url),path=url.pathname;
 if(!['/admin','/admin/','/admin/login','/admin/logout','/admin/export.csv'].includes(path))return new Response('Not found',{status:404,headers});
 if(!env.ADMIN_AUTH)return page('<h1>管理後台設定中</h1>',503);
 let auth:any;try{auth=JSON.parse(env.ADMIN_AUTH);}catch{return page('<h1>管理後台設定中</h1>',503);}
 if(request.method==='POST'&&request.headers.get('origin')!==url.origin)return new Response('Invalid origin',{status:403,headers});
 if(path==='/admin/login'&&request.method==='POST'){
  const key=await sign('login:'+request.headers.get('CF-Connecting-IP'),auth.key),bucket=Math.floor(Date.now()/900000);
  const limit=await env.DB.prepare('INSERT INTO admin_login_limits (id,bucket,attempts) VALUES (?,?,1) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN bucket=excluded.bucket THEN attempts+1 ELSE 1 END,bucket=excluded.bucket RETURNING attempts').bind(key,bucket).first();
  if(limit.attempts>10)return login('嘗試次數過多，請於 15 分鐘後再試。',429);
  const raw=await request.text();if(raw.length>2000)return login('密碼不正確，請再試。',401);
  const password=new URLSearchParams(raw).get('password')||'';
  if(!equal(await digest(auth.salt+':'+password),auth.hash))return login('密碼不正確，請再試。',401);
  const payload=`${Math.floor(Date.now()/1000)+28800}.${crypto.randomUUID()}`;
  return redirect('/admin',cookie(payload+'.'+await sign(payload,auth.key)));
 }
 if(path==='/admin/logout'&&request.method==='POST')return redirect('/admin',cookie('',0));
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers});
 const token=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-aimeee-admin='))?.split('=')[1]||'';
 const [expiry,nonce,signature]=token.split('.');
 const valid=!!nonce&&/^\d+$/.test(expiry)&&Number(expiry)>Date.now()/1000&&Number(expiry)<=Date.now()/1000+28800&&equal(signature||'',await sign(`${expiry}.${nonce}`,auth.key));
 if(!valid)return path==='/admin/export.csv'?new Response('Authentication required',{status:401,headers}):login();
 if(path==='/admin/export.csv'){
  const {results}=await env.DB.prepare('SELECT * FROM survey_responses ORDER BY created_at DESC,id DESC').all();
  const cell=(v:unknown)=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  const lines=[['回覆編號','提交時間 UTC','最有用功能','最優先功能','暫不需要功能','孩子年齡','希望新增的功能','暫不需要的原因','暫無合適功能','逐項星級'],...results.map((r:any)=>[r.id,r.created_at,legacyChoices(r).map(title).join('；'),title(r.priority),parse(r.unneeded).map(title).join('；'),parse(r.ages).join('；'),r.missing,r.reason,r.none==='true'?'是':'否',ratingSummary(r)])];
  return new Response('\uFEFF'+lines.map(row=>row.map(cell).join(',')).join('\r\n'),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="aimeee-module-survey-${new Date().toISOString().slice(0,10)}.csv"`}});
 }
 const stats=await env.DB.prepare("SELECT COUNT(*) AS total,SUM(CASE WHEN none='true' THEN 1 ELSE 0 END) AS none,SUM(CASE WHEN length(trim(missing))>0 OR length(trim(reason))>0 THEN 1 ELSE 0 END) AS feedback FROM survey_responses").first();
 const counts=async(field:string)=>(await env.DB.prepare(`SELECT j.value AS id,COUNT(*) AS n FROM survey_responses,json_each(survey_responses.${field}) j WHERE survey_responses.version <> '3' GROUP BY j.value`).all()).results;
 const legacyStats = await env.DB.prepare("SELECT COUNT(*) AS total FROM survey_responses WHERE version <> '3'").first();
 const chosen=await counts('selected'),unneeded=await counts('unneeded');
 const priorities=(await env.DB.prepare("SELECT priority AS id,COUNT(*) AS n FROM survey_responses WHERE priority<>'' GROUP BY priority").all()).results;
 const count=(rows:any[],id:string)=>Number(rows.find(r=>r.id===id)?.n||0);
 const ranked=[...features].sort((a,b)=>count(chosen,b.id)-count(chosen,a.id));
 const {results: ratings} = await env.DB.prepare(
  "SELECT score.key AS id, ROUND(AVG(score.value),2) AS average, COUNT(*) AS n FROM survey_responses, json_each(selected) score WHERE version = '3' GROUP BY score.key ORDER BY average DESC, score.key"
 ).all();
 const rated = ratings.map((r: {id: string; average: number; n: number}) =>
  `<tr><td>${esc(title(r.id))}</td><td>${r.average.toFixed(2)} / 5</td><td>${r.n}</td></tr>`).join('');
 const ratingTable = `<section class="panel"><h2>逐項星級</h2>${rated ? `<table><thead><tr><th>功能</th><th>平均星級</th><th>評分人數</th></tr></thead><tbody>${rated}</tbody></table>` : '<p>暫時未有星級評分。</p>'}</section>`;
 const pages=Math.max(1,Math.ceil(stats.total/50)),requested=Number(url.searchParams.get('page')||1),current=Math.max(1,Math.min(pages,Number.isFinite(requested)?Math.floor(requested):1));
 const replies=(await env.DB.prepare('SELECT * FROM survey_responses ORDER BY created_at DESC,id DESC LIMIT 50 OFFSET ?').bind((current-1)*50).all()).results;
 return page(`<div class="tools"><div><h1>媽媽們最想要甚麼？</h1><span class="muted">重新整理即可看到最新回覆。</span></div><form method="post" action="/admin/logout"><button>登出</button></form></div><div class="metrics"><div class="panel metric"><span>總回覆</span><b>${stats.total}</b></div><div class="panel metric"><span>附有文字意見</span><b>${stats.feedback||0}</b></div><div class="panel metric"><span>暫無合適功能</span><b>${stats.none||0}</b></div></div><div class="tools"><p class="muted">正式問卷結果 · 設計預覽不計入</p><a class="button" href="/admin/export.csv">下載全部回覆 CSV</a></div>${ratingTable}<section class="panel"><h2>舊版心願功能排名</h2><p class="muted">比例以舊版回覆為基數；每人可選多項，因此總和可超過 100%。</p><div class="scroll"><table><thead><tr><th>功能</th><th>最有用</th><th>比例</th><th>最優先</th><th>暫不需要</th></tr></thead><tbody>${ranked.map(f=>{const n=count(chosen,f.id),pct=legacyStats.total?Math.round(n/legacyStats.total*100):0;return `<tr><td>${esc(f.title)}<div class="bar"><i style="width:${pct}%"></i></div></td><td>${n}</td><td>${pct}%</td><td>${count(priorities,f.id)}</td><td>${count(unneeded,f.id)}</td></tr>`;}).join('')}</tbody></table></div></section><section class="panel"><h2>逐份回覆</h2><p class="muted">最新在先 · 每頁 50 份 · 時間為香港／新加坡時間</p>${replies.length?replies.map((r:any)=>`<article class="reply"><small>${esc(new Date(r.created_at).toLocaleString('zh-HK',{timeZone:'Asia/Hong_Kong',hour12:false}))}</small><div class="tags">${legacyChoices(r).map((id:string)=>`<span class="tag">${esc(title(id))}</span>`).join('')}${r.none==='true'?'<span class="tag">暫無合適功能</span>':''}</div><dl>${isRating(r)?`<dt>逐項星級</dt><dd>${esc(ratingSummary(r))}</dd>`:""}<dt>孩子年齡</dt><dd>${esc(parse(r.ages).join('、')||'未填寫')}</dd><dt>最優先</dt><dd>${esc(title(r.priority)||'未填寫')}</dd><dt>暫不需要</dt><dd>${esc(parse(r.unneeded).map(title).join('、')||'未填寫')}</dd><dt>希望新增</dt><dd>${esc(r.missing||'未填寫')}</dd><dt>暫不需要的原因</dt><dd>${esc(r.reason||'未填寫')}</dd></dl></article>`).join(''):'<div class="empty">未有正式回覆。分享問卷後，結果會顯示喺呢度。</div>'}<nav class="pager">${current>1?`<a href="?page=${current-1}">← 上一頁</a>`:'<span></span>'}<span>${current} / ${pages}</span>${current<pages?`<a href="?page=${current+1}">下一頁 →</a>`:'<span></span>'}</nav></section>`);
}
