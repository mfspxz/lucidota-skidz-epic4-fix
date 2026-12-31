// Spray painting, in-world: hold G to paint the wall/ground
// you face. C colour · T design · B buff mode. Cans from loot/
// merch (spray_can) + walk-over ground cans. Rival tags buff
// out, zones fill to 100%, heat via main.js painting watcher
// (strokes book kept compatible), state persists localStorage.
import { Input } from './input.js';
import { Map } from './map.js';
import { Player } from './player.js';
import { V1Economy } from './v1-economy.js';
import { AudioSFX } from './audio.js';
import * as Core from './systems/spray-paint.js';

const SAVE_KEY = 'skidz-spray-v1';
const state = Core.createSprayState();
const strokes = new globalThis.Map(); // main.js heat watcher reads this
let context = null, particles = [], groundCans = [], painting = false, seeded = false;
let lastSave = 0, commentCooldown = 0;

function bounds() {
  const bs = Map.buildings || [];
  if (!bs.length) return null;
  let x = 1e9, y = 1e9, X = -1e9, Y = -1e9;
  for (const b of bs) { x = Math.min(x, b.bounds.x); y = Math.min(y, b.bounds.y);
    X = Math.max(X, b.bounds.x + b.bounds.width); Y = Math.max(Y, b.bounds.y + b.bounds.height); }
  return { x, y, width: X - x, height: Y - y };
}
function seed() {
  if (seeded) return; seeded = true;
  const bs = (Map.buildings || []).filter((_, i) => i % 37 === 0).slice(0, 24);
  const bd = bounds();
  Core.seedRivals(state, bs.map(b => ({ x: b.bounds.x + b.bounds.width / 2,
    y: b.bounds.y + b.bounds.height + 14, zone: Core.zoneFor(b.bounds.x, b.bounds.y, bd) })));
  groundCans = bs.slice(0, 12).map((b, i) => ({ x: b.bounds.x - 24, y: b.bounds.y + b.bounds.height + 30, taken: false, i }));
  try { Core.deserialize(localStorage.getItem(SAVE_KEY), state); } catch { /* no storage */ }
  syncStrokes();
}
function syncStrokes() {
  strokes.clear();
  for (const t of state.tags) if (t.done) strokes.set(t.id, [{ color: t.color, points: t.points?.length ? t.points : [[t.x, t.y]] }]);
}
function persist(now) {
  if (now - lastSave < 1) return; lastSave = now;
  try { localStorage.setItem(SAVE_KEY, Core.serialize(state)); } catch { /* full/blocked */ }
}
function init(entityContext) { context = entityContext; seed(); }
function aimPoint() {
  const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[Player.facing] || [0, 1];
  return { x: Player.x + d[0] * 40, y: Player.y + d[1] * 40 };
}
function surfaceAt(p) {
  for (const b of Map.buildings || []) {
    const bb = b.bounds;
    if (p.x > bb.x - 46 && p.x < bb.x + bb.width + 46 && p.y > bb.y - 46 && p.y < bb.y + bb.height + 46)
      return { surface: 'wall', wall: b };
  }
  return { surface: 'ground', wall: null };
}
function syncInventoryCans() {
  const inv = V1Economy.inventory?.spray_can || 0;
  if (inv > 0 && state.cans === 0) { Core.addCan(state, inv); V1Economy.removeItem('spray_can', inv, 'spray-equip'); }
}
function update(dt = 1 / 60) {
  seed(); syncInventoryCans();
  commentCooldown = Math.max(0, commentCooldown - dt);
  if (Input.isPressed('color')) { state.colorIndex = (state.colorIndex + 1) % Core.PALETTE.length;
    context?.notify(`Spray colour ${Core.PALETTE[state.colorIndex]}`); }
  if (Input.isPressed('spray-design')) { state.designIndex = (state.designIndex + 1) % Core.DESIGNS.length;
    context?.notify(`Tag design: ${Core.DESIGNS[state.designIndex].name}`); }
  if (Input.isPressed('spray-buff')) { state.buffMode = !state.buffMode;
    context?.notify(state.buffMode ? 'Buff mode: grey over rival tags.' : 'Paint mode.'); }
  for (const can of groundCans) {
    if (!can.taken && Math.hypot(can.x - Player.x, can.y - Player.y) < 30) {
      can.taken = true; Core.addCan(state, 1);
      context?.notify(`Spray can picked up (${state.cans} cans). Hold G to paint, T design, C colour, B buff.`);
      AudioSFX.play?.('click');
    }
  }
  painting = Input.isDown('spray');
  if (painting) {
    if (state.cans <= 0) { context?.notify('No spray can. Loot one, buy one ($8), or find one by a wall.'); painting = false; }
    else {
      const p = aimPoint(); const { surface } = surfaceAt(p);
      const zone = Core.zoneFor(p.x, p.y, bounds());
      const events = Core.paintTick(state, { x: p.x, y: p.y, dt, surface, zone });
      for (let i = 0; i < 3; i++) particles.push({ x: p.x + (Math.random() - .5) * 26,
        y: p.y + (Math.random() - .5) * 26, life: .45, color: state.buffMode ? Core.BUFF_COLOR : Core.PALETTE[state.colorIndex] });
      if (Math.random() < dt * 6) AudioSFX.play?.('click'); // hiss hook (no spray wav yet)
      for (const e of events) {
        if (e.type === 'tag-complete') {
          syncStrokes(); // main.js watcher turns this into heat + witness act
          const z = Core.zoneCompletion(state)[e.zone];
          context?.notify(`TAG UP — ${e.design} in ${e.zone} (${z?.pct ?? 0}% zone). ${e.comment}`);
        }
        if (e.type === 'buffed') context?.notify(`Rival tag buffed in ${e.zone}. ${Core.zoneCompletion(state)[e.zone]?.pct ?? 0}% zone.`);
        if (e.type === 'can-empty') context?.notify(e.cansLeft ? `Can empty — ${e.cansLeft} left.` : 'Last can empty. The wall wins this round.');
      }
      persist(performance.now() / 1000);
    }
  }
  particles = particles.filter(p => (p.life -= dt) > 0);
  return painting;
}
function drawDesign(ctx, designId, x, y, size, color, coverage) {
  const design = Core.DESIGNS.find(d => d.id === designId);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.globalAlpha = 0.35 + 0.65 * coverage;
  ctx.beginPath(); ctx.rect(x - size, y - size, size * 2 * coverage, size * 2); ctx.clip(); // reveal L→R
  for (const line of design?.lines || []) {
    ctx.beginPath();
    line.forEach(([px, py], i) => i ? ctx.lineTo(x + px * size, y + py * size) : ctx.moveTo(x + px * size, y + py * size));
    ctx.stroke();
  }
  ctx.restore();
}
function drawWorld(ctx) {
  seed();
  for (const r of state.rivals) {
    if (r.buffed) { ctx.fillStyle = Core.BUFF_COLOR; ctx.globalAlpha = .8;
      ctx.fillRect(r.x - 34, r.y - 22, 68, 44); ctx.globalAlpha = 1; }
    else { drawDesign(ctx, r.design, r.x, r.y, 30, r.color, 1);
      if (r.cover > 0) { ctx.fillStyle = Core.BUFF_COLOR; ctx.globalAlpha = .85;
        ctx.fillRect(r.x - 34, r.y - 22, 68 * r.cover, 44); ctx.globalAlpha = 1; } }
  }
  for (const t of state.tags) {
    if (t.design === 'freehand' && t.points.length) {
      ctx.strokeStyle = t.color; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath();
      t.points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke();
    } else drawDesign(ctx, t.design, t.x, t.y, 34, t.color, t.coverage);
  }
  for (const can of groundCans) if (!can.taken) {
    ctx.fillStyle = '#e927a9'; ctx.fillRect(can.x - 5, can.y - 10, 10, 16);
    ctx.fillStyle = '#f1f0d8'; ctx.fillRect(can.x - 5, can.y - 13, 10, 4);
  }
  for (const p of particles) { ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (painting && state.cans > 0) { // aim reticle + meter over player
    const p = aimPoint();
    ctx.strokeStyle = Core.PALETTE[state.colorIndex]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 7); ctx.stroke();
    ctx.fillStyle = '#171426'; ctx.fillRect(Player.x - 26, Player.y - 58, 52, 7);
    ctx.fillStyle = Core.PALETTE[state.colorIndex];
    ctx.fillRect(Player.x - 25, Player.y - 57, 50 * state.meter / 100, 5);
  }
}
function drawOverlay(ctx) {
  if (!state.cans && !state.completed) return;
  const zones = Core.zoneCompletion(state);
  const line = Object.entries(zones).map(([z, v]) => `${z} ${v.pct}%`).join(' · ');
  ctx.save(); ctx.font = 'bold 12px monospace'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(5,4,10,0.72)'; ctx.fillRect(10, ctx.canvas.height - 34, 560, 24);
  ctx.fillStyle = Core.PALETTE[state.colorIndex];
  ctx.fillText(`SPRAY ${state.cans} can(s) ${Math.round(state.meter)}% · ${Core.DESIGNS[state.designIndex].name}${state.buffMode ? ' · BUFF' : ''} · tags ${state.completed} buffed ${state.buffed}${line ? ' · ' + line : ''}`, 16, ctx.canvas.height - 18);
  ctx.restore();
}
function handleEscape() { return false; }
function getDebug() { return { active: painting, strokes, state, start: () => true,
  cycleColor: () => { state.colorIndex = (state.colorIndex + 1) % Core.PALETTE.length; },
  finish: () => false, addPoint: () => false, zoneCompletion: () => Core.zoneCompletion(state) }; }
export const Spray = { init, update, handleEscape, drawWorld, drawOverlay, getDebug };
