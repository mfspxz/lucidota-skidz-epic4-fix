// Enemy AI — combat behaviour layer (COMBAT WAVE, 2026-12-31).
// Pure functions over plain actor objects; no rendering, no
// globals, rng injected. Integrates by interface only:
//   - roster/roles from systems/pigs.js (factions are roles,
//     parody; identity never enters — same invariant as pigs)
//   - population/herd bodies: any {id,x,y,role?,faction?} works
//   - heat reads factions.patrolPressure shape {level,...}
// States: PATROL CHASE ATTACK FLEE STAGGER DEAD (+ civilian
// FLEE/COWER via herdReact). Weapons: melee/ranged/throwing
// are data {kind,range,cooldownMs,damage}; the weapons lane
// owns the catalogue, this lane owns when they're used.

import { pigById, escalationChain } from './pigs.js';

export const ENEMY_STATES = Object.freeze(
  ['PATROL', 'CHASE', 'ATTACK', 'FLEE', 'STAGGER', 'DEAD']);
export const ENEMY_TRANSITIONS = Object.freeze({
  PATROL: Object.freeze({ aggro: 'CHASE', hurt: 'STAGGER', killed: 'DEAD' }),
  CHASE: Object.freeze({ 'in-range': 'ATTACK', 'lost-target': 'PATROL', hurt: 'STAGGER', rout: 'FLEE', killed: 'DEAD' }),
  ATTACK: Object.freeze({ 'out-of-range': 'CHASE', hurt: 'STAGGER', rout: 'FLEE', killed: 'DEAD' }),
  FLEE: Object.freeze({ escaped: 'PATROL', hurt: 'STAGGER', killed: 'DEAD' }),
  STAGGER: Object.freeze({ recovered: 'CHASE', rout: 'FLEE', killed: 'DEAD' }),
  DEAD: Object.freeze({}),
});
export function enemyTransition(state, event) {
  return ENEMY_TRANSITIONS[state]?.[event] ?? null;
}

// Difficulty by zone kind + hour. Night streets harder, transit
// watched, shelter/outreach zones enemies hesitate (aggro down).
export const ZONE_DIFFICULTY = Object.freeze({
  dtes: 1.2, streets: 1.0, alley: 1.3, downtown: 0.9, bar: 1.1,
  skytrain: 0.8, station: 0.8, mall: 0.7, park: 0.9, shelter: 0.5,
  market: 0.85, construction: 1.0, port: 1.25, 'rail-yard': 1.2,
});
export function difficultyFor(zoneKind = 'streets', hour = 12) {
  const zone = ZONE_DIFFICULTY[zoneKind] ?? 1.0;
  const night = (hour >= 22 || hour < 5) ? 1.25 : hour >= 18 ? 1.1 : 1.0;
  return Math.round(zone * night * 100) / 100;
}

// Weapon assignment by roster role/tier — data, overridable.
export function weaponFor(pig) {
  if (!pig) return { kind: 'melee', range: 28, cooldownMs: 700, damage: 6, name: 'fists' };
  if (pig.id === 'swatpig' || pig.id === 'greenpig')
    return { kind: 'ranged', range: 260, cooldownMs: 900, damage: 14, name: 'service carbine (parody)' };
  if (pig.kind !== 'harasser' && pig.tier >= 2)
    return { kind: 'ranged', range: 200, cooldownMs: 1100, damage: 10, name: 'sidearm (parody)' };
  if (pig.kind === 'harasser' && pig.tier >= 2)
    return { kind: 'throwing', range: 130, cooldownMs: 1000, damage: 7, name: 'thrown bottle' };
  return { kind: 'melee', range: 30, cooldownMs: 650, damage: 7, name: 'baton/fists' };
}

