import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const html=readFileSync(resolve(root,'prototypes/fixed-park.html'),'utf8');
const runtime=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
const originalTraces=JSON.parse(readFileSync(resolve(root,'data/user_traced_paths_20261126.json'),'utf8'));
const map=JSON.parse(html.split('\n').find(s=>s.startsWith('const mapData=')).slice('const mapData='.length,-1));
function boot(database){
 const nodes=new Map(),listeners={};let imageDraws=0;
 const ctx=new Proxy({}, {get(_,key){if(key==='createLinearGradient')return()=>({addColorStop(){}});
  if(key==='drawImage')return()=>imageDraws++;return()=>{};},set(){return true;}});
 function node(id){return {id,value:'',style:{},dataset:{},children:[],innerHTML:'',clientWidth:1000,clientHeight:820,
  getContext:()=>ctx,append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},
  addEventListener(k,fn){if(this.id==='canvas')listeners[k]=fn;},
  getBoundingClientRect(){return {width:1000,height:820,left:0,top:0}},setPointerCapture(){},
  classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id)) ;return nodes.get(id);},
  createElement:t=>node(t),querySelector:q=>this.getElementById(q.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 class ImageMock{set src(src){this._src=src;this.onload?.()}}
 const context=createContext({document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},
  confirm:()=>true,Image:ImageMock,
  localStorage:{getItem:k=>database.get(k)||null,setItem:(k,v)=>database.set(k,v)}});
 new Script("'use strict';"+runtime+"\nglobalThis.JP_TEST={state,sites,selected:()=>selected,select,iconPosition,iconPositions,iconWorldPoint,iconLayoutSnapshot,updateIconPosition,importIconPositionsFile,start,advance,persist,loadCampaign,findRoadRoute};").runInContext(context);
 return {app:context.JP_TEST,document,listeners,imageDraws:()=>imageDraws};
}
test('source geometry, one icon set and detail artwork are preserved',()=>{
 assert.ok(runtime&&embedded);new Script(runtime);
 assert.match(runtime,/function iconWorldPoint/);
 assert.match(runtime,/ICON_LAYOUT_KEY='ingen\.jp\.fixed-park\.icon-placement\.v047f'/);
 assert.match(runtime,/function iconWorldPoint/);
 assert.match(runtime,/function exportIconPositions/);
 assert.match(runtime,/function importIconPositionsFile/);
 assert.match(runtime,/function jpDrawSelectionArt/);
 assert.doesNotMatch(html,/id="facilitySpriteToggle"/);
 assert.doesNotMatch(html,/id="fieldGuideIconsToggle"/);
 assert.equal(map.gates.length,21);
 assert.equal(map.fences.blue.paths.length+map.fences.gray.paths.length,17);
 assert.equal(originalTraces.segments.filter(s=>s.type==='gate').length,21);
});
test('manual drag and JSON import alter only icon display, survive reload and never move facilities',async()=>{
 const db=new Map();
 const {app,document,listeners,imageDraws}=boot(db);
 const s=app.sites.find(x=>x.id==='east_dock'),orig={x:s.x,y:s.y},simulation=JSON.stringify(app.state);
 assert.equal(imageDraws()>0,true);
 document.getElementById('iconLayoutToggle').onchange({target:{checked:true}});
 const r=document.getElementById('canvas').getBoundingClientRect(),bw=Math.min(r.width/960,r.height/975),ox=(r.width-938*bw)/2,oy=(r.height-952*bw)/2;
 const evt=(x,y)=>({pointerId:2,button:0,clientX:ox+x*bw,clientY:oy+y*bw,preventDefault(){}});
 listeners.pointerdown(evt(orig.x,orig.y));
 listeners.pointermove(evt(orig.x+31,orig.y-18));
 listeners.pointerup(evt(orig.x+31,orig.y-18));
 listeners.click(evt(orig.x+31,orig.y-18));
 const moved=app.iconPosition(s);
 assert.equal(moved.x,orig.x+31);assert.equal(moved.y,orig.y-18);
 assert.equal(s.x,orig.x);assert.equal(s.y,orig.y);
 assert.equal(JSON.stringify(app.state),simulation);
 const exported=JSON.parse(db.get('ingen.jp.fixed-park.icon-placement.v047f'));
 assert.equal(exported.schema,'ingen-icon-positions/v1');
 assert.equal(exported.positions.east_dock.x,orig.x+31);
 const reboot=boot(db);
 const rp=reboot.app.iconPosition(reboot.app.sites.find(x=>x.id==='east_dock'));
 assert.equal(rp.x,moved.x);assert.equal(rp.y,moved.y);
 assert.equal(await app.importIconPositionsFile({text:async()=>JSON.stringify({schema:'ingen-icon-positions/v1',positions:{visitor_center:{x:440,y:355}}})}),true);
 assert.equal(app.iconPosition(app.sites.find(x=>x.id==='visitor_center')).x,440);
 app.select('visitor_center');
 assert.match(document.getElementById('detail').innerHTML,/detailArtworkCanvas/);
 assert.match(document.getElementById('detail').innerHTML,/iconPositionX/);
 assert.equal(app.findRoadRoute('tr-0065','tr-0068','tour'),null);
 const dock=app.sites.find(x=>x.id==='east_dock');
 assert.ok(app.start(app.state,dock));
 app.advance(app.state,app.sites);app.advance(app.state,app.sites);app.persist();
 assert.equal(app.loadCampaign().sites.east_dock.stage,1);
 assert.ok(db.has('ingen.jp.fixed-park.campaign.v044'));
});
