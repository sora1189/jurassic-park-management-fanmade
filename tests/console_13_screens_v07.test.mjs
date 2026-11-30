import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const source=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const js=source.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=source.match(/<script id="paddock-v41-data"[^>]*>([\s\S]*?)<\/script>/)?.[1];
const markup=source.slice(source.indexOf('<body>'),source.indexOf('<script id="paddock-v41-data"'));
const map=JSON.parse(source.split('\n').find(s=>s.startsWith('const mapData=')).slice('const mapData='.length,-1));
const screenIds=['overview','map','build','facilities','dinosaurs','genetics','staff','logistics','tourism','economy','infrastructure','safety','campaign'];
function boot(storage=new Map()){
 const nodes=new Map();
 const ctx=new Proxy({}, {get(_,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});return()=>{}},set(){return true;}});
 function node(id){return{id,textContent:'',innerHTML:'',value:'',style:{},dataset:{},children:[],clientWidth:1080,clientHeight:690,hidden:false,
  getContext:()=>ctx,append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},setPointerCapture(){},
  addEventListener(){},cloneNode(){return node(id)},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
  getBoundingClientRect(){return {width:1080,height:690,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const tabs=[...markup.matchAll(/data-tab="([^"]+)"/g)].map(x=>{const b=node('tab');b.dataset.tab=x[1];return b;});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},createElement:tag=>node(tag),
  createTextNode:t=>({textContent:t}),querySelector:q=>this.getElementById(q.replace(/^#/,'')),
  querySelectorAll:q=>q==='[data-tab]'?tabs:[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 class ImageMock{set src(_url){this.onload?.()}}
 const vm=createContext({document,Image:ImageMock,ResizeObserver:class{observe(){}},
  window:{devicePixelRatio:1},confirm:()=>true,
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
 new Script("'use strict';"+js+"\nglobalThis.T={state,sites,uiPages,show,render,advance,start,eligibility,persist,loadCampaign,makePlayableDemo,restorePlayableDemo,uiSnapshot};").runInContext(vm);
 return {api:vm.T,storage,document};
}
function deepNodes(root){return [root,...(root.children||[]).flatMap(deepNodes)];}
test('Phase 1 creates exactly 13 main screens with stable source geometry and no duplicate IDs',()=>{
 assert.ok(js&&embedded);new Script(js);
 assert.match(source,/class="ingen-layout"/);
 const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(ids.length,new Set(ids).size);
 assert.match(source,/class="ingen-layout"/);
 assert.match(source,/class="bottom-status"/);
 for(const id of screenIds)assert.match(markup,new RegExp('data-tab="'+id+'"'));
 assert.equal(map.gates.length,21);
 assert.equal(map.fences.blue.paths.length+map.fences.gray.paths.length,17);
 assert.match(js,/ICON_LAYOUT_KEY='ingen\.jp\.fixed-park\.icon-placement\.v047f'/);
 assert.match(js,/STORAGE_KEY='ingen\.jp\.fixed-park\.campaign\.v044'/);
});
test('all 13 screens and the legacy diagnostic screens render from one game state without navigation side effects',()=>{
 const {api,document}=boot();const before=JSON.stringify(api.state);
 for(const id of screenIds){
  assert.ok(api.uiPages[id]);
  api.show(id);
  assert.equal(document.getElementById('screenTitle').textContent,api.uiPages[id][0],id);
  assert.equal(document.getElementById('map').hidden,id!=='map');
  assert.equal(document.getElementById('maptools').hidden,id!=='map');
  assert.ok(document.getElementById('other').children.length>0||id==='map',id);
 }
 for(const id of ['ledger','operations','log','research','control','audit','paddockcheck','roadnet']){
  api.show(id);assert.equal(document.getElementById('other').hidden,false,id);
 }
 assert.equal(JSON.stringify(api.state),before,'changing tabs must never advance the game');
});
test('build screen action changes construction only on click; daily cycle and v044 save still work',()=>{
 const {api,document,storage}=boot();api.show('build');
 const nodes=deepNodes(document.getElementById('other'));
 const dockRow=nodes.find(n=>n.className==='console-item'&&(n.children||[])[0]?.textContent?.startsWith('東ドック ｜'));
 assert.ok(dockRow,'East Dock is in build list');
 const buildButton=dockRow.children.find(x=>x.textContent==='整地');
 assert.ok(buildButton&&typeof buildButton.onclick==='function');
 assert.equal(api.state.day,1);
 buildButton.onclick();
 assert.equal(api.state.sites.east_dock.job.remaining,2);
 assert.ok(api.state.money<750000);
 api.advance(api.state,api.sites);api.advance(api.state,api.sites);api.persist();
 const loaded=api.loadCampaign();
 assert.equal(loaded.sites.east_dock.stage,1);
 assert.equal(loaded.day,3);
 assert.ok(storage.has('ingen.jp.fixed-park.campaign.v044'));
});
test('overview retains quick demo with backup and exposes real finance/alerts',()=>{
 const {api,document,storage}=boot();api.show('overview');
 const all=deepNodes(document.getElementById('other'));
 const demo=all.find(n=>n.textContent==='デモ用パークを準備'&&typeof n.onclick==='function');
 assert.ok(demo);demo.onclick();
 assert.equal(api.state.day,25);
 assert.equal(api.state.operations.previewEnclosures,true);
 assert.ok(storage.has('ingen.jp.fixed-park.playtest-backup.v060'));
 api.show('dinosaurs');assert.ok(deepNodes(document.getElementById('other')).some(n=>n.textContent?.includes('安全未認証')));
 api.show('economy');assert.ok(deepNodes(document.getElementById('other')).some(n=>n.textContent==='日次決算履歴'));
 assert.ok(api.restorePlayableDemo());
 assert.equal(api.state.day,1);
});
