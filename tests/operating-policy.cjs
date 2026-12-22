// Run at repository root: node tests/operating-policy.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const h=fs.readFileSync('index.html','utf8');
const p=h.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)[1];
const names=h.match(/const jpSpeciesNames=\{[^\n]+\};/)[0];
const mem=new Map();
const a=new Function('document','localStorage',h.slice(h.indexOf("'use strict';"),h.indexOf("const $=id=>document.getElementById"))+'\n'+names+'\nreturn {sites,initial,advance,opsTogglePark,opsSetParkPolicy,parkOperatingPlan,opsRevenue,loadCampaign,STORAGE_KEY,opsResolveIncident};')({getElementById:()=>({textContent:p})},{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
const s=a.initial(a.sites);
for(const id of ['visitor_center','main_gate','tour_route','fence_blue','fence-both-05','maintenance']){s.sites[id].stage=2;s.sites[id].operational=true;}
s.operations.crew.guide=1;s.operations.crew.ranger=1;s.operations.crew.engineer=1;
s.operations.animals['fence-both-05']={species:'triceratops',count:1,health:100};s.day=20;
let count=0;const ck=(n,v)=>{assert(v,n);count++;console.log('PASS '+n)};
ck('open normally',a.opsTogglePark(s));
s.operations.incidents.push({type:'storm',day:20,resolved:false});
ck('pending holds admission but not closed',a.parkOperatingPlan(s).factor===0&&s.operations.park.open);
const variants={};
for(const mode of ['partial','continue','close']){
 const v=JSON.parse(JSON.stringify(s));ck('choose '+mode,a.opsSetParkPolicy(v,mode));a.advance(v,a.sites);
 variants[mode]={guests:v.operations.park.guests,revenue:v.economy.last.revenue,rating:v.operations.park.rating,open:v.operations.park.open};
 mem.set(a.STORAGE_KEY,JSON.stringify(v));const x=a.loadCampaign();
 ck('restore '+mode,x.operations.park.policy===v.operations.park.policy&&x.operations.park.open===v.operations.park.open);
}
ck('partial lower revenue',variants.partial.revenue>0&&variants.partial.revenue<variants.continue.revenue);
ck('close no revenue',variants.close.revenue===0&&!variants.close.open);
ck('continue rating penalty',variants.continue.rating<variants.partial.rating);
ck('choose continue',a.opsSetParkPolicy(s,'continue'));
s.operations.stock.fuel=0;a.advance(s,a.sites);ck('blackout continue',s.economy.last.revenue>0);
s.sites.main_gate.stage=0;ck('hard condition blocks revenue',a.parkOperatingPlan(s).factor===0);
s.sites.main_gate.stage=2;s.operations.stock.fuel=10;ck('resolve',a.opsResolveIncident(s,'storm'));
a.advance(s,a.sites);ck('normal restored',a.parkOperatingPlan(s).factor===1&&s.operations.park.policy==='pending');
const old=JSON.parse(JSON.stringify(s));delete old.operations.park.policy;mem.set(a.STORAGE_KEY,JSON.stringify(old));
ck('old save default',a.loadCampaign().operations.park.policy==='pending');
s.sites.fence_blue.condition=29;ck('damaged blue fence requires decision',a.parkOperatingPlan(s).risky&&a.parkOperatingPlan(s).factor===0);
s.operations.park.open=false;ck('damaged fence blocks new opening',!a.opsTogglePark(s));
console.log(JSON.stringify(variants));console.log(count+' checks passed');
