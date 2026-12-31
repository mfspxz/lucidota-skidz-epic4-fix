// proc-people.js — procedural neighbourhood population generator
// (2026-12-31, Zack: 6969 extra spawns of 1-3, real entropy,
// MY ART AT ALL COSTS). Every visual component below is an
// existing estate asset: client/assets/layers clothing sets,
// godot character SVGs, pedestrians, delivery, hustler, skins.
// No external art, no ethnic criminal classes, parody brands.
//
// Entropy breadbasket: a refillable pool fed by
// crypto.getRandomValues (real entropy). Seeded mode
// (xoshiro128**) for deterministic replay/tests. PercyphonAI
// auto-ontology hook: role/zone weights are plain data tables
// (ROLE_TABLE / ZONE_BIAS) an ontology pass can rewrite without
// touching the generator.
import { RealArt } from './real-art.js';

// ---- census of real art (verified on disk 2026-12-31) ----
// layers/: base 4 dirs; tops 6, bottoms 4, feet 3, heads 6,
// gloves 2, glasses 2, accessories 3 (each up+down).
export const CLOTHING = {
  top: ['hoodie_rust', 'jacket_black', 'parka_green', 'slicker_yellow', 'tee_logo', 'tee_white'],
  bottom: ['jeans', 'pants_black', 'shorts_khaki', 'track_grey'],
  feet: ['boots_brown', 'runners_white', 'shoes_black'],
  head: ['cap_ev', 'cap_ev_detail', 'hair_bun_grey', 'hair_long', 'hood_grey', 'toque_red', null],
  gloves: ['mitts', 'work', null],
  glasses: ['shades', 'specs', null],
  acc: ['backpack_grey', 'backpack_red', 'bag_shoulder', null],
};
// Character models: godot sets (4-dir x2 frames), pedestrians,
// delivery/transit, hustler, sprite-skins, sprite chars.
export const MODELS = [
  'bodega/mira', 'church/eileen', 'conspiracy/conspiracy_uncle',
  'elder/elder', 'musician/musician', 'nightlife/nightlife_regular',
  'pedestrians/helmet_cyclist', 'pedestrians/market_shopper',
  'pedestrians/night_worker', 'pedestrians/punk',
  'pedestrians/rain_commuter', 'pedestrians/skater',
  'delivery/delivery_worker_cedar', 'delivery/delivery_worker_rush',
  'delivery/transit_passenger_commercial', 'delivery/transit_passenger_rain',
  'hustler', 'skin/bodega', 'skin/church', 'skin/hustler',
  'skin/neighbor', 'skin/nightlife', 'skin/pedestrian',
  'sprite/grandma', 'sprite/down', 'sprite/rock', 'sprite/side',
];
export const PALETTES = [ // hue-rotate degrees + label, OG-adjacent
  ['municipal', 0], ['magenta-shift', 40], ['harbour', 90], ['moss', 140],
  ['rust', 180], ['night-bus', 220], ['sodium', 270], ['rain', 315],
  ['ink', 20], ['paper', 160], ['signal', 200], ['alley', 340],
];
export const ROLES = ['regular', 'vendor', 'outreach', 'student', 'crew',
  'grandmother', 'musician', 'nightlife', 'commuter', 'cyclist', 'skater',
  'shopper', 'delivery', 'elder', 'conspiracy', 'hustler', 'neighbour',
  'worker', 'busker', 'dog-walker'];
export const ZONES = ['hastings-core', 'gastown', 'chinatown', 'strathcona',
  'rail-town', 'crab-park', 'victory-square', 'pigeon-park', 'alleyways',
  'waterfront', 'commercial-edge', 'main-street'];
const FIRST = ['Ada', 'Ben', 'Cleo', 'Des', 'Effie', 'Frank', 'Gus', 'Hazel',
  'Ivy', 'Jonah', 'Kit', 'Lou', 'Mabel', 'Ned', 'Opal', 'Percy', 'Quinn',
  'Rosa', 'Sam', 'Tess', 'Ula', 'Vern', 'Wren', 'Xiu', 'Yara', 'Zeke',
  'Alma', 'Bodhi', 'Cora', 'Dario', 'Esme', 'Felix', 'Greta', 'Hugo',
  'Ines', 'Jasper', 'Kira', 'Leo', 'Mira', 'Noor', 'Otto', 'Priya'];
