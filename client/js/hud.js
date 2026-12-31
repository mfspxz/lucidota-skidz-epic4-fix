// GTA/Vampire-Survivors HUD layer (NYE UI wave). Canvas, drawn
// over ui.js's standing HUD: top-right cash/health/heat stars +
// weapon slot, full-width street-cred bar, bottom-left minimap
// with NPC density, objective toast, pickup feed, damage arc.
// Pure model exported for headless tests; draw is stub-safe.
import { WEAPONS, equippedWeapon } from './systems/weapons.js';
import { Map } from './map.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
export const HUD_DIALS = Object.freeze({
  credPerLevelBase: 25, feedMax: 5, feedSeconds: 4,
  toastSeconds: 5, damageArcSeconds: 0.9, minimapDotsMax: 220,
});

export function heatStars(state = {}) {
  if (Number.isFinite(state.heat?.level)) return clamp(Math.round(state.heat.level), 0, 5);
  if (Number.isFinite(state.wanted)) return clamp(Math.round(state.wanted), 0, 5);
  const suspicion = state.suspicion ?? state.jam?.suspicion;
  if (Number.isFinite(suspicion)) return clamp(Math.ceil(suspicion / 20), 0, 5);
  return 0;
}

export function credModel(rep = 0) {
  const total = Math.max(0, Number.isFinite(rep) ? rep : 0);
  // VS curve: each level costs base*level; invert triangular sum.
  const base = HUD_DIALS.credPerLevelBase;
  let level = 1, spent = 0;
  while (total - spent >= base * level) { spent += base * level; level += 1; }
  const need = base * level;
  return { level, into: total - spent, need, frac: clamp((total - spent) / need, 0, 1), total };
}

export function weaponModel(loadout) {
  const w = equippedWeapon(loadout);
  const slot = loadout?.slots?.[loadout.equipped] || null;
  const carried = (loadout?.slots || []).filter((s) => s.weaponId === w.id).length;
  const max = Number.isFinite(w.durability) ? w.durability : null;
  return {
    id: w.id, name: w.name, glyph: w.glyph, kind: w.kind, damage: w.damage,
    durability: slot ? slot.durability : null, maxDurability: max,
    durabilityFrac: slot && max ? clamp(slot.durability / max, 0, 1) : 1,
    ammo: w.kind === 'thrown' ? carried : (w.ammo ? carried : null),
    slots: (loadout?.slots || []).map((s) => s.weaponId),
    equippedIndex: loadout?.equipped ?? -1,
  };
}

export function objectiveModel(state = {}) {
  const active = state.quests?.active?.() || [];
  if (active.length) {
    const q = active[0];
    return { title: q.title || q.id || 'JOB', detail: q.progress ? `phase ${q.progress.phase ?? 0}` : '' };
  }
  const jobs = state.jobs?.activeJobs?.() || [];
  if (jobs.length) return { title: `JOB: ${jobs[0].kind || jobs[0].id}`, detail: '' };
  return null;
}

export function hudModel(state = {}) {
  const health = clamp(state.player?.stats?.health ?? state.player?.health ?? 100, 0, 100);
  const cents = state.character?.cash;
  const cash = Number.isFinite(cents) ? cents / 100
    : (Number.isFinite(state.cash) ? state.cash : 0);
  return {
    health, cash,
    cashText: `$${cash.toFixed(2)}`,
    stars: heatStars(state),
    weapon: weaponModel(state.weaponLoadout),
    cred: credModel(state.globalRep ?? state.status?.rep ?? 0),
    objective: objectiveModel(state),
    stamina: clamp(state.combat?.stamina?.value ?? state.combat?.stamina?.current ?? 100, 0, 100),
    clock: Number.isFinite(state.hour)
      ? `${String(Math.floor(state.hour) % 24).padStart(2, '0')}:${String(Math.floor((state.hour % 1) * 60)).padStart(2, '0')}` : '',
    day: state.day ?? 1,
  };
}

