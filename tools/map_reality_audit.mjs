// Map reality audit: game street specs vs OSM raw extract
// (data/osm-dtes-core-raw.json) + elevation provenance.
// Avenues audited at Main St (diagonal reality, horizontal game);
// cross streets at Hastings band. Tolerance 30 m.
import { readFileSync } from 'node:fs';
const els = JSON.parse(readFileSync(new URL('../data/osm-dtes-core-raw.json', import.meta.url), 'utf8')).elements;
const mapSrc = readFileSync(new URL('../client/js/map.js', import.meta.url), 'utf8');
const elev = JSON.parse(readFileSync(new URL('../client/data/elevation.json', import.meta.url), 'utf8'));
const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const pts = names => els.flatMap(e => (e.type === 'way' && names.includes(e.tags?.name) && e.tags?.highway && e.geometry)
  ? e.geometry.map(g => [g.lat, g.lon]) : []);
let pass = 0, fail = 0;
const check = (n, ok, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n} ${extra}`); };

const AVE = [['Alexander Street', ['Alexander Street']], ['Powell Street', ['Powell Street']],
  ['Cordova Street', ['East Cordova Street', 'West Cordova Street']],
  ['Hastings Street', ['East Hastings Street', 'West Hastings Street']],
  ['Pender Street', ['East Pender Street', 'West Pender Street']],
  ['Keefer Street', ['Keefer Street']],
  ['Georgia Street', ['East Georgia Street', 'West Georgia Street']],
  ['Union Street', ['Union Street']],
  ['Prior Street / Terminal Avenue', ['Prior Street']]];
for (const [name, osmNames] of AVE) {
  const spec = Number(mapSrc.match(new RegExp(`name: '${name.replace('/', '\\/')}', lat: ([0-9.]+)`))[1]);
  const near = pts(osmNames).filter(p => Math.abs(p[1] + 123.09998) < 0.0015).map(p => p[0]);
  const deltaM = (spec - median(near)) * 111320;
  check(`avenue ${name} @Main`, Math.abs(deltaM) <= 30, `spec ${spec} osm ${median(near).toFixed(5)} delta ${deltaM.toFixed(1)}m n=${near.length}`);
}
const crossBlock = mapSrc.match(/const CROSS_SPECS = \[([\s\S]*?)\];/)[1];
for (const [, name, lon] of crossBlock.matchAll(/\['([^']+)', (-[0-9.]+)\]/g)) {
  const near = pts([name]).filter(p => Math.abs(p[0] - 49.28135) < 0.0012).map(p => p[1]);
  if (!near.length) { check(`cross ${name}`, false, 'no OSM pts'); continue; }
  const deltaM = (Number(lon) - median(near)) * 111320 * Math.cos(49.28 * Math.PI / 180);
  check(`cross ${name} @Hastings`, Math.abs(deltaM) <= 30, `delta ${deltaM.toFixed(1)}m n=${near.length}`);
}
check('elevation NRCan HRDEM provenance', /NRCan HRDEM/.test(elev.meta.dataset) && elev.meta.cellM === 20);
check('elevation grid 345x284', elev.meta.cols === 345 && elev.meta.rows === 284);
check('32 px/m real metres', /pixelsPerMeter/.test(mapSrc) && elev.meta.pixelsPerMeter === 32);
console.log(`map-reality: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
