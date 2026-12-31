// integration.js — GOOD LITTLE AGENT seam wiring (2026-12-31).
// Composes today's lanes without owning their systems:
// enemy-ai step/heat/herdReact, weapons damage events,
// combat-feel stamina, loot rolls, herd x city-flows,
// person-types weighted spawner, neighbourhood origins,
// newyear beat triggers, person/newyear bark pool.
// Pure helpers + one controller; all effects via callbacks.
import { createEnemy, stepEnemy, damageEnemy, herdReact, heatStep } from './systems/enemy-ai.js';
import { rollLoot } from './loot.js';
import CITY_FLOWS from '../data/city-flows.json' with { type: 'json' };
import PERSON_TYPES from '../data/person-types.json' with { type: 'json' };
import NEIGHBOURHOODS from '../data/neighbourhoods.json' with { type: 'json' };
import NEWYEAR from '../data/newyear-event.json' with { type: 'json' };

export const INTEGRATION_DIALS = Object.freeze({
  flowCap: 4,            // herd multiplier ceiling (BC Place x4)
  maxAttackers: 4,       // combat-feel group aggro cap
  staminaPerSwing: 12,
  hostileWindowS: 20,    // player counts hostile after attacking
  heatBurstWindowS: 1.0, // one swing hitting N bodies = ONE heat/stamina event (dogfood: 4 hits = instant heat 5)
  playerIFrameS: 0.45,   // min seconds between player damage events (dogfood: 3 melee = 27dps melt, 30/30 deaths)
});

const hourIn = (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b);
function weightedPick(items, weightOf, rng) {
  let total = 0; for (const i of items) total += Math.max(0, weightOf(i));
  if (!total) return null;
  let r = rng() * total;
  for (const i of items) { r -= Math.max(0, weightOf(i)); if (r <= 0) return i; }
  return items[items.length - 1];
}

// --- herd x city-flows ---------------------------------------
// Per composition spec in city-flows.json: product of active
// flow multipliers gating the zone, capped. A flow's strength
// interpolates its multiplierRange by hourly x seasonal curve.
export function flowMultiplier(flows, zoneId, hour = 12, month = 0, cap = INTEGRATION_DIALS.flowCap) {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  let product = 1; const active = [];
  for (const f of flows || []) {
    if (zoneId && !f.gateZones?.includes(zoneId)) continue;
    const curve = (f.hourlyCurve24?.[h] ?? 0) * (f.seasonalCurve12?.[month % 12] ?? 1);
    const [lo, hi] = f.spawn?.multiplierRange ?? [1, 1];
    const m = lo + (hi - lo) * Math.min(1, curve);
    if (m > 1.01) { product *= m; active.push(f.id); }
  }
  return { multiplier: Math.min(cap, Math.round(product * 1000) / 1000), active };
}
// Global herd scale: mean zone multiplier, softened so the
// 6969 capacity stays a ceiling, not a suggestion.
export function herdFlowScale(flows, hour = 12, month = 0) {
  const zones = [...new Set((flows || []).flatMap((f) => f.gateZones || []))];
  if (!zones.length) return 1;
  const mean = zones.reduce((s, z) => s + flowMultiplier(flows, z, hour, month).multiplier, 0) / zones.length;
  return Math.round((1 + (mean - 1) * 0.5) * 1000) / 1000;
}