// --- transient state: toasts, feed, damage direction ---------
export function createHudState() {
  return { toast: null, feed: [], damage: [], lastObjective: null, lastCredLevel: null, lastCash: null };
}
export function pushToast(h, text, now = 0) { h.toast = { text: String(text), until: now + HUD_DIALS.toastSeconds }; }
export function pushFeed(h, text, now = 0) {
  h.feed.unshift({ text: String(text), until: now + HUD_DIALS.feedSeconds });
  h.feed.length = Math.min(h.feed.length, HUD_DIALS.feedMax);
}
export function noteDamage(h, angle, now = 0) {
  if (!Number.isFinite(angle)) return;
  h.damage.push({ angle, until: now + HUD_DIALS.damageArcSeconds });
  if (h.damage.length > 6) h.damage.shift();
}
// Diff-driven events: objective change -> toast, level up -> toast,
// cash gain -> feed. Returns events fired (testable).
export function syncHud(h, model, now = 0) {
  const events = [];
  const obj = model.objective?.title || null;
  if (obj && obj !== h.lastObjective) { pushToast(h, `OBJECTIVE — ${obj}`, now); events.push('objective'); }
  h.lastObjective = obj;
  if (h.lastCredLevel !== null && model.cred.level > h.lastCredLevel) {
    pushToast(h, `STREET CRED LV ${model.cred.level}`, now); events.push('levelup');
  }
  h.lastCredLevel = model.cred.level;
  if (h.lastCash !== null && model.cash > h.lastCash + 0.001) {
    pushFeed(h, `+$${(model.cash - h.lastCash).toFixed(2)}`, now); events.push('cash');
  }
  h.lastCash = model.cash;
  h.feed = h.feed.filter((f) => f.until > now);
  h.damage = h.damage.filter((d) => d.until > now);
  if (h.toast && h.toast.until <= now) h.toast = null;
  return events;
}

const C = { ink: 'rgba(7,6,11,0.82)', pink: '#ff2e9a', green: '#46ff7d', paper: '#f3ecd9',
  yellow: '#ffd94a', red: '#ef1e50', dim: '#9d97ad', track: '#2a2735' };
function box(ctx, x, y, w, h) {
  ctx.fillStyle = C.ink; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.pink; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}
