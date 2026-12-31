// herd.js — vectored directional herd traffic (2026-12-31).
// 674 sidewalk spawn spots derived from the real DTES street
// grid (9 avenues x 16 cross streets, OSM-corrected specs in
// map.js), each assigned to its nearest dealt zone (79 zones).
// Spots carry a lane vector: sidewalk lanes run with the street,
// crosswalk desire lines cut intersections diagonally, transit
// spots pulse on the quarter hour. Population ebbs/flows on a
// time-of-day intensity curve; total capacity 6,969 extra
// spawns. LOD: near player = full agents (drawn, census),
// mid = simple movers, far = statistical flow counters only —
// 6,969 people never means 6,969 simulated objects.
// Deterministic seeded RNG by default; entropy seed on request
// (crypto.getRandomValues) for real-random neighbourhoods.
// Bodies carry type + artSeed so RealArt sprites/clothes apply.

import { slopeSpeedFactor } from './elevation.js';

export const HERD_DIALS = {
  spotCount: 674,
  capacity: 6969,
  nearRadiusPx: 6000,      // full agents + census (187.5 m)
  midRadiusPx: 16000,      // simple movers, drawn if in view
  nearCap: 360,
  midCap: 1400,
  walkMps: [0.9, 1.7],     // real pedestrian band
  pxPerM: 32,
  groupWeights: [0.55, 0.30, 0.15], // 1 / 2 / 3 per spot-group
};

// Time-of-day intensity 0..1: DTES ebb/flow. Night floor never
// zero (the block never fully empties), morning build, midday
// plateau, evening peak, late-night bar spill shoulder.
const CURVE = [
  [0, 0.34], [3, 0.16], [5, 0.14], [7, 0.38], [9, 0.62],
  [12, 0.78], [15, 0.82], [17, 0.95], [19, 1.0], [21, 0.88],
  [23, 0.62], [24, 0.34],
];
export function herdIntensity(hourFloat) {
  const h = ((hourFloat % 24) + 24) % 24;
  for (let i = 0; i < CURVE.length - 1; i += 1) {
    const [h0, v0] = CURVE[i]; const [h1, v1] = CURVE[i + 1];
    if (h >= h0 && h <= h1) return v0 + (v1 - v0) * ((h - h0) / (h1 - h0));
  }
  return 0.3;
}
// Transit pulse: quarter-hour arrivals dump a platoon.
export function transitPulse(minuteFloat) {
  const m = ((minuteFloat % 15) + 15) % 15;
  return Math.exp(-(m * m) / 2.2); // 1 at arrival, ~0 by +4 min
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function entropySeed() {
  try {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] >>> 0;
  } catch { return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0; }
}

const TYPE_BY_KIND = {
  'merch-blanket': ['vendor', 'regular', 'regular', 'student'],
  'native-block': ['regular', 'outreach', 'grandmother'],
  benches: ['regular', 'regular', 'dealer'],
  'nw-corner': ['regular', 'vendor', 'student'],
  default: ['regular', 'regular', 'regular', 'student', 'vendor', 'grandmother', 'mutant'],
};

