import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script,createContext } from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const html=read('prototypes/fixed-park.html');
const runtime=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const trace=JSON.parse(read('data/user_traced_paths_20261126.json'));
const review=JSON.parse(read('data/map_review_v044a.json'));
const map=JSON.parse(html.split('\n').find(s=>s.startsWith('const mapData=')).slice('const mapData='.length,-1));
test('v046 renderer has toggle, deterministic decoration and a legacy fallback',()=>{
 assert.ok(runtime);new Script(runtime);
 assert.match(html,/道路・フェンス高精細/);
 assert.match(runtime,/let useDetailedInfrastructure=true/);
 assert.match(runtime,/function paintRoadDetail/);
 assert.match(runtime,/function paintFenceDetail/);
 assert.match(runtime,/function paintGateDetail/);
 assert.match(runtime,/if\(detailedInfrastructure\)/);
 assert.match(runtime,/useDetailedInfrastructure=e\.target\.checked/);
 assert.doesNotMatch(runtime,/Math\.random\(/);
});
test('traces remain byte-for-byte geometrically equivalent',()=>{
 const fences=trace.segments.filter(s=>s.type.startsWith('fence')).map(s=>({id:s.id,type:s.type,points:s.points.map(p=>[p.x,p.y])}));
 assert.deepEqual(review.originalFences,fences);
 assert.deepEqual(map.fences.blue.paths,fences.filter(s=>s.type==='fence_outer_blue').map(s=>s.points));
 assert.deepEqual(map.fences.gray.paths,fences.filter(s=>s.type==='fence_inner_gray').map(s=>s.points));
 assert.equal(map.gates.length,21);assert.equal(review.roads.length,34);
 assert.equal(review.summary.physicalClosureCertified,0);
});
test('enhanced art and original art both render without changing construction or saves',()=>{
 const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
 assert.ok(embedded);
 const store=new Map(),nodes=new Map(),strokes={value:0},ctx=new Proxy({},{
  get(_,key){if(key==='createLinearGradient')return()=>({addColorStop(){}});
  return(...args)=>{if(key==='stroke')strokes.value++};},set(){return true;}
 });
 function node(id){return {id,clientWidth:900,clientHeight:750,style:{},dataset:{},children:[],getContext:()=>ctx,
  append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(){},
  getBoundingClientRect(){return {width:900,height:750,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},
  createElement:tag=>node(tag),querySelector:s=>this.getElementById(s.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 const context=createContext({document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},confirm:()=>true});
 new Script("'use strict';"+runtime+"\nglobalThis.JP_TEST={state,sites,start,advance,persist,loadCampaign,artCache,findRoadRoute};").runInContext(context);
 const g=context.JP_TEST,toggle=document.getElementById('infrastructureQualityToggle');
 assert.equal(typeof toggle.onchange,'function');
 assert.ok(g.artCache.size>=6);const firstStrokes=strokes.value;
 toggle.onchange({target:{checked:false}});
 assert.ok(strokes.value>firstStrokes);
 toggle.onchange({target:{checked:true}});
 assert.equal(g.sites.filter(s=>s.kind==='飼育区画').length,16);
 assert.equal(g.sites.filter(s=>s.kind==='隔離檻').length,0);
 assert.equal(g.findRoadRoute('tr-0065','tr-0068','tour'),null);
 const dock=g.sites.find(s=>s.id==='east_dock');assert.ok(g.start(g.state,dock));
 g.advance(g.state,g.sites);g.advance(g.state,g.sites);g.persist();
 assert.equal(g.loadCampaign().sites.east_dock.stage,1);
 assert.ok(store.has('ingen.jp.fixed-park.campaign.v044'));
});
