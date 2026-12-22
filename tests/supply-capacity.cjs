// node tests/supply-capacity.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const h=fs.readFileSync('index.html','utf8');
const p=h.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)[1],names=h.match(/const jpSpeciesNames=\{[^\n]+\};/)[0],mem=new Map();
const a=new Function('document','localStorage',h.slice(h.indexOf("'use strict';"),h.indexOf("const $=id=>document.getElementById"))+'\n'+names+'\nreturn {sites,paddocks,initial,advance,runAutoSupply,loadCampaign,STORAGE_KEY};')({getElementById:()=>({textContent:p})},{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
let checks=0;const ck=(v,m)=>{assert(v,m);checks++};
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const restore=s=>{mem.set(a.STORAGE_KEY,JSON.stringify(s));return a.loadCampaign()};
function setup(heads){const s=a.initial(a.sites);s.money=10000000;s.day=70;s.sites.east_dock.stage=2;s.operations.crew.ranger=1;s.operations.autoSupply.rules.food={enabled:true,min:heads*3};s.operations.autoSupply.foodLots=Math.ceil(heads*2/25);s.operations.stock.food=heads*4;let left=heads;for(const x of a.paddocks.filter(x=>x.species?.length)){if(!left)break;const count=Math.min(12,left);s.operations.animals[x.id]={species:x.species[0],count,health:100};left-=count;}return s;}
for(const heads of [4,12,24,48,96,156]){let s=setup(heads),orders=0,minStock=Infinity;for(let i=0;i<90;i++){a.advance(s,a.sites);orders+=s.log.filter(x=>x.startsWith('DAY '+s.day+' 自動発注：')).length;minStock=Math.min(minStock,s.operations.stock.food);ck(Object.values(s.operations.animals).reduce((n,x)=>n+x.count,0)===heads,'population');ck(Object.values(s.operations.animals).every(x=>x.health===100),'health');if(i===44){let x=restore(s);ck(JSON.stringify(canonical(x.operations))===JSON.stringify(canonical(s.operations))&&x.money===s.money,'restore');s=x;}}console.log(JSON.stringify({heads,lots:s.operations.autoSupply.foodLots,remaining:Object.values(s.operations.animals).reduce((n,x)=>n+x.count,0),orders,minStock,cash:s.money,health:100}));}
const z=setup(48);z.operations.stock.food=0;z.money=14800;ck(a.runAutoSupply(z).length===2&&z.money===10000,'reserve caps batch');ck(a.runAutoSupply(z).length===0,'no duplicate batch');
console.log(checks+' checks passed');
