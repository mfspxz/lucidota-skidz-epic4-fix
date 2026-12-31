// proc-people proof: combinatorics, uniqueness @10000,
// 6969-spawn capacity, seeded determinism, real entropy,
// asset existence for every clothing/model component.
import { existsSync } from 'node:fs';
import { ProcPeople, Breadbasket, generatePerson, generatePopulation, combinatorialSpace, CLOTHING, MODELS } from '../client/js/proc-people.js';
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`); };

const space = combinatorialSpace();
console.log('combinatorial space', space);
ok('clothing combos > 10000', space.clothing > 10000, `=${space.clothing}`);
ok('total combos > 1e12', space.total > 1e12, `=${space.total.toExponential(3)}`);

// every clothing layer file exists on disk (Zack's art only)
let missing = 0;
for (const [kind, values] of Object.entries(CLOTHING))
  for (const v of values) if (v) // down must exist; up may fall back to down
    if (!existsSync(new URL(`../client/assets/layers/${kind}_${v}_down.png`, import.meta.url))) { missing++; console.log('missing layer', kind, v); }
for (const d of ['up', 'down', 'left', 'right'])
  if (!existsSync(new URL(`../client/assets/layers/base_${d}.png`, import.meta.url))) missing++;
ok('all clothing layer assets exist', missing === 0, `missing=${missing}`);

// uniqueness sample 10000 (seeded)
const b = new Breadbasket('newyear-2026');
const keys = new Set(); const roles = {}, zones = {};
for (let i = 0; i < 10000; i++) {
  const p = generatePerson(b); keys.add(p.key);
  roles[p.role] = (roles[p.role] || 0) + 1; zones[p.zone] = (zones[p.zone] || 0) + 1;
}
console.log('roles', roles); console.log('zones', zones);
ok('uniqueness @10000 >= 99.9%', keys.size >= 9990, `unique=${keys.size}/10000`);
ok('all 12 zones populated', Object.keys(zones).length === 12);
ok('role spread >= 15 roles', Object.keys(roles).length >= 15, `=${Object.keys(roles).length}`);

// seeded determinism
const a1 = generatePerson(new Breadbasket('abc')), a2 = generatePerson(new Breadbasket('abc'));
ok('seeded deterministic', a1.key === a2.key && a1.name === a2.name);
const c1 = generatePerson(new Breadbasket('xyz'));
ok('different seed differs', c1.key !== a1.key);

// real entropy mode
const live = generatePopulation({ spawns: 200, keep: false });
ok('crypto entropy', live.entropy === 'crypto.getRandomValues', live.entropy);

// capacity: 6969 spawns x 1-3
const t0 = Date.now();
const cap = generatePopulation({ spawns: 6969, seed: 'capacity', keep: false });
const ms = Date.now() - t0;
console.log('capacity', { spawns: cap.spawns, people: cap.people, unique: cap.uniqueKeys, dupes: cap.duplicateKeys, ms });
console.log('byZone', cap.byZone); console.log('byRole', cap.byRole);
ok('6969 spawns', cap.spawns === 6969);
ok('people in [6969, 20907]', cap.people >= 6969 && cap.people <= 20907, `=${cap.people}`);
ok('mean group size ~1.65', cap.people / cap.spawns > 1.5 && cap.people / cap.spawns < 1.8, `=${(cap.people / cap.spawns).toFixed(3)}`);
ok('capacity uniqueness >= 99.5%', cap.uniqueness >= 0.995, `=${(cap.uniqueness * 100).toFixed(2)}%`);
ok('fast (<2s)', ms < 2000, `${ms}ms`);
console.log(`\nproc_people: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
