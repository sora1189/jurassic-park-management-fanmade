import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script,createContext } from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const html=read('prototypes/fixed-park.html');
const runtime=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
const map=JSON.parse(html.split('\n').find(l=>l.startsWith('const mapData=')).slice('const mapData='.length,-1));
const data=JSON.parse(read('data/map_review_v044a.json'));
test('paddock focus and adjustable thin strokes are implemented',()=>{
 assert.ok(runtime&&embedded);new Script(runtime);
 assert.match(runtime,/function focusOnPaddock/);
 assert.match(runtime,/function getVisualStrokeScale/);
 assert.match(runtime,/Math\.min\(10,/);
 assert.match(runtime,/paddockZoomSelect/);
 assert.match(runtime,/visualWidthSlider/);
 assert.match(runtime,/clearInfrastructureArtCache/);
 assert.match(html,/v0\.4\.7b/);
});
test('original layout remains unchanged while appearance is adjustable',()=>{
 assert.deepEqual(map.fences.blue.paths,data.originalFences.filter(x=>x.type==='fence_outer_blue').map(x=>x.points));
 assert.deepEqual(map.fences.gray.paths,data.originalFences.filter(x=>x.type==='fence_inner_gray').map(x=>x.points));
 assert.equal(map.gates.length,21);assert.equal(data.roads.length,34);
 assert.match(runtime,/const holdingPens=\[\]/);
 assert.match(runtime,/const STORAGE_KEY='ingen\.jp\.fixed-park\.campaign\.v044'/);
});
test('focus, zoom-thinning, completion preview and save are isolated',()=>{
 const db=new Map(),nodes=new Map();const ctx=new Proxy({}, {get(_t,p){if(p==='createLinearGradient')return()=>({addColorStop(){}});return()=>{};},set(){return true;}});
 function node(id){return {id,clientWidth:1000,clientHeight:800,style:{},dataset:{},textContent:'',value:'',children:[],getContext:()=>ctx,
 append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(){},
 getBoundingClientRect(){return {width:1000,height:800,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},
 createElement:k=>node(k),querySelector:s=>this.getElementById(s.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 const context=createContext({document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},confirm:()=>true,
 localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)}});
 new Script("'use strict';"+runtime+"\nglobalThis.JP={state,sites,focusOnPaddock,getVisualStrokeScale,start,advance,persist,loadCampaign};").runInContext(context);
 const g=context.JP,original=JSON.stringify(g.state),initialScale=g.getVisualStrokeScale();
 const picker=document.getElementById('paddockZoomSelect');
 assert.equal(picker.children.length,16);
 picker.value='fence-both-04';document.getElementById('focusPaddock').onclick();
 const scaleAfterZoom=g.getVisualStrokeScale();assert.ok(scaleAfterZoom<initialScale);
 document.getElementById('visualWidthSlider').oninput({target:{value:'25'}});
 assert.ok(g.getVisualStrokeScale()<scaleAfterZoom);
 document.getElementById('facilityPreviewToggle').onchange({target:{checked:true}});
 assert.equal(JSON.stringify(g.state),original,'UI must not mutate the simulation');
 const dock=g.sites.find(s=>s.id==='east_dock');
 assert.ok(g.start(g.state,dock));g.advance(g.state,g.sites);g.advance(g.state,g.sites);
 g.persist();assert.equal(g.loadCampaign().sites.east_dock.stage,1);
});
