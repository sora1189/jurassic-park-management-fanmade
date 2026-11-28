import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const h=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const script=h.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const data=h.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
test('single uploaded icon display and selection details are wired',()=>{
 assert.ok(script&&data);new Script(script);
 assert.match(script,/function jpDrawSelectionArt/);
 assert.match(h,/id="detailArtworkCanvas"/); // string assembled into the detail panel
 assert.doesNotMatch(h,/id="fieldGuideIconsToggle"/);
 assert.doesNotMatch(h,/id="facilitySpriteToggle"/);
 assert.doesNotMatch(h,/id="uploadedIconsToggle"/);
 assert.match(script,/function jpDrawSelectionArt\(/);
 assert.match(script,/function jpSelectionDescription\(/);
 assert.match(script,/paintUserSuppliedIcon\(ctx,s,p/);
 assert.match(script,/jpUploadedSpriteImage\.onload=\(\)=>\{jpUploadedSpriteLoaded=true;draw\(\);jpDrawSelectionArt\(\)/);
});
test('click selection changes image and info without changing money, build or save',()=>{
 const nodes=new Map(),database=new Map(),stats={image:0};
 const ctx=new Proxy({}, {get(_,key){if(key==='createLinearGradient')return()=>({addColorStop(){}});
  if(key==='drawImage')return()=>{stats.image++};return()=>{};},set(){return true;}});
 function element(id){return {id,clientWidth:1000,clientHeight:820,style:{},dataset:{},children:[],innerHTML:'',getContext:()=>ctx,
  append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(){},
  getBoundingClientRect(){return {width:1000,height:820,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)},
  createElement:t=>element(t),querySelector:q=>this.getElementById(q.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=data;
 class ImageMock{set src(s){this._src=s;this.onload?.()}get src(){return this._src}}
 const vm=createContext({document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},confirm:()=>true,
  Image:ImageMock,localStorage:{getItem:k=>database.get(k)||null,setItem:(k,v)=>database.set(k,v)}});
 new Script("'use strict';"+script+"\nglobalThis.fixture={select,state,sites,start,advance,persist,loadCampaign,findRoadRoute,jpSelectionMediaNames};").runInContext(vm);
 const game=vm.fixture,initial=JSON.stringify(game.state);
 for(const id of ['visitor_center','east_dock','fence-both-01','fence-both-11','fence-both-07']){
  const before=stats.image;game.select(id);
  const markup=document.getElementById('detail').innerHTML;
  assert.match(markup,/detailArtworkCanvas/);
  assert.ok(markup.includes(game.sites.find(s=>s.id===id).name));
  assert.match(markup,/detail-description/);
  assert.ok(stats.image>before);
  assert.equal(typeof document.getElementById('action').onclick,'function');
 }
 game.select('fence-both-11');
 assert.match(document.getElementById('detail').innerHTML,/画像未登録/);
 assert.equal(JSON.stringify(game.state),initial);
 assert.equal(game.findRoadRoute('tr-0065','tr-0068','tour'),null);
 const dock=game.sites.find(s=>s.id==='east_dock');assert.ok(game.start(game.state,dock));
 game.advance(game.state,game.sites);game.advance(game.state,game.sites);game.persist();
 assert.equal(game.loadCampaign().sites.east_dock.stage,1);
 assert.ok(database.has('ingen.jp.fixed-park.campaign.v044'));
});
