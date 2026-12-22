const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
const panel=html.slice(html.indexOf('function cloudPanel(p){'),html.indexOf('function uiScreen(host,page){'));
async function check(account){
 const actions={},links=[],blobs=[],revoked=[];
 const state={day:17,money:1234,operations:{park:{open:false}}};
 const document={body:{append(a){links.push(a)}},createElement(){return {click(){this.clicked=true},remove(){this.removed=true}}}};
 const URL={createObjectURL(b){blobs.push(b);return 'blob:test'},revokeObjectURL(u){revoked.push(u)}};
 const uiE=()=>({setAttribute(){}}),uiRow=()=>{},uiNote=()=>{};
 const uiAction=(p,name,fn)=>{actions[name]=fn};
 const p={append(){}};
 const run=new Function('cloudAccount','cloudRevision','cloudBusy','state','document','URL','uiE','uiRow','uiNote','uiAction','setTimeout',panel+';return cloudPanel');
 run(account,null,false,state,document,URL,uiE,uiRow,uiNote,uiAction,fn=>fn())(p);
 assert.equal(typeof actions['セーブファイルを書き出す'],'function');
 actions['セーブファイルを書き出す']();
 assert.deepEqual(JSON.parse(await blobs[0].text()),state);
 assert.equal(links[0].download,'JP-save-day-17.json');
 assert.equal(links[0].clicked,true);
 assert.deepEqual(revoked,['blob:test']);
}
Promise.all([check(null),check({id:'test',username:'test'})]).then(()=>console.log('Guest and signed-in export checks passed')).catch(e=>{console.error(e);process.exitCode=1});
