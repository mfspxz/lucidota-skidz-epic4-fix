// Loot: weighted drops per role/faction/zone/container.
// Data: client/data/loot-tables.json (values anchored to
// economy/v1-items.json). Two RNG modes: deterministic seeded
// (replay-safe) and real entropy (crypto.getRandomValues).
// Cash drops are dollars in data; inventory cash is cents
// (player.js normalizeInventory contract).
import LOOT from '../data/loot-tables.json' with { type: 'json' };

export const LOOT_TABLES = LOOT;

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function seededRng(seed) {
  let a = (typeof seed === 'string' ? hashSeed(seed) : seed >>> 0) || 1;
  return () => { // mulberry32
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function entropyRng() {
  const buf = new Uint32Array(1);
  return () => { crypto.getRandomValues(buf); return buf[0] / 4294967296; };
}

function pickWeighted(entries, rng) {
  let total = 0;
  for (const e of entries) total += e.weight;
  let r = rng() * total;
  for (const e of entries) { r -= e.weight; if (r < 0) return e; }
  return entries[entries.length - 1];
}
function rollEntry(entry, rng, cashMultiplier) {
  const [lo, hi] = entry.qty || [1, 1];
  let qty = lo + Math.floor(rng() * (hi - lo + 1));
  if (entry.item === 'cash') qty = Math.max(1, Math.round(qty * cashMultiplier));
  const meta = LOOT.items[entry.item] || {};
  return { id: entry.item, qty, name: meta.name || entry.item,
    category: meta.category || 'junk', rarity: meta.rarity || 'common',
    value: (meta.value || 0) * qty };
}

// rollLoot({role, faction, zone, container='corpse', seed, rng})
// seed -> deterministic; neither -> real entropy.
export function rollLoot({ role = 'generic', faction = null, zone = null,
  container = 'corpse', seed = null, rng = null } = {}) {
  const rand = rng || (seed !== null ? seededRng(seed) : entropyRng());
  const cont = LOOT.containers[container] || LOOT.containers.corpse;
  const fac = faction ? LOOT.factionModifiers[faction] : null;
  const cashMult = fac ? fac.cashMultiplier : 1;
  let entries = cont.table
    ? [...cont.table]
    : [...(LOOT.roleTables[role] || LOOT.roleTables.generic)];
  if (!cont.table && zone && LOOT.zoneModifiers[zone]) entries.push(...LOOT.zoneModifiers[zone]);
  const [rLo, rHi] = cont.rolls;
  const rolls = rLo + Math.floor(rand() * (rHi - rLo + 1));
  const drops = [];
  for (let i = 0; i < rolls; i++) drops.push(rollEntry(pickWeighted(entries, rand), rand, cashMult));
  if (fac && rand() < fac.bonusChance) {
    const bonus = LOOT.roleTables[fac.bonusTable] || [];
    if (bonus.length) drops.push(rollEntry(pickWeighted(bonus, rand), rand, cashMult));
  }
  // merge same-id drops
  const merged = new Map();
  for (const d of drops) {
    const m = merged.get(d.id);
    if (m) { m.qty += d.qty; m.value += d.value; } else merged.set(d.id, { ...d });
  }
  return [...merged.values()].sort((a, b) => b.value - a.value);
}

// Apply drops to an inventory {cash(cents), items:[{id,count}]}
// -> new inventory in normalizeInventory shape. Pure.
export function applyLoot(inventory, drops) {
  const inv = { cash: Math.max(0, Math.floor(inventory?.cash || 0)),
    items: new Map((inventory?.items || []).map((i) => [i.id, i.count])) };
  for (const d of drops) {
    if (d.id === 'cash') inv.cash += d.qty * 100;
    else inv.items.set(d.id, (inv.items.get(d.id) || 0) + d.qty);
  }
  return { cash: inv.cash,
    items: [...inv.items.entries()].filter(([, c]) => c > 0)
      .sort(([a], [b]) => a < b ? -1 : 1).map(([id, count]) => ({ id, count })) };
}

// Corpse/container loot panel: text form (headless-testable)
// and a DOM renderer for the browser.
export function lootPanelText(drops, title = 'Loot') {
  if (!drops.length) return `${title}: nothing but lint.`;
  const lines = drops.map((d) =>
    `  [${d.rarity}] ${d.name} x${d.qty}${d.id === 'cash' ? '' : ` (~$${d.value})`}`);
  return `${title}:\n${lines.join('\n')}`;
}
export function renderLootPanel(el, drops, title = 'Loot', onTakeAll = null) {
  if (!el || typeof document === 'undefined') return false;
  el.textContent = '';
  const head = document.createElement('div');
  head.textContent = title; head.className = 'loot-title'; el.appendChild(head);
  if (!drops.length) {
    const p = document.createElement('div');
    p.textContent = 'Nothing but lint.'; el.appendChild(p);
  }
  for (const d of drops) {
    const row = document.createElement('div');
    row.className = `loot-row loot-${d.rarity}`;
    row.style.color = LOOT.rarityTiers[d.rarity]?.color || '';
    row.textContent = `${d.name} x${d.qty}`;
    el.appendChild(row);
  }
  if (onTakeAll && drops.length) {
    const btn = document.createElement('button');
    btn.textContent = 'Take all'; btn.className = 'loot-take-all';
    btn.addEventListener('click', () => onTakeAll(drops));
    el.appendChild(btn);
  }
  return true;
}
export const Loot = { rollLoot, applyLoot, lootPanelText, renderLootPanel, tables: LOOT };
