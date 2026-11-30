import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const html=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const script=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const paddockJSON=html.match(/<script id="paddock-v41-data"[^>]*>([\s\S]*?)<\/script>/)?.[1];
const markup=html.slice(html.indexOf('<body>'),html.indexOf('<script id="paddock-v41-data"'));
function createApp(store=new Map()){
 const nodes=new Map(),events=new Map();
 const context=new Proxy({}, {get(_,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});return()=>{};},set(){return true;}});
 function node(id){
  return{id,style:{},dataset:{},value:'',innerHTML:'',textContent:'',hidden:false,
    clientWidth:690,clientHeight:730,checked:true,children:[],
    getContext(){return context;},append(...children){this.children.push(...children);},
    replaceChildren(...children){this.children=children;},
    addEventListener(type,cb){events.set(id+':'+type,cb);},setPointerCapture(){},
    setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},
    cloneNode(){return node(id);},classList:{add(){},remove(){},toggle(){}},
    getBoundingClientRect(){return {width:690,height:730,left:0,top:0};}};
 }
 const tabs=[...markup.matchAll(/data-tab="([^"]+)"/g)].map(x=>{const el=node('tab');el.dataset.tab=x[1];return el;});
 const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id);},
  createElement:tag=>node(tag),createTextNode:value=>({textContent:value}),
  querySelector:selector=>this.getElementById(selector.replace(/^#/,'')),
  querySelectorAll:selector=>selector==='[data-tab]'?tabs:[]};
 doc.getElementById('paddock-v41-data').textContent=paddockJSON;
 class ImageMock{set src(_value){this.onload?.();}}
 const vm=createContext({document:doc,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},Image:ImageMock,
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,val)=>store.set(key,val)},confirm:()=>true});
 new Script("'use strict';"+script+"\nglobalThis.Game={state,sites,show,render,start,advance,persist,loadCampaign,iconSiteVisible,iconHitTest,iconPosition,visibleLayers};").runInContext(vm);
 return{app:vm.Game,doc,store,events};
}
test('uncompleted fixed building icons do not render or accept clicks but paddock and route markers remain',()=>{
 assert.ok(script&&paddockJSON);new Script(script);
 const{app:g}=createApp();
 const dock=g.sites.find(x=>x.id==='east_dock');
 const paddock=g.sites.find(x=>x.kind==='飼育区画');
 const route=g.sites.find(x=>x.id==='road_central');
 g.visibleLayers.markers=true;
 const icon=g.iconPosition(dock);
 assert.equal(g.state.sites[dock.id].stage,0);
 assert.equal(g.iconSiteVisible(dock),false);
 assert.notEqual(g.iconHitTest(icon.x,icon.y)?.id,dock.id);
 assert.equal(g.iconSiteVisible(paddock),true,'dinosaur preview markers are unaffected');
 assert.equal(g.iconSiteVisible(route),true,'road and fence markers remain independent');
 assert.ok(g.start(g.state,dock));
 g.advance(g.state,g.sites);g.advance(g.state,g.sites);
 assert.equal(g.state.sites[dock.id].stage,1);
 assert.equal(g.iconSiteVisible(dock),false);
 assert.ok(g.start(g.state,dock));
 for(let i=0;i<4;i++)g.advance(g.state,g.sites);
 assert.equal(g.state.sites[dock.id].stage,2);
 assert.equal(g.iconSiteVisible(dock),true);
 assert.equal(g.iconHitTest(icon.x,icon.y)?.id,dock.id);
});
test('map occupies half-width portrait column, advanced controls are a collapsed drawer, and 13 screens remain',()=>{
 assert.match(html,/v0\.7\.1-map/);
 assert.match(html,/#map\.workspace\s*\{[\s\S]*?grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
 assert.match(markup,/<details id="mapControlDrawer" class="map-control-drawer">/);
 assert.doesNotMatch(markup,/<details id="mapControlDrawer"[^>]*open/);
 assert.match(markup,/id="mapDisplayNote"/);
 assert.match(script,/if\(!project&&!animal&&p\.stage!==2\)continue/);
 const{app:g,doc}=createApp();g.show('overview');
 assert.equal(doc.getElementById('mapControlDrawer').hidden,true);
 g.show('map');
 assert.equal(doc.getElementById('mapControlDrawer').hidden,false);
 assert.equal(doc.getElementById('maptools').hidden,false);
 assert.equal(doc.getElementById('mapDisplayNote').hidden,false);
 for(const name of ['build','facilities','dinosaurs','genetics','staff','logistics','tourism','economy','infrastructure','safety','campaign']){g.show(name);assert.equal(doc.getElementById('other').hidden,false,name);}
});
test('layout updates do not modify original traced data, saved progress, or icon coordinates',()=>{
 const{app:g,store}=createApp();
 const sourceMap=JSON.parse(html.split('\n').find(l=>l.startsWith('const mapData=')).slice('const mapData='.length,-1));
 assert.equal(sourceMap.gates.length,21);
 assert.equal(sourceMap.fences.blue.paths.length+sourceMap.fences.gray.paths.length,17);
 const site=g.sites.find(s=>s.id==='visitor_center'),savedPosition=JSON.stringify(g.iconPosition(site));
 const before=JSON.stringify(g.state);
 for(const tab of ['overview','map','build','facilities','dinosaurs','economy'])g.show(tab);
 assert.equal(JSON.stringify(g.state),before,'navigation may not alter gameplay');
 g.persist();
 assert.equal(g.loadCampaign().day,1);
 assert.equal(JSON.stringify(g.iconPosition(site)),savedPosition);
 assert.ok(store.has('ingen.jp.fixed-park.campaign.v044'));
 assert.match(script,/ICON_LAYOUT_KEY='ingen\.jp\.fixed-park\.icon-placement\.v047f'/);
});
