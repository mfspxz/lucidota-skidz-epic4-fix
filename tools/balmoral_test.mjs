// Balmoral nightlife validator: cast/types/dialogue/quests cross-checks,
// adult+fictional+consent invariants.
import { readFileSync, existsSync } from 'node:fs';
const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const pack = J('../client/data/balmoral-nightlife.json');
const pt = J('../client/data/person-types.json');
const dlg = J('../client/data/dialogue-street.json');
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : fail++; if (!ok) console.log('FAIL', n); };

check('cast>=10', pack.cast.length >= 10);
check('venue art exists', existsSync(new URL('../' + pack.venue.art, import.meta.url)));
const typeIds = new Set(pt.types.map(t => t.id));
for (const c of pack.cast) {
  check(`${c.id} adult fictional`, c.adult && c.fictional && c.age >= 25);
  check(`${c.id} personType wired`, typeIds.has(c.personType));
}
const balmoralTypes = pt.types.filter(t => t.id.startsWith('balmoral-'));
check('6 balmoral types', balmoralTypes.length === 6);
check('nightlife count 12', pt.categories.nightlife === 12 && pt.count === pt.types.length);
for (const t of balmoralTypes) {
  check(`${t.id} night schedule`, t.schedule.activeHours[0] >= 16);
  check(`${t.id} hastings zone`, t.zones.includes('hastings-100block'));
  check(`${t.id} dignity`, t.id === 'balmoral-bouncer'
    ? t.combat.role === 'hostile-bouncer' : t.combat.role === 'civilian-flee');
}
const lines = dlg.lines.filter(l => l.event === 'balmoral');
check('dialogue jokes wired', lines.length === pack.jokes.length);
check('dialogue ids unique', new Set(dlg.lines.map(l => l.id)).size === dlg.lines.length);
check('quests>=4', pack.quests.length >= 4);
for (const q of pack.quests) {
  check(`${q.id} giver in cast`, pack.cast.some(c => c.id === q.giver));
  check(`${q.id} objectives+reward`, q.objectives.length >= 2 && !!q.reward);
}
check('signage>=5', pack.signage.length >= 5);
check('theme song hook', pack.theme.song.title.length > 3 && pack.theme.song.hook.length > 40);
check('consent in slogan', /ask nicely/i.test(pack.theme.slogan));
check('tip economy anchored', pack.economy.tipGenerous > pack.economy.tipMinimum);
console.log(`balmoral: cast ${pack.cast.length}, types ${balmoralTypes.length}, jokes ${lines.length}, quests ${pack.quests.length}, ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
