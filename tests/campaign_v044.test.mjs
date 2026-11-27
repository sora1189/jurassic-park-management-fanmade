import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script, createContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const src=JSON.parse(read('data/paddocks_manual_v41_20261127.json'));
const html=read('prototypes/fixed-park.html');
const traces=JSON.parse(read('data/user_traced_paths_20261126.json'));
const match=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/);
assert.ok(match,'embedded map is missing');
const embedded=JSON.parse(match[1]);
const script=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
assert.ok(script,'game runtime is missing');

test('v4.1 is embedded without silently altering area data',()=>{
  assert.deepEqual(embedded.areas,src.areas);
  assert.deepEqual(embedded.fencePolicy,src.fencePolicy);
  assert.deepEqual(embedded.specialContainmentFacilities,src.specialContainmentFacilities);
  assert.equal(src.areas.length,16);
  assert.ok(src.areas.every(a=>a.confirmed===false));
  assert.ok(src.specialContainmentFacilities.every(a=>a.boundaryConfirmed===false));
});
test('original 17 fences, 34 roads, 21 gates stay in reference trace',()=>{
 const c={};for(const s of traces.segments)c[s.type]=(c[s.type]||0)+1;
 assert.equal(c.fence_outer_blue,7);assert.equal(c.fence_inner_gray,10);
 assert.equal(c.road_dirt_brown+c.road_dirt_gray+c.tour_route,34);
 assert.equal(c.gate,21);
});
test('every provisional polygon has positive area and three or more vertices',()=>{
 for(const area of src.areas){assert.ok(area.points.length>=3,area.id);let twice=0;for(let i=0;i<area.points.length;i++){const a=area.points[i],b=area.points[(i+1)%area.points.length];twice+=a[0]*b[1]-b[0]*a[1];}assert.ok(Math.abs(twice)/2>0.01,area.id);assert.ok(Math.abs(Math.abs(twice)/2-area.areaPx2)<0.01,area.id);}
});
test('standalone game boots, begins construction, advances and saves',()=>{
 new Script(script);
 const nullCtx=new Proxy({}, {get:()=>()=>{},set:()=>true});
 const storage=new Map();
 function node(id){return {id,style:{},dataset:{},clientWidth:900,clientHeight:650,children:[],getContext:()=>nullCtx,append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},addEventListener(){},getBoundingClientRect(){return {width:900,height:650,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const nodes=new Map();
 const document={
  getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},
  createElement(tag){return node(tag)},querySelector(s){return this.getElementById(s.replace(/^#/,'') )},querySelectorAll(){return []}
 };
 document.getElementById('paddock-v41-data').textContent=match[1];
 const context=createContext({document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},localStorage:{getItem(k){return storage.get(k)||null},setItem(k,v){storage.set(k,v)}},confirm:()=>true});
 new Script(script+'\nglobalThis.JP_TEST={state,sites,start,advance,persist,loadCampaign};').runInContext(context);
 const {state,sites,start,advance,persist,loadCampaign}=context.JP_TEST;
 assert.equal(sites.filter(s=>s.kind==='飼育区画').length,16);
 assert.equal(sites.filter(s=>s.kind==='隔離檻').length,0,'visitor center raptor holding pen is deferred');
 assert.ok(!sites.some(s=>s.id==='raptor-holding-visitor-center'));
 assert.ok(sites.filter(s=>s.kind==='飼育区画').every(s=>s.boundaryConfirmed===false));
 const east=sites.find(s=>s.id==='east_dock');
 assert.ok(start(state,east));
 advance(state,sites);advance(state,sites);persist();
 assert.equal(state.sites.east_dock.stage,1);
 assert.equal(state.day,3);
 assert.equal(loadCampaign().sites.east_dock.stage,1);
 const enclosure=sites.find(s=>s.kind==='飼育区画');
 state.sites[enclosure.id].stage=2;
 state.sites[enclosure.id].operational=true;
 persist();
 assert.equal(loadCampaign().sites[enclosure.id].operational,false,'unconfirmed paddock must not become operational via save');
 assert.ok(storage.has('ingen.jp.fixed-park.campaign.v044'));
});