function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = C.track; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
}
function text(ctx, s, x, y, px, color, align = 'left', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${px}px monospace`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(String(s), x, y);
}

export function drawHud(ctx, state, h, width = 960, height = 540, now = 0) {
  if (!ctx) return null;
  const m = hudModel(state);
  syncHud(h, m, now);
  ctx.save();
  // Street-cred bar, VS-style, full width at very top.
  bar(ctx, 0, 0, width, 10, m.cred.frac, C.green);
  text(ctx, `CRED LV ${m.cred.level}`, 8, 24, 11, C.green);
  text(ctx, `${Math.floor(m.cred.into)}/${m.cred.need}`, width - 8, 24, 11, C.dim, 'right');

  // GTA cluster top-right, below cred bar.
  const cw = 210, cx = width - cw - 12, cy = 30;
  box(ctx, cx, cy, cw, 92);
  text(ctx, m.cashText, cx + cw - 10, cy + 26, 22, C.yellow, 'right');
  text(ctx, `DAY ${m.day} ${m.clock}`, cx + 10, cy + 22, 11, C.dim);
  // wanted stars
  for (let i = 0; i < 5; i += 1) {
    text(ctx, '★', cx + 12 + i * 20, cy + 46, 17, i < m.stars ? C.yellow : C.track);
  }
  if (m.stars) text(ctx, 'HEAT', cx + 118, cy + 46, 11, C.red);
  // health + stamina
  bar(ctx, cx + 10, cy + 54, cw - 20, 10, m.health / 100,
    m.health <= 25 ? C.red : m.health <= 50 ? '#ffb35c' : C.green);
  text(ctx, `${Math.ceil(m.health)}`, cx + cw - 12, cy + 63, 10, C.ink, 'right');
  bar(ctx, cx + 10, cy + 68, cw - 20, 6, m.stamina / 100, C.pink);
  // weapon slot under cluster
  const wy = cy + 98;
  box(ctx, cx, wy, cw, 46);
  text(ctx, m.weapon.glyph, cx + 12, wy + 30, 20, C.paper);
  text(ctx, m.weapon.name.toUpperCase(), cx + 44, wy + 20, 13, C.paper);
  const ammoText = m.weapon.ammo !== null ? `×${m.weapon.ammo}`
    : (m.weapon.maxDurability ? `${m.weapon.durability}/${m.weapon.maxDurability}` : '∞');
  text(ctx, ammoText, cx + cw - 10, wy + 20, 13, C.yellow, 'right');
  bar(ctx, cx + 44, wy + 28, cw - 56, 6, m.weapon.durabilityFrac,
    m.weapon.durabilityFrac <= 0.25 ? C.red : C.green);
  text(ctx, 'F hit · Q swap · R throw', cx + 44, wy + 43, 9, C.dim, 'left', false);

  // Objective toast top-centre.
  const obj = h.toast?.text || (m.objective ? `OBJECTIVE — ${m.objective.title}` : null);
  if (obj) {
    const w = Math.min(520, 24 + obj.length * 8);
    box(ctx, (width - w) / 2, 30, w, 30);
    text(ctx, obj, width / 2, 50, 13, C.paper, 'center');
  }
  // Pickup feed right side under weapon.
  h.feed.forEach((f, i) => {
    text(ctx, f.text, width - 14, wy + 66 + i * 18, 13, C.green, 'right');
  });

  drawMinimap(ctx, state, 12, height - 168, 156, 156);
  // Damage direction arcs around screen centre.
  for (const d of h.damage) {
    const alpha = clamp((d.until - now) / HUD_DIALS.damageArcSeconds, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = C.red; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 120, d.angle - 0.45, d.angle + 0.45);
    ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  return m;
}

export function drawMinimap(ctx, state, x, y, w, hgt) {
  // Local-zoom minimap (2026-12-31 visual defect: whole-world
  // scale rendered a huge black rectangle with one pink dot).
  // Window = 700m around the player, clamped to the world.
  const mw = Map.width || 4000, mh = Map.height || 3000;
  const p0 = state.player || {};
  const win = 700 * 32; // PIXELS_PER_METER frame
  const cxw = Number.isFinite(p0.x) ? Math.min(Math.max(p0.x, win / 2), Math.max(win / 2, mw - win / 2)) : mw / 2;
  const cyw = Number.isFinite(p0.y) ? Math.min(Math.max(p0.y, win / 2), Math.max(win / 2, mh - win / 2)) : mh / 2;
  const scale = Math.min(w / win, hgt / win);
  const ox = x + w / 2 - cxw * scale, oy = y + hgt / 2 - cyw * scale;
  ctx.save();
  ctx.globalAlpha = 0.92;
  box(ctx, x, y, w, hgt);
  ctx.beginPath(); ctx.rect(x, y, w, hgt); ctx.clip();
  ctx.fillStyle = '#1b1826'; ctx.fillRect(x, y, w, hgt);
  ctx.fillStyle = '#3f3a4d';
  for (const s of [...(Map.streets || []), ...(Map.crossStreets || [])]) {
    ctx.fillRect(ox + s.x * scale, oy + s.y * scale,
      Math.max(1.5, s.width * scale), Math.max(1.5, s.height * scale));
  }
  // NPC density dots.
  const bodies = state.npcBodies || [];
  ctx.fillStyle = 'rgba(70,255,125,0.75)';
  const step = Math.max(1, Math.floor(bodies.length / HUD_DIALS.minimapDotsMax));
  for (let i = 0; i < bodies.length; i += step) {
    const b = bodies[i];
    if (Number.isFinite(b.x) && Number.isFinite(b.y)) {
      ctx.fillRect(ox + b.x * scale - 1, oy + b.y * scale - 1, 2.5, 2.5);
    }
  }
  // Player arrow.
  const p = state.player || {};
  if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
    const px = ox + p.x * scale, py = oy + p.y * scale;
    const a = Number.isFinite(p.angle) ? p.angle : -Math.PI / 2;
    ctx.fillStyle = C.pink;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8);
    ctx.lineTo(px + Math.cos(a + 2.5) * 6, py + Math.sin(a + 2.5) * 6);
    ctx.lineTo(px + Math.cos(a - 2.5) * 6, py + Math.sin(a - 2.5) * 6);
    ctx.closePath(); ctx.fill();
  }
  const zone = (typeof Map.getZone === 'function' && Number.isFinite(p.x))
    ? Map.getZone(p.x, p.y) : 'THE BLOCK';
  text(ctx, zone, x + w / 2, y + hgt - 6, 10, C.paper, 'center');
  text(ctx, `● ${bodies.length}`, x + 6, y + 14, 10, C.green);
  ctx.restore();
}
export { WEAPONS };
