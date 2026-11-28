import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,createContext} from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const html=read('prototypes/fixed-park.html');
const script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
const manifest=JSON.parse(read('data/user_supplied_icon_manifest_v047d.json'));
const embedded=html.match(/<script id="paddock-v41-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
test('user images are embedded with 27 exact sprite IDs and a 40px atlas grid',()=>{
 new Script(script);
 assert.match(html,/v0\.4\.7d/);
 assert.equal(manifest.items.length,27);
 assert.equal(manifest.items.filter(x=>x.kind==='dinosaur').length,12);
 assert.equal(manifest.items.filter(x=>x.kind==='facility').length,14);
 assert.equal(manifest.items.filter(x=>x.kind==='future_facility').length,1);
 const match=script.match(/const jpUploadedSpriteDataUri="data:image\/webp;base64,([A-Za-z0-9+/=]+)";/);
 assert.ok(match,'sprite WebP atlas not embedded');
 const data=Buffer.from(match[1],'base64');
 assert.equal(data.toString('ascii',0,4),'RIFF');
 assert.equal(data.toString('ascii',8,12),'WEBP');
 assert.ok(data.length>15000);
 assert.match(script,/function paintUserSuppliedIcon/);
 assert.match(script,/uploadedIconsToggle/);
});
test('missing Proceratosaurus stays unassigned, while future holding pen stays unplaced',()=>{
 assert.deepEqual(manifest.unmatchedSpecies,['proceratosaurus']);
 assert.deepEqual(manifest.unassignedSpeciesIcon,['spinosaurus']);
 assert.match(script,/const holdingPens=\[\]/);
 assert.match(script,/confirmed=false|boundaryConfirmed/);
});
test('new sprite toggles and uploaded sprite drawing do not mutate game state',()=>{
 const nodes=new Map(),storage=new Map(),drawn=[];
 const canvas=new Proxy({}, {get(_,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});
 if(k==='drawImage')return(...args)=>drawn.push(args.length);return()=>{}},set(){return true}});
 function node(id){return{id,clientWidth:1000,clientHeight:800,textContent:'',value:'',dataset:{},style:{},children:[],getContext:()=>canvas,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(){},getBoundingClientRect(){return {width:1000,height:800,left:0,top:0}},classList:{add(){},remove(){},toggle(){}}};}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},createElement:n=>node(n),querySelector:s=>this.getElementById(s.replace(/^#/,'')),querySelectorAll:()=>[]};
 document.getElementById('paddock-v41-data').textContent=embedded;
 class Img{set src(v){assert.ok(v.startsWith('data:image/webp;base64,'));this.onload?.()}}
 const cx=createContext({document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},confirm:()=>true,Image:Img});
 new Script(script+'\nglobalThis.jp={sites,state,paintUserSuppliedIcon,start,advance,persist,loadCampaign};').runInContext(cx);
 const {sites,state,paintUserSuppliedIcon,start,advance,persist,loadCampaign}=cx.jp;
 const before=JSON.stringify(state),facilities=sites.filter(s=>['物流','研究','電力','観光','交通','整備'].includes(s.kind)),dinos=sites.filter(s=>s.kind==='飼育区画');
 assert.equal(facilities.length,14);assert.equal(dinos.length,16);
 assert.equal(facilities.filter(s=>paintUserSuppliedIcon(canvas,s,state.sites[s.id])).length,14);
 assert.equal(dinos.filter(s=>paintUserSuppliedIcon(canvas,s,state.sites[s.id])).length,12);
 assert.ok(drawn.includes(9),'atlas cell subrect was not drawn');
 document.getElementById('uploadedIconsToggle').onchange({target:{checked:false}});
 document.getElementById('uploadedIconsToggle').onchange({target:{checked:true}});
 assert.equal(JSON.stringify(state),before);
 const dock=sites.find(s=>s.id==='east_dock');assert.ok(start(state,dock));
 advance(state,sites);advance(state,sites);persist();
 assert.equal(loadCampaign().sites.east_dock.stage,1);
 assert.ok(storage.has('ingen.jp.fixed-park.campaign.v044'));
});