const LAST = ['Ash', 'Burrard', 'Carrall', 'Dunlevy', 'Eaton', 'Fraser',
  'Gore', 'Heatley', 'Irons', 'Jackson', 'Keefer', 'Low', 'Main', 'Nanaimo',
  'Oppenheimer', 'Pender', 'Quebec', 'Raymur', 'Seymour', 'Terminal',
  'Union', 'Venables', 'Water', 'Xavier', 'Yukon', 'Zinnia', 'Alley',
  'Bridge', 'Crab', 'Dock', 'Ember', 'Ferry', 'Granville', 'Harbour'];
const EPITHET = [null, null, null, 'the Cartographer', 'Two-Bus', 'Night Shift',
  'the Archivist', 'Raincheck', 'the Mayor of the Bench', 'Sourdough',
  'the Librarian', 'Crosswalk', 'the Cartel of One', 'Pigeon Friend',
  'the Understudy', 'Low Tide', 'the Signalman'];
const BARKS = ['Bus is late. Bus is always late.', 'New year, same block.',
  'You seen the tide charts?', 'Coffee first. Revolution second.',
  'That puddle has seniority.', 'Mind the cart, friend.',
  'Hastings provides.', 'I am not lost, I am local.',
  'Rain is just weather with commitment.', 'Ask me about the alley cats.',
  'The gate lanterns are lit tonight.', 'Everyone can get a new one.',
  'Nobody is doing it for you this time.', 'Keep your toque on.',
  'That building has seen things.', 'Walk like you live here.'];

// ---- entropy breadbasket ----
export class Breadbasket {
  constructor(seed = null) {
    this.seeded = seed !== null && seed !== undefined;
    this.pool = new Uint32Array(256); this.at = 256;
    if (this.seeded) { // xoshiro128** state from seed string/number
      let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
      this.s = new Uint32Array([h >>> 0, (h ^ 0x9e3779b9) >>> 0, Math.imul(h, 2654435761) >>> 0, (h + 0x85ebca6b) >>> 0]);
    }
  }
  refill() {
    if (this.seeded) {
      for (let i = 0; i < 256; i++) {
        const s = this.s; const r = Math.imul(((s[1] * 5) << 7 | (s[1] * 5) >>> 25), 9) >>> 0;
        const t = s[1] << 9; s[2] ^= s[0]; s[3] ^= s[1]; s[1] ^= s[2]; s[0] ^= s[3];
        s[2] ^= t; s[3] = (s[3] << 11 | s[3] >>> 21) >>> 0; this.pool[i] = r;
      }
    } else if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(this.pool); // real entropy
    } else { // last resort, labelled: Math.random (non-crypto host)
      for (let i = 0; i < 256; i++) this.pool[i] = (Math.random() * 4294967296) >>> 0;
      this.degraded = true;
    }
    this.at = 0;
  }
  next() { if (this.at >= 256) this.refill(); return this.pool[this.at++]; }
  int(n) { // unbiased bounded via rejection
    const limit = Math.floor(4294967296 / n) * n; let v;
    do { v = this.next(); } while (v >= limit);
    return v % n;
  }
  pick(arr) { return arr[this.int(arr.length)]; }
  weighted(pairs) { // [[value, weight],...]
    const total = pairs.reduce((a, p) => a + p[1], 0); let r = this.int(total);
    for (const [v, w] of pairs) { if (r < w) return v; r -= w; }
    return pairs[pairs.length - 1][0];
  }
}

