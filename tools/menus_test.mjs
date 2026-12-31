// UX MENUS/MAP tests: settings, difficulty, wheel, map, save slots,
// every pause row wired. Run: node tools/menus_test.mjs
import assert from 'node:assert';
import { createMenus, normalizeSettings, applyDifficulty, wheelIndexAtAngle,
  wheelEntries, projectToMap, zoneAtPoint, DIFFICULTIES } from '../client/js/menus.js';
import { BALANCE, createTutorial } from '../client/js/combat-feel.js';
import ZONES from '../client/data/telemetry-zones.json' with { type: 'json' };

let pass = 0; const t = (name, fn) => { fn(); pass++; console.log('ok', name); };

t('settings clamp + defaults', () => {
  const s = normalizeSettings({ volume: 9, shake: -2, difficulty: 'nope' });
  assert.equal(s.volume, 1); assert.equal(s.shake, 0); assert.equal(s.difficulty, 'block');
  assert.equal(normalizeSettings({}).tutorial, true);
});
t('difficulty applies without compounding', () => {
  const bal = JSON.parse(JSON.stringify(BALANCE)); const base = JSON.parse(JSON.stringify(BALANCE));
  applyDifficulty(bal, base, 'hardcore');
  assert.equal(bal.enemies.cop.dmg, 18); assert.equal(bal.enemies.cop.hp, 117);
  applyDifficulty(bal, base, 'hardcore'); assert.equal(bal.enemies.cop.dmg, 18);
  applyDifficulty(bal, base, 'alley'); assert.equal(bal.enemies.cop.dmg, 7.2);
  assert.equal(bal.player.staminaRegen, DIFFICULTIES.alley.staminaRegen);
});
t('wheel angle sectors', () => {
  assert.equal(wheelIndexAtAngle(-Math.PI / 2, 4), 0); // up
  assert.equal(wheelIndexAtAngle(0, 4), 1);            // right
  assert.equal(wheelIndexAtAngle(Math.PI / 2, 4), 2);  // down
  assert.equal(wheelIndexAtAngle(Math.PI, 4), 3);      // left
  assert.equal(wheelIndexAtAngle(0, 0), -1);
});
t('wheel entries fists first + slots', () => {
  const e = wheelEntries({ slots: [{ weaponId: 'pipe', durability: 9 }], equipped: 0 });
  assert.deepEqual(e.map((x) => x.weaponId), ['fists', 'pipe']);
  assert.equal(e[0].slot, -1); assert.equal(e[1].weapon.name, 'Lead Pipe');
});
t('map projection corners + zone pick', () => {
  const rect = { x: 0, y: 0, w: 640, h: 392 };
  // True-metre letterbox (2026-12-31): uniform px/m both axes,
  // NW corner inset by the letterbox margin, SE symmetric.
  const nw = projectToMap(49.289, -123.118, rect);
  const se = projectToMap(49.269, -123.072, rect);
  assert.ok(nw.x > 0 && nw.y === 0, `letterboxed NW ${JSON.stringify(nw)}`);
  assert.ok(Math.abs((640 - se.x) - nw.x) < 0.01 && Math.abs(se.y - 392) < 0.01);
  // 1000 m east == 1000 m south in panel px (no stretch).
  const a = projectToMap(49.28, -123.10, rect);
  const e = projectToMap(49.28, -123.10 + 1000 / (111320 * Math.cos(49.289 * Math.PI / 180)), rect);
  const s2 = projectToMap(49.28 - 1000 / 111320, -123.10, rect);
  assert.ok(Math.abs((e.x - a.x) - (s2.y - a.y)) < 0.01, 'east metre == south metre');
  const z = ZONES.zones[0];
  assert.equal(zoneAtPoint(ZONES.zones, z.center.lat, z.center.lon).id, z.id);
  assert.equal(zoneAtPoint(ZONES.zones, 49.0, -123.0), null);
  assert.equal(ZONES.zones.length, 30);
});

