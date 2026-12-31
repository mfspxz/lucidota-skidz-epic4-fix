import { createDuoCops, CHARACTERS } from '../client/js/duo-cops.js';
import { createIntegration } from '../client/js/integration.js';
let pass = 0, fail = 0;
const check = (n, ok) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}`); };
const store = { m: {}, getItem(k) { return this.m[k] || null; }, setItem(k, v) { this.m[k] = v; } };
const events = [];
const duo = createDuoCops({ x: 1000, y: 1000, storage: store, onEvent: (e) => events.push(e) });
const [hobo, sparkle] = duo.npcs;
check('both exist', hobo.name === 'HOBO COP' && sparkle.name === 'SPARKLE PONY COP');
check('hobo half horse', CHARACTERS.hoboCop.title.includes('Half horse'));
check('sparkle best de-escalations', CHARACTERS.sparklePonyCop.title.includes('de-escalations'));
check('barks >=6 each', hobo.barks.length >= 6 && sparkle.barks.length >= 6);
check('jokes >=4 each', hobo.jokes.length >= 4 && sparkle.jokes.length >= 4);
check('joke rotates', duo.joke(hobo) !== duo.joke(sparkle));
// patrol moves
const x0 = hobo.x; duo.step(1, { x: -9999, y: -9999 }, 0);
check('patrol moves', hobo.x !== x0);
// bark near player
duo.step(0.1, { x: sparkle.x, y: sparkle.y }, 0);
check('bark near', events.some((e) => e.type === 'bark'));
// sparkle aura sheds heat, cooldown prevents spam
const ev1 = duo.step(0.1, { x: sparkle.x + 50, y: sparkle.y }, 3);
check('aura heat-shed 2', ev1.some((e) => e.type === 'heat-shed' && e.shed === 2));
const ev2 = duo.step(0.1, { x: sparkle.x + 50, y: sparkle.y }, 3);
check('aura cooldown', !ev2.some((e) => e.type === 'heat-shed'));
check('no shed at zero heat', duo.deescalate(hobo, 0) === 0);
// integration deescalate actually lowers heat
const seams = createIntegration({ rng: () => 0.5 });
seams.handleDamage({ target: { id: 't1', x: 0, y: 0 }, attacker: null, damage: 5, dead: true },
  [{ id: 'w1', x: 1, y: 1 }, { id: 'w2', x: 2, y: 2 }, { id: 'w3', x: 3, y: 3 }]);
const heatBefore = seams.stats().heat;
seams.deescalate(2);
check('seams deescalate lowers heat', heatBefore > 0 && seams.stats().heat < heatBefore);
// quest full loop: offer -> markers -> done + reward
const start = duo.talk(hobo);
check('quest starts', start.type === 'quest-start' && duo.markers().length === 3);
for (const [ox, oy] of hobo.quest.points) duo.step(0.01, { x: 1000 + ox, y: 1000 + oy }, 0);
check('markers visited', duo.questState(hobo).visited.length === 3);
const done = duo.talk(hobo);
check('quest done + reward', done.type === 'quest-done' && done.reward.cred === 25);
check('quest persists', createDuoCops({ x: 0, y: 0, storage: store }).questState(hobo).stage === 'done');
// draw no-throw with stub ctx
check('draw no-throw', (() => {
  const ctx = { save() {}, restore() {}, fillRect() {}, fillText() {}, beginPath() {}, arc() {}, fill() {}, translate() {}, moveTo() {}, lineTo() {}, stroke() {} };
  duo.draw(ctx, { x: 0, y: 0 }, 1); return true;
})());
console.log(`\nDUO COPS: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