// Zone bias: role weights per zone (auto-ontology editable data).
export const ZONE_BIAS = {
  'hastings-core': [['regular', 5], ['outreach', 3], ['elder', 3], ['vendor', 2], ['hustler', 1]],
  'gastown': [['shopper', 4], ['nightlife', 3], ['busker', 2], ['commuter', 2]],
  'chinatown': [['vendor', 4], ['grandmother', 3], ['shopper', 3], ['elder', 2]],
  'strathcona': [['neighbour', 4], ['dog-walker', 2], ['cyclist', 2], ['elder', 2]],
  'rail-town': [['worker', 4], ['delivery', 3], ['commuter', 2]],
  'crab-park': [['neighbour', 3], ['dog-walker', 3], ['skater', 2]],
  'victory-square': [['student', 3], ['busker', 3], ['regular', 3], ['conspiracy', 1]],
  'pigeon-park': [['regular', 4], ['elder', 3], ['conspiracy', 2]],
  'alleyways': [['regular', 3], ['worker', 2], ['nightlife', 2], ['hustler', 1]],
  'waterfront': [['commuter', 4], ['cyclist', 3], ['dog-walker', 2]],
  'commercial-edge': [['shopper', 3], ['student', 3], ['musician', 2], ['skater', 2]],
  'main-street': [['commuter', 3], ['shopper', 3], ['vendor', 2], ['crew', 1]],
};
const ROLE_MODEL = {
  vendor: ['bodega/mira', 'skin/bodega'], grandmother: ['church/eileen', 'sprite/grandma'],
  elder: ['elder/elder', 'sprite/grandma'], musician: ['musician/musician'],
  busker: ['musician/musician'], nightlife: ['nightlife/nightlife_regular', 'skin/nightlife'],
  conspiracy: ['conspiracy/conspiracy_uncle'], cyclist: ['pedestrians/helmet_cyclist'],
  skater: ['pedestrians/skater'], shopper: ['pedestrians/market_shopper'],
  commuter: ['pedestrians/rain_commuter', 'delivery/transit_passenger_rain'],
  delivery: ['delivery/delivery_worker_cedar', 'delivery/delivery_worker_rush'],
  worker: ['pedestrians/night_worker', 'delivery/delivery_worker_rush'],
  hustler: ['hustler', 'skin/hustler'], outreach: ['church/eileen', 'skin/church'],
  student: ['pedestrians/punk', 'skin/pedestrian'], neighbour: ['skin/neighbor', 'sprite/side'],
};

export function combinatorialSpace() {
  const c = CLOTHING;
  const clothing = c.top.length * c.bottom.length * c.feet.length *
    c.head.length * c.gloves.length * c.glasses.length * c.acc.length;
  const identity = MODELS.length * PALETTES.length * ROLES.length *
    FIRST.length * LAST.length * EPITHET.length * BARKS.length * ZONES.length;
  return { clothing, identity, total: clothing * identity };
}

let serial = 0;
export function generatePerson(basket, zone = null) {
  const z = zone || basket.pick(ZONES);
  const role = basket.weighted(ZONE_BIAS[z] || ROLES.map(r => [r, 1]));
  const modelPool = ROLE_MODEL[role] && basket.int(4) > 0 ? ROLE_MODEL[role] : MODELS;
  const person = {
    id: `proc-${(++serial).toString(36)}-${basket.next().toString(36)}`,
    zone: z, role,
    model: basket.pick(modelPool),
    palette: basket.pick(PALETTES),
    clothing: {
      top: basket.pick(CLOTHING.top), bottom: basket.pick(CLOTHING.bottom),
      feet: basket.pick(CLOTHING.feet), head: basket.pick(CLOTHING.head),
      gloves: basket.pick(CLOTHING.gloves), glasses: basket.pick(CLOTHING.glasses),
      acc: basket.pick(CLOTHING.acc),
    },
    name: `${basket.pick(FIRST)} ${basket.pick(LAST)}`,
    epithet: basket.pick(EPITHET),
    bark: basket.pick(BARKS),
    scale: 0.92 + basket.int(17) / 100, // 0.92–1.08
    pace: 0.7 + basket.int(61) / 100,   // herd speed factor
    headingBias: basket.int(360),
  };
  person.key = [person.model, person.palette[0], person.role, person.zone,
    ...Object.values(person.clothing).map(v => v || '-'),
    person.name, person.epithet || '-'].join('|');
  return person;
}

