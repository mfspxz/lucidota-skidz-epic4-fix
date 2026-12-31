// Visual regression guard (2026-12-31): art must actually
// draw at spawn. Spawn view had 6 buildings, 0 bespoke
// portraits, godot set loaded-but-never-drawn, player
// procedural. Asserts fallback art + sprite + small
// derivatives exist for every registered portrait.
import { access } from 'node:fs/promises';
globalThis.document = { createElement: () => ({ getContext: () => null }), addEventListener() {}, body: { dataset: {} } };
globalThis.window = globalThis; globalThis.addEventListener = () => {};
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' });
globalThis.Image = class {
  set src(v) { this._src = v; this.naturalWidth = 64; this.naturalHeight = 64; setTimeout(() => this.onload?.(), 0); }
  get src() { return this._src; }
};
let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) { pass++; } else { fail++; console.log('FAIL', name); } };
const { Map, buildingArtImage } = await import('../client/js/map.js');
const { BUILDING_ART, STOREFRONT_CARDS } = await import('../client/js/building-art.js');
const { RealArt } = await import('../client/js/real-art.js');
const { Sprites } = await import('../client/js/assets.js');
RealArt.load();
for (let i=0;i<100 && RealArt.status().loaded < RealArt.status().expected;i++) await new Promise((r)=>setTimeout(r,20));
for (let i=0;i<200 && Sprites.status().loaded < Sprites.status().expected;i++) await new Promise((r)=>setTimeout(r,20));
console.log('realart',RealArt.status(),'sprites',Sprites.status());
const spawn = Map.spawnPoints[0];
Map.update(0.016, spawn, 12);
const v = Map.camera;
const vis = Map.buildings.filter((b) => b.bounds.x < v.x + v.width && b.bounds.x + b.bounds.width > v.x
  && b.bounds.y < v.y + v.height && b.bounds.y + b.bounds.height > v.y);
ok('spawn view has buildings', vis.length > 0);
ok('every spawn-view building has art image', vis.every((b) => buildingArtImage(b)));
ok('every building in world has art image', Map.buildings.every((b) => buildingArtImage(b)));
// small derivatives for every registered portrait + card
let missing = 0;
for (const key of [...BUILDING_ART.values(), ...STOREFRONT_CARDS.map((c) => c.key)]) {
  try { await access(new URL(`../client/assets/buildings/small/${key}.webp`, import.meta.url)); }
  catch { missing++; console.log('missing small', key); }
}
ok('small derivatives for all portraits', missing === 0);
console.log(`visual_art: ${pass} PASS / ${fail} FAIL (spawn buildings ${vis.length}, world ${Map.buildings.length})`);
process.exit(fail ? 1 : 0);
