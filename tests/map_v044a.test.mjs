import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const integrated=JSON.parse(read('data/map_review_v044a.json'));
const traces=JSON.parse(read('data/user_traced_paths_20261126.json'));
const paddocks=JSON.parse(read('data/paddocks_manual_v41_20261127.json'));
const html=read('prototypes/fixed-park.html');
const script=html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/)?.[1];
test('v0.4.4a script parses and keeps legacy save key',()=>{
  assert.ok(script);new Script(script);
  assert.match(html,/ingen\.jp\.fixed-park\.campaign\.v044/);
  assert.match(html,/const holdingPens=\[\]/);
});
test('hand-traced fence topology is immutable',()=>{
  const original=traces.segments.filter(s=>s.type.startsWith('fence')).map(s=>({id:s.id,type:s.type,points:s.points.map(p=>[p.x,p.y])}));
  assert.deepEqual(integrated.originalFences,original);
  assert.equal(integrated.originalFences.length,17);
  assert.equal(integrated.fenceGapProposals.length,30);
  assert.ok(integrated.fenceGapProposals.every(s=>s.status==='visual-proposal-only'));
});
test('all 34 corrected road paths are used in the prototype',()=>{
  assert.equal(integrated.roads.length,34);
  assert.equal(integrated.roadEditsFromV043.length,6);
  const m=script.match(/const roadDisplayOffsets=Object\.fromEntries\((\[[^\n]+\])\.map\(r=>\[r\.id,r\.points\]\)\);/);
  assert.ok(m,'embedded road geometry not found');
  const embedded=JSON.parse(m[1]);
  assert.deepEqual(embedded,integrated.roads.map(({id,points})=>({id,points})));
});
test('unsafe new connectors stay deferred',()=>{
  assert.equal(integrated.connections.length,54);
  assert.deepEqual(integrated.connections.filter(x=>x.status==='withheld').map(x=>x.id),['C45','C46','C47']);
  assert.equal(integrated.connections.filter(x=>x.status!=='withheld').length,51);
  assert.equal(integrated.existingGates.length,21);
  assert.equal(integrated.newGateProposals.length,3);
  assert.ok(integrated.newGateProposals.every(x=>x.status==='unapproved'));
});
test('paddock and holding pen safety remain unclaimed',()=>{
  assert.equal(paddocks.areas.length,16);
  assert.ok(paddocks.areas.every(x=>x.confirmed===false));
  assert.equal(integrated.summary.physicalClosureCertified,0);
  assert.deepEqual(integrated.futureFacilitiesExcluded,['raptor-holding-visitor-center']);
  assert.deepEqual(integrated.knownOpenIssues.fenceBoundaryMismatch.map(x=>x.area),['fence-both-01','fence-both-16-south-triceratops']);
});