// --- person-types weighted spawner + origins + barks ---------
export function pickPersonType(types, { zoneId = null, hour = 12, rng = Math.random } = {}) {
  const pool = (types || []).filter((t) =>
    (!zoneId || t.zones?.includes(zoneId)) && hourIn(hour, t.schedule?.activeHours ?? [0, 24]));
  const fallback = pool.length ? pool : (types || []);
  return weightedPick(fallback, (t) =>
    (t.weight ?? 1) * (t.schedule?.peakHours?.includes(Math.floor(hour)) ? 2 : 1), rng);
}
export function pickOrigin(hoods, { hour = 12, rng = Math.random } = {}) {
  return weightedPick(hoods || [], (n) =>
    (n.dtesFlow?.spawnOriginWeight ?? 0) *
    (n.dtesFlow?.peakArrivalHours?.includes(Math.floor(hour)) ? 1.5 : 1), rng);
}
export function barkPool(types, newyear = NEWYEAR) {
  return [...(types || []).flatMap((t) => t.barks || []), ...(newyear?.barks || [])];
}
export function barkFor(personType, rng = Math.random, newyear = NEWYEAR, hour = 12) {
  // NYE window 23:00-00:30 mixes event barks into street barks.
  const nye = hour >= 23 || hour < 0.5;
  if (nye && newyear?.barks?.length && rng() < 0.35)
    return newyear.barks[Math.floor(rng() * newyear.barks.length)];
  const b = personType?.barks || [];
  return b.length ? b[Math.floor(rng() * b.length)] : null;
}

// --- newyear beat triggers -----------------------------------
// Beats carry "HH:MM" in trigger text; window wraps midnight.
// Minutes are minutes-of-day; due = crossed since prev, unfired.
export function beatMinute(beat) {
  const m = /(\d{1,2}):(\d{2})/.exec(beat?.trigger || '');
  return m ? (+m[1]) * 60 + (+m[2]) : null;
}
export function beatsDue(beats, prevMin, nowMin, fired = new Set()) {
  const norm = (x) => ((x % 1440) + 1440) % 1440;
  const p = norm(prevMin), n = norm(nowMin);
  const crossed = (t) => (p <= n ? t > p && t <= n : t > p || t <= n);
  return (beats || []).filter((b) => {
    const t = beatMinute(b);
    return t !== null && !fired.has(b.id) && crossed(t);
  });
}