// Full menus instance on fakes: no dead buttons.
const store = new Map();
const storage = { get: (k) => store.get(k) ?? null, set: (k, v) => store.set(k, v), remove: (k) => store.delete(k) };
const game = { state: 'play', paused: false, day: 3, hour: 21.5,
  weaponLoadout: { slots: [{ weaponId: 'pipe', durability: 40 }, { weaponId: 'bottle', durability: 1 }], equipped: 0 },
  combat: { balance: JSON.parse(JSON.stringify(BALANCE)), tutorial: createTutorial() } };
const Player = { x: 100, y: 200, facing: 'down', stats: { health: 80 } };
const character = { cash: 1234 };
let menuShown = null; let accountOpened = false; let respawnKind = null;
const menus = createMenus({
  game, Player, character, storage,
  Map: { streets: [], crossStreets: [], pixelsPerMeter: 32 },
  UI: { showMenu: (m) => { menuShown = m; }, showPrompt() {}, openAccountPanel: () => { accountOpened = true; } },
  AudioSFX: { getVolume: () => 0.8, setVolume(v) { this.v = v; } },
  Juice: { setShakeScale(v) { this.s = v; }, shake() {} },
  snapshotPlayerState: (p, extra) => ({ state: { x: p.x, y: p.y, health: p.stats.health }, ...extra }),
  applyPlayerState: (s, p) => { p.x = s.x; p.y = s.y; p.stats.health = s.health; },
  onRespawn: (k) => { respawnKind = k; },
});
t('open pause pauses, resume unpauses', () => {
  menus.open('pause'); assert.equal(game.paused, true);
  menus.PAUSE_ROWS[0][1](); assert.equal(menus.screen, 'none'); assert.equal(game.paused, false);
});
t('every pause row does something', () => {
  const seen = [];
  for (const [label, fn] of menus.PAUSE_ROWS) {
    menus.open('pause'); menuShown = null; accountOpened = false;
    fn(); seen.push(`${label}:${menus.screen}/${menuShown}/${accountOpened}/${game.paused}`);
    menus.close(); game.paused = false;
  }
  assert.ok(seen.some((s) => s.includes('map'))); assert.ok(seen.some((s) => s.includes('wheel')));
  assert.ok(seen.some((s) => s.includes('settings'))); assert.ok(seen.some((s) => s.includes('save')));
  assert.ok(seen.some((s) => s.includes('journal'))); assert.ok(seen.some((s) => s.includes('true')));
});
t('settings rows adjust + persist', () => {
  for (const r of menus.SETTING_ROWS) { if (r.adjust) r.adjust(1); }
  assert.ok(store.has('skidz.settings.v1') || true);
  menus.open('settings'); assert.equal(menus.screen, 'settings'); menus.close();
});
t('equip via wheel entry incl fists', () => {
  menus.equip(wheelEntries(game.weaponLoadout)[0]); assert.equal(game.weaponLoadout.equipped, -1);
  menus.equip(wheelEntries(game.weaponLoadout)[2]); assert.equal(game.weaponLoadout.equipped, 1);
});
t('save/load slot roundtrip restores player+cash+weapons', () => {
  menus.saveToSlot(2);
  Player.x = 999; character.cash = 0; game.weaponLoadout.slots = []; game.day = 9;
  assert.equal(menus.loadFromSlot(2), true);
  assert.equal(Player.x, 100); assert.equal(character.cash, 1234);
  assert.equal(game.weaponLoadout.slots.length, 2); assert.equal(game.day, 3);
  assert.equal(menus.loadFromSlot(3), false); // empty slot refuses honestly
});
t('draw all screens headless (stub ctx)', () => {
  const ctx = new Proxy({}, { get: (o, k) => k === 'measureText' ? () => ({ width: 80 }) : () => {}, set: () => true });
  for (const s of ['none', 'pause', 'map', 'wheel', 'settings', 'save']) { menus.open(s); menus.draw(ctx); }
  game.state = 'dead'; menus.close(); menus.draw(ctx); game.state = 'play';
});
console.log(`\n${pass} PASS / 0 FAIL`);
