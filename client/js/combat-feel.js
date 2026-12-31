// Combat feel + balance + QA layer (COMBAT WAVE, 2026-12-31).
// Pure logic, injectable fx/audio hooks — node-testable, no window
// at import. Weapons/enemy-AI/loot lanes hook in via onHit() and
// BALANCE; this module owns numbers, stamina, feedback, tutorial.

export const BALANCE = {
  player: { hp: 100, stamina: 100, staminaRegen: 22, staminaDelay: 0.7, sprintDrain: 18 },
  weapons: {
    fists:        { kind: 'melee',  dmg: 7,  cooldown: 0.38, range: 34,  stamina: 6,  knockback: 90 },
    bottle:       { kind: 'melee',  dmg: 11, cooldown: 0.5,  range: 38,  stamina: 9,  knockback: 140, breaksAfter: 3 },
    pipe:         { kind: 'melee',  dmg: 15, cooldown: 0.65, range: 46,  stamina: 13, knockback: 210 },
    knife:        { kind: 'melee',  dmg: 18, cooldown: 0.45, range: 32,  stamina: 8,  knockback: 60, bleed: 2 },
    throwingKnife:{ kind: 'ranged', dmg: 16, cooldown: 0.8,  range: 340, stamina: 5,  knockback: 40, projectileSpeed: 620 },
    slingshot:    { kind: 'ranged', dmg: 9,  cooldown: 0.7,  range: 300, stamina: 4,  knockback: 70, projectileSpeed: 540 },
    bearSpray:    { kind: 'ranged', dmg: 4,  cooldown: 1.6,  range: 120, stamina: 10, knockback: 30, blindSeconds: 4 },
  },
  enemies: {
    hustler:  { hp: 35,  dmg: 6,  cooldown: 1.1, speed: 118, aggroRange: 150, fleeBelow: 0.25 },
    dealer:   { hp: 50,  dmg: 9,  cooldown: 1.0, speed: 126, aggroRange: 170, fleeBelow: 0.15 },
    bouncer:  { hp: 110, dmg: 14, cooldown: 1.3, speed: 104, aggroRange: 190, fleeBelow: 0 },
    cop:      { hp: 90,  dmg: 12, cooldown: 1.15, speed: 138, aggroRange: 260, fleeBelow: 0 },
    mutant:   { hp: 140, dmg: 18, cooldown: 1.5, speed: 96,  aggroRange: 210, fleeBelow: 0.1 },
    dog:      { hp: 28,  dmg: 8,  cooldown: 0.8, speed: 168, aggroRange: 200, fleeBelow: 0.3 },
  },
  // Loot reference table (weights); loot lane may override drops,
  // QA harness rolls this to prove the flow end-to-end.
  loot: [
    { item: 'cash', weight: 40, min: 2, max: 25 },
    { item: 'bottle', weight: 15 }, { item: 'snack', weight: 15 },
    { item: 'bandage', weight: 10 }, { item: 'throwingKnife', weight: 6 },
    { item: 'pipe', weight: 5 }, { item: 'bearSpray', weight: 3 },
    { item: 'nothing', weight: 6 },
  ],
  groupAggroCap: 4,        // max simultaneous attackers; rest circle
  fleeSpeedBonus: 1.25,    // fleeing enemy/player speed multiplier
  hitstop: { light: 0.03, heavy: 0.07, kill: 0.11 },
};

export function createStamina(max = BALANCE.player.stamina) {
  let value = max; let sinceSpend = 99;
  return {
    get value() { return value; },
    canSpend(cost) { return value >= cost; },
    spend(cost) { if (value < cost) return false; value -= cost; sinceSpend = 0; return true; },
    update(dt) {
      sinceSpend += dt;
      if (sinceSpend >= BALANCE.player.staminaDelay) {
        value = Math.min(max, value + BALANCE.player.staminaRegen * dt);
      }
    },
    reset() { value = max; sinceSpend = 99; },
  };
}

// Hit feedback: flash rect + burst + shake/hitstop scaled by damage,
// floater damage number, sound hook (synth id; audio lane maps ids).
export function onHit(fx, { x, y, dmg, killed = false, playerHit = false, weapon = 'fists' }) {
  const heavy = dmg >= 14;
  if (fx?.flashRect) fx.flashRect(x - 14, y - 30, 28, 44, killed ? '#ef1e50' : '#ffffff', 0.12);
  if (fx?.burst) fx.burst(x, y - 16, { count: killed ? 26 : heavy ? 16 : 9, color: '#ef1e50', speed: heavy ? 240 : 170 });
  if (fx?.floater) fx.floater(x, y - 42, killed ? 'DOWN' : `-${Math.round(dmg)}`, killed ? '#ef1e50' : '#f5e84a');
  if (fx?.shake) fx.shake(playerHit ? 0.35 : heavy ? 0.22 : 0.1);
  if (fx?.hitstop) fx.hitstop(killed ? BALANCE.hitstop.kill : heavy ? BALANCE.hitstop.heavy : BALANCE.hitstop.light);
  if (playerHit && fx?.hurt) fx.hurt();
  if (fx?.sound) fx.sound(killed ? 'combat_kill' : weapon === 'knife' || weapon === 'throwingKnife' ? 'combat_stab' : heavy ? 'combat_heavy' : 'combat_hit');
  return { heavy, killed };
}

