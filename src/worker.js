
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0;}
async function password(p,s){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(s),iterations:100000},k,256));}
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
const json=(v,status=200,extra={})=>new Response(JSON.stringify(v),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8',...extra}});
const cookie=(t,age)=>'__Host-jp_session='+t+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age;
async function session(req,db){const m=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)__Host-jp_session=([a-f0-9]{64})(?:;|$)/);if(!m)return null;const hash=await digest(m[1]);const u=await db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').bind(hash,Math.floor(Date.now()/1000)).first();return u?{id:u.user_id,hash}:null;}
async function body(req,max){if(!req.headers.get('Content-Type')?.startsWith('application/json'))throw new Error('format');const reader=req.body?.getReader();if(!reader)throw new Error('body');let n=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel();throw new Error('size');}parts.push(value);}const b=new Uint8Array(n);let i=0;for(const p of parts){b.set(p,i);i+=p.length;}return JSON.parse(new TextDecoder().decode(b));}
async function limit(db,key,max){const now=Math.floor(Date.now()/600000);const row=await db.prepare('INSERT INTO auth_limits (key, bucket, attempts) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN bucket=excluded.bucket THEN attempts+1 ELSE 1 END,bucket=excluded.bucket RETURNING attempts').bind(key,now).first();return row.attempts<=max;}
function validSave(p){return p&&Array.isArray(p.cells)&&p.cells.length===36&&p.cells.every(r=>Array.isArray(r)&&r.length===48&&r.every(c=>c&&['water','sand','tree','grass'].includes(c.terrain)&&(c.building===null||typeof c.building==='string'&&c.building.length<40)))&&Array.isArray(p.dinos)&&p.dinos.length<=1728&&p.dinos.every(d=>d&&Number.isInteger(d.x)&&d.x>=0&&d.x<48&&Number.isInteger(d.y)&&d.y>=0&&d.y<36&&['trex','trike','raptor','brachio','dilo','galli','para'].includes(d.type)&&Number.isFinite(d.health)&&Number.isFinite(d.phase))&&['money','day','ticket','fence','guests','rating'].every(k=>Number.isFinite(p[k]))&&typeof p.open==='boolean'&&typeof p.news==='string'&&Array.isArray(p.history);}
// Fixed-map saves use a separate slot; legacy slot 1 remains untouched.
const fixedSites=new Set(["airstrip","field_lab","geothermal","pteratops_lodge","bone_shaker","visitor_center","main_gate","maintenance","north_dock","marine","safari_lodge","river_cruise","east_dock","helipad","road_south","road_central","tour_route","fence_blue","fence_gray","fence_gates","fence-both-01","fence-both-02","fence-both-03","fence-both-04","fence-both-05","fence-both-06","fence-both-08","fence-both-10","fence-both-11","fence-both-13","fence-both-14","fence-both-15","fence-both-16-south-triceratops"]);
function validFixedSave(p){
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 if(!obj(p)||p.schemaVersion!==2||p.mapVersion!=='paddock-v4.1'||!Number.isFinite(p.money)||!int(p.day,1,99999)||!obj(p.sites)||Object.keys(p.sites).length!==fixedSites.size)return false;
 for(const id of fixedSites){const s=p.sites[id];if(!obj(s)||!int(s.stage,0,2)||!Number.isFinite(s.condition)||s.condition<0||s.condition>100||typeof s.operational!=='boolean'||!(s.job===null||obj(s.job)&&[1,2].includes(s.job.target)&&int(s.job.remaining,1,99999)))return false;}
 const o=p.operations;
 if(!obj(o)||!obj(o.stock)||!['food','fuel','parts','materials'].every(k=>int(o.stock[k],0,Number.MAX_SAFE_INTEGER))||!Array.isArray(o.shipments)||!o.shipments.every(s=>obj(s)&&['food','fuel','parts','materials'].includes(s.item)&&int(s.count,1,Number.MAX_SAFE_INTEGER)&&int(s.arrival,0,99999)))return false;
 if(!obj(o.crew)||!obj(o.research)||!obj(o.animals)||!obj(o.park)||!obj(p.economy)||!Array.isArray(p.economy.entries)||!Array.isArray(p.log)||!p.log.every(x=>typeof x==='string'))return false;
 if(!['engineer','ranger','scientist','guide'].every(k=>int(o.crew[k],0,30)))return false;
 if(!int(o.research.points,0,99999)||!Array.isArray(o.research.unlocks)||!o.research.unlocks.every(x=>typeof x==='string'&&x.length<=100))return false;
 const speciesByArea={'fence-both-01':['parasaurolophus','brachiosaurus'],'fence-both-02':['tyrannosaurus'],'fence-both-03':['brachiosaurus'],'fence-both-04':['velociraptor'],'fence-both-05':['triceratops'],'fence-both-06':['baryonyx'],'fence-both-08':['gallimimus'],'fence-both-10':['metriacanthosaurus'],'fence-both-11':['proceratosaurus'],'fence-both-13':['herrerasaurus'],'fence-both-14':['segisaurus'],'fence-both-15':['dilophosaurus'],'fence-both-16-south-triceratops':['triceratops']};
 for(const [id,a] of Object.entries(o.animals))if(!Object.hasOwn(speciesByArea,id)||!obj(a)||!speciesByArea[id].includes(a.species)||!int(a.count,1,12)||!Number.isFinite(a.health)||a.health<0||a.health>100)return false;
 if(typeof o.park.open!=='boolean'||!int(o.park.guests,0,1000)||!int(o.park.rating,0,100)||!['pending','partial','continue'].includes(o.park.policy))return false;
 const validEntry=e=>obj(e)&&int(e.day,1,99999)&&['net','balance','aid','upkeep','operation','admin'].every(k=>Number.isFinite(e[k]));
 if(!p.economy.entries.every(validEntry)||!(p.economy.last===null||validEntry(p.economy.last)))return false;
 if(o.autoSupply!==undefined){const a=o.autoSupply;if(!obj(a)||!int(a.reserve,0,100000000)||!int(a.foodLots,1,16)||!obj(a.rules)||!['food','fuel','parts','materials'].every(k=>obj(a.rules[k])&&typeof a.rules[k].enabled==='boolean'&&int(a.rules[k].min,1,10000)))return false;}
 return true;
}
const loginPage=`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>InGen | Access Control</title><style>body{background:#101d20;color:#dce8df;font:16px system-ui;display:grid;place-items:center;min-height:95vh;margin:0}main{width:min(370px,85vw);padding:28px;border:1px solid #587063;background:#1b302c}h1{color:#e6c27e;font-size:26px}small{letter-spacing:3px;color:#9fc5aa}label{display:block;margin-top:16px}input,button{box-sizing:border-box;width:100%;padding:12px;margin-top:6px;border:1px solid #718678;background:#13201d;color:white;font:inherit}button{background:#346348;cursor:pointer}#msg{min-height:2em;color:#f2c080}details{margin-top:20px}a{color:#b9d5be}</style><main><small>INGEN / AUTHORIZED PERSONNEL</small><h1>JURASSIC PARK</h1><p>Isla Nublar Management System</p><form id="login"><label>ユーザー名<input name="username" required autocomplete="username" maxlength="32"></label><label>パスワード<input name="password" type="password" required autocomplete="current-password" maxlength="128"></label><button>ログイン</button></form><details><summary>管理者用：アカウント発行</summary><form id="setup"><label>発行するユーザー名<input name="username" required maxlength="32" autocomplete="off"></label><label>新しいパスワード（12文字以上）<input name="password" type="password" required minlength="12" maxlength="128" autocomplete="new-password"></label><label>管理用セットアップキー<input name="key" type="password" required autocomplete="off"></label><button>アカウント発行</button></form></details><p id="msg" role="status"></p></main><script>for(const id of ['login','setup']){document.getElementById(id).addEventListener('submit',async e=>{e.preventDefault();const m=document.getElementById('msg'),b=e.target.querySelector('button');b.disabled=true;m.textContent='処理中';try{const r=await fetch('/api/'+id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});const x=await r.json();if(r.ok&&id==='login')location.replace('/');else m.textContent=r.ok?'発行完了。ログインしてください。':x.error||'処理失敗';if(r.ok)e.target.reset();}catch{m.textContent='通信エラー';}finally{b.disabled=false;}});}</script></html>`;
export default {async fetch(req,env){try{
const url=new URL(req.url),p=url.pathname,method=req.method,db=env.DB;
if(!db)return json({error:'DB unavailable'},503);
if(!['GET','HEAD'].includes(method)&&req.headers.get('Origin')!==url.origin)return json({error:'Forbidden'},403);
if(p==='/api/login'||p==='/api/setup'){
if(method!=='POST')return json({error:'Method not allowed'},405);
let x;try{x=await body(req,8192);}catch{return json({error:'入力形式が不正です'},400);}
const u=typeof x?.username==='string'?x.username.trim().toLowerCase():'',pw=x?.password;
if(!/^[a-z0-9_-]{3,32}$/.test(u)||typeof pw!=='string'||pw.length<12||pw.length>128)return json({error:'ユーザー名は半角英数・_-の3〜32文字、パスワードは12〜128文字'},400);
const ip=req.headers.get('CF-Connecting-IP')||'unknown';
if(!await limit(db,await digest(p+':ip:'+ip),12)||!await limit(db,await digest(p+':user:'+u),8))return json({error:'試行回数上限。時間をおいて再試行'},429);
if(p==='/api/setup'){
if(typeof env.SETUP_KEY!=='string'||env.SETUP_KEY.length<32||typeof x.key!=='string'||!equal(await digest(x.key),await digest(env.SETUP_KEY)))return json({error:'発行権限がありません'},403);
const salt=random(),hash=await password(pw,salt);
try{await db.prepare('INSERT INTO users(id,username,password_hash) VALUES(?,?,?)').bind(crypto.randomUUID(),u,salt+':'+hash).run();}catch{return json({error:'発行できません（名前の重複等）'},409);}
return json({ok:true});
}
const row=await db.prepare('SELECT id,password_hash FROM users WHERE username=?').bind(u).first();
const [salt,expected]=(row?.password_hash||('0'.repeat(64)+':'+ '0'.repeat(64))).split(':');
const actual=await password(pw,salt);
if(!row||!equal(actual,expected))return json({error:'ユーザー名またはパスワードが違います'},401);
const t=random(),age=86400*7;
await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await digest(t),row.id,Math.floor(Date.now()/1000)+age).run();
return json({ok:true},200,{'Set-Cookie':cookie(t,age)});
}
const user=await session(req,db);
if(p.startsWith('/api/')){
if(!user)return json({error:'ログインしてください'},401);
if(p==='/api/me'&&method==='GET'){const r=await db.prepare('SELECT username FROM users WHERE id=?').bind(user.id).first();return r?json({id:user.id,username:r.username}):json({error:'ログインしてください'},401);}
if(p==='/api/logout'&&method==='POST'){await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(user.hash).run();return json({ok:true},200,{'Set-Cookie':cookie('',0)});}
if(p==='/api/fixed-save'&&method==='GET'){
 const r=await db.prepare("SELECT revision,payload,schema_version FROM saves WHERE user_id=? AND campaign='jurassic-park' AND slot=2").bind(user.id).first();
 if(r&&r.schema_version!==2)return json({error:'非対応セーブ'},409);
 const payload=r?JSON.parse(r.payload):null;
 if(r&&!validFixedSave(payload))return json({error:'保存データ検証失敗'},409);
 return json({revision:r?.revision||0,payload});
}
if(p==='/api/fixed-save'&&method==='PUT'){
 let x;try{x=await body(req,500000);}catch{return json({error:'保存形式・容量エラー'},400);}
 if(!Number.isSafeInteger(x?.revision)||x.revision<0||x.revision>=Number.MAX_SAFE_INTEGER||!validFixedSave(x.payload))return json({error:'保存データが不正'},400);
 const payload=JSON.stringify(x.payload);
 const r=x.revision===0?await db.prepare("INSERT INTO saves(user_id,campaign,slot,schema_version,revision,payload) VALUES(?,'jurassic-park',2,2,1,?) ON CONFLICT DO NOTHING").bind(user.id,payload).run():await db.prepare("UPDATE saves SET payload=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND campaign='jurassic-park' AND slot=2 AND revision=? AND schema_version=2").bind(payload,user.id,x.revision).run();
 if(r.meta.changes!==1)return json({error:'保存競合。クラウドの状態を確認してください'},409);
 return json({revision:x.revision+1});
}
if(p==='/api/save'&&method==='GET'){const r=await db.prepare("SELECT revision,payload,schema_version FROM saves WHERE user_id=? AND campaign='jurassic-park' AND slot=1").bind(user.id).first();if(r&&r.schema_version!==1)return json({error:'非対応セーブ'},409);return json({revision:r?.revision||0,payload:r?JSON.parse(r.payload):null});}
if(p==='/api/save'&&method==='PUT'){
let x;try{x=await body(req,500000);}catch{return json({error:'保存形式・容量エラー'},400);}
if(!Number.isSafeInteger(x?.revision)||x.revision<0||!validSave(x.payload))return json({error:'保存データが不正'},400);
const payload=JSON.stringify(x.payload);
const r=x.revision===0?await db.prepare("INSERT INTO saves(user_id,campaign,slot,schema_version,revision,payload) VALUES(?,'jurassic-park',1,1,1,?) ON CONFLICT DO NOTHING").bind(user.id,payload).run():await db.prepare("UPDATE saves SET payload=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND campaign='jurassic-park' AND slot=1 AND revision=? AND schema_version=1").bind(payload,user.id,x.revision).run();
if(r.meta.changes!==1)return json({error:'保存競合'},409);return json({revision:x.revision+1});
}return json({error:'Not found'},404);
}
if(p==='/login'&&method==='GET')return new Response(loginPage,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
if(!['GET','HEAD'].includes(method))return json({error:'Method not allowed'},405);
const asset=await env.ASSETS.fetch(req);const h=new Headers(asset.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);return new Response(asset.body,{status:asset.status,headers:h});
}catch(e){return json({error:'サーバー設定または通信エラー'},503);}}};
