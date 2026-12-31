// HUD model + draw + controller shell test (NYE UI wave).
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? ' — ' + d : ''}`); };

// DOM stubs hud.js/map.js may touch at import.
globalThis.document = { getElementById: () => null, querySelectorAll: () => [], addEventListener() {} };
globalThis.window = globalThis; globalThis.addEventListener = () => {};
const { hudModel, heatStars, credModel, weaponModel, createHudState, pushFeed, noteDamage, syncHud, drawHud } =
  await import('../client/js/hud.js');
const { createLoadout } = await import('../client/js/systems/weapons.js');

check('heat from suspicion 0/21/100 -> 0/2/5 stars',
  heatStars({ suspicion: 0 }) === 0 && heatStars({ suspicion: 21 }) === 2 && heatStars({ suspicion: 100 }) === 5);
check('heat level wins over suspicion', heatStars({ heat: { level: 3 }, suspicion: 100 }) === 3);
const c0 = credModel(0), c1 = credModel(25), c2 = credModel(100);
check('cred curve lv1->2 at 25, progress frac', c0.level === 1 && c1.level === 2 && c2.level > 2 && c2.frac >= 0 && c2.frac < 1,
  JSON.stringify(c2));
const wm = weaponModel(createLoadout(['pipe', 'throwing_knife', 'bottle']));
check('weapon slot pipe durability 40/40', wm.name === 'Lead Pipe' && wm.durability === 40 && wm.durabilityFrac === 1);
const lo = createLoadout(['throwing_knife', 'throwing_knife']);
check('thrown ammo counts carried', weaponModel(lo).ammo === 2);
check('fists fallback infinite', weaponModel(createLoadout([])).name === 'Fists');

const state = {
  player: { x: 1000, y: 1000, angle: 0, stats: { health: 73 } },
  character: { cash: 12345 }, suspicion: 65, globalRep: 80, hour: 23.5, day: 4,
  weaponLoadout: createLoadout(['pipe', 'bottle']),
  npcBodies: Array.from({ length: 500 }, (_, i) => ({ x: i * 8, y: i * 5 })),
  quests: { active: () => [{ id: 'q1', title: 'Run the errand', progress: { phase: 1 } }] },
  combat: { stamina: { value: 55 } },
};
const m = hudModel(state);
check('model cash/health/stars/clock', m.cashText === '$123.45' && m.health === 73 && m.stars === 4 && m.clock === '23:30');
check('model objective from quest log', m.objective.title === 'Run the errand');

const h = createHudState();
let ev = syncHud(h, m, 0);
check('objective toast fires once', ev.includes('objective') && h.toast.text.includes('Run the errand'));
ev = syncHud(h, { ...m, cash: m.cash + 5, cred: credModel(500) }, 1);
check('cash gain feed + levelup toast', ev.includes('cash') && ev.includes('levelup') && h.feed[0].text === '+$5.00');
pushFeed(h, 'PICKED UP BOTTLE', 1); noteDamage(h, Math.PI, 1);
check('feed + damage arc recorded', h.feed.length === 2 && h.damage.length === 1);
syncHud(h, m, 100);
check('transients expire', h.feed.length === 0 && h.damage.length === 0 && h.toast === null);

// Draw against recording stub: must not throw, must paint cluster.
const calls = [];
const ctx = new Proxy({}, {
  get: (t, k) => k === 'measureText' ? () => ({ width: 10 })
    : (...a) => calls.push([k, ...a]),
  set: () => true,
});
const drawn = drawHud(ctx, state, createHudState(), 960, 540, 0);
const texts = calls.filter((c) => c[0] === 'fillText').map((c) => String(c[1]));
check('draw paints cash/stars/weapon/cred/objective/minimap count',
  drawn && texts.some((t) => t.includes('$123.45')) && texts.includes('★')
  && texts.some((t) => t.includes('LEAD PIPE')) && texts.some((t) => t.includes('CRED LV'))
  && texts.some((t) => t.includes('OBJECTIVE')) && texts.some((t) => t.includes('500')),
  texts.slice(0, 12).join(' | '));

// Controller shell: thumb cluster + utility, every action wired.
const html = readFileSync(new URL('../client/index.html', import.meta.url), 'utf8');
for (const a of ['attack', 'interact', 'action', 'swap-weapon', 'throw-weapon', 'sprint', 'spray',
  'journal', 'mute', 'pause', 'color', 'finish']) {
  check(`touch button data-action=${a}`, html.includes(`data-action="${a}"`));
}
check('HIT is primary attack button', /id="action-attack"[^>]*class="primary"[^>]*>HIT</.test(html));
const css = readFileSync(new URL('../client/style.css', import.meta.url), 'utf8');
check('cluster CSS: 92px HIT, utility pills, live stick',
  css.includes('#action-attack') && css.includes('92px') && css.includes('#touch-utility') && css.includes('#joystick.live'));
const input = readFileSync(new URL('../client/js/input.js', import.meta.url), 'utf8');
check('floating stick centres on thumb-down', input.includes('Floating stick') && input.includes("classList?.add('live')"));

console.log(`\nHUD ${fail ? 'FAILED' : 'OK'}: ${pass}/${pass + fail} checks pass`);
process.exitCode = fail ? 1 : 0;