const TUTORIAL = [
  { id: 'move', text: 'WASD / stick — walk the block. Shift runs', done: (s) => s.moved > 0 },
  { id: 'objective', text: 'OBJECTIVE: survive the block — earn cred, file a complaint with Boots (E, east of spawn)', done: (s) => s.interacted > 0 },
  { id: 'attack', text: 'F / tap HIT — swing your pipe. Q swaps weapon, R throws', done: (s) => s.swings > 0 },
  { id: 'map', text: 'M — map · Tab hold — weapon wheel · Esc — pause', done: (s) => s.mapped > 0 },
  { id: 'spray', text: 'Hold G by a wall — spray a tag. B buffs rival tags', done: (s) => s.sprayed > 0 },
  { id: 'weapon', text: 'Pick up a weapon — fists are a last resort', done: (s) => s.weapon !== 'fists' },
  { id: 'stamina', text: 'Watch stamina — winded swings whiff', done: (s) => s.winded > 0 },
  { id: 'flee', text: 'Outnumbered? RUN. Live to hustle tomorrow', done: (s) => s.fled > 0 },
  { id: 'loot', text: 'Downed enemies drop loot — walk over it', done: (s) => s.looted > 0 },
];
export function createTutorial() {
  const state = { swings: 0, weapon: 'fists', winded: 0, fled: 0, looted: 0, moved: 0, interacted: 0, mapped: 0, sprayed: 0 };
  const shown = new Set();
  return {
    state,
    record(event, value) { if (event in state) state[event] = value ?? state[event] + 1; },
    // Next unshown, unfinished prompt; null when tutorial complete.
    next() {
      for (const step of TUTORIAL) {
        if (!shown.has(step.id) && !step.done(state)) { shown.add(step.id); return step.text; }
      }
      return null;
    },
    complete() { return TUTORIAL.every((s) => s.done(state)); },
  };
}

export function rollLoot(rng = Math.random) {
  const total = BALANCE.loot.reduce((a, l) => a + l.weight, 0);
  let roll = rng() * total;
  for (const entry of BALANCE.loot) {
    roll -= entry.weight;
    if (roll <= 0) {
      return entry.item === 'cash'
        ? { item: 'cash', amount: entry.min + Math.floor(rng() * (entry.max - entry.min + 1)) }
        : { item: entry.item };
    }
  }
  return { item: 'nothing' };
}

// Deterministic fight simulator for QA/balance: tick combat at dt,
// player auto-attacks nearest, enemies capped by groupAggroCap,
// flee below fleeBelow, loot on kill. Returns outcome + timeline.
export function simulateFight({ weapon = 'fists', enemies = ['hustler'], rng = Math.random, fleeAtHp = 0, maxSeconds = 120 } = {}) {
  const w = BALANCE.weapons[weapon];
  const stamina = createStamina();
  let playerHp = BALANCE.player.hp;
  let pCd = 0; let swings = 0; let winded = 0; let fled = 0;
  const foes = enemies.map((kind) => ({ kind, ...BALANCE.enemies[kind], maxHp: BALANCE.enemies[kind].hp, cd: 0.4, state: 'fight' }));
  const loot = [];
  for (let t = 0; t < maxSeconds; t += 0.05) {
    stamina.update(0.05);
    const alive = foes.filter((f) => f.state === 'fight');
    if (!alive.length) return { result: foes.some((f) => f.state === 'fled') && !foes.some((f) => f.state === 'dead') ? 'enemies-fled' : 'win', seconds: +t.toFixed(2), playerHp, swings, winded, loot };
    if (fleeAtHp && playerHp <= fleeAtHp) { fled += 1; return { result: 'player-fled', seconds: +t.toFixed(2), playerHp, swings, winded, loot }; }
    pCd -= 0.05;
    if (pCd <= 0) {
      if (stamina.spend(w.stamina)) {
        swings += 1; pCd = w.cooldown;
        const target = alive[0];
        target.hp -= w.dmg * (0.85 + rng() * 0.3);
        if (target.hp <= 0) { target.state = 'dead'; loot.push(rollLoot(rng)); }
        else if (target.hp / target.maxHp <= target.fleeBelow) target.state = 'fled';
      } else { winded += 1; pCd = 0.3; }
    }
    for (const foe of alive.slice(0, BALANCE.groupAggroCap)) {
      foe.cd -= 0.05;
      if (foe.cd <= 0 && foe.state === 'fight') {
        foe.cd = foe.cooldown;
        playerHp -= foe.dmg * (0.85 + rng() * 0.3);
        if (playerHp <= 0) return { result: 'player-dead', seconds: +t.toFixed(2), playerHp: 0, swings, winded, loot };
      }
    }
  }
  return { result: 'timeout', seconds: maxSeconds, playerHp, swings, winded, loot };
}

// Death/respawn contract: full HP/stamina, tutorial kept, loot kept.
export function respawnState() {
  return { hp: BALANCE.player.hp, stamina: BALANCE.player.stamina, cause: null };
}
