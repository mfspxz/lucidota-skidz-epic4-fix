// weapons.js — COMBAT WAVE: functional weapons for SkidZ.
//
// Census first (2026-12-31): no weapon/combat system existed.
// Health lives on Player.stats.health + systems/effects.js
// receiveDamage (the lethal-damage door); enemies are data in
// systems/pigs.js; bodies come from Entities.populationBodies().
// This module extends that shape, duplicates none of it: pure
// mechanics + a draw helper, host wires input/update/draw.
//
// Player AND enemy usable: any actor {x,y,facing|angle,hp?,
// stats?.health} can hold a loadout and swing/throw. Damage
// lands on target.hp, target.health, or target.stats.health
// (whichever the body carries); the host's lethal door stays
// authoritative for the player via the onDamage callback.

export const WEAPON_DIALS = Object.freeze({
  pickupRadiusPx: 26,
  bodyRadiusPx: 10,
  staggerSeconds: 0.35,
  knockbackPxPerSec: 190,
  knockbackDecay: 8, // 1/s exponential
  projectileGravity: 0, // top-down street, knives fly flat
  groundWeaponTtlS: 600,
});

export const WEAPONS = Object.freeze({
  fists: Object.freeze({
    id: 'fists', name: 'Fists', kind: 'melee', damage: 6,
    rangePx: 30, arcDeg: 80, swingS: 0.22, cooldownS: 0.32,
    knockback: 0.6, stagger: 0.5, durability: Infinity,
    color: '#d8a077', glyph: '✊',
  }),
  pipe: Object.freeze({
    id: 'pipe', name: 'Lead Pipe', kind: 'melee', damage: 14,
    rangePx: 44, arcDeg: 100, swingS: 0.3, cooldownS: 0.5,
    knockback: 1.4, stagger: 1, durability: 40,
    color: '#9aa3ad', glyph: '🔩',
  }),
  bat: Object.freeze({
    id: 'bat', name: 'Baseball Bat', kind: 'melee', damage: 18,
    rangePx: 50, arcDeg: 110, swingS: 0.36, cooldownS: 0.62,
    knockback: 2, stagger: 1.3, durability: 30,
    color: '#c49a5c', glyph: '🏏',
  }),
  knife: Object.freeze({
    id: 'knife', name: 'Knife', kind: 'melee', damage: 16,
    rangePx: 34, arcDeg: 60, swingS: 0.18, cooldownS: 0.34,
    knockback: 0.4, stagger: 0.8, durability: 25, bleed: 2,
    color: '#cfd6dd', glyph: '🔪',
  }),
  throwing_knife: Object.freeze({
    id: 'throwing_knife', name: 'Throwing Knife', kind: 'thrown',
    damage: 20, rangePx: 34, arcDeg: 60, swingS: 0.18,
    cooldownS: 0.45, knockback: 0.5, stagger: 0.9,
    durability: 1, projectileSpeed: 520, projectileRangePx: 340,
    bleed: 3, color: '#e8edf2', glyph: '🗡️',
  }),
  bottle: Object.freeze({
    id: 'bottle', name: 'Bottle', kind: 'thrown', damage: 10,
    rangePx: 32, arcDeg: 70, swingS: 0.24, cooldownS: 0.5,
    knockback: 0.8, stagger: 1, durability: 1,
    projectileSpeed: 420, projectileRangePx: 260, shatter: true,
    color: '#5f9e6e', glyph: '🍾',
  }),
  brick: Object.freeze({
    id: 'brick', name: 'Brick', kind: 'thrown', damage: 15,
    rangePx: 30, arcDeg: 70, swingS: 0.3, cooldownS: 0.6,
    knockback: 1.6, stagger: 1.4, durability: 1,
    projectileSpeed: 380, projectileRangePx: 220,
    color: '#a5503c', glyph: '🧱',
  }),
  slingshot: Object.freeze({
    id: 'slingshot', name: 'Slingshot', kind: 'ranged', damage: 8,
    rangePx: 0, arcDeg: 0, swingS: 0.2, cooldownS: 0.55,
    knockback: 0.3, stagger: 0.4, durability: 60, ammo: 'pebble',
    projectileSpeed: 640, projectileRangePx: 420,
    color: '#8a6a45', glyph: '🎯',
  }),
});

