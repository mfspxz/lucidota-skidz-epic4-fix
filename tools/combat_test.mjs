// Combat QA harness (COMBAT WAVE): player vs 1, vs group, ranged,
// flee, loot flow, stamina, tutorial, hit feedback, respawn.
import { BALANCE, createStamina, createTutorial, onHit, rollLoot, simulateFight, respawnState } from '../client/js/combat-feel.js';

let pass = 0; let fail = 0;
const check = (name, ok) => { ok ? pass += 1 : fail += 1; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

// vs 1: fists beat hustler, pipe faster, knife fastest TTK class
const fist = simulateFight({ weapon: 'fists', enemies: ['hustler'], rng: seeded(7) });
check('vs1 fists win', fist.result === 'win' || fist.result === 'enemies-fled');
check('vs1 fists survivable hp>40', fist.playerHp > 40);
const pipe = simulateFight({ weapon: 'pipe', enemies: ['bouncer'], rng: seeded(7) });
check('pipe vs bouncer hard fight hp<70', pipe.playerHp < 70);
check('pipe TTK < fists TTK vs bouncer', simulateFight({ weapon: 'pipe', enemies: ['bouncer'], rng: seeded(3) }).seconds
  < simulateFight({ weapon: 'fists', enemies: ['bouncer'], rng: seeded(3) }).seconds);

// vs group: 3 dealers with fists = death or near; cap prevents instant melt
const group = simulateFight({ weapon: 'fists', enemies: ['dealer', 'dealer', 'dealer'], rng: seeded(11) });
check('vs3 dealers fists punished', group.result === 'player-dead' || group.playerHp < 35);
const groupPipe = simulateFight({ weapon: 'pipe', enemies: ['hustler', 'hustler', 'hustler', 'hustler', 'hustler', 'hustler'], rng: seeded(11) });
check('aggro cap: 6 hustlers not instant death (>3s)', groupPipe.seconds > 3);

// ranged: throwing knife kills dog before much damage taken
const ranged = simulateFight({ weapon: 'throwingKnife', enemies: ['dog'], rng: seeded(5) });
check('ranged throwingKnife wins', ranged.result === 'win' || ranged.result === 'enemies-fled');

// flee: player flees at low hp; enemy flees when hurt
const flee = simulateFight({ weapon: 'fists', enemies: ['mutant'], rng: seeded(9), fleeAtHp: 50 });
check('player flee triggers', flee.result === 'player-fled' && flee.playerHp <= 50);
const eFlee = simulateFight({ weapon: 'knife', enemies: ['dog'], rng: seeded(2) });
check('enemy flee/death resolves', ['win', 'enemies-fled'].includes(eFlee.result));

// loot flow: kills produce loot rolls, distribution sane over 2000
check('kill produced loot roll (bouncer never flees)', pipe.loot.length >= 1);
const counts = {};
for (let i = 0; i < 2000; i += 1) { const l = rollLoot(seeded(i + 1)); counts[l.item] = (counts[l.item] || 0) + 1; }
check('loot cash most common', counts.cash > counts.pipe && counts.cash > 600);
check('loot nothing rare', counts.nothing < 250);

// stamina: spend blocks, regen after delay
const st = createStamina(20);
check('stamina spend', st.spend(13) && !st.spend(13));
for (let i = 0; i < 40; i += 1) st.update(0.1);
check('stamina regens to full', st.value === 20);

// hit feedback: all hooks fire, kill = DOWN + kill sound
const calls = [];
const fx = Object.fromEntries(['flashRect', 'burst', 'floater', 'shake', 'hitstop', 'hurt', 'sound'].map((k) => [k, (...a) => calls.push([k, ...a])]));
onHit(fx, { x: 10, y: 20, dmg: 18, killed: true, weapon: 'knife' });
check('kill feedback hooks', calls.some((c) => c[0] === 'floater' && c[3] === 'DOWN') && calls.some((c) => c[0] === 'sound' && c[1] === 'combat_kill'));
calls.length = 0;
onHit(fx, { x: 0, y: 0, dmg: 6, playerHit: true });
check('player-hit hurt+vignette hook', calls.some((c) => c[0] === 'hurt'));

// tutorial: prompts sequence and complete
const tut = createTutorial();
check('tutorial first prompt movement', /WASD/.test(tut.next()));
tut.record('moved'); tut.record('interacted'); tut.record('mapped'); tut.record('sprayed'); tut.record('swings'); tut.record('weapon', 'pipe'); tut.record('winded'); tut.record('fled'); tut.record('looted');
check('tutorial completes', tut.complete() && tut.next() === null);

// respawn contract + balance sanity
check('respawn full', respawnState().hp === 100 && respawnState().stamina === 100);
check('all weapons positive dmg/cooldown', Object.values(BALANCE.weapons).every((w) => w.dmg > 0 && w.cooldown > 0));
check('all enemies hp>dmg (no one-shot player)', Object.values(BALANCE.enemies).every((e) => e.dmg < BALANCE.player.hp / 4));

console.log(`\nCOMBAT QA: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