// One spawn spot = 1-3 characters (weighted 50/35/15).
export function generateSpawn(basket, zone = null) {
  const n = basket.weighted([[1, 50], [2, 35], [3, 15]]);
  const z = zone || basket.pick(ZONES);
  return { zone: z, size: n, people: Array.from({ length: n }, () => generatePerson(basket, z)) };
}

// Population manifest at capacity: 6969 spawns x 1-3 chars.
// Returns summary + spawns; caller may stream/discard spawns.
export function generatePopulation({ spawns = 6969, seed = null, keep = true } = {}) {
  const basket = new Breadbasket(seed);
  const byZone = {}, byRole = {}, keys = new Set();
  let people = 0, dupes = 0; const out = keep ? [] : null;
  for (let i = 0; i < spawns; i++) {
    const s = generateSpawn(basket);
    byZone[s.zone] = (byZone[s.zone] || 0) + 1;
    for (const p of s.people) {
      people++; byRole[p.role] = (byRole[p.role] || 0) + 1;
      if (keys.has(p.key)) dupes++; else keys.add(p.key);
    }
    if (keep) out.push(s);
  }
  return { spawns, people, uniqueKeys: keys.size, duplicateKeys: dupes,
    uniqueness: people ? keys.size / people : 1, byZone, byRole,
    entropy: basket.seeded ? 'seeded-xoshiro128**' : (basket.degraded ? 'math-random-degraded' : 'crypto.getRandomValues'),
    manifest: out };
}

// ---- drawing: layered clothing composite over base, Zack's art ----
// Layer PNGs are up/down only; left/right reuse down (existing
// sprite system does the same for several sets).
function layerImg(kind, value, dir) {
  if (!value) return null;
  const d = dir === 'up' ? 'up' : 'down';
  // acc_bag_shoulder ships down-only; fall back rather than vanish.
  return RealArt.get(`layers/${kind}_${value}_${d}.png`)
      || RealArt.get(`layers/${kind}_${value}_down.png`);
}
export function drawProcPerson(ctx, body) {
  const p = body.proc; if (!p) return false;
  RealArt.load();
  const dir = (body.vy ?? body.dy ?? 1) < 0 ? 'up' : 'down';
  const base = RealArt.get(`layers/base_${dir}.png`) || RealArt.get('layers/base_down.png');
  if (!base) return RealArt.drawBody(ctx, { ...body, type: p.role });
  const w = 32 * p.scale, h = 48 * p.scale, x = body.x - w / 2, y = body.y - h + 10;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(body.x - 13 * p.scale, body.y + 8, 26 * p.scale, 4);
  const stack = [['bottom', p.clothing.bottom], ['feet', p.clothing.feet],
    ['top', p.clothing.top], ['gloves', p.clothing.gloves],
    ['acc', p.clothing.acc], ['head', p.clothing.head],
    ['glasses', p.clothing.glasses]];
  ctx.drawImage(base, x, y, w, h);
  for (const [kind, value] of stack) {
    const img = layerImg(kind, value, dir); if (!img) continue;
    if (kind === 'top' && p.palette[1] && 'filter' in ctx) {
      ctx.save(); ctx.filter = `hue-rotate(${p.palette[1]}deg)`;
      ctx.drawImage(img, x, y, w, h); ctx.restore();
    } else ctx.drawImage(img, x, y, w, h);
  }
  return true;
}

// Lazily dress any existing census body, seeded by its id so a
// person keeps their clothes across frames/sessions.
export function dressBody(body) {
  if (!body.proc) {
    body.proc = generatePerson(
      new Breadbasket(body.id || body.name || `${body.x},${body.y}`), body.zone || null);
    if (body.type || body.role) body.proc.role = body.type || body.role;
  }
  return body.proc;
}
export const ProcPeople = { Breadbasket, CLOTHING, MODELS, PALETTES, ROLES,
  ZONES, ZONE_BIAS, combinatorialSpace, generatePerson, generateSpawn,
  generatePopulation, drawProcPerson, dressBody };