// Build exactly dials.spotCount spots from the street network:
// intersections (crosswalk desire lines), segment points on
// both sidewalk lanes of every avenue/cross street, allocated
// proportional to segment length. Each spot: position, unit
// lane vector, zone (nearest centroid), capacity weight.
export function buildSpawnSpots(streets, crossStreets, zones, dials = HERD_DIALS) {
  const candidates = [];
  const laneOff = 5.5 * dials.pxPerM; // sidewalk, off the asphalt
  for (const a of streets) {
    for (const c of crossStreets) {
      // Desire line: diagonal across the intersection.
      candidates.push({ x: c.centerX, y: a.centerY, vx: 0.7071, vy: 0.7071,
        kind: 'crosswalk', street: `${a.name} / ${c.name}`, w: 3 });
      candidates.push({ x: c.centerX, y: a.centerY, vx: -0.7071, vy: 0.7071,
        kind: 'crosswalk', street: `${a.name} / ${c.name}`, w: 3 });
    }
  }
  const seg = (x0, y0, x1, y1, name, kind) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.round(len / (55 * dials.pxPerM)));
    const ux = (x1 - x0) / len; const uy = (y1 - y0) / len;
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n;
      for (const side of [1, -1]) {
        candidates.push({
          x: x0 + (x1 - x0) * t - uy * laneOff * side,
          y: y0 + (y1 - y0) * t + ux * laneOff * side,
          vx: ux * side, vy: uy * side, // right-hand sidewalk flow
          kind, street: name, w: kind === 'transit' ? 4 : 1,
        });
      }
    }
  };
  for (const a of streets) {
    seg(a.x, a.centerY, a.x + a.width, a.centerY, a.name,
      /Hastings|Georgia/.test(a.name) ? 'transit' : 'sidewalk');
  }
  for (const c of crossStreets) {
    seg(c.centerX, c.y, c.centerX, c.y + c.height, c.name,
      /Main|Clark|Cambie/.test(c.name) ? 'transit' : 'sidewalk');
  }
  // Deterministic stride sample down to exactly spotCount,
  // weighted kinds kept first so crosswalks/transit survive.
  candidates.sort((p, q) => q.w - p.w);
  const picked = [];
  const stride = candidates.length / dials.spotCount;
  const seen = new Set();
  for (let i = 0; picked.length < dials.spotCount && i < candidates.length * 2; i += 1) {
    const idx = Math.floor(i * stride) % candidates.length;
    if (seen.has(idx)) continue;
    seen.add(idx); picked.push(candidates[idx]);
  }
  // Zone assignment + capacity weights summing to capacity.
  const totalW = picked.reduce((s, p) => s + p.w, 0);
  let assigned = 0;
  return picked.map((p, i) => {
    let zone = null; let best = Infinity;
    for (const z of zones || []) {
      const d = (z.centroid.x - p.x) ** 2 + (z.centroid.y - p.y) ** 2;
      if (d < best) { best = d; zone = z; }
    }
    const cap = i === picked.length - 1
      ? dials.capacity - assigned
      : Math.max(1, Math.round(dials.capacity * p.w / totalW));
    assigned += cap;
    return { id: `spot-${i}`, ...p, zoneId: zone?.id || 'open-street',
      zoneKind: zone?.kind || 'default', capacity: cap };
  });
}

