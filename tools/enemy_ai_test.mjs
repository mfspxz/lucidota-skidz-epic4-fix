// Enemy AI acceptance: state transitions, aggro, weapons,
// herd reactions, witnesses/heat, difficulty. node tools/enemy_ai_test.mjs
import { createEnemy, stepEnemy, damageEnemy, herdReact, heatStep,
  respondersFor, difficultyFor, weaponFor, enemyTransition } from '../client/js/systems/enemy-ai.js';
import { pigById } from '../client/js/systems/pigs.js';
let pass = 0, fail = 0;
const check = (n, c, d = '') => { c ? (pass++, console.log(`  ok ${n}`)) : (fail++, console.log(`  FAIL ${n} ${d}`)); };
const rng = () => 0.5;

// transitions table
check('PATROL-aggro->CHASE', enemyTransition('PATROL', 'aggro') === 'CHASE');
check('CHASE-in-range->ATTACK', enemyTransition('CHASE', 'in-range') === 'ATTACK');
check('ATTACK-rout->FLEE', enemyTransition('ATTACK', 'rout') === 'FLEE');
check('DEAD terminal', enemyTransition('DEAD', 'aggro') === null);
check('illegal refused', enemyTransition('PATROL', 'in-range') === null);

// creation / weapons by role
const cop = createEnemy('street-cop', { x: 0, y: 0 });
check('cop ranged tier2', cop.weapon.kind === 'ranged' && cop.faction === 'LAW');
check('swat carbine', weaponFor(pigById('swatpig')).damage === 14);
check('harasser tier2 throwing', weaponFor(pigById('suit-guy')).kind === 'throwing');
check('harasser tier1 melee', weaponFor(pigById('skid')).kind === 'melee');
check('aggro radius scales tier', createEnemy('greenpig').aggroRadius > createEnemy('mallpig').aggroRadius);

// aggro -> chase -> attack (melee)
let e = createEnemy('skid', { x: 0, y: 0 });
let r = stepEnemy(e, { player: { x: 500, y: 0, hostile: true }, dtMs: 100, rng });
check('no aggro far', r.actor.state === 'PATROL');
r = stepEnemy(e, { player: { x: 60, y: 0, hostile: true }, dtMs: 100, rng });
check('aggro close hostile', r.actor.state === 'CHASE' && r.action?.type === 'shout');
r = stepEnemy(r.actor, { player: { x: 20, y: 0, hostile: true }, dtMs: 100, rng });
check('chase->attack in melee range', r.actor.state === 'ATTACK');
r = stepEnemy(r.actor, { player: { x: 20, y: 0, hostile: true }, dtMs: 100, rng });
check('attack fires w/ cooldown', r.action?.type === 'attack' && r.actor.cooldownMs > 0);
const cd = r.actor.cooldownMs;
r = stepEnemy(r.actor, { player: { x: 20, y: 0, hostile: true }, dtMs: 100, rng });
check('cooldown blocks refire', r.action === null && r.actor.cooldownMs < cd);
// leash
r = stepEnemy({ ...e, state: 'CHASE' }, { player: { x: 999, y: 0 }, dtMs: 100, rng });
check('leash -> patrol', r.actor.state === 'PATROL');
// ranged keeps band + fires at range
let g = { ...createEnemy('street-cop', { x: 0, y: 0 }), state: 'ATTACK' };
r = stepEnemy(g, { player: { x: 150, y: 0, hostile: true }, dtMs: 100, rng });
check('ranged attack at 150px', r.action?.weapon.kind === 'ranged');

// damage / stagger / death / rout
let d = damageEnemy(createEnemy('skid', { x: 0, y: 0 }), 10);
check('big hit staggers + alerts', d.state === 'STAGGER' && d.alertedBy === 'player');
r = stepEnemy({ ...d, stateMs: 500 }, { player: { x: 40, y: 0, hostile: true }, dtMs: 100, rng });
check('stagger recovers to chase', r.actor.state === 'CHASE');
d = damageEnemy(createEnemy('skid'), 9999);
check('lethal -> DEAD', d.state === 'DEAD' && d.hp === 0);
let weak = { ...createEnemy('skid', { x: 0, y: 0 }), state: 'CHASE' };
weak.hp = Math.floor(weak.maxHp * 0.2);
r = stepEnemy(weak, { player: { x: 40, y: 0, hostile: true }, dtMs: 100, rng });
check('tier1 low hp routs to FLEE', r.actor.state === 'FLEE');
let tough = { ...createEnemy('greenpig', { x: 0, y: 0 }), state: 'CHASE' };
tough.hp = Math.floor(tough.maxHp * 0.2);
r = stepEnemy(tough, { player: { x: 40, y: 0, hostile: true }, dtMs: 100, rng });
check('tier4 does not rout', r.actor.state !== 'FLEE');

// herd: civilians flee, allies aggro, far untouched, witnesses
const crowd = [
  { id: 'c1', x: 10, y: 0, civilian: true, state: 'PATROL' },
  { id: 'c2', x: 900, y: 0, civilian: true, state: 'PATROL' },
  { ...createEnemy('street-cop', { x: 30, y: 0 }), id: 'ally' },
  { ...createEnemy('skid', { x: 40, y: 0 }), id: 'other' },
];
const hr = herdReact(crowd, { x: 0, y: 0, kind: 'gunshot', faction: 'LAW' });
check('civilian flees', hr.actors[0].state === 'FLEE');
check('far civilian untouched', hr.actors[1].state === 'PATROL');
check('same-faction ally aggros', hr.actors[2].state === 'CHASE');
check('other faction watches', hr.actors[3].state === 'PATROL');
check('witnesses counted in radius', hr.witnesses === 3, String(hr.witnesses));

// heat escalation + decay + responders ladder
let heat = heatStep({ level: 0, score: 0 }, { witnesses: 4, kind: 'gunshot' });
check('witnessed gunshot raises heat', heat.level >= 3, JSON.stringify(heat));
heat = heatStep(heat, { witnesses: 0 }, 60000);
check('heat decays unseen', heat.score < 4);
check('responders tier-gated', respondersFor('dtes', 0).includes('street-cop') &&
  !respondersFor('dtes', 0).includes('swatpig'));
check('max heat brings swat', respondersFor('dtes', 5).includes('swatpig'));

// difficulty zone/time
check('alley night > mall day', difficultyFor('alley', 23) > difficultyFor('mall', 12));
check('shelter hesitation', difficultyFor('shelter', 12) < 1);
check('unknown zone = 1 day', difficultyFor('nowhere', 12) === 1);

console.log(`\nenemy_ai: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