const FACING_ANGLE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

export function actorAngle(actor) {
  if (Number.isFinite(actor?.angle)) return actor.angle;
  return FACING_ANGLE[actor?.facing] ?? Math.PI / 2;
}

function healthRef(target) {
  if (target?.stats && Number.isFinite(target.stats.health)) return ['stats', 'health'];
  if (Number.isFinite(target?.hp)) return [null, 'hp'];
  if (Number.isFinite(target?.health)) return [null, 'health'];
  return null;
}
export function targetHealth(target) {
  const ref = healthRef(target);
  if (!ref) return null;
  return ref[0] ? target[ref[0]][ref[1]] : target[ref[1]];
}

// One loadout per actor. Slots: carried weapon instances
// {weaponId, durability}; equipped index; fists always available.
export function createLoadout(starting = []) {
  const slots = starting
    .filter((id) => WEAPONS[id] && id !== 'fists')
    .map((id) => ({ weaponId: id, durability: WEAPONS[id].durability }));
  return { slots, equipped: slots.length ? 0 : -1, cooldown: 0, swing: null };
}

export function equippedWeapon(loadout) {
  const slot = loadout?.slots?.[loadout.equipped];
  return slot ? WEAPONS[slot.weaponId] : WEAPONS.fists;
}

export function swapWeapon(loadout) {
  if (!loadout || loadout.slots.length === 0) return equippedWeapon(loadout);
  loadout.equipped = loadout.equipped + 1 >= loadout.slots.length ? -1 : loadout.equipped + 1;
  return equippedWeapon(loadout);
}