// --- controller ----------------------------------------------
const HOSTILE_PIG = {
  'hostile-law': 'street-cop', 'hostile-security': 'mallpig',
  'hostile-hustler': 'skid', 'hostile-dealer': 'skid', 'hostile-bouncer': 'suit-guy',
};
export function createIntegration({
  flows = CITY_FLOWS.flows, types = PERSON_TYPES.types,
  hoods = NEIGHBOURHOODS.neighbourhoods, newyear = NEWYEAR,
  rng = Math.random, onBeat = null, onLoot = null,
  onPlayerDamage = null, stamina = null, playerRef = null,
} = {}) {
  const enemies = new Map(); // bodyId -> enemy actor
  const firedBeats = new Set();
  let heat = { level: 0, score: 0 };
  let hostileUntil = -Infinity; let clockS = 0; let prevMin = null; let lastBurstS = -Infinity; let lastPlayerHitS = -Infinity;
  const stats = { enemySteps: 0, enemyAttacks: 0, lootRolls: 0, beatsFired: 0, herdReactions: 0 };

  function decorateHerdBody(body, spot, hour = 12) {
    const pt = pickPersonType(types, { zoneId: spot?.zoneId, hour, rng });
    const origin = pickOrigin(hoods, { hour, rng });
    if (pt) {
      body.personTypeId = pt.id; body.type = pt.procRole || body.type;
      body.combatRole = pt.combat?.role; body.lootTable = pt.combat?.lootTable;
      body.bark = barkFor(pt, rng, newyear, hour);
      body.speed = (pt.herd?.speedMps ?? 1.2) * 32;
      const v = Math.hypot(body.vx, body.vy) || 1;
      body.vx = body.vx / v * body.speed; body.vy = body.vy / v * body.speed;
    }
    if (origin) { body.originId = origin.id; body.originName = origin.name; }
    return body;
  }

  // Weapons onDamage event -> stamina, enemy stagger, herd
  // reaction, heat, loot-on-death. Returns summary for HUD.
  function handleDamage(e, bodies = []) {
    if (!e?.target) return null;
    const burst = clockS - lastBurstS < INTEGRATION_DIALS.heatBurstWindowS;
    if (playerRef && e.attacker === playerRef) {
      hostileUntil = clockS + INTEGRATION_DIALS.hostileWindowS;
      if (stamina && !burst) stamina.spend(INTEGRATION_DIALS.staminaPerSwing);
    }
    if (!burst) lastBurstS = clockS;
    const actor = enemies.get(e.target.id);
    if (actor) enemies.set(e.target.id, damageEnemy(actor, e.damage || 0));
    const kind = e.dead ? 'death' : 'attack';
    const react = herdReact(
      bodies.filter((b) => b !== e.target).map((b) => ({
        ...b, civilian: !String(b.combatRole || '').startsWith('hostile'),
        faction: String(b.combatRole || '').startsWith('hostile') ? 'HARASSERS' : 'CIVILIAN',
        state: b.state || 'PATROL',
      })),
      { x: e.target.x, y: e.target.y, kind, faction: 'HARASSERS' });
    stats.herdReactions += 1;
    for (const a of react.actors) if (a.state === 'FLEE') {
      const body = bodies.find((b) => b.id === a.id);
      if (body && body !== playerRef) body.fleeing = true;
    }
    if (!burst || kind === 'death') heat = heatStep(heat, { witnesses: react.witnesses, kind });
    let drops = null;
    if (e.dead && e.target !== playerRef) {
      drops = rollLoot({ role: e.target.lootTable || e.target.type || 'generic', rng });
      stats.lootRolls += 1;
      if (onLoot) onLoot(drops, e.target);
    }
    return { witnesses: react.witnesses, heat: heat.level, drops };
  }

  // Per-frame: step hostile bodies through enemy-ai (capped
  // attackers), decay heat, fire newyear beats on clock cross.
  function step(dt, { player, bodies = [], hourFloat = 12 } = {}) {
    clockS += dt;
    const hostile = bodies.filter((b) =>
      !b.dead && HOSTILE_PIG[b.combatRole] &&
      Math.hypot(b.x - player.x, b.y - player.y) < 900);
    let attackers = 0;
    for (const body of hostile) {
      if (!enemies.has(body.id))
        enemies.set(body.id, createEnemy(HOSTILE_PIG[body.combatRole],
          { x: body.x, y: body.y }, { id: body.id, hour: hourFloat }));
      let actor = enemies.get(body.id);
      actor = { ...actor, x: body.x, y: body.y, hp: body.hp ?? body.health ?? actor.hp };
      const { actor: next, action } = stepEnemy(actor, {
        player: { ...player, hostile: clockS < hostileUntil },
        dtMs: dt * 1000, rng, heatLevel: heat.level,
      });
      enemies.set(body.id, next); stats.enemySteps += 1;
      body.x = next.x; body.y = next.y; body.aiState = next.state;
      if (action?.type === 'attack' && attackers < INTEGRATION_DIALS.maxAttackers) {
        attackers += 1; stats.enemyAttacks += 1;
        if (rng() < action.hitChance && onPlayerDamage &&
            clockS - lastPlayerHitS >= INTEGRATION_DIALS.playerIFrameS) {
          lastPlayerHitS = clockS;
          onPlayerDamage(action.damage, body);
        }
      }
    }
    heat = heatStep(heat, null, dt * 1000);
    const nowMin = hourFloat * 60;
    if (prevMin !== null) {
      for (const beat of beatsDue(newyear?.eventBeats, prevMin, nowMin, firedBeats)) {
        firedBeats.add(beat.id); stats.beatsFired += 1;
        if (onBeat) onBeat(beat);
      }
    }
    prevMin = nowMin;
    return { heat: heat.level, enemies: enemies.size, attackers };
  }

  return {
    decorateHerdBody, handleDamage, step,
    // Duo cops (Sparkle Pony aura / Hobo alley tip) shed heat.
    deescalate(amount = 1) {
      const before = heat.level;
      heat = { score: Math.max(0, heat.score - amount), level: 0 };
      heat.level = Math.min(5, Math.floor(heat.score));
      return before - heat.level;
    },
    herdScale: (hour, month = 11) => herdFlowScale(flows, hour, month),
    flowAt: (zoneId, hour, month = 11) => flowMultiplier(flows, zoneId, hour, month),
    stats: () => ({ ...stats, heat: heat.level, firedBeats: [...firedBeats] }),
  };
}
export default createIntegration;
