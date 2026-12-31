// Herd engine acceptance: 674 spots, 6969 capacity, vectored
// flow, ebb/flow curve, LOD, perf budget. node tools/herd_test.mjs
import { Map } from '../client/js/map.js';
import { ALL_ZONES } from '../client/js/v1-corners.js';
import { buildSpawnSpots, createHerd, herdIntensity, transitPulse, HERD_DIALS } from '../client/js/herd.js';

let checks = 0;
function ok(cond, label) {
  checks += 1;
  if (!cond) { console.error('FAIL:', label); process.exitCode = 1; }
  else console.log('  ok', label);
}

const spots = buildSpawnSpots(Map.streets, Map.crossStreets, ALL_ZONES);
ok(spots.length === 674, `exactly 674 spawn spots (got ${spots.length})`);
ok(spots.reduce((s, p) => s + p.capacity, 0) === 6969, 'spot capacities sum to 6969');
ok(spots.every((s) => s.zoneId && Math.abs(Math.hypot(s.vx, s.vy) - 1) < 0.01),
  'every spot zoned with unit lane vector');
const kinds = {};
for (const s of spots) kinds[s.kind] = (kinds[s.kind] || 0) + 1;
console.log('  spot kinds:', kinds, 'zones used:', new Set(spots.map((s) => s.zoneId)).size);
ok(kinds.crosswalk > 50 && kinds.transit > 50 && kinds.sidewalk > 100,
  'crosswalk desire lines + transit + sidewalk lanes all present');

// Ebb/flow curve
ok(herdIntensity(19) > herdIntensity(12) && herdIntensity(12) > herdIntensity(4),
  `ebb/flow: 19:00 ${herdIntensity(19)} > 12:00 ${herdIntensity(12)} > 04:00 ${herdIntensity(4)}`);
ok(transitPulse(0) > 0.99 && transitPulse(7) < 0.01, 'transit pulse peaks on quarter hour, gone by +7m');

// Deterministic seed: same seed, same street.
const player = { x: Map.crossStreets[4].centerX, y: Map.streets[3].centerY };
function run(seed, hour, ticks = 120) {
  const herd = createHerd({ spots, seed });
  let st;
  for (let i = 0; i < ticks; i += 1) st = herd.update(1 / 60, { hourFloat: hour, player });
  return { herd, st };
}
const a = run(42, 19); const b = run(42, 19);
ok(JSON.stringify(a.herd.agents().slice(0, 20).map((x) => [x.x, x.y, x.type]))
  === JSON.stringify(b.herd.agents().slice(0, 20).map((x) => [x.x, x.y, x.type])),
  'seeded RNG deterministic');
const c = run(43, 19);
ok(JSON.stringify(a.herd.agents()[0].x) !== JSON.stringify(c.herd.agents()[0].x),
  'different seed, different street');

// Population scale + LOD at evening peak
console.log('  peak stats:', JSON.stringify({ ...a.st, zoneFlow: undefined }));
ok(a.st.target > 6000, `evening target toward 6969 (got ${a.st.target})`);
ok(a.st.simulated <= HERD_DIALS.nearCap + HERD_DIALS.midCap,
  `simulated capped by LOD (${a.st.simulated} <= ${HERD_DIALS.nearCap + HERD_DIALS.midCap})`);
ok(a.st.statistical > 4000, `far population statistical (${a.st.statistical})`);
ok(a.st.totalPopulation >= a.st.target - 5, 'total population meets target');
const night = run(42, 4);
ok(night.st.target < a.st.target * 0.3, `night ebb (${night.st.target} vs peak ${a.st.target})`);

// Groups 1-3 + vector adherence
const groups = a.herd.agents().map((x) => x.groupSize);
ok(groups.every((g) => g >= 1 && g <= 3), 'all spawn groups 1-3');
let adherent = 0;
for (const ag of a.herd.agents()) {
  const dot = (ag.vx * ag.laneVx + ag.vy * ag.laneVy) / ag.speed;
  if (dot > 0.98) adherent += 1;
}
ok(adherent / a.herd.agents().length > 0.99,
  `vector adherence ${adherent}/${a.herd.agents().length} within heading spread`);
ok(a.herd.bodiesNear(player).length > 50, 'near bodies populated around player');
ok(a.herd.agents().every((x) => x.type && x.zoneId && x.facing), 'bodies carry type/zone/facing for RealArt');

// Recycle: long run despawns + respawns, population holds.
const long = run(7, 19, 60 * 60);
ok(long.st.despawnedTotal > 100 && long.st.spawnedTotal > long.st.simulated,
  `recycle flowing (spawned ${long.st.spawnedTotal}, despawned ${long.st.despawnedTotal})`);

// Perf: frame budget at full simulated cap.
const herd = createHerd({ spots, seed: 1 });
for (let i = 0; i < 200; i += 1) herd.update(1 / 60, { hourFloat: 19, player });
const t0 = performance.now();
const FRAMES = 600;
for (let i = 0; i < FRAMES; i += 1) herd.update(1 / 60, { hourFloat: 19, player });
const ms = (performance.now() - t0) / FRAMES;
console.log(`  perf: ${ms.toFixed(3)} ms/frame at ${herd.stats(19).simulated} simulated`);
ok(ms < 4, `frame budget <4ms (got ${ms.toFixed(3)}ms)`);

console.log(`HERD TEST DONE: ${checks} checks`);
console.log(process.exitCode ? 'HERD TEST: FAILURES' : 'ALL PASS');
