// Spray paint core — pure, node-testable. GTA-SA tags x AC2:
// hold to paint, stencil designs reveal with coverage, rival
// tags get buffed, zones fill toward 100%.
export const PALETTE = ['#e927a9', '#28d6dc', '#ff941f', '#f5e84a', '#7ee787', '#f1f0d8', '#171426'];
export const BUFF_COLOR = '#8a8f8c';
// Stencil designs: normalized polylines in [-1,1] box, motifs
// from the block (crown, pigeon, skid, heart, star, rat).
export const DESIGNS = [
  { id: 'skidz', name: 'SKIDZ', lines: [[[-.9,.5],[-.5,-.5],[-.1,.5],[.3,-.5],[.7,.5],[.95,-.2]]] },
  { id: 'crown', name: 'Crown', lines: [[[-.8,.6],[-.8,-.2],[-.4,.25],[0,-.7],[.4,.25],[.8,-.2],[.8,.6],[-.8,.6]]] },
  { id: 'pigeon', name: 'Pigeon', lines: [[[ -.7,.4],[ -.2,-.3],[.3,-.5],[.75,-.15],[.35,.1],[.6,.55],[0,.45],[-.45,.7],[-.7,.4]],[[.45,-.25],[.5,-.2]]] },
  { id: 'heart', name: 'Heart', lines: [[[0,.8],[-.85,.05],[-.55,-.65],[0,-.25],[.55,-.65],[.85,.05],[0,.8]]] },
  { id: 'star', name: 'Star', lines: [[[0,-.85],[.25,-.25],[.85,-.25],[.35,.15],[.55,.75],[0,.35],[-.55,.75],[-.35,.15],[-.85,-.25],[-.25,-.25],[0,-.85]]] },
  { id: 'freehand', name: 'Freehand', lines: [] },
];
export const COMMENTS = [
  'Fresh paint. The wall finally has an opinion.',
  'That colour is doing community service.',
  'Nice tag. Terrible life choices, great lines.',
  'The pigeons approve. They told me themselves.',
  'Buff crew is gonna need a bigger roller.',
  'Municipal art, applied directly to the municipality.',
];
export function zoneFor(x, y, bounds) {
  // Quadrant zones over the play bounds (named for the block).
  const mx = bounds ? bounds.x + bounds.width / 2 : 0;
  const my = bounds ? bounds.y + bounds.height / 2 : 0;
  if (x < mx && y < my) return 'gastown';
  if (x >= mx && y < my) return 'chinatown';
  if (x < mx) return 'dtes-core';
  return 'strathcona';
}
export function createSprayState() {
  return { cans: 0, meter: 0, colorIndex: 0, designIndex: 0, buffMode: false,
    tags: [], rivals: [], strokes: [], completed: 0, buffed: 0 };
}
export function addCan(s, n = 1) { s.cans += n; if (s.meter <= 0 && s.cans > 0) s.meter = 100; return s; }
export function seedRivals(s, spots) {
  s.rivals = spots.map((p, i) => ({ id: `rival-${i}`, x: p.x, y: p.y, zone: p.zone,
    design: DESIGNS[i % 5].id, color: ['#52634b', '#77717b', '#2764a5'][i % 3], cover: 0, buffed: false }));
  return s.rivals;
}
// One paint tick. Returns events[] for heat/witness/sound hooks.
export function paintTick(s, { x, y, dt = 0.1, surface = 'wall', zone = 'dtes-core' }) {
  const events = [];
  if (s.cans <= 0 || s.meter <= 0) { events.push({ type: 'empty' }); return events; }
  const drain = 14 * dt; // ~7s of paint per can
  s.meter = Math.max(0, s.meter - drain);
  if (s.meter === 0) { s.cans -= 1; if (s.cans > 0) s.meter = 100; events.push({ type: 'can-empty', cansLeft: s.cans }); }
  events.push({ type: 'spraying', x, y, color: s.buffMode ? BUFF_COLOR : PALETTE[s.colorIndex] });
  // Buff rival tags under the nozzle.
  for (const r of s.rivals) {
    if (!r.buffed && Math.hypot(r.x - x, r.y - y) < 56) {
      r.cover = Math.min(1, r.cover + dt * 0.55);
      if (r.cover >= 1) { r.buffed = true; s.buffed += 1; events.push({ type: 'buffed', rival: r.id, zone: r.zone }); }
    }
  }
  if (s.buffMode) return events;
  const design = DESIGNS[s.designIndex];
  // Find/create tag at this spot (same surface cell).
  const reach = design.id === 'freehand' ? 260 : 64;
  let tag = s.tags.filter(t => !t.done && t.design === design.id)
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))
    .find(t => Math.hypot(t.x - x, t.y - y) < reach || (t.points.length && Math.hypot(t.points.at(-1)[0]-x, t.points.at(-1)[1]-y) < reach));
  if (!tag) {
    tag = { id: `tag-${s.tags.length}`, x, y, surface, zone, design: design.id,
      color: PALETTE[s.colorIndex], coverage: 0, done: false, points: [] };
    s.tags.push(tag);
  }
  tag.color = PALETTE[s.colorIndex]; tag.design = design.id;
  if (design.id === 'freehand') {
    const last = tag.points[tag.points.length - 1];
    if (!last || Math.hypot(last[0] - x, last[1] - y) >= 3) tag.points.push([x, y]);
    tag.coverage = Math.min(1, tag.points.length / 90);
  } else {
    tag.coverage = Math.min(1, tag.coverage + dt * 0.34); // ~3s hold completes
  }
  if (tag.coverage >= 1 && !tag.done) {
    tag.done = true; s.completed += 1;
    events.push({ type: 'tag-complete', tag: tag.id, zone: tag.zone, design: tag.design,
      comment: COMMENTS[s.completed % COMMENTS.length] });
  }
  return events;
}
export function zoneCompletion(s) {
  const zones = {};
  for (const r of s.rivals) { zones[r.zone] ??= { done: 0, total: 0 }; zones[r.zone].total += 1; if (r.buffed) zones[r.zone].done += 1; }
  for (const t of s.tags) if (t.done) { zones[t.zone] ??= { done: 0, total: 0 }; zones[t.zone].done += 1; zones[t.zone].total += 1; }
  for (const z of Object.values(zones)) z.pct = z.total ? Math.round(100 * z.done / z.total) : 0;
  return zones;
}
// Witness/heat risk: closer witnesses + law = more heat.
export function witnessRisk(witnesses, lawLevel = 0) {
  let risk = 0;
  for (const w of witnesses || []) {
    const d = Math.hypot(w.x, w.y); // offsets from painter
    if (d < 220) risk += (1 - d / 220) * (w.law ? 3 : 1);
  }
  return Math.round((risk + lawLevel * 0.5) * 100) / 100;
}
export function serialize(s) {
  return JSON.stringify({ v: 1, cans: s.cans, meter: s.meter, colorIndex: s.colorIndex,
    designIndex: s.designIndex, tags: s.tags, rivals: s.rivals.map(r => ({ id: r.id, cover: r.cover, buffed: r.buffed })),
    completed: s.completed, buffed: s.buffed });
}
export function deserialize(json, base = createSprayState()) {
  try {
    const d = JSON.parse(json); if (!d || d.v !== 1) return base;
    Object.assign(base, { cans: d.cans | 0, meter: +d.meter || 0, colorIndex: d.colorIndex | 0,
      designIndex: d.designIndex | 0, tags: Array.isArray(d.tags) ? d.tags : [],
      completed: d.completed | 0, buffed: d.buffed | 0 });
    for (const saved of d.rivals || []) {
      const r = base.rivals.find(r => r.id === saved.id);
      if (r) { r.cover = saved.cover; r.buffed = !!saved.buffed; }
    }
  } catch { /* corrupt save = fresh can, never crash */ }
  return base;
}
