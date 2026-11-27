import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script } from 'node:vm';
const root=resolve(import.meta.dirname,'..');
const load=p=>readFileSync(resolve(root,p),'utf8');
const html=load('prototypes/fixed-park.html');
const lines=html.split('\n');
const map=JSON.parse(lines.find(l=>l.startsWith('const mapData=')).slice('const mapData='.length,-1));
const reviewed=JSON.parse(load('data/map_review_v044a.json'));
const src=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
test('v0.4.5 includes both high-detail and previous terrain renderer',()=>{
 assert.ok(src);new Script(src);
 assert.match(html,/高精細地形 v0\.4\.5/);
 assert.match(src,/if\(kind==='ground'&&!useDetailedTerrain\)/);
 assert.match(src,/if\(kind==='ground'&&useDetailedTerrain\)/);
 assert.match(src,/useDetailedTerrain=e\.target\.checked/);
 assert.match(src,/c\.width=detailed\?938:469/);
 assert.match(src,/c\.height=detailed\?952:476/);
 assert.doesNotMatch(src,/Math\.random\(/);
});
test('terrain details never overwrite original fences, roads or gates',()=>{
 assert.deepEqual(map.fences.blue.paths,reviewed.originalFences.filter(f=>f.type==='fence_outer_blue').map(f=>f.points));
 assert.deepEqual(map.fences.gray.paths,reviewed.originalFences.filter(f=>f.type==='fence_inner_gray').map(f=>f.points));
 assert.equal(map.gates.length,21);
 assert.equal(reviewed.roads.length,34);
 assert.equal(reviewed.summary.paddockPolygons,16);
});
test('v0.4.4a safety and save boundary are retained',()=>{
 assert.match(src,/const holdingPens=\[\]/);
 assert.match(src,/ingen\.jp\.fixed-park\.campaign\.v044/);
 assert.match(src,/const fencePatchProposals=/);
 assert.match(src,/const roadGapReviews=/);
 assert.match(src,/const guestRoadAdjacency=/);
 assert.ok(reviewed.connections.filter(c=>c.status==='withheld').length===3);
 assert.equal(reviewed.summary.physicalClosureCertified,0);
});
