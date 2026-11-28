import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const html=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const js=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
function boot(db=new Map()){
 const nodes=new Map(),ctx=new Proxy({},{
 get(_t,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});
 return()=>{};},set(){return true;}
 });
 function element(id){return{id,value:'',innerHTML:'',dataset:{},style:{},clientWidth:1000,clientHeight:800,children:[],
  getContext(){return ctx},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(){},setPointerCapture(){},
  getBoundingClientRect(){return{width:1000,height:800,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},
  createElement:tag=>element(tag),querySelector:q=>this.getElementById(q.replace(/^#/,'')),querySelectorAll(){return []}};
 doc.getElementById('paddock-v41-data').textContent=embedded;
 class ImageMock{set src(v){this.onload?.()}}
 const vm=createContext({document:doc,Image:ImageMock,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},confirm:()=>true,
   localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)}});
 new Script("'use strict';"+js+"\nglobalThis.G={state,sites,initial,loadCampaign,advance,gridReport,sitePowerStatus,dailyEstimate,show,persist,iconPosition};").runInContext(vm);
 return{game:vm.G,doc,db};
}
test('v0.5a economics panel and grid controls compile without modifying map data',()=>{
 assert.ok(js&&embedded);new Script(js);
 assert.match(js,/function gridReport/);
 assert.match(html,/data-tab="economy"/);
 assert.match(js,/function gridReport/);
 assert.match(js,/function settleDay/);
 assert.match(js,/renderPowerPanel/);
 assert.match(js,/renderFinancePanel/);
 assert.match(js,/ICON_LAYOUT_KEY='ingen\.jp\.fixed-park\.icon-placement\.v047f'/);
 const map=JSON.parse(html.split('\n').find(x=>x.startsWith('const mapData=')).slice('const mapData='.length,-1));
 assert.equal(map.gates.length,21);assert.equal(map.fences.blue.paths.length+map.fences.gray.paths.length,17);
});
test('day accounting is deterministic, persistent, and migrates old v044 saves',()=>{
 const {game:g,db}=boot();
 assert.equal(g.state.day,1);assert.equal(g.state.money,750000);
 assert.equal(g.gridReport(g.state).supply,0);
 assert.equal(g.dailyEstimate(g.state).net,1100);
 const dock=g.sites.find(s=>s.id==='east_dock');const oldPos=JSON.stringify(g.iconPosition(dock));
 g.advance(g.state,g.sites);
 assert.equal(g.state.day,2);assert.equal(g.state.money,751100);
 assert.equal(g.state.economy.entries.length,1);
 assert.equal(g.state.economy.entries[0].net,1100);
 assert.equal(JSON.stringify(g.iconPosition(dock)),oldPos);
 assert.ok(g.persist());
 const load=g.loadCampaign();
 assert.equal(load.economy.entries[0].day,2);assert.equal(load.money,751100);
 const legacy=JSON.parse(db.get('ingen.jp.fixed-park.campaign.v044'));
 delete legacy.economy;
 db.set('ingen.jp.fixed-park.campaign.v044',JSON.stringify(legacy));
 const migrated=boot(db).game;
 assert.equal(migrated.state.day,2);
 assert.deepEqual(Array.from(migrated.state.economy.entries),[]);
 const future=g.initial(g.sites);future.day=60;g.advance(future,g.sites);
 assert.equal(future.day,61);assert.equal(future.economy.entries[0].aid,0);
 assert.equal(future.money,749100);
});
test('operator request and plant capacity decide power, without implying safe gates',()=>{
 const {game:g,doc}=boot();
 const p=g.state.sites;const center=g.sites.find(s=>s.id==='visitor_center');
 p.visitor_center.stage=2;p.visitor_center.operational=true;
 assert.equal(g.gridReport(g.state).supply,0);
 assert.equal(g.sitePowerStatus(g.state,center),'電力不足で運転待機');
 p.geothermal.stage=2;p.geothermal.operational=true;
 let report=g.gridReport(g.state);
 assert.equal(report.supply,2400);assert.equal(report.used,440);
 assert.deepEqual(Array.from(report.powered),['geothermal','visitor_center']);
 assert.equal(g.sitePowerStatus(g.state,center),'容量上は給電可能（試験）');
 p.geothermal.condition=30;report=g.gridReport(g.state);
 assert.equal(report.supply,720);
 for(const id of Object.keys(p)){if(id in {airstrip:1,field_lab:1,pteratops_lodge:1,bone_shaker:1,maintenance:1,marine:1,safari_lodge:1,river_cruise:1,east_dock:1}){p[id].stage=2;p[id].operational=true;}}
 report=g.gridReport(g.state);
 assert.ok(report.waiting.length>0);assert.ok(report.used<=report.supply);
 const money=g.state.money,snapshot=JSON.stringify(g.state);
 g.show('economy');assert.ok(doc.getElementById('other').children.length>=4);
 g.show('control');assert.ok(doc.getElementById('other').children.length>=12);
 assert.equal(g.state.money,money);
 assert.equal(JSON.stringify(g.state),snapshot);
});
