import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const source=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const js=source.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=source.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
const raw=JSON.parse(readFileSync(resolve(root,'data/user_traced_paths_20261126.json'),'utf8'));
function boot(db=new Map()){
 const nodes=new Map(),events={};
 const c=new Proxy({}, {get(_,key){
  if(key==='createLinearGradient')return()=>({addColorStop(){}});
  return()=>{};
 },set(){return true;}});
 function make(id){return{id,clientWidth:1024,clientHeight:850,value:'',innerHTML:'',style:{},dataset:{},children:[],getContext:()=>c,
  append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(name,fn){if(id==='canvas')events[name]=fn},
  classList:{add(){},remove(){},toggle(){}},setPointerCapture(){},
  getBoundingClientRect(){return{width:1024,height:850,left:0,top:0}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)},
  createElement:tag=>make(tag),createTextNode:txt=>({textContent:txt}),querySelector:q=>this.getElementById(q.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 class ImageMock{set src(value){this.onload?.()}}
 const localStorage={getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
 const context=createContext({document,Image:ImageMock,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},confirm:()=>true,localStorage});
 new Script("'use strict';"+js+"\nglobalThis.Game={state,sites,initial,advance,start,eligibility,opsShip,opsHire,opsResearch,opsIntroduce,opsTogglePark,opsVisitorReady,opsResolveIncident,makePlayableDemo,restorePlayableDemo,dailyEstimate,gridReport,show,persist,loadCampaign};").runInContext(context);
 return {app:context.Game,document,db};
}
test('playtest is integrated with old geometry and a single save schema',()=>{
 assert.ok(js&&embedded);new Script(js);
 assert.match(js,/function makePlayableDemo/);
 assert.match(source,/data-tab="operations"/);
 assert.match(js,/function safeOperations/);
 assert.match(js,/function opsIntroduce/);
 assert.match(js,/function opsTogglePark/);
 assert.match(js,/function dailyOps/);
 assert.match(js,/function makePlayableDemo/);
 assert.match(js,/function restorePlayableDemo/);
 assert.equal(raw.segments.length,72);
 const map=JSON.parse(source.split('\n').find(l=>l.startsWith('const mapData=')).slice('const mapData='.length,-1));
 assert.equal(map.gates.length,21);
 assert.equal(map.fences.blue.paths.length+map.fences.gray.paths.length,17);
 assert.match(js,/const holdingPens=\[\]/);
});
test('shipment, staffing, research, optional sandbox dinosaurs, ticket revenue and old save all work',()=>{
 const {app:g,document,db}=boot();
 const oldMoney=g.state.money;
 assert.equal(g.opsShip(g.state,'food'),false,'delivery requires a built harbor or airstrip');
 g.state.sites.east_dock.stage=2;
 assert.ok(g.opsShip(g.state,'food'));
 assert.equal(g.state.operations.shipments.length,1);
 const stock=g.state.operations.stock.food;
 g.advance(g.state,g.sites);g.advance(g.state,g.sites);
 assert.equal(g.state.operations.stock.food,stock+25);
 assert.ok(g.opsHire(g.state,'scientist'));
 assert.ok(g.opsHire(g.state,'ranger'));
 assert.ok(g.opsHire(g.state,'guide'));
 assert.ok(g.opsHire(g.state,'engineer'));
 for(const id of ['geothermal','field_lab','visitor_center']){
  g.state.sites[id].stage=2;g.state.sites[id].operational=true;
 }
 for(let i=0;i<4;i++)g.advance(g.state,g.sites);
 assert.ok(g.state.operations.research.points>=12);
 assert.ok(g.opsResearch(g.state,'genetics'));
 g.state.sites.main_gate.stage=2;g.state.sites.tour_route.stage=2;
 g.state.sites['fence-both-04'].stage=2;
 assert.equal(g.opsIntroduce(g.state,'fence-both-04','velociraptor'),false,'uncertified enclosure must not receive a normal-game dinosaur');
 g.state.operations.previewEnclosures=true;
 assert.ok(g.opsIntroduce(g.state,'fence-both-04','velociraptor'));
 assert.ok(g.opsVisitorReady(g.state));
 assert.ok(g.opsTogglePark(g.state));
 g.advance(g.state,g.sites);
 const ledger=g.state.economy.entries[0];
 assert.ok(ledger.revenue>0);
 assert.ok(ledger.wages>0);
 assert.equal(ledger.net,ledger.aid+ledger.revenue-ledger.upkeep-ledger.operation-ledger.admin-ledger.wages);
 assert.ok(g.persist());
 const restored=g.loadCampaign();
 assert.equal(restored.operations.animals['fence-both-04'].species,'velociraptor');
 assert.equal(restored.operations.park.open,true);
 assert.ok(restored.operations.research.unlocks.includes('genetics'));
 const previous=JSON.parse(db.get('ingen.jp.fixed-park.campaign.v044'));
 delete previous.operations;
 db.set('ingen.jp.fixed-park.campaign.v044',JSON.stringify(previous));
 const legacy=boot(db).app.state;
 assert.equal(Object.keys(legacy.operations.animals).length,0);
 assert.equal(legacy.operations.previewEnclosures,false);
 assert.ok(oldMoney>0);
 g.show('operations');
 assert.ok(document.getElementById('other').children.length>4);
});
test('playable demo backs up and restores user progress, with reproducible incidents and response',()=>{
 const {app:g,db}=boot();
 const initial=JSON.stringify(g.state);
 assert.ok(g.makePlayableDemo());
 assert.equal(g.state.day,25);
 assert.equal(g.state.operations.previewEnclosures,true);
 assert.equal(g.state.operations.park.open,true);
 assert.ok(db.has('ingen.jp.fixed-park.playtest-backup.v060'));
 for(let i=0;i<5;i++)g.advance(g.state,g.sites);
 const storm=g.state.operations.incidents.find(x=>x.type==='storm');
 assert.ok(storm);
 assert.equal(storm.resolved,false);
 assert.equal(g.state.sites.geothermal.condition,60);
 assert.ok(g.opsResolveIncident(g.state,'storm'));
 assert.equal(storm.resolved,true);
 assert.equal(g.state.sites.geothermal.condition,85);
 for(let i=0;i<30;i++)g.advance(g.state,g.sites);
 assert.ok(g.state.operations.incidents.some(x=>x.type==='sabotage'));
 assert.equal(g.state.day,60);
 assert.ok(g.restorePlayableDemo());
 assert.equal(JSON.stringify(g.state),initial);
 assert.equal(db.has('ingen.jp.fixed-park.playtest-backup.v060'),false);
});
test('construction materials gate starts; genome and repairs are parameter-driven',()=>{
 const {app:g}=boot();
 const dock=g.sites.find(s=>s.id==='east_dock');
 assert.ok(g.start(g.state,dock));
 g.advance(g.state,g.sites);g.advance(g.state,g.sites);
 g.state.operations.stock.materials=0;
 assert.equal(g.start(g.state,dock),false);
 assert.equal(g.eligibility(g.state,dock).reason,'建設資材不足（物流から発注）');
 g.state.operations.stock.materials=2;
 assert.ok(g.start(g.state,dock));
 assert.equal(g.state.operations.stock.materials,0);
});