export function createEnemy(pigId, pos = {}, opts = {}) {
  const pig = pigById(pigId);
  const tier = pig?.tier ?? 1;
  const diff = difficultyFor(opts.zoneKind, opts.hour);
  const maxHp = Math.round((30 + tier * 18) * diff);
  return {
    id: opts.id ?? `enemy-${pigId}`, pigId, role: pig?.id ?? 'street-cop',
    faction: pig?.kind === 'harasser' ? 'HARASSERS' : 'LAW',
    x: pos.x ?? 0, y: pos.y ?? 0, home: { x: pos.x ?? 0, y: pos.y ?? 0 },
    hp: maxHp, maxHp, tier, state: 'PATROL', stateMs: 0,
    weapon: opts.weapon ?? weaponFor(pig),
    aggroRadius: Math.round((110 + tier * 25) * diff),
    leashRadius: 420, speed: 55 + tier * 9, morale: 0.35 + tier * 0.12,
    cooldownMs: 0, alertedBy: null, difficulty: diff,
  };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const toward = (a, b, speed, dt) => {
  const d = dist(a, b) || 1, step = speed * dt / 1000;
  return { dx: (b.x - a.x) / d * step, dy: (b.y - a.y) / d * step };
};

// One AI tick. ctx: {player:{x,y,hostile?}, dtMs, rng?, heatLevel?}
// Returns {actor (mutated copy fields), move:{dx,dy}, action}
// action: null | {type:'attack',weapon,damage} | {type:'shout'} etc.
export function stepEnemy(actor, ctx) {
  const a = { ...actor, home: { ...actor.home } };
  const dt = ctx.dtMs ?? 100, rng = ctx.rng ?? Math.random;
  const player = ctx.player;
  a.stateMs += dt; a.cooldownMs = Math.max(0, a.cooldownMs - dt);
  let move = { dx: 0, dy: 0 }, action = null;
  if (a.state === 'DEAD') return { actor: a, move, action };
  if (a.hp <= 0) { a.state = 'DEAD'; return { actor: a, move, action: { type: 'died' } }; }
  const d = player ? dist(a, player) : Infinity;
  const heatBoost = 1 + (ctx.heatLevel ?? 0) * 0.15;

  switch (a.state) {
    case 'PATROL': {
      // wander home radius; aggro on proximity or hostile player
      if (player && d <= a.aggroRadius * heatBoost && (player.hostile || a.alertedBy)) {
        a.state = 'CHASE'; a.stateMs = 0; action = { type: 'shout', bark: 'aggro' };
      } else if (rng() < 0.02) {
        const t = { x: a.home.x + (rng() - 0.5) * 160, y: a.home.y + (rng() - 0.5) * 160 };
        move = toward(a, t, a.speed * 0.4, dt);
      }
      break;
    }
    case 'CHASE': {
      if (!player || d > a.leashRadius) { a.state = 'PATROL'; a.alertedBy = null; break; }
      if (a.hp / a.maxHp < 1 - a.morale && a.tier <= 1) { a.state = 'FLEE'; break; }
      if (d <= a.weapon.range) { a.state = 'ATTACK'; a.stateMs = 0; }
      else move = toward(a, player, a.speed, dt);
      break;
    }
    case 'ATTACK': {
      if (!player || d > a.weapon.range * 1.25) { a.state = 'CHASE'; break; }
      if (a.hp / a.maxHp < 1 - a.morale && a.tier <= 1) { a.state = 'FLEE'; break; }
      // ranged/throwing keep distance band
      if (a.weapon.kind !== 'melee' && d < a.weapon.range * 0.35)
        move = toward(player, a, a.speed * 0.7, dt);
      if (a.cooldownMs === 0) {
        a.cooldownMs = a.weapon.cooldownMs;
        action = { type: 'attack', weapon: a.weapon, damage: a.weapon.damage,
          hitChance: a.weapon.kind === 'melee' ? 0.85 : a.weapon.kind === 'throwing' ? 0.6 : 0.7 };
      }
      break;
    }
    case 'FLEE': {
      if (player) move = toward(player, a, a.speed * 1.3, dt);
      if (!player || d > a.leashRadius) { a.state = 'PATROL'; a.alertedBy = null; }
      break;
    }
    case 'STAGGER': {
      if (a.stateMs >= 450) {
        a.state = (a.hp / a.maxHp < 1 - a.morale && a.tier <= 1) ? 'FLEE' : 'CHASE';
        a.stateMs = 0;
      }
      break;
    }
  }
  a.x += move.dx; a.y += move.dy;
  return { actor: a, move, action };
}

// Apply damage: stagger on hit, death at 0, morale rout check.
export function damageEnemy(actor, amount, source = 'player') {
  const a = { ...actor, hp: Math.max(0, actor.hp - amount), alertedBy: source };
  if (a.hp <= 0) a.state = 'DEAD';
  else if (amount >= 8 || actor.state === 'PATROL') { a.state = 'STAGGER'; a.stateMs = 0; }
  else if (a.state === 'PATROL') a.state = 'CHASE';
  return a;
}

// Herd/group reaction to a combat event at (x,y):
// civilians flee, same-faction allies aggro (alertedBy), other
// enemies watch. Witnesses counted for heat. Pure: returns new
// actor list + witness count; positions untouched (movement is
// stepEnemy / herd lane's job).
export function herdReact(actors, event) {
  // event: {x,y,radius?,kind:'attack'|'death'|'gunshot', faction?}
  const radius = event.radius ?? (event.kind === 'gunshot' ? 380 : 220);
  let witnesses = 0;
  const out = actors.map((actor) => {
    const d = dist(actor, event);
    if (d > radius || actor.state === 'DEAD') return actor;
    witnesses++;
    if (actor.civilian || !actor.faction || actor.faction === 'CIVILIAN')
      return { ...actor, state: 'FLEE', alertedBy: 'combat-nearby' };
    if (event.faction && actor.faction === event.faction && actor.state === 'PATROL')
      return { ...actor, state: 'CHASE', alertedBy: 'ally-attacked' };
    return actor;
  });
  return { actors: out, witnesses };
}

// Heat/wanted escalation: witnessed violence raises heat 0..5;
// decays over time unseen. Level maps to who arrives next via
// pigs escalationChain(domain) — tier ladder, SWAT last.
export function heatStep(heat, event, dtMs = 0) {
  let level = heat?.level ?? 0, score = heat?.score ?? 0;
  if (event?.witnesses > 0) score += Math.min(3, event.witnesses * 0.5) +
    (event.kind === 'death' ? 3 : event.kind === 'gunshot' ? 2 : 1);
  if (dtMs > 0 && !event?.witnesses) score = Math.max(0, score - dtMs / 20000);
  // Cap score just under 6: unbounded score made decay a lie
  // (playthrough-2: 8 witnessed deaths = score 48, 60s unseen
  // decayed only to 45 — heat effectively permanent).
  score = Math.min(5.99, score);
  level = Math.min(5, Math.floor(score));
  return { level, score: Math.round(score * 100) / 100 };
}
export function respondersFor(domain, heatLevel) {
  const chain = escalationChain(domain);
  return chain.filter((p) => p.tier <= heatLevel + 2).map((p) => p.id);
}

export const ENEMY_AI_DIALS = Object.freeze({
  states: ENEMY_STATES, transitions: ENEMY_TRANSITIONS,
  zoneDifficulty: ZONE_DIFFICULTY,
});
export default { createEnemy, stepEnemy, damageEnemy, herdReact, heatStep, respondersFor, difficultyFor, weaponFor };
