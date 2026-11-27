import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const html=read('prototypes/fixed-park.html');
const js=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
const wanted=new Set(['airstrip','field_lab','geothermal','pteratops_lodge','bone_shaker','visitor_center','main_gate','maintenance','north_dock','marine','safari_lodge','river_cruise','east_dock','helipad']);
test('v047 contains art for fourteen static facilities and previous fallback',()=>{
 assert.ok(js&&embedded);new Script(js);
 assert.match(html,/固定マップ試作 v0\.4\.7/);
 assert.match(js,/function paintFacilityPixel/);
 assert.match(js,/let useFacilitySprites=true/);
 assert.match(js,/previewFacilityCompletion=false/);
 assert.match(js,/if\(!project&&!animal&&useFacilitySprites\)/);
 assert.match(js,/facilitySpriteToggle/);
 assert.match(js,/facilityPreviewToggle/);
 assert.match(js,/const STORAGE_KEY='ingen\.jp\.fixed-park\.campaign\.v044'/);
});
test('rendering and preview work for stage 0, prep, construction, completion without save mutation',()=>{
 const store=new Map(),nodes=new Map(),ctx=new Proxy({}, {get(_,key){if(key==='createLinearGradient')return()=>({addColorStop(){}});return()=>{};},set(){return true;}});
 function node(id){return {id,clientWidth:900,clientHeight:750,style:{},dataset:{},children:[],getContext:()=>ctx,append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},addEventListener(){},getBoundingClientRect(){return {width:900,height:750,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},createElement(tag){return node(tag)},querySelector(q){return this.getElementById(q.replace(/^#/,''))},querySelectorAll(){return []}};
 document.getElementById('paddock-v41-data').textContent=embedded;
 const context=createContext({document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},localStorage:{getItem:k=>store.get(k)||null,setItem(k,v){store.set(k,v)}},confirm:()=>true});
 new Script("'use strict';"+js+"\nglobalThis.JP_TEST={state,sites,paintFacilityPixel,start,advance,persist,loadCampaign,findRoadRoute};").runInContext(context);
 const {state,sites,paintFacilityPixel,start,advance,persist,loadCampaign,findRoadRoute}=context.JP_TEST;
 const buildings=sites.filter(s=>wanted.has(s.id));
 assert.equal(buildings.length,14);
 assert.equal(sites.filter(s=>s.kind==='隔離檻').length,0);
 const before=JSON.stringify(state);
 document.getElementById('facilityPreviewToggle').onchange({target:{checked:true}});
 document.getElementById('facilitySpriteToggle').onchange({target:{checked:false}});
 document.getElementById('facilitySpriteToggle').onchange({target:{checked:true}});
 assert.equal(JSON.stringify(state),before,'visual preview must never mutate saved state');
 for(const p of [{stage:0,job:null,condition:100},{stage:1,job:null,condition:100},{stage:1,job:{remaining:1},condition:100},{stage:2,job:null,condition:80,operational:true}]){
  paintFacilityPixel(ctx,buildings[0],p,false,false);
 }
 assert.equal(findRoadRoute('tr-0065','tr-0068','tour'),null);
 const dock=buildings.find(s=>s.id==='east_dock');assert.ok(start(state,dock));
 advance(state,sites);advance(state,sites);persist();
 assert.equal(loadCampaign().sites.east_dock.stage,1);
 assert.ok(store.has('ingen.jp.fixed-park.campaign.v044'));
});
