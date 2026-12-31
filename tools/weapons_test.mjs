// weapons_test.mjs — COMBAT WAVE acceptance: hit/miss/damage/
// projectile/pickup/swap/drop/stagger/knockback, player+enemy.
import assert from 'node:assert';
import {
  WEAPONS, createLoadout, equippedWeapon, swapWeapon, createCombatWorld,
} from '../client/js/systems/weapons.js';

let n = 0;
const ok = (cond, msg) => { assert(cond, msg); n += 1; };

// roster
for (const id of ['fists', 'pipe', 'bat', 'knife', 'throwing_knife', 'bottle', 'brick', 'slingshot']) {
  ok(WEAPONS[id], `weapon ${id} exists`);
}

// melee hit in arc + damage + stagger + knockback
{
  const world = createCombatWorld();
  const player = { x: 0, y: 0, facing: 'right', stats: { health: 100 } };
  const loadout = createLoadout(['bat']);
  const enemy = { x: 30, y: 0, hp: 50 };
  const behind = { x: -30, y: 0, hp: 50 };
  const far = { x: 300, y: 0, hp: 50 };
  const r = world.swing(player, loadout, [enemy, behind, far]);
  ok(r.ok && r.hits.length === 1, 'bat hits only in-arc in-range target');
  ok(enemy.hp === 50 - WEAPONS.bat.damage, 'damage applied');
  ok(enemy.staggerT > 0, 'stagger applied');
  ok(enemy.kbx > 0, 'knockback away from attacker');
  ok(behind.hp === 50 && far.hp === 50, 'miss behind/far untouched');
  ok(world.swing(player, loadout, [enemy]).ok === false, 'cooldown blocks re-swing');
  const x0 = enemy.x;
  world.update(0.1, [{ actor: player, loadout }], [enemy]);
  ok(enemy.x > x0, 'knockback moves body in update');
}

// fists default, swap cycle, drop + pickup
{
  const world = createCombatWorld();
  const player = { x: 0, y: 0, facing: 'down' };
  const loadout = createLoadout(['pipe', 'knife']);
  ok(equippedWeapon(loadout).id === 'pipe', 'starts equipped pipe');
  ok(swapWeapon(loadout).id === 'knife', 'swap to knife');
  ok(swapWeapon(loadout).id === 'fists', 'swap cycles to fists');
  ok(swapWeapon(loadout).id === 'pipe', 'swap cycles back');
  const dropped = world.dropWeapon(player, loadout);
  ok(dropped.weaponId === 'pipe' && world.ground.length === 1, 'drop lands on ground');
  const got = world.pickup(player, loadout);
  ok(got.weaponId === 'pipe' && equippedWeapon(loadout).id === 'pipe', 'pickup re-equips');
  ok(world.pickup({ x: 999, y: 999 }, loadout) === null, 'pickup out of radius null');
}

// throwing knife projectile: flies, hits, lands recoverable
{
  const world = createCombatWorld();
  const player = { x: 0, y: 0, facing: 'right' };
  const loadout = createLoadout(['throwing_knife']);
  const enemy = { x: 120, y: 0, hp: 40 };
  const r = world.throwWeapon(player, loadout);
  ok(r.ok && world.projectiles.length === 1, 'knife thrown');
  ok(equippedWeapon(loadout).id === 'fists', 'thrown knife leaves hand');
  for (let i = 0; i < 60 && enemy.hp === 40; i += 1) {
    world.update(1 / 60, [{ actor: player, loadout }], [enemy]);
  }
  ok(enemy.hp === 40 - WEAPONS.throwing_knife.damage, 'projectile damage on hit');
  ok(world.projectiles.length === 0, 'projectile consumed on hit');
  ok(world.ground.some((g) => g.weaponId === 'throwing_knife'), 'knife recoverable on ground');
}

// projectile miss travels to max range and lands
{
  const world = createCombatWorld();
  const player = { x: 0, y: 0, facing: 'right' };
  const loadout = createLoadout(['brick']);
  world.throwWeapon(player, loadout);
  for (let i = 0; i < 120; i += 1) world.update(1 / 60, [{ actor: player, loadout }], []);
  ok(world.projectiles.length === 0, 'miss projectile expires at range');
  ok(world.ground.some((g) => g.weaponId === 'brick'), 'brick lands on ground');
}

// enemy usable: enemy swings pipe at player stats.health
{
  const world = createCombatWorld();
  const enemy = { x: 0, y: 0, facing: 'right', hp: 30 };
  const loadout = createLoadout(['pipe']);
  const player = { x: 25, y: 0, stats: { health: 100 } };
  const r = world.swing(enemy, loadout, [player]);
  ok(r.hits.length === 1 && player.stats.health === 100 - WEAPONS.pipe.damage,
    'enemy melee damages player health pool');
}

// death + durability break
{
  const deaths = [];
  const world = createCombatWorld({ onDeath: (e) => deaths.push(e) });
  const player = { x: 0, y: 0, facing: 'right' };
  const loadout = createLoadout(['knife']);
  loadout.slots[0].durability = 1;
  const enemy = { x: 20, y: 0, hp: 10 };
  world.swing(player, loadout, [enemy]);
  ok(enemy.dead === true && deaths.length === 1, 'lethal hit kills + onDeath fires');
  ok(equippedWeapon(loadout).id === 'fists', 'broken weapon falls back to fists');
}

// slingshot ranged stays in hand
{
  const world = createCombatWorld();
  const player = { x: 0, y: 0, facing: 'right' };
  const loadout = createLoadout(['slingshot']);
  ok(world.swing(player, loadout, []).ok === false, 'slingshot cannot melee-swing');
  ok(world.throwWeapon(player, loadout).ok, 'slingshot shoots');
  ok(equippedWeapon(loadout).id === 'slingshot', 'slingshot stays equipped');
}

console.log(`weapons_test: ${n}/${n} PASS`);