export function createHerd({ spots, seed = 20261231, entropy = false, dials = HERD_DIALS, decorate = null } = {}) {
  const rng = mulberry32(entropy ? entropySeed() : seed);
  const agents = [];       // pooled simulated bodies (near+mid)
  const zoneFlow = new globalThis.Map(); // far statistical counts
  let nextId = 1; let spawnedTotal = 0; let despawnedTotal = 0;
  let target = 0; let statistical = 0;

  function spawnGroup(spot, hourFloat) {
    const roll = rng();
    const size = roll < dials.groupWeights[0] ? 1
      : roll < dials.groupWeights[0] + dials.groupWeights[1] ? 2 : 3;
    const types = TYPE_BY_KIND[spot.zoneKind] || TYPE_BY_KIND.default;
    const made = [];
    for (let i = 0; i < size; i += 1) {
      const speed = (dials.walkMps[0] + rng() * (dials.walkMps[1] - dials.walkMps[0])) * dials.pxPerM;
      const jitter = (rng() - 0.5) * 0.35; // heading spread, rad
      const cos = Math.cos(jitter); const sin = Math.sin(jitter);
      const vx = (spot.vx * cos - spot.vy * sin) * speed;
      const vy = (spot.vx * sin + spot.vy * cos) * speed;
      const body = {
        id: `herd-${nextId++}`, type: types[Math.floor(rng() * types.length)],
        x: spot.x + (rng() - 0.5) * 40, y: spot.y + (rng() - 0.5) * 40,
        vx, vy, speed, spotId: spot.id, zoneId: spot.zoneId,
        laneVx: spot.vx, laneVy: spot.vy,
        facing: Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up'),
        artSeed: Math.floor(rng() * 1e9),
        life: 240 + rng() * 900, // px of travel before recycle
        travelled: 0, groupSize: size, bornHour: hourFloat,
        source: 'herd',
      };
      if (decorate) decorate(body, spot, hourFloat);
      agents.push(body); made.push(body); spawnedTotal += 1;
    }
    return made;
  }

  // Weighted spot pick near a point (near/mid LOD), else anywhere.
  function pickSpot(player, radius) {
    let pool = spots;
    if (player && radius) {
      pool = spots.filter((s) => Math.hypot(s.x - player.x, s.y - player.y) <= radius);
      if (!pool.length) pool = spots;
    }
    let total = 0; for (const s of pool) total += s.capacity;
    let r = rng() * total;
    for (const s of pool) { r -= s.capacity; if (r <= 0) return s; }
    return pool[pool.length - 1];
  }

  function update(dt, { hourFloat = 12, player = null, intensityScale = 1 } = {}) {
    const intensity = Math.min(1, herdIntensity(hourFloat) * intensityScale);
    const pulse = 1 + 0.35 * transitPulse(hourFloat * 60);
    target = Math.min(dials.capacity, Math.round(dials.capacity * intensity * pulse));
    // Simulated share: near full + mid simple; rest statistical.
    const simCap = dials.nearCap + dials.midCap;
    const simTarget = Math.min(simCap, target);
    statistical = Math.max(0, target - agents.length);
    // Spawn toward simTarget in 1-3 groups, budget per tick.
    let budget = 90;
    while (agents.length < simTarget && budget-- > 0) {
      const near = agents.length < dials.nearCap;
      spawnGroup(pickSpot(player, near ? dials.nearRadiusPx : dials.midRadiusPx), hourFloat);
    }
    // Ebb: retire farthest/oldest when over target.
    while (agents.length > simTarget) { agents.pop(); despawnedTotal += 1; }
    // Move along lane vectors; recycle at life end (despawn at
    // destination, respawn keeps population ebbing/flowing).
    for (let i = agents.length - 1; i >= 0; i -= 1) {
      const a = agents[i];
      // Real slope: uphill herd slows, downhill quickens
      // (same physics as player/bike; factor 1 pre-grid).
      const sf = slopeSpeedFactor(a.x, a.y, a.vx, a.vy);
      a.x += a.vx * sf * dt; a.y += a.vy * sf * dt;
      a.travelled += a.speed * sf * dt;
      if (a.travelled >= a.life) {
        agents.splice(i, 1); despawnedTotal += 1;
        if (agents.length < simTarget) {
          spawnGroup(pickSpot(player, dials.midRadiusPx), hourFloat);
        }
      }
    }
    // Far statistical flow per zone (counters, no objects).
    zoneFlow.clear();
    const farShare = statistical / Math.max(1, dials.capacity);
    for (const s of spots) {
      const n = Math.round(s.capacity * farShare * intensity);
      if (n) zoneFlow.set(s.zoneId, (zoneFlow.get(s.zoneId) || 0) + n);
    }
    return stats(hourFloat);
  }

  function bodiesNear(player, radius = dials.nearRadiusPx) {
    if (!player) return agents.slice(0, dials.nearCap);
    return agents.filter((a) => Math.hypot(a.x - player.x, a.y - player.y) <= radius);
  }
  function stats(hourFloat = 12) {
    return {
      spots: spots.length, capacity: dials.capacity, target,
      simulated: agents.length, statistical,
      totalPopulation: agents.length + statistical,
      spawnedTotal, despawnedTotal,
      intensity: herdIntensity(hourFloat),
      zonesFlowing: zoneFlow.size,
      zoneFlow: Object.fromEntries(zoneFlow),
    };
  }
  return { update, bodiesNear, stats, agents: () => agents, spots };
}