export function createCombatWorld({ onDamage = null, onDeath = null, onEvent = null } = {}) {
  const projectiles = [];
  const ground = []; // {weaponId, durability, x, y, ttl}
  const events = [];
  const emit = (e) => { events.push(e); if (onEvent) onEvent(e); return e; };

  function applyDamage(attacker, target, weapon, angle) {
    const ref = healthRef(target);
    const before = targetHealth(target);
    let after = before;
    if (ref) {
      after = Math.max(0, before - weapon.damage);
      if (ref[0]) target[ref[0]][ref[1]] = after; else target[ref[1]] = after;
    }
    target.staggerT = Math.max(target.staggerT || 0,
      WEAPON_DIALS.staggerSeconds * (weapon.stagger || 1));
    const kb = WEAPON_DIALS.knockbackPxPerSec * (weapon.knockback || 1);
    target.kbx = (target.kbx || 0) + Math.cos(angle) * kb;
    target.kby = (target.kby || 0) + Math.sin(angle) * kb;
    if (weapon.bleed) target.bleedT = Math.max(target.bleedT || 0, weapon.bleed);
    const dead = after !== null && after <= 0;
    if (dead) target.dead = true;
    const e = emit({
      type: 'hit', weaponId: weapon.id, damage: weapon.damage,
      attacker, target, healthBefore: before, healthAfter: after, dead,
    });
    if (onDamage) onDamage(e);
    if (dead && onDeath) onDeath(e);
    return e;
  }

  function consumeDurability(loadout) {
    const slot = loadout.slots[loadout.equipped];
    if (!slot) return;
    slot.durability -= 1;
    if (slot.durability <= 0) {
      emit({ type: 'break', weaponId: slot.weaponId });
      loadout.slots.splice(loadout.equipped, 1);
      loadout.equipped = loadout.slots.length ? 0 : -1;
    }
  }

  // Melee swing: arc hit detection vs every target in range.
  function swing(attacker, loadout, targets = []) {
    const weapon = equippedWeapon(loadout);
    if (loadout.cooldown > 0) return { ok: false, reason: 'cooldown', hits: [] };
    if (weapon.kind !== 'melee' && weapon.kind !== 'thrown') {
      return { ok: false, reason: 'not-melee', hits: [] };
    }
    loadout.cooldown = weapon.cooldownS;
    const angle = actorAngle(attacker);
    loadout.swing = { weaponId: weapon.id, angle, t: 0, dur: weapon.swingS };
    const halfArc = (weapon.arcDeg * Math.PI / 180) / 2;
    const hits = [];
    for (const target of targets) {
      if (!target || target === attacker || target.dead) continue;
      const dx = target.x - attacker.x, dy = target.y - attacker.y;
      const dist = Math.hypot(dx, dy);
      if (dist > weapon.rangePx + WEAPON_DIALS.bodyRadiusPx) continue;
      let diff = Math.atan2(dy, dx) - angle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      if (Math.abs(diff) > halfArc && dist > WEAPON_DIALS.bodyRadiusPx) continue;
      hits.push(applyDamage(attacker, target, weapon, Math.atan2(dy, dx)));
    }
    if (hits.length && weapon.id !== 'fists') consumeDurability(loadout);
    emit({ type: 'swing', weaponId: weapon.id, attacker, hitCount: hits.length });
    return { ok: true, weapon, hits };
  }

  // Throw / shoot: spawns a projectile; thrown weapons leave
  // the hand (durability 1) and land on the ground where they stop.
  function throwWeapon(attacker, loadout, aimAngle = null) {
    const weapon = equippedWeapon(loadout);
    if (loadout.cooldown > 0) return { ok: false, reason: 'cooldown' };
    if (weapon.kind === 'melee') return { ok: false, reason: 'not-throwable' };
    loadout.cooldown = weapon.cooldownS;
    const angle = Number.isFinite(aimAngle) ? aimAngle : actorAngle(attacker);
    const p = {
      weaponId: weapon.id, attacker, x: attacker.x, y: attacker.y,
      vx: Math.cos(angle) * weapon.projectileSpeed,
      vy: Math.sin(angle) * weapon.projectileSpeed,
      angle, travelled: 0, maxRange: weapon.projectileRangePx,
      spin: 0, dead: false,
    };
    projectiles.push(p);
    if (weapon.kind === 'thrown') consumeDurability(loadout);
    else consumeDurability(loadout); // slingshot wears, stays in hand until break
    emit({ type: 'throw', weaponId: weapon.id, attacker });
    return { ok: true, weapon, projectile: p };
  }

  function dropWeapon(actor, loadout) {
    const slot = loadout?.slots?.[loadout.equipped];
    if (!slot) return null;
    loadout.slots.splice(loadout.equipped, 1);
    loadout.equipped = loadout.slots.length ? 0 : -1;
    const g = { weaponId: slot.weaponId, durability: slot.durability,
      x: actor.x, y: actor.y + 12, ttl: WEAPON_DIALS.groundWeaponTtlS };
    ground.push(g);
    emit({ type: 'drop', weaponId: g.weaponId, actor });
    return g;
  }

  function pickup(actor, loadout) {
    let best = null, bestD = WEAPON_DIALS.pickupRadiusPx;
    for (const g of ground) {
      const d = Math.hypot(g.x - actor.x, g.y - actor.y);
      if (d <= bestD) { best = g; bestD = d; }
    }
    if (!best) return null;
    ground.splice(ground.indexOf(best), 1);
    loadout.slots.push({ weaponId: best.weaponId, durability: best.durability });
    loadout.equipped = loadout.slots.length - 1;
    emit({ type: 'pickup', weaponId: best.weaponId, actor });
    return best;
  }

  function spawnGround(weaponId, x, y, durability = null) {
    if (!WEAPONS[weaponId] || weaponId === 'fists') return null;
    const g = { weaponId, x, y, ttl: WEAPON_DIALS.groundWeaponTtlS,
      durability: durability ?? WEAPONS[weaponId].durability };
    ground.push(g);
    return g;
  }

  // Advance cooldowns, swings, projectiles, knockback, stagger,
  // bleed. targets = every body projectiles/knockback can touch.
  function update(dt, actors = [], targets = []) {
    for (const { loadout } of actors) {
      if (!loadout) continue;
      loadout.cooldown = Math.max(0, loadout.cooldown - dt);
      if (loadout.swing) {
        loadout.swing.t += dt;
        if (loadout.swing.t >= loadout.swing.dur) loadout.swing = null;
      }
    }
    for (const t of targets) {
      if (t.staggerT > 0) t.staggerT = Math.max(0, t.staggerT - dt);
      if (t.kbx || t.kby) {
        t.x += t.kbx * dt; t.y += t.kby * dt;
        const decay = Math.exp(-WEAPON_DIALS.knockbackDecay * dt);
        t.kbx *= decay; t.kby *= decay;
        if (Math.abs(t.kbx) < 1) t.kbx = 0;
        if (Math.abs(t.kby) < 1) t.kby = 0;
      }
      if (t.bleedT > 0 && !t.dead) {
        t.bleedT -= dt;
        const ref = healthRef(t);
        if (ref && Math.random() < dt) { // ~1 hp/s bleed tick
          const cur = targetHealth(t);
          const after = Math.max(0, cur - 1);
          if (ref[0]) t[ref[0]][ref[1]] = after; else t[ref[1]] = after;
          if (after <= 0) { t.dead = true; emit({ type: 'bleed-death', target: t }); }
        }
      }
    }
    for (let i = projectiles.length - 1; i >= 0; i -= 1) {
      const p = projectiles[i];
      const step = Math.hypot(p.vx, p.vy) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.travelled += step; p.spin += dt * 18;
      const weapon = WEAPONS[p.weaponId];
      let hit = null;
      for (const target of targets) {
        if (!target || target === p.attacker || target.dead) continue;
        if (Math.hypot(target.x - p.x, target.y - p.y) <= WEAPON_DIALS.bodyRadiusPx + 4) {
          hit = target; break;
        }
      }
      if (hit) {
        applyDamage(p.attacker, hit, weapon, p.angle);
        projectiles.splice(i, 1);
        if (weapon.kind === 'thrown' && !weapon.shatter) {
          spawnGround(p.weaponId, hit.x, hit.y + 10, 1);
        }
      } else if (p.travelled >= p.maxRange) {
        projectiles.splice(i, 1);
        if (weapon.kind === 'thrown' && !weapon.shatter) {
          spawnGround(p.weaponId, p.x, p.y, 1);
        }
        emit({ type: 'projectile-land', weaponId: p.weaponId, x: p.x, y: p.y });
      }
    }
    for (let i = ground.length - 1; i >= 0; i -= 1) {
      ground[i].ttl -= dt;
      if (ground[i].ttl <= 0) ground.splice(i, 1);
    }
  }

  // Procedural draw (no weapon sprites exist in client/assets —
  // census 2026-12-31; glyph + arc + spinning projectile carry it
  // until real art lands, then swap glyph for sprite here only).
  function draw(ctx, camera = { x: 0, y: 0 }, actors = []) {
    for (const g of ground) {
      ctx.save();
      ctx.font = '14px sans-serif';
      ctx.fillText(WEAPONS[g.weaponId].glyph, g.x - camera.x - 7, g.y - camera.y + 5);
      ctx.restore();
    }
    for (const { actor, loadout } of actors) {
      if (!loadout?.swing) continue;
      const s = loadout.swing, w = WEAPONS[s.weaponId];
      const progress = Math.min(1, s.t / s.dur);
      const halfArc = (w.arcDeg * Math.PI / 180) / 2;
      const a = s.angle - halfArc + progress * halfArc * 2;
      ctx.save();
      ctx.strokeStyle = w.color; ctx.lineWidth = 3; ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(actor.x - camera.x, actor.y - camera.y, w.rangePx,
        s.angle - halfArc, a);
      ctx.stroke();
      ctx.font = '16px sans-serif';
      ctx.fillText(w.glyph,
        actor.x - camera.x + Math.cos(a) * w.rangePx - 8,
        actor.y - camera.y + Math.sin(a) * w.rangePx + 6);
      ctx.restore();
    }
    for (const p of projectiles) {
      ctx.save();
      ctx.translate(p.x - camera.x, p.y - camera.y);
      ctx.rotate(p.weaponId === 'throwing_knife' ? p.spin : p.angle);
      ctx.font = '15px sans-serif';
      ctx.fillText(WEAPONS[p.weaponId].glyph, -7, 5);
      ctx.restore();
    }
  }

  return {
    swing, throwWeapon, dropWeapon, pickup, spawnGround, update, draw,
    projectiles, ground, events,
  };
}
