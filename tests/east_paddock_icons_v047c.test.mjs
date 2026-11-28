import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script,createContext } from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const html=read('prototypes/fixed-park.html');
const runtime=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
const trace=JSON.parse(read('data/user_traced_paths_20261126.json'));
const paddocks=JSON.parse(read('data/paddocks_manual_v41_20261127.json'));
test('v047c adds original icon renderer and screenshot-based area preset',()=>{
 assert.ok(runtime&&embedded);new Script(runtime);
 assert.match(html,/v0\.4\.7/);
 assert.match(runtime,/function paintFieldGuideFacilityIcon/);
 assert.match(runtime,/function focusUserArea/);
 assert.match(runtime,/function paintUserSuppliedIcon/);
 assert.match(runtime,/focusUserEastArea/);
 assert.match(runtime,/x0:379,y0:134,x1:891,y1:682/);
 assert.doesNotMatch(runtime,/Math\.random\(/);
 assert.equal(paddocks.areas.length,16);
 assert.ok(paddocks.areas.every(a=>a.confirmed===false));
 assert.equal(trace.segments.length,72);
});
test('preset focus, icon toggles, old sprite fallback, saves remain compatible',()=>{
 let drawOps=0;const nodes=new Map(),store=new Map();
 const ctx=new Proxy({}, {get(_t,key){if(key==='createLinearGradient')return()=>({addColorStop(){}});
  return()=>{drawOps++};},set(){return true;}});
 function node(id){return{id,value:'',textContent:'',clientWidth:1000,clientHeight:820,
   dataset:{},style:{},children:[],getContext:()=>ctx,append(...items){this.children.push(...items)},
   replaceChildren(...items){this.children=items},addEventListener(){},
   getBoundingClientRect(){return {width:1000,height:820,left:0,top:0}},
   classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},
  createElement:k=>node(k),querySelector:q=>this.getElementById(q.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 const ctxVM=createContext({document,window:{devicePixelRatio:1},
  ResizeObserver:class{observe(){}},confirm:()=>true,
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
 new Script("'use strict';"+runtime+"\nglobalThis.JP_TEST={state,sites,start,advance,persist,loadCampaign,paintFieldGuideFacilityIcon,findRoadRoute,getView:()=>({zoom,panX,panY})};").runInContext(ctxVM);
 const app=ctxVM.JP_TEST,initial=JSON.stringify(app.state);
 const v0=app.getView();assert.equal(v0.zoom,1);
 document.getElementById('focusUserEastArea').onclick();
 assert.ok(app.getView().zoom>1);
 const iconToggle=document.getElementById('iconLayoutToggle');
 assert.equal(typeof iconToggle.onchange,'function');
 iconToggle.onchange({target:{checked:false}});
 iconToggle.onchange({target:{checked:true}});
 document.getElementById('facilityPreviewToggle').onchange({target:{checked:true}});
 assert.equal(JSON.stringify(app.state),initial);
 const fixed=app.sites.filter(s=>['物流','研究','電力','観光','交通','整備'].includes(s.kind));
 assert.equal(fixed.length,14);
 for(const site of fixed){
  app.paintFieldGuideFacilityIcon(ctx,site,{stage:0,job:null},false,false);
  app.paintFieldGuideFacilityIcon(ctx,site,{stage:2,job:null},false,false);
 }
 assert.ok(drawOps>100);
 document.getElementById('fit').onclick();assert.equal(app.getView().zoom,1);
 const dock=app.sites.find(s=>s.id==='east_dock');assert.ok(app.start(app.state,dock));
 app.advance(app.state,app.sites);app.advance(app.state,app.sites);
 app.persist();assert.equal(app.loadCampaign().sites.east_dock.stage,1);
 assert.equal(app.findRoadRoute('tr-0065','tr-0068','tour'),null);
 assert.ok(store.has('ingen.jp.fixed-park.campaign.v044'));
});
