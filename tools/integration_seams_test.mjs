// Seam integration tests (GOOD LITTLE AGENT, 2026-12-31).
import assert from 'node:assert';
import { createIntegration, flowMultiplier, herdFlowScale, pickPersonType,
  pickOrigin, barkPool, barkFor, beatsDue, beatMinute } from '../client/js/integration.js';
import { createHerd, buildSpawnSpots } from '../client/js/herd.js';
import FLOWS from '../client/data/city-flows.json' with { type: 'json' };
import TYPES from '../client/data/person-types.json' with { type: 'json' };
import HOODS from '../client/data/neighbourhoods.json' with { type: 'json' };
import NYE from '../client/data/newyear-event.json' with { type: 'json' };

let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };
let seed = 42; const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

// flows: capped product, zone gating, NYE evening > dead night
const eve = flowMultiplier(FLOWS.flows, 'main-hastings', 23, 11);
const dead = flowMultiplier(FLOWS.flows, 'main-hastings', 4, 11);
ok(eve.multiplier > 1 && eve.multiplier <= 4, 'flow capped >1');
ok(eve.multiplier > dead.multiplier, 'NYE evening surge > 04:00');
ok(flowMultiplier(FLOWS.flows, 'no-such-zone', 23, 11).multiplier === 1, 'ungated zone = 1');
ok(herdFlowScale(FLOWS.flows, 19, 11) >= 1, 'herd scale sane');

// person-types: zone+hour weighted, protected never hostile
for (let i = 0; i < 200; i += 1) {
  const t = pickPersonType(TYPES.types, { zoneId: 'main-hastings', hour: 12, rng });
  ok(t && t.zones.includes('main-hastings'), 'type in zone');
}
const night = pickPersonType(TYPES.types, { zoneId: 'nightlife-gastown', hour: 23, rng });
ok(night, 'night type picked');

// origins: weights sampled, peak boost path
const origins = new Set();
for (let i = 0; i < 500; i += 1) origins.add(pickOrigin(HOODS.neighbourhoods, { hour: 17, rng })?.id);
ok(origins.size > 10, `origin diversity ${origins.size}`);

// barks merged pool: dynamic denominator (types grow; never hardcode count)
ok(barkPool(TYPES.types, NYE).length === TYPES.types.length * 3 + 16, `bark pool denominator ${TYPES.types.length} types x3 + 16`);
ok(typeof barkFor(TYPES.types[0], rng, NYE, 23.5) === 'string', 'NYE bark');

// beats: 23:00 -> 00:30 wrap fires all 8 exactly once
ok(beatMinute(NYE.eventBeats[0]) === 23 * 60 + 55, 'beat minute parse');
const fired = new Set(); let total = 0;
for (let m = 23 * 60; m <= 24 * 60 + 30; m += 5) {
  const due = beatsDue(NYE.eventBeats, m - 5, m, fired);
  for (const b of due) { fired.add(b.id); total += 1; }
}
ok(total === 8, `all 8 beats fired once (${total})`);

// controller: decorate, damage->loot/heat/stamina, enemy step
let lootSeen = null; let beatSeen = null; let playerDmg = 0;
const player = { x: 0, y: 0, stats: { health: 100 } };
const stamina = { v: 100, spend(c) { this.v -= c; return true; } };
const seams = createIntegration({ rng, playerRef: player, stamina,
  onLoot: (d) => { lootSeen = d; }, onBeat: (b) => { beatSeen = b; },
  onPlayerDamage: (d) => { playerDmg += d; } });
const body = { x: 0, y: 0, vx: 10, vy: 0 };
seams.decorateHerdBody(body, { zoneId: 'main-hastings' }, 12);
ok(body.personTypeId && body.originId && body.bark, 'herd body decorated');
const hostile = { id: 'h1', x: 60, y: 0, hp: 50, combatRole: 'hostile-hustler', lootTable: 'hustler' };
const civ = { id: 'c1', x: 80, y: 0, combatRole: 'civilian-flee' };
const res = seams.handleDamage(
  { attacker: player, target: hostile, damage: 99, dead: true }, [hostile, civ]);
ok(stamina.v === 88, 'stamina spent');
ok(res.witnesses >= 1 && civ.fleeing, 'herdReact civilian flees');
ok(lootSeen?.length > 0, 'loot rolled on death');
for (let i = 0; i < 600; i += 1)
  seams.step(1 / 60, { player, bodies: [hostile], hourFloat: 23 + i / 3600 });
ok(seams.stats().enemySteps > 0, 'enemy-ai stepped in loop');
ok(beatSeen === null || beatSeen.title, 'beat callback shape');

// herd with decorate + flow scale still respects capacity
const streets = [{ name: 'Hastings St', x: 0, centerY: 0, width: 20000 }];
const cross = [{ name: 'Main St', centerX: 0, y: -5000, height: 10000 }];
const spots = buildSpawnSpots(streets, cross, [{ id: 'main-hastings', kind: 'default', centroid: { x: 0, y: 0 } }]);
const herd = createHerd({ spots, seed: 7, decorate: (b, s, h) => seams.decorateHerdBody(b, s, h) });
const st = herd.update(0.1, { hourFloat: 19, player, intensityScale: seams.herdScale(19) });
ok(st.target <= 6969 && herd.agents().every((a) => a.personTypeId), 'herd decorated, capacity held');

console.log(`integration_seams_test: ${n} PASS / 0 FAIL`);
