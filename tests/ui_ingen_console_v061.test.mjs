import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const html=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const script=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const css=html.match(/<style>([\s\S]*?)<\/style>/)?.[1];
const base=html.slice(html.indexOf('<body>'),html.indexOf('<script id="paddock-v41-data"'));
const paddockJSON=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
const ids=[...base.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
test('InGen command deck uses all reference visual regions and keeps controls',()=>{
 assert.ok(script&&css&&paddockJSON);new Script(script);
 assert.match(html,/class="command-deck"/);
 for(const c of ['command-deck','ingen-wordmark','command-hazard','layer-head','quick-toggles','view-tools','advanced-options','map-hud','map-ruler','detail-masthead','detail-classification'])assert.ok(html.includes(c),'missing '+c);
 for(const id of ['cash','dailyNet','powerInfo','day','progress','next','saveLocal','resetLocal','fit','canvas','detail','visualWidthSlider','paddockZoomSelect','focusPaddock','focusUserEastArea','iconLayoutToggle','exportIconLayout','importIconLayout','iconLayoutFile','facilityPreviewToggle','constructionLandscapeToggle'])assert.ok(ids.includes(id),'missing '+id);
 assert.equal(new Set(ids).size,ids.length,'duplicate static element ID');
 for(const layer of ['roads','tour','fences','gates','markers','connections','roadreview','fencepatch','gateproposal','issues','paddocks'])assert.match(base,new RegExp('data-show="'+layer+'"'));
 for(const category of ['map','ledger','economy','operations','log','research','control','audit','paddockcheck','roadnet'])assert.match(base,new RegExp('data-tab="'+category+'"'));
 assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length,'unbalanced style brackets');
});
test('new UI details do not change money, construction, or local icon positions',()=>{
 const db=new Map(),nodes=new Map();
 const canvas=new Proxy({}, {get(_t,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});return()=>{};},set(){return true;}});
 function node(id){return {id,style:{},dataset:{},value:'',innerHTML:'',clientWidth:1100,clientHeight:760,children:[],
  getContext:()=>canvas,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},
  classList:{add(){},remove(){},toggle(){}},addEventListener(){},setPointerCapture(){},
  getBoundingClientRect(){return{width:1100,height:760,left:0,top:0}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},
   createElement:t=>node(t),createTextNode:s=>({textContent:s}),querySelector:q=>this.getElementById(q.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=paddockJSON;
 class ImageMock{set src(_v){this.onload?.()}}
 const vm=createContext({document,Image:ImageMock,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},
  localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},confirm:()=>true});
 new Script("'use strict';"+script+"\nglobalThis.G={state,sites,select,show,advance,persist,loadCampaign,iconPosition};").runInContext(vm);
 const g=vm.G,initial=JSON.stringify(g.state),iconOriginal=JSON.stringify(g.iconPosition(g.sites.find(s=>s.id==='visitor_center')));
 for(const id of ['fence-both-02','visitor_center','east_dock']){
  g.select(id);
  const card=document.getElementById('detail').innerHTML;
  assert.match(card,/detail-masthead/);
  assert.match(card,/detail-classification/);
  assert.match(card,/detailArtworkCanvas/);
  assert.ok(card.includes(g.sites.find(s=>s.id===id).name));
 }
 assert.equal(JSON.stringify(g.state),initial);
 assert.equal(JSON.stringify(g.iconPosition(g.sites.find(s=>s.id==='visitor_center'))),iconOriginal);
 g.show('operations');assert.ok(document.getElementById('other').children.length>5);
 g.advance(g.state,g.sites);assert.ok(g.persist());
 assert.equal(g.loadCampaign().day,2);
 assert.ok(db.has('ingen.jp.fixed-park.campaign.v044'));
});
