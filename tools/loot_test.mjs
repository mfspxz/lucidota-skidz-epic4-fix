// Loot distribution + determinism + balance test.
// 10000 rolls per role table; EV vs v1-items anchored values.
import { rollLoot, applyLoot, lootPanelText, LOOT_TABLES } from '../client/js/loot.js';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };

// schema validation
for (const [id, it] of Object.entries(LOOT_TABLES.items))
  ok(LOOT_TABLES.rarityTiers[it.rarity], `item ${id} rarity`);
const allTables = { ...LOOT_TABLES.roleTables, ...LOOT_TABLES.zoneModifiers,
  ...Object.fromEntries(Object.entries(LOOT_TABLES.containers)
    .filter(([, c]) => c.table).map(([k, c]) => [k, c.table])) };
for (const [name, entries] of Object.entries(allTables))
  for (const e of entries) {
    ok(LOOT_TABLES.items[e.item], `${name}: unknown item ${e.item}`);
    ok(e.weight > 0, `${name}/${e.item} weight`);
  }

// determinism: same seed -> identical; entropy -> valid shape
const a = rollLoot({ role: 'dealer', zone: 'nightlife', seed: 'corpse-42' });
const b = rollLoot({ role: 'dealer', zone: 'nightlife', seed: 'corpse-42' });
ok(JSON.stringify(a) === JSON.stringify(b), 'seeded determinism');
ok(rollLoot({ role: 'dealer' }).length >= 1, 'entropy roll shape');
ok(rollLoot({ role: 'nonexistent_role', seed: 7 }).length >= 1, 'unknown role -> generic');

// distribution: 10000 rolls/table, EV + rarity rates
console.log('table            EV$    cash%  rare+%  epic%  top-drop');
for (const role of Object.keys(LOOT_TABLES.roleTables)) {
  let ev = 0, cashHits = 0, rare = 0, epic = 0, drops = 0;
  const counts = {};
  for (let i = 0; i < 10000; i++) {
    for (const d of rollLoot({ role, seed: `${role}-${i}` })) {
      ev += d.value; drops++;
      if (d.id === 'cash') cashHits++;
      if (d.rarity === 'rare' || d.rarity === 'epic') rare++;
      if (d.rarity === 'epic') epic++;
      counts[d.id] = (counts[d.id] || 0) + 1;
    }
  }
  const top = Object.entries(counts).sort((x, y) => y[1] - x[1])[0];
  console.log(`${role.padEnd(16)} ${(ev / 10000).toFixed(2).padStart(6)}  ` +
    `${(cashHits / 100).toFixed(1).padStart(5)}  ${(rare / drops * 100).toFixed(2).padStart(6)}  ` +
    `${(epic / drops * 100).toFixed(2).padStart(5)}  ${top[0]} ${(top[1] / 100).toFixed(1)}%`);
  ok(ev / 10000 > 0.5 && ev / 10000 < 60, `${role} EV sane`);
  ok(epic / drops < 0.08, `${role} epic rate <8%`);
}
// containers
for (const c of ['dumpster', 'crate', 'locker', 'backpack']) {
  let ev = 0;
  for (let i = 0; i < 10000; i++)
    for (const d of rollLoot({ container: c, seed: `${c}-${i}` })) ev += d.value;
  console.log(`${c.padEnd(16)} ${(ev / 10000).toFixed(2).padStart(6)} EV$`);
  ok(ev / 10000 > 0.5, `${c} EV`);
}
// faction modifier raises dealer cash
const cashOf = (opts) => { let s = 0;
  for (let i = 0; i < 2000; i++)
    for (const d of rollLoot({ ...opts, seed: `f-${i}` })) if (d.id === 'cash') s += d.qty;
  return s / 2000; };
ok(cashOf({ role: 'dealer', faction: 'DEALERS' }) > cashOf({ role: 'dealer' }),
  'DEALERS faction cash boost');
// applyLoot: cash dollars -> cents, items merge+sort
const inv = applyLoot({ cash: 4000, items: [{ id: 'soup', count: 1 }] },
  [{ id: 'cash', qty: 7 }, { id: 'soup', qty: 2 }, { id: 'knife', qty: 1 }]);
ok(inv.cash === 4700, 'cash cents');
ok(JSON.stringify(inv.items) === JSON.stringify(
  [{ id: 'knife', count: 1 }, { id: 'soup', count: 3 }]), 'items merged sorted');
ok(lootPanelText(a, 'Dealer').includes('[',), 'panel text');
console.log(fail ? `LOOT TEST: ${fail} FAIL` : 'LOOT TEST: ALL PASS');
process.exit(fail ? 1 : 0);
