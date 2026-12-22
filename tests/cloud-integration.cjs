// Run with Node 22. Uses real SQLite with the D1 prepare/bind interface adapted locally.
const {DatabaseSync}=require('node:sqlite');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('migrations/0001_initial.sql','utf8'));
db.exec(readFileSync('migrations/0002_auth_limits.sql','utf8'));
const DB={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,run:async()=>({meta:{changes:Number(s.run(...args).changes)}})};}};}};
const worker=new Function(readFileSync('src/worker.js','utf8').replace('export default','return'))();
const fixture=JSON.parse(readFileSync('tests/fixed-save-fixture.json','utf8'));
const origin='https://test.invalid',key='test-only-setup-key-01234567890123456789',pw='test-only-password-1234';
const env={DB,SETUP_KEY:key};
let n=0;
const ck=(v,m)=>{assert(v,m);n++;console.log('PASS '+m)};
async function req(path,method='GET',payload,cookie='',from=origin){
 const headers={'Origin':from,'CF-Connecting-IP':'192.0.2.1'};
 if(cookie)headers.Cookie=cookie;
 if(payload!==undefined)headers['Content-Type']='application/json';
 const r=await worker.fetch(new Request(origin+path,{method,headers,body:payload===undefined?undefined:JSON.stringify(payload)}),env);
 return {status:r.status,body:await r.json(),cookie:r.headers.get('Set-Cookie')?.split(';')[0],rawCookie:r.headers.get('Set-Cookie')};
}
(async()=>{
 const route='/api/fixed-save';
 ck((await req(route)).status===401,'anonymous read denied');
 ck((await req(route,'PUT',{revision:0,payload:fixture})).status===401,'anonymous write denied');
 for(const username of ['alpha','bravo'])ck((await req('/api/setup','POST',{username,password:pw,key})).status===200,'create '+username);
 const A=await req('/api/login','POST',{username:'alpha',password:pw}),B=await req('/api/login','POST',{username:'bravo',password:pw});
 ck(A.status===200&&B.status===200&&A.cookie!==B.cookie,'separate authenticated sessions');
 ck(/HttpOnly/.test(A.rawCookie)&&/Secure/.test(A.rawCookie)&&/SameSite=Strict/.test(A.rawCookie),'secure session cookie');
 const a=A.cookie,b=B.cookie;
 ck((await req('/api/login','POST',{username:'alpha',password:'invalid-password-123'})).status===401,'wrong password rejected');
 ck((await req(route,'GET',undefined,a)).body.revision===0,'empty initial slot');
 const user=db.prepare("SELECT id FROM users WHERE username='alpha'").get().id;
 db.prepare("INSERT INTO saves(user_id,campaign,slot,schema_version,revision,payload) VALUES(?,'jurassic-park',1,1,7,?)").run(user,JSON.stringify({legacy:true}));
 const p=structuredClone(fixture);p.day=75;p.money=432100;p.operations.autoSupply.rules.fuel={enabled:true,min:7};
 ck((await req(route,'PUT',{revision:0,payload:p},a)).body.revision===1,'create fixed slot');
 const saved=await req(route,'GET',undefined,a);
 ck(JSON.stringify(saved.body.payload)===JSON.stringify(p),'exact payload round trip');
 ck((await req(route,'GET',undefined,b)).body.payload===null,'other user cannot see save');
 ck((await req(route,'PUT',{revision:1,payload:p},b)).status===409,'other user cannot update existing revision');
 const q=structuredClone(p);q.day=80;
 ck((await req(route,'PUT',{revision:1,payload:q},a)).body.revision===2,'update current revision');
 ck((await req(route,'PUT',{revision:1,payload:p},a)).status===409,'stale revision rejected');
 ck((await req(route,'PUT',{revision:0,payload:p},a)).status===409,'duplicate create rejected');
 ck((await req(route,'GET',undefined,a)).body.payload.day===80,'conflict preserves newer save');
 ck((await req('/api/save','GET',undefined,a)).body.revision===7,'legacy slot unchanged');
 ck((await req(route,'PUT',{revision:2,payload:q},a,'https://other.invalid')).status===403,'cross-origin write denied');
 for(const mutate of [x=>x.day=0,x=>x.operations.crew.ranger=-1,x=>x.operations.autoSupply.foodLots=17,x=>x.operations.park.open='yes',x=>delete x.sites.east_dock,x=>x.operations.animals.foo={species:'bad',count:999,health:-1},x=>x.economy.entries=[null]]){const bad=structuredClone(q);mutate(bad);ck((await req(route,'PUT',{revision:2,payload:bad},a)).status===400,'invalid '+mutate);}
 ck((await req(route,'GET',undefined,a)).body.revision===2,'invalid writes preserve revision');
 ck((await req(route,'PUT',{revision:0,payload:p},b)).body.revision===1,'second user independent slot');
 ck((await req(route,'GET',undefined,a)).body.payload.day===80,'second user write isolated');
 ck((await req('/api/logout','POST',{},a)).status===200,'logout');
 ck((await req(route,'GET',undefined,a)).status===401,'revoked session denied');
 console.log(n+' API/SQLite integration checks passed');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.close());
