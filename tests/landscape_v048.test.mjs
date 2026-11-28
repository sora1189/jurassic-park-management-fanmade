import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const html=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const script=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
const review=JSON.parse(readFileSync(resolve(root,'data/map_review_v044a.json'),'utf8'));
function boot(store=new Map()){
 const els=new Map(),ops={fills:0,clips:0,draws:0};
 const ctx=new Proxy({},{
  get(_,key){if(key==='createLinearGradient')return()=>({addColorStop(){}});
   if(key==='fillRect')return()=>{ops.fills++};
   if(key==='drawImage')return()=>{ops.draws++};
   if(key==='clip')return()=>{ops.clips++};
   return()=>{};},set(){return true;}
 });
 function node(id){return{id,style:{},dataset:{},value:'',innerHTML:'',children:[],
  clientWidth:1000,clientHeight:820,getContext:()=>ctx,
  append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(){},setPointerCapture(){},
  getBoundingClientRect(){return{width:1000,height:820,left:0,top:0}},
  classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!els.has(id))els.set(id,node(id));return els.get(id)},
  createElement:t=>node(t),querySelector:q=>this.getElementById(q.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 class ImageMock{set src(value){this.onload?.()}}
 const sandbox=createContext({document,Image:ImageMock,window:{devicePixelRatio:1},
  ResizeObserver:class{observe(){}},confirm:()=>true,
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
 new Script("'use strict';"+script+"\nglobalThis.T={state,sites,start,advance,persist,loadCampaign,drawConstructionLandscape,facilityLandscapePhase,iconPosition,landscapeFacilities};").runInContext(sandbox);
 return {app:sandbox.T,document,ops,store};
}
test('v0.4.8 adds construction changes only as a terrain layer',()=>{
 assert.ok(script&&embedded);new Script(script);
 assert.match(script,/function drawConstructionLandscape/);
 assert.match(script,/function drawConstructionLandscape/);
 assert.match(script,/function facilityLandscapePhase/);
 assert.match(script,/drawConstructionLandscape\(\);drawPaddockShapes\(false\)/);
 assert.match(script,/landscapeFacilities=new Set/);
 assert.match(html,/id="constructionLandscapeToggle"/);
 assert.doesNotMatch(script,/Math\.random\(/);
 assert.equal(review.originalFences.length,17);
 assert.equal(review.roads.length,34);
 assert.equal(review.existingGates.length,21);
});
test('clearing, leveling, work and finished phases follow construction while map geometry and save remain intact',()=>{
 const {app,document,ops,store}=boot();
 assert.equal(app.landscapeFacilities.size,14);
 const site=app.sites.find(s=>s.id==='east_dock'),p=app.state.sites.east_dock;
 const originalX=site.x,originalY=site.y,iconPos=JSON.stringify(app.iconPosition(site));
 const phases=[];
 const inspect=()=>{
  const fill0=ops.fills,clip0=ops.clips;
  app.drawConstructionLandscape();
  phases.push({phase:app.facilityLandscapePhase(p),paint:ops.fills-fill0,clip:ops.clips-clip0});
 };
 inspect();assert.ok(app.start(app.state,site));inspect();
 app.advance(app.state,app.sites);inspect();
 app.advance(app.state,app.sites);inspect();
 assert.ok(app.start(app.state,site));inspect();
 for(let i=0;i<4;i++)app.advance(app.state,app.sites);
 inspect();
 assert.deepEqual(phases.map(x=>x.phase),['untouched','clearing','clearing','prepared','construction','finished']);
 assert.equal(phases[0].paint,0);
 assert.ok(phases.slice(1).every(x=>x.paint>0&&x.clip===1));
 assert.equal(site.x,originalX);assert.equal(site.y,originalY);
 assert.equal(JSON.stringify(app.iconPosition(site)),iconPos);
 const before=JSON.stringify(app.state);
 document.getElementById('constructionLandscapeToggle').onchange({target:{checked:false}});
 const f0=ops.fills;app.drawConstructionLandscape();assert.equal(ops.fills,f0);
 document.getElementById('constructionLandscapeToggle').onchange({target:{checked:true}});
 assert.equal(JSON.stringify(app.state),before,'visual toggle is not persisted to campaign');
 assert.ok(app.persist());assert.equal(app.loadCampaign().sites.east_dock.stage,2);
 assert.ok(store.has('ingen.jp.fixed-park.campaign.v044'));
 assert.equal(store.has('ingen.jp.fixed-park.icon-placement.v047f'),false,'rendering never edits manual icon positions');
});
