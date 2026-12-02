// node tests/long-run.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const h=fs.readFileSync('index.html','utf8');
const p=h.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)[1],names=h.match(/const jpSpeciesNames=\{[^\n]+\};/)[0],mem=new Map();
const a=new Function('document','localStorage',h.slice(h.indexOf("'use strict';"),h.indexOf("const $=id=>document.getElementById"))+'\n'+names+'\nreturn {sites,initial,start,advance,opsHire,opsResearch,opsIntroduce,opsTogglePark,loadCampaign,STORAGE_KEY,OPS_TECH,opsResolveIncident,opsRepair};')({getElementById:()=>({textContent:p})},{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
const s=a.initial(a.sites);let checks=0,events=[],samples=[],orders=0;
const ck=(v,m)=>{assert(v,m);checks++};
for(const rule of Object.values(s.operations.autoSupply.rules))rule.enabled=true;
function tick(){
 a.advance(s,a.sites);orders+=s.log.filter(x=>x.startsWith('DAY '+s.day+' 自動発注：')).length;
 for(const i of s.operations.incidents.filter(x=>!x.resolved)){
  ck(s.economy.last.revenue===0,'incident day revenue');ck(a.opsResolveIncident(s,i.type),'resolve '+i.type);events.push({day:s.day,type:i.type});
 }
 if(s.sites.visitor_center.condition<80&&s.sites.maintenance.operational&&s.operations.stock.parts>0)ck(a.opsRepair(s,'visitor_center'),'repair');
 ck(Object.values(s.operations.stock).every(x=>x>=0),'nonnegative stock');
 if([30,53,60,61,100,180,365].includes(s.day))samples.push({day:s.day,money:s.money,net:s.economy.last.net,revenue:s.economy.last.revenue,food:s.operations.stock.food,fuel:s.operations.stock.fuel,health:Object.values(s.operations.animals)[0]?.health});
}
function build(id){const t=a.sites.find(x=>x.id===id);let n=0;while(s.operations.stock.materials<(t.kind==='フェンス'?3:2)&&n++<30)tick();ck(a.start(s,t),'build '+id);for(let j=0;j<4;j++)tick();ck(s.sites[id].stage===2,'complete '+id)}
function research(id){let n=0;while(s.operations.research.points<a.OPS_TECH[id].points&&n++<100)tick();ck(a.opsResearch(s,id),'research '+id)}
for(const id of ['east_dock','road_south','road_central','visitor_center'])build(id);
s.sites.visitor_center.operational=true;
for(const role of ['scientist','ranger','engineer','guide'])ck(a.opsHire(s,role),'hire');
research('containment');build('fence_blue');build('fence-both-05');research('species:triceratops');ck(a.opsIntroduce(s,'fence-both-05','triceratops'),'intro');
research('facility:maintenance');build('maintenance');s.sites.maintenance.operational=true;research('facility:main_gate');build('main_gate');research('facility:tour_route');build('tour_route');
ck(a.opsTogglePark(s),'open');events.push({open:s.day});
while(s.day<365){tick();if([100,365].includes(s.day)){mem.set(a.STORAGE_KEY,JSON.stringify(s));const x=a.loadCampaign();ck(JSON.stringify(x.operations)===JSON.stringify(s.operations)&&x.money===s.money,'restore '+s.day);Object.assign(s,x)}}
ck(s.money>750000,'profitable');ck(s.operations.animals['fence-both-05']?.health===100,'healthy dinosaur');ck(orders>0,'automatic orders used');ck(events.filter(x=>x.type).length===2,'both events resolved');ck(s.operations.finance.status==='idle','no emergency financing needed');
console.log(JSON.stringify({checks,orders,events,samples,final:s.money,health:s.operations.animals['fence-both-05']?.health}));
