// Execute actual UI handlers with a minimal DOM and storage double.
const fs=require('node:fs'),assert=require('node:assert/strict');
const h=fs.readFileSync('index.html','utf8');
const p=h.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)[1],names=h.match(/const jpSpeciesNames=\{[^\n]+\};/)[0],mem=new Map();
class E{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.value='';this.textContent='';this.classList={toggle(){}};}
 append(...xs){this.children.push(...xs)} setAttribute(k,v){this.attrs[k]=v} getAttribute(k){return this.attrs[k]}
 get lastElementChild(){return this.children.at(-1)} querySelector(tag){return this.children.find(x=>x.tag===tag)}
 checkValidity(){const n=Number(this.value);return Number.isInteger(n)&&n>=Number(this.min)&&n<=Number(this.max)}
}
const doc={getElementById:()=>({textContent:p}),createElement:t=>new E(t),createTextNode:t=>t};
const store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
const ui=h.slice(h.indexOf('function uiE('),h.indexOf('function uiSnapshot(){'));
const a=new Function('document','localStorage',h.slice(h.indexOf("'use strict';"),h.indexOf("const $=id=>document.getElementById"))+'\n'+names+'\n'+ui+'\nlet state=initial(sites);function persist(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}function render(){};function alert(){};return {state,renderAutoSupply,loadCampaign,runAutoSupply};')(doc,store);
let n=0;const ck=(v,m)=>{assert(v,m);n++};
function all(e){return [e,...e.children.filter(x=>x instanceof E).flatMap(all)]}
const root=new E('div');a.renderAutoSupply(root,a.state);
const find=label=>all(root).find(e=>e.attrs['aria-label']===label);
find('発電燃料 自動発注').onclick();ck(a.loadCampaign().operations.autoSupply.rules.fuel.enabled,'toggle saved immediately');
const f=find('発電燃料 発注基準');f.value='30';f.oninput();ck(a.loadCampaign().operations.autoSupply.rules.fuel.min===30,'threshold saved immediately');
const l=find('飼料の一回の最大発注便数');l.value='4';l.oninput();ck(a.loadCampaign().operations.autoSupply.foodLots===4,'lots saved immediately');
const v=find('最低留保資金');v.value='25000';v.oninput();ck(a.loadCampaign().operations.autoSupply.reserve===25000,'reserve saved immediately');
v.value='';v.oninput();ck(a.loadCampaign().operations.autoSupply.reserve===25000,'invalid draft does not replace saved setting');v.onblur();ck(v.value==='25000','invalid draft restored on blur');
const restored=a.loadCampaign(),root2=new E('div');a.renderAutoSupply(root2,restored);ck(all(root2).find(e=>e.attrs['aria-label']==='発電燃料 自動発注').getAttribute('aria-pressed')==='true','restored UI toggle');ck(all(root2).find(e=>e.attrs['aria-label']==='発電燃料 発注基準').value==='30','restored UI threshold');
a.state.sites.east_dock.stage=2;ck(a.runAutoSupply(a.state).includes('fuel'),'saved setting enables actual ordering');console.log(n+' UI persistence checks passed');
