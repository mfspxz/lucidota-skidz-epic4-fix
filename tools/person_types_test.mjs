// Person-types catalogue validator: cross-checks every reference
// against npc-ontology, telemetry zones, loot tables, proc-people art.
import { readFileSync } from 'node:fs';
const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const doc = J('../client/data/person-types.json');
const ont = J('../client/data/npc-ontology.json');
const tel = J('../client/data/telemetry-zones.json');
const loot = J('../client/data/loot-tables.json');
const proc = readFileSync(new URL('../client/js/proc-people.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : fail++; if (!ok) console.log('FAIL', n); };

const roles = new Set(ont.roles.map(r => r.id));
const behs = new Set(ont.behaviours.map(b => b.id));
const zones = new Set(tel.zones.map(z => z.id));
const lootTables = new Set(Object.keys(loot.roleTables));
const ids = new Set();
check('count>=60', doc.types.length >= 60 && doc.count === doc.types.length);
for (const t of doc.types) {
  check(`${t.id} unique`, !ids.has(t.id)); ids.add(t.id);
  check(`${t.id} ontologyRole`, roles.has(t.ontologyRole));
  check(`${t.id} zones`, t.zones.length > 0 && t.zones.every(z => zones.has(z)));
  check(`${t.id} behaviours`, t.behaviours.length >= 2 && t.behaviours.every(b => behs.has(b)));
  check(`${t.id} loot`, lootTables.has(t.combat.lootTable));
  check(`${t.id} models in proc-people`, t.clothing.models.every(m => proc.includes(`'${m}'`)));
  check(`${t.id} layers in proc-people`, t.clothing.layers.every(l =>
    proc.includes(`'${l.replace('gloves_work', 'work')}'`)));
  check(`${t.id} barks`, t.barks.length === 3 && t.barks.every(b => b.length > 3));
  check(`${t.id} schedule`, t.schedule.activeHours.length === 2 && t.schedule.peakHours.length > 0);
  check(`${t.id} herd`, t.herd.speedMps > 0 && !!t.herd.lane && !!t.herd.vector && !!t.herd.groupSize);
  check(`${t.id} weight`, t.weight > 0);
  // dignity invariant: resident/family/youth/faith/health/outreach never hostile
  if (['resident','family','youth','faith','health','outreach'].includes(t.category))
    check(`${t.id} dignity non-hostile`, !t.combat.role.startsWith('hostile'));
}
const cats = new Set(doc.types.map(t => t.category));
for (const c of ['resident','outreach','health','transit','visitor','student','worker','market','nightlife','active','faith','family','youth'])
  check(`category ${c}`, cats.has(c));
console.log(`person-types: ${doc.types.length} types, ${cats.size} categories, ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
