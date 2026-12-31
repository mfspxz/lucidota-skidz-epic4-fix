// Metal Sparkle Pony Rider tests: mount physics contract,
// companion follow/patrol/sidecar, whinny horn + markers,
// wheelies, quest chain end-to-end, persistence, draw no-throw.
import { createMetalSparkleRider, trikeRide, TRIKE_SIGNAGE, RIDER } from '../client/js/metal-sparkle-rider.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass += 1; } else { fail += 1; console.log('FAIL', name); } };

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const fakePlayer = (x = 0, y = 0) => ({
  x, y, vx: 0, vy: 0, ride: null,
  mount(ride) { if (!ride?.stats) return { ok: false, reason: 'unknown-ride' }; this.ride = ride; return { ok: true, ride }; },
  dismount() { const r = this.ride; this.ride = null; this.vx = 0; this.vy = 0; return r; },
});

// Identity + signage exact.
ok(TRIKE_SIGNAGE === 'CUTESHITTY EAT PUSSY OR DIE BRO', 'signage exact');
ok(RIDER.title.includes('Mulder-boi pirate baby'), 'title carries the halves');
ok(RIDER.barks.length >= 8, 'bark pack');

// Ride object matches Player.mount / v1-rides contract.
const ride = trikeRide();
ok(ride.wheeled === true && ride.stats.topSpeedMps === 9.5, 'trike top speed');
ok(ride.stats.topSpeedPxS === 9.5 * 32 && ride.stats.accelPxS2 === 3.0 * 32, 'px conversions at 32px/m');
ok(ride.stats.topSpeedPxS > 180, 'faster than foot sprint 180px/s');

// Mount starts quest 1, dismount parks trike.
const storage = mem();
const r = createMetalSparkleRider({ x: 0, y: 0, storage });
const p = fakePlayer(r.trike.x, r.trike.y);
ok(r.nearTrike(p.x, p.y), 'near trike at spawn offset');
const e1 = r.toggleMount(p);
ok(r.mounted && p.ride?.id === 'sparkle-trike', 'mounted via Player.mount contract');
ok(e1.type === 'quest-start' && r.state.stage === 'active', 'quest 1 started on first mount');

// Ride 300m: step with player moving east 10m/s for 31s.
p.vx = 320;
for (let i = 0; i < 31 * 10; i += 1) { p.x += 32; r.step(0.1, p); }
ok(r.state.rideMetres >= 300, `ride metres counted (${Math.floor(r.state.rideMetres)})`);
ok(r.state.questIdx === 1 && r.state.stage === 'offer', 'quest 1 complete, quest 2 offered');
ok(r.trail.length > 0 && r.trail.length <= 90, 'sparkle trail spawns, capped');
// Pony in sidecar near player while mounted.
ok(Math.hypot(r.pony.x - p.x, r.pony.y - p.y) < 220, 'pony sidecar follows mounted player');

// Dismount, remount starts quest 2; whinny at 3 markers.
r.toggleMount(p);
ok(!r.mounted && p.ride === null, 'dismount clears ride');
ok(Math.hypot(r.trike.x - p.x, r.trike.y - p.y) < 90, 'trike parked beside player');
p.x = r.trike.x; p.y = r.trike.y;
r.toggleMount(p);
ok(r.quest().id === 'whinny-tour' && r.state.stage === 'active', 'quest 2 active');
ok(r.markers().length === 3, 'whinny markers exposed');
for (const m of r.markers()) {
  p.x = m.x; p.y = m.y; p.vx = 0;
  r.step(0.1, p);
  r.pony.whinnyCooldown = 0;
  r.whinny(p);
}
ok(r.state.totalWhinnies >= 3, 'whinny horn counts');
ok(r.state.questIdx === 2, 'quest 2 complete via horn at markers');
// Whinny cooldown blocks spam.
const before = r.state.totalWhinnies;
ok(r.whinny(p) === null && r.state.totalWhinnies === before, 'whinny cooldown');

// Quest 3: wheelies need speed; ride 800m + 5 wheelies.
r.toggleMount(p); p.x = r.trike.x; p.y = r.trike.y; r.toggleMount(p);
ok(r.quest().id === 'trike-parade', 'quest 3 active');
p.vx = 10; ok(r.wheelie(p) === null, 'no wheelie at crawl');
p.vx = 300;
for (let i = 0; i < 5; i += 1) { r.pony.wheelieT = 0; ok(r.wheelie(p)?.[0].type === 'wheelie', `wheelie ${i + 1}`); }
for (let i = 0; i < 81 * 10; i += 1) { p.x += 32; r.step(0.1, p); }
ok(r.state.questIdx === 3 && r.state.stage === 'done', 'quest chain complete');
ok(r.questProgress().done === true, 'progress reports done');

// Companion follow: dismount, walk away, pony closes distance.
r.toggleMount(p);
r.pony.x = p.x - 600; r.pony.y = p.y;
const d0 = Math.hypot(r.pony.x - p.x, r.pony.y - p.y);
for (let i = 0; i < 60; i += 1) r.step(0.1, p);
ok(Math.hypot(r.pony.x - p.x, r.pony.y - p.y) < d0 - 200, 'pony follows companion-style');
// Call toggles patrol then follow (gallop-in).
ok(r.callPony(p).type === 'mode' && r.state.mode === 'patrol', 'call -> patrol');
const px = r.pony.x;
for (let i = 0; i < 30; i += 1) r.step(0.1, p);
ok(Math.hypot(r.pony.x - px, r.pony.y - p.y) > 10, 'pony patrols');
r.callPony(p);
ok(r.state.mode === 'follow' && Math.hypot(r.pony.x - p.x, r.pony.y - p.y) < 120, 'call -> gallops back');

// Persistence roundtrip + corrupt save.
const r2 = createMetalSparkleRider({ x: 0, y: 0, storage });
ok(r2.state.questIdx === 3 && r2.state.totalWhinnies === r.state.totalWhinnies, 'state persists');
const bad = createMetalSparkleRider({ storage: { getItem: () => '{nope', setItem() {} } });
ok(bad.state.questIdx === 0, 'corrupt save = fresh, never crash');

// Draw no-throw with stub ctx (incl. gradient).
const grad = { addColorStop() {} };
const ctx = new Proxy({}, {
  get: (t, k) => (k === 'createLinearGradient' ? () => grad : () => {}),
  set: () => true,
});
let drew = true;
try { r.draw(ctx, { x: p.x - 400, y: p.y - 300 }, 1.5); } catch (err) { drew = false; console.log(err); }
ok(drew, 'draw no-throw');

console.log(`metal_sparkle_rider: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
