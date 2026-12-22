// Run from repository root: node tests/daily-power.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const h=fs.readFileSync('index.html','utf8');
const p=h.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)[1];
const names=h.match(/const jpSpeciesNames=\{[^\n]+\};/)[0];
const mem=new Map();
const a=new Function('document','localStorage',h.slice(h.indexOf("'use strict';"),h.indexOf("const $=id=>document.getElementById"))+'\n'+names+'\nreturn {sites,initial,advance,opsTogglePark,opsSetParkPolicy,parkOperatingPlan,gridReport,opsShip,loadCampaign,STORAGE_KEY};')({getElementById:()=>({textContent:p})},{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
let count=0;const ck=(n,v)=>{assert(v,n);count++;console.log('PASS '+n)};
function setup(fuel=1){
 const s=a.initial(a.sites);
 for(const id of ['east_dock','visitor_center','main_gate','tour_route','fence_blue','fence-both-05']){s.sites[id].stage=2;s.sites[id].operational=true;}
 s.operations.crew.guide=1;s.operations.crew.ranger=1;s.operations.crew.scientist=1;
 s.operations.animals['fence-both-05']={species:'triceratops',count:1,health:100};s.day=20;
 s.operations.stock.fuel=Math.max(1,fuel);assert(a.opsTogglePark(s));s.operations.stock.fuel=fuel;return s;
}
const s=setup();const points=s.operations.research.points,money=s.money;
a.advance(s,a.sites);
ck('last fuel runs research',s.operations.research.points===points+2);
ck('last fuel runs tourism',s.economy.last.revenue>0&&s.operations.park.guests>0);
ck('last fuel charges powered facilities',s.economy.last.operation===515);
ck('ledger matches balance',s.money===money+s.economy.last.net);
ck('fuel consumed exactly once',s.operations.stock.fuel===0);
ck('next day blackout shown',!a.gridReport(s).powered.includes('visitor_center')&&a.parkOperatingPlan(s).factor===0);
ck('not forced closed',s.operations.park.open);
mem.set(a.STORAGE_KEY,JSON.stringify(s));const restored=a.loadCampaign();
ck('restore depleted fuel and completed revenue',restored.operations.stock.fuel===0&&restored.economy.last.revenue===s.economy.last.revenue);
a.advance(restored,a.sites);
ck('zero fuel stops research',restored.operations.research.points===points+2);
ck('zero fuel stops operating charges',restored.economy.last.operation===0);
ck('pending stops admissions',restored.economy.last.revenue===0);
ck('continue selected in blackout',a.opsSetParkPolicy(restored,'continue'));a.advance(restored,a.sites);
ck('continuation earns revenue but not research',restored.economy.last.revenue>0&&restored.operations.research.points===points+2);
ck('fuel order accepted',a.opsShip(restored,'fuel'));a.advance(restored,a.sites);a.advance(restored,a.sites);
ck('delivery available on arrival day',restored.operations.stock.fuel===19&&restored.operations.research.points===points+4);
ck('normal operation restored',!a.parkOperatingPlan(restored).risky&&restored.operations.park.policy==='pending');
const g=setup();g.sites.geothermal.stage=2;g.sites.geothermal.operational=true;a.advance(g,a.sites);
ck('geothermal survives local depletion',g.operations.stock.fuel===0&&a.gridReport(g).powered.includes('visitor_center'));
a.advance(g,a.sites);ck('geothermal supports next day',g.economy.last.revenue>0&&g.operations.research.points===28);
const e=setup(5);e.day=29;e.sites.visitor_center.condition=50;a.advance(e,a.sites);
ck('storm damage precedes grid and research',e.sites.visitor_center.condition===10&&e.operations.research.points===24);
ck('storm no fuel wasted while disabled',e.operations.stock.fuel===5);
ck('storm no powered operation or admission',e.economy.last.operation===0&&e.economy.last.revenue===0);
const d=setup(0);d.operations.shipments.push({item:'fuel',arrival:21,count:20});a.advance(d,a.sites);
ck('same day shipment enables all services',d.operations.stock.fuel===19&&d.economy.last.revenue>0&&d.economy.last.operation===515);
console.log(count+' checks passed');
