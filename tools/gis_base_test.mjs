// GIS base proof: data counts, projection sanity (Main & Hastings),
// culling, draw calls against a recording ctx stub.
import { GIS_WAYS, GIS_POLYS, GIS_NAMES } from '../client/js/gis-data.js';
import { gisVisible, drawGISGround, drawGISPanel, gisStats } from '../client/js/gis-base.js';

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass += 1; else { fail += 1; console.log('FAIL', m); } };

ok(GIS_WAYS.length === 2378, `ways ${GIS_WAYS.length}`);
ok(GIS_POLYS.length === 162, `polys ${GIS_POLYS.length}`);
ok(GIS_NAMES.includes('East Hastings Street') || GIS_NAMES.some(n => /Hastings/.test(n)), 'Hastings named');
// Main & Hastings in frame metres: lon -123.09998 lat 49.28135
const M = 111320, LON = M * Math.cos(49.32 * Math.PI / 180);
const mx = (-123.09998 + 123.170) * LON, my = (49.320 - 49.28135) * M;
const view = { x: (mx - 19) * 32, y: (my - 11) * 32, width: 1200, height: 675 };
const vis = gisVisible(view, 32);
ok(vis.length >= 4, `visible at Main/Hastings ${vis.length}`);
ok(vis.some(i => i.cls <= 1), 'major road visible');
ok(vis.some(i => i.cls === 6), 'footway visible');
// diagonal proof: some major way segment is neither horiz nor vert
let diag = 0;
for (const [cls, , f] of GIS_WAYS) {
  if (cls > 3) continue;
  for (let i = 2; i < f.length; i += 2) {
    if (Math.abs(f[i] - f[i - 2]) > 20 && Math.abs(f[i + 1] - f[i - 1]) > 3) diag += 1;
  }
}
ok(diag > 50, `diagonal major segments ${diag}`);
const calls = { stroke: 0, fill: 0 };
const ctx = new Proxy({}, { get: (t, k) => {
  if (k === 'stroke') return () => { calls.stroke += 1; };
  if (k === 'fill') return () => { calls.fill += 1; };
  return () => {};
}, set: () => true });
const drawn = drawGISGround(ctx, view, 32);
ok(drawn === vis.length && calls.stroke >= 5, `ground strokes ${calls.stroke}`);
calls.stroke = 0;
const panel = drawGISPanel(ctx, (x, y) => ({ x: x / 10, y: y / 10 }), 0.2);
ok(panel === 2378 && calls.stroke === 2378, `panel ways ${panel}`);
console.log(`gis_base_test: ${pass} PASS / ${fail} FAIL`, gisStats());
process.exit(fail ? 1 : 0);
