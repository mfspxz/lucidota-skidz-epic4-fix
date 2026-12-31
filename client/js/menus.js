// UX MENUS/MAP wave (2026-12-31): pause, full map, weapon wheel,
// settings, save/load, death screen, tutorial HUD. One overlay
// surface over the canvas; every row/button wired, no dead ends.
// Reference shape: GTA2/LCS pause+map, AC2/GTA radial wheel,
// Link to the Past full-map-with-legend, Vampire Survivors
// one-glance prompts. Pure helpers exported for node tests.
import { WEAPONS } from './systems/weapons.js';
import { saveSlot, loadSlot } from './systems/save.js';
import ZONES from '../data/telemetry-zones.json' with { type: 'json' };
import HOODS from '../data/neighbourhoods.json' with { type: 'json' };
import FLOWS from '../data/city-flows.json' with { type: 'json' };

export const DIFFICULTIES = {
  alley:  { label: 'ALLEY (easy)',   enemyDmg: 0.6, enemyHp: 0.8, staminaRegen: 30 },
  block:  { label: 'THE BLOCK',      enemyDmg: 1.0, enemyHp: 1.0, staminaRegen: 22 },
  hardcore:{ label: 'HARDCORE',      enemyDmg: 1.5, enemyHp: 1.3, staminaRegen: 16 },
};
export const SETTINGS_KEY = 'skidz.settings.v1';
export const slotKey = (n) => `skidz.slot.${n}.v1`;
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

export function normalizeSettings(raw = {}) {
  return {
    volume: clamp01(raw.volume ?? 1),
    shake: clamp01(raw.shake ?? 1),
    difficulty: DIFFICULTIES[raw.difficulty] ? raw.difficulty : 'block',
    tutorial: raw.tutorial !== false,
    music: raw.music !== false,
  };
}
// Mutate combat BALANCE from a pristine base so re-applying never
// compounds. Enemy lanes read BALANCE; stamina reads regen live.
export function applyDifficulty(balance, base, id) {
  const d = DIFFICULTIES[id] || DIFFICULTIES.block;
  for (const [kind, e] of Object.entries(balance.enemies)) {
    e.dmg = Math.round(base.enemies[kind].dmg * d.enemyDmg * 10) / 10;
    e.hp = Math.round(base.enemies[kind].hp * d.enemyHp);
  }
  balance.player.staminaRegen = d.staminaRegen;
  return d;
}
// Radial wheel: segment i centred at angle -90deg + i*step.
export function wheelIndexAtAngle(angle, count) {
  if (count <= 0) return -1;
  const step = (Math.PI * 2) / count;
  let a = angle + Math.PI / 2 + step / 2;
  a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.floor(a / step) % count;
}
export function wheelEntries(loadout) {
  const entries = [{ weaponId: 'fists', slot: -1, durability: Infinity }];
  (loadout?.slots || []).forEach((s, i) => entries.push({ weaponId: s.weaponId, slot: i, durability: s.durability }));
  return entries.map((e) => ({ ...e, weapon: WEAPONS[e.weaponId] })).filter((e) => e.weapon);
}
// Map projection: lat/lon -> panel px, TRUE METRES, uniform
// scale letterboxed into rect (TOPOGRAPHY 2026-12-31: the old
// form stretched x 8.3% — degrees are not metres, and rect
// aspect != ground aspect; cos(lat) now actually applied).
export const MAP_BOUNDS = { west: -123.118, east: -123.072, north: 49.289, south: 49.269 };
const M_PER_DEG = 111320;
export function mapScale(rect, bounds = MAP_BOUNDS) {
  const wM = (bounds.east - bounds.west) * M_PER_DEG * Math.cos(bounds.north * Math.PI / 180);
  const hM = (bounds.north - bounds.south) * M_PER_DEG;
  return Math.min(rect.w / wM, rect.h / hM); // panel px per metre, both axes
}
export function projectToMap(lat, lon, rect, bounds = MAP_BOUNDS) {
  const s = mapScale(rect, bounds);
  const wM = (bounds.east - bounds.west) * M_PER_DEG * Math.cos(bounds.north * Math.PI / 180);
  const hM = (bounds.north - bounds.south) * M_PER_DEG;
  const ox = rect.x + (rect.w - wM * s) / 2;
  const oy = rect.y + (rect.h - hM * s) / 2;
  return {
    x: ox + (lon - bounds.west) * M_PER_DEG * Math.cos(bounds.north * Math.PI / 180) * s,
    y: oy + (bounds.north - lat) * M_PER_DEG * s,
  };
}
// World px -> lat/lon, inverse of map.js projection (origin
// -123.170/49.320 at 32 px/m — NOT the pre-life-size frame the
// old map code used, which displaced streets/player ~4.2 km).
export function worldToLatLon(wx, wy, ppm = 32) {
  return {
    lon: -123.170 + wx / (ppm * M_PER_DEG * Math.cos(49.320 * Math.PI / 180)),
    lat: 49.320 - wy / (ppm * M_PER_DEG),
  };
}
export function zoneAtPoint(zones, lat, lon) {
  let best = null; let bestD = Infinity;
  for (const z of zones) {
    const d = Math.hypot((z.center.lat - lat) * 111320, (z.center.lon - lon) * 73000);
    if (d < (z.radiusM || 120) && d < bestD) { best = z; bestD = d; }
  }
  return best;
}
export const ZONE_COLORS = {
  transit: '#46ff7d', commercial: '#f5e84a', residential: '#7aa2ff',
  shelter: '#ff9a5c', market: '#ff2e9a', nightlife: '#b388ff',
  park: '#3fae6a', service: '#56b4e9',
};

const C = { ink: 'rgba(7,6,11,0.92)', panel: '#14101f', pink: '#ff2e9a', green: '#46ff7d',
  paper: '#e8e4da', dim: '#9d97ad', yellow: '#f5e84a', orange: '#ffb35c', red: '#ef1e50' };

export function createMenus(deps) {
  const { game, Player, Map, UI, AudioSFX, Juice, storage, character,
    snapshotPlayerState, applyPlayerState, onRespawn } = deps;
  const balanceBase = JSON.parse(JSON.stringify(game.combat.balance));
  let settings = normalizeSettings(loadSlot(storage, SETTINGS_KEY)?.data || {});
  settings.volume = AudioSFX.getVolume();
  settings.music = AudioSFX.isMusicOn ? AudioSFX.isMusicOn() : settings.music;
  let screen = 'none'; // none|pause|map|wheel|settings|save
  let cursor = 0; let toast = ''; let toastUntil = 0;
  let buttons = []; let wheelHover = 0; let wheelHeld = false;
  let mapZoom = 1; let mapPan = { x: 0, y: 0 }; let mapDrag = null; let mapZone = null;
  let tutorialText = null; let tutorialUntil = 0; let lastWeapon = null;
  let canvas = null;

  function persistSettings() {
    saveSlot(storage, SETTINGS_KEY, settings);
    AudioSFX.setVolume(settings.volume);
    AudioSFX.setMusicOn?.(settings.music);
    Juice.setShakeScale?.(settings.shake);
    game.settings = settings; game.difficulty = settings.difficulty;
    applyDifficulty(game.combat.balance, balanceBase, settings.difficulty);
  }
  persistSettings();
  const say = (t) => { toast = t; toastUntil = performance.now() + 2600; UI.showPrompt?.(t); };
  function open(name) { if (name === 'map') game.combat?.tutorial?.record('mapped');
    screen = name; cursor = 0;
    if (name !== 'none' && name !== 'wheel') { game.paused = true; UI.showMenu('play'); }
    if (name === 'wheel') { game.paused = true; UI.showMenu('play');
      const entries = wheelEntries(game.weaponLoadout);
      wheelHover = Math.max(0, entries.findIndex((e) => e.slot === game.weaponLoadout.equipped)); }
  }
  function close() { screen = 'none'; wheelHeld = false; if (game.state === 'play') game.paused = false; }
  const isOpen = () => screen !== 'none';

  // ---- actions (every row lands somewhere real) ----
  function equip(entry) {
    game.weaponLoadout.equipped = entry.slot;
    game.combat.tutorial.record('weapon', entry.weaponId);
    say(entry.weapon.name);
  }
  function saveToSlot(n) {
    const data = {
      player: snapshotPlayerState(Player, { inventory: { cash: character.cash, items: [] } }),
      cash: character.cash, day: game.day, hour: game.hour, settings,
      loadout: game.weaponLoadout.slots.map((s) => ({ ...s })),
      equipped: game.weaponLoadout.equipped,
      label: `Day ${game.day} · ${String(Math.floor(game.hour)).padStart(2, '0')}:00 · $${Math.floor(character.cash / 100)}`,
    };
    saveSlot(storage, slotKey(n), data);
    say(`Saved to slot ${n}`);
    return data;
  }
  function loadFromSlot(n) {
    const got = loadSlot(storage, slotKey(n));
    if (!got?.data?.player) { say(`Slot ${n} is empty`); return false; }
    const d = got.data;
    applyPlayerState(d.player.state || d.player, Player);
    character.cash = d.cash ?? character.cash;
    game.day = d.day ?? game.day; game.hour = d.hour ?? game.hour;
    game.weaponLoadout.slots = (d.loadout || []).filter((s) => WEAPONS[s.weaponId]);
    game.weaponLoadout.equipped = Math.min(d.equipped ?? -1, game.weaponLoadout.slots.length - 1);
    if (d.settings) { settings = normalizeSettings(d.settings); persistSettings(); }
    if (game.state !== 'play') onRespawn?.('load');
    close(); say(`Loaded slot ${n}`);
    return true;
  }
  const slotMeta = (n) => loadSlot(storage, slotKey(n))?.data?.label || null;

  const PAUSE_ROWS = [
    ['RESUME', () => close()],
    ['MAP  (M)', () => open('map')],
    ['WEAPONS / INVENTORY  (Tab)', () => open('wheel')],
    ['SETTINGS', () => open('settings')],
    ['SAVE / LOAD', () => open('save')],
    ['STREET JOURNAL', () => { screen = 'none'; UI.showMenu('journal'); }],
    ['FIELD MANUALS', () => { screen = 'none'; UI.showMenu('manuals'); }],
    ['ACCOUNT + RECOVERY CODE', () => { screen = 'none'; UI.openAccountPanel(); }],
    ['CREDITS WALL', () => { screen = 'none'; UI.showMenu('credits'); }],
  ];
  const SETTING_ROWS = [
    { label: () => `VOLUME  ${Math.round(settings.volume * 100)}%`, adjust: (d) => { settings.volume = clamp01(Math.round((settings.volume + d * 0.1) * 100) / 100); } },
    { label: () => `SCREEN SHAKE  ${Math.round(settings.shake * 100)}%`, adjust: (d) => { settings.shake = clamp01(Math.round((settings.shake + d * 0.25) * 100) / 100); Juice.shake(0.3); } },
    { label: () => `DIFFICULTY  ${DIFFICULTIES[settings.difficulty].label}`, adjust: (d) => {
      const ids = Object.keys(DIFFICULTIES);
      settings.difficulty = ids[(ids.indexOf(settings.difficulty) + d + ids.length) % ids.length]; } },
    { label: () => `MUSIC  ${settings.music ? 'ON' : 'OFF'}`, adjust: () => { settings.music = !settings.music; } },
    { label: () => `TUTORIAL PROMPTS  ${settings.tutorial ? 'ON' : 'OFF'}`, adjust: () => { settings.tutorial = !settings.tutorial; } },
    { label: () => 'BACK', adjust: null, activate: () => open('pause') },
  ];

  // ---- input ----
  function onKeyDown(e) {
    const code = e.code;
    if (game.state === 'dead' && screen === 'none') {
      if (code === 'Enter' || code === 'Space') { e.preventDefault(); onRespawn?.('respawn'); }
      if (code === 'KeyL') { e.preventDefault(); open('save'); }
      return;
    }
    if (game.state !== 'play') return;
    if (code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat && screen === 'none') { wheelHeld = true; open('wheel'); } return; }
    if (screen === 'none') {
      if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); open('pause'); }
      else if (code === 'KeyM') { e.preventDefault(); open('map'); }
      else if (code === 'KeyI') { e.preventDefault(); open('wheel'); }
      else if (/^Digit[1-8]$/.test(code)) {
        const entry = wheelEntries(game.weaponLoadout)[Number(code[5]) - 1];
        if (entry) equip(entry);
      }
      return;
    }
    // a screen is open: swallow game keys
    e.preventDefault(); e.stopImmediatePropagation();
    const rows = screen === 'pause' ? PAUSE_ROWS.length : screen === 'settings' ? SETTING_ROWS.length : 0;
    if (code === 'Escape' || code === 'KeyP' || (code === 'KeyM' && screen === 'map')) {
      if (screen === 'pause' || screen === 'map' || screen === 'wheel') close();
      else open('pause');
    } else if (code === 'ArrowDown' || code === 'KeyS') cursor = rows ? (cursor + 1) % rows : cursor;
    else if (code === 'ArrowUp' || code === 'KeyW') cursor = rows ? (cursor - 1 + rows) % rows : cursor;
    else if ((code === 'ArrowLeft' || code === 'KeyA') && screen === 'settings') { SETTING_ROWS[cursor].adjust?.(-1); persistSettings(); }
    else if ((code === 'ArrowRight' || code === 'KeyD') && screen === 'settings') { SETTING_ROWS[cursor].adjust?.(1); persistSettings(); }
    else if (code === 'Enter' || code === 'Space' || code === 'KeyE') {
      if (screen === 'pause') PAUSE_ROWS[cursor][1]();
      else if (screen === 'settings') { const r = SETTING_ROWS[cursor]; if (r.activate) r.activate(); else { r.adjust(1); persistSettings(); } }
      else if (screen === 'wheel') { equip(wheelEntries(game.weaponLoadout)[wheelHover]); close(); }
    } else if (screen === 'wheel' && (code === 'ArrowRight' || code === 'KeyD' || code === 'KeyQ')) {
      wheelHover = (wheelHover + 1) % wheelEntries(game.weaponLoadout).length;
    } else if (screen === 'wheel' && (code === 'ArrowLeft' || code === 'KeyA')) {
      const n = wheelEntries(game.weaponLoadout).length; wheelHover = (wheelHover - 1 + n) % n;
    } else if (screen === 'map' && (code === 'Equal' || code === 'NumpadAdd')) mapZoom = Math.min(4, mapZoom * 1.25);
    else if (screen === 'map' && code === 'Minus') mapZoom = Math.max(1, mapZoom / 1.25);
  }
  function onKeyUp(e) {
    if (e.code === 'Tab' && wheelHeld && screen === 'wheel') {
      equip(wheelEntries(game.weaponLoadout)[wheelHover]); close();
    }
  }
  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width),
             y: (e.clientY - r.top) * (canvas.height / r.height) };
  }
  function onPointerDown(e) {
    if (!canvas || game.state !== 'play' && !(game.state === 'dead')) return;
    const p = canvasPos(e);
    const hit = buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) { e.preventDefault(); hit.fn(); return; }
    if (screen === 'wheel') {
      const entries = wheelEntries(game.weaponLoadout);
      const a = Math.atan2(p.y - 270, p.x - 480);
      if (Math.hypot(p.x - 480, p.y - 270) > 34) { equip(entries[wheelIndexAtAngle(a, entries.length)]); close(); }
    } else if (screen === 'map') { mapDrag = { ...p, pan: { ...mapPan }, moved: false }; }
  }
  function onPointerMove(e) {
    if (!canvas) return;
    const p = canvasPos(e);
    if (screen === 'wheel') {
      const entries = wheelEntries(game.weaponLoadout);
      if (Math.hypot(p.x - 480, p.y - 270) > 34) wheelHover = wheelIndexAtAngle(Math.atan2(p.y - 270, p.x - 480), entries.length);
    } else if (screen === 'map' && mapDrag) {
      mapPan = { x: mapDrag.pan.x + (p.x - mapDrag.x), y: mapDrag.pan.y + (p.y - mapDrag.y) };
      if (Math.hypot(p.x - mapDrag.x, p.y - mapDrag.y) > 4) mapDrag.moved = true;
    }
  }
  function onPointerUp(e) {
    if (screen === 'map' && mapDrag && !mapDrag.moved) {
      const p = canvasPos(e); const rect = mapRect();
      const lon = MAP_BOUNDS.west + ((p.x - rect.x) / rect.w) * (MAP_BOUNDS.east - MAP_BOUNDS.west);
      const lat = MAP_BOUNDS.north - ((p.y - rect.y) / rect.h) * (MAP_BOUNDS.north - MAP_BOUNDS.south);
      mapZone = zoneAtPoint(ZONES.zones, lat, lon);
    }
    mapDrag = null;
  }
  function onWheel(e) {
    if (screen === 'map') { e.preventDefault(); mapZoom = Math.max(1, Math.min(4, mapZoom * (e.deltaY < 0 ? 1.15 : 0.87))); }
    else if (screen === 'none' && game.state === 'play') {
      const entries = wheelEntries(game.weaponLoadout);
      const cur = entries.findIndex((en) => en.slot === game.weaponLoadout.equipped);
      equip(entries[(cur + (e.deltaY > 0 ? 1 : -1) + entries.length) % entries.length]);
    }
  }
  function attach(cv) {
    canvas = cv;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    cv.addEventListener('pointerdown', onPointerDown);
    cv.addEventListener('pointermove', onPointerMove);
    cv.addEventListener('pointerup', onPointerUp);
    cv.addEventListener('wheel', onWheel, { passive: false });
  }

  // ---- per-frame: tutorial poll + weapon record ----
  function update() {
    const equipped = game.weaponLoadout?.slots?.[game.weaponLoadout.equipped]?.weaponId || 'fists';
    if (equipped !== lastWeapon) { lastWeapon = equipped; game.combat.tutorial.record('weapon', equipped); }
    if (settings.tutorial && game.state === 'play' && screen === 'none'
        && performance.now() > tutorialUntil && !game.combat.tutorial.complete()) {
      const next = game.combat.tutorial.next();
      if (next) { tutorialText = next; tutorialUntil = performance.now() + 6000; }
    }
  }

  // ---- drawing ----
  function panel(ctx, title, w = 560, h = 420) {
    const x = (960 - w) / 2; const y = (540 - h) / 2;
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = C.panel; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = C.pink; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = C.paper; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
    ctx.fillText(title, 480, y + 36);
    ctx.strokeStyle = C.green; ctx.beginPath(); ctx.moveTo(x + 16, y + 48); ctx.lineTo(x + w - 16, y + 48); ctx.stroke();
    return { x, y, w, h };
  }
  function row(ctx, i, label, y, w = 440) {
    const x = 480 - w / 2; const sel = i === cursor;
    if (sel) { ctx.fillStyle = 'rgba(255,46,154,0.18)'; ctx.fillRect(x, y - 18, w, 30); }
    ctx.fillStyle = sel ? C.yellow : C.paper; ctx.font = `${sel ? 'bold ' : ''}15px monospace`; ctx.textAlign = 'center';
    ctx.fillText(`${sel ? '▶ ' : ''}${label}`, 480, y + 3);
    return { x, y: y - 18, w, h: 30 };
  }
  const foot = (ctx, text, y = 512) => {
    ctx.fillStyle = C.dim; ctx.font = '11px monospace'; ctx.textAlign = 'center'; ctx.fillText(text, 480, y);
  };
  function mapRect() {
    const base = { x: 36, y: 74, w: 640, h: 392 };
    return { x: base.x - (mapZoom - 1) * base.w / 2 + mapPan.x,
             y: base.y - (mapZoom - 1) * base.h / 2 + mapPan.y,
             w: base.w * mapZoom, h: base.h * mapZoom };
  }
  function drawMap(ctx) {
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = C.paper; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
    ctx.fillText('THE BLOCK — VANCOUVER DTES', 36, 40);
    ctx.fillStyle = C.dim; ctx.font = '11px monospace';
    ctx.fillText(`${ZONES.zones.length} zones · ${HOODS.neighbourhoods.length} neighbourhoods feed this block · ${FLOWS.flows.length} city flows`, 36, 58);
    const rect = mapRect();
    ctx.save(); ctx.beginPath(); ctx.rect(36, 74, 640, 392); ctx.clip();
    ctx.fillStyle = '#101522'; ctx.fillRect(36, 74, 640, 392);
    // streets from real world geometry, scaled by lon/lat bounds
    const worldToMap = (wx, wy) => {
      const { lat, lon } = worldToLatLon(wx, wy, Map.pixelsPerMeter);
      return projectToMap(lat, lon, rect);
    };
    ctx.strokeStyle = '#3f3a4d'; ctx.lineWidth = Math.max(2, 5 * mapZoom);
    for (const s of Map.streets || []) {
      const a = worldToMap(s.x, s.centerY); const b = worldToMap(s.x + s.width, s.centerY);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      if (mapZoom >= 1) { ctx.fillStyle = C.dim; ctx.font = '9px monospace'; ctx.fillText(s.name.replace(' Street', '').toUpperCase(), rect.x + 8, a.y - 3); }
    }
    for (const s of Map.crossStreets || []) {
      const a = worldToMap(s.centerX, s.y); const b = worldToMap(s.centerX, s.y + s.height);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    const hour = Math.floor(game.hour) % 24;
    for (const z of ZONES.zones) {
      const p = projectToMap(z.center.lat, z.center.lon, rect);
      const r = Math.max(5, z.radiusM * mapScale(rect));
      const intensity = z.hourlyIntensity?.[hour] ?? 0.5;
      ctx.globalAlpha = 0.25 + intensity * 0.55;
      ctx.fillStyle = ZONE_COLORS[z.type] || C.paper;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      if (mapZone?.id === z.id) { ctx.strokeStyle = C.yellow; ctx.lineWidth = 2; ctx.stroke(); }
    }
    // player marker (world -> lat/lon inverse of map.js projection)
    const { lat: plat, lon: plon } = worldToLatLon(Player.x, Player.y, Map.pixelsPerMeter);
    const pp = projectToMap(plat, plon, rect);
    const pulse = 6 + Math.sin(performance.now() / 220) * 2;
    ctx.fillStyle = C.pink; ctx.beginPath(); ctx.arc(pp.x, pp.y, pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace'; ctx.fillText('YOU', pp.x + 10, pp.y + 3);
    ctx.restore();
    ctx.strokeStyle = C.pink; ctx.strokeRect(36, 74, 640, 392);
    // legend + flows rail
    let ly = 92; ctx.textAlign = 'left'; ctx.font = 'bold 12px monospace'; ctx.fillStyle = C.paper;
    ctx.fillText('LEGEND', 696, ly); ly += 18;
    for (const [type, color] of Object.entries(ZONE_COLORS)) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(704, ly - 4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.paper; ctx.font = '11px monospace'; ctx.fillText(type, 718, ly); ly += 17;
    }
    ly += 8; ctx.font = 'bold 12px monospace'; ctx.fillText('CITY FLOWS IN', 696, ly); ly += 17;
    ctx.font = '10px monospace'; ctx.fillStyle = C.dim;
    for (const f of FLOWS.flows.slice(0, 7)) { ctx.fillText(`· ${f.name}`.slice(0, 34), 696, ly); ly += 14; }
    ly += 6; ctx.fillStyle = C.paper; ctx.font = 'bold 12px monospace'; ctx.fillText('FEEDER HOODS', 696, ly); ly += 17;
    ctx.font = '10px monospace'; ctx.fillStyle = C.dim;
    const hoods = [...HOODS.neighbourhoods].sort((a, b) => (b.spawnOriginWeight || 0) - (a.spawnOriginWeight || 0)).slice(0, 6);
    for (const h of hoods) { ctx.fillText(`· ${h.name}`.slice(0, 34), 696, ly); ly += 14; }
    if (mapZone) {
      const intensity = mapZone.hourlyIntensity?.[hour] ?? 0;
      ctx.fillStyle = C.yellow; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
      ctx.fillText(`${mapZone.name} — ${mapZone.type} · busy ${Math.round(intensity * 100)}% at ${hour}:00`, 36, 492);
      ctx.fillStyle = C.dim; ctx.font = '11px monospace';
      ctx.fillText(String(mapZone.note || '').slice(0, 110), 36, 508);
    }
    foot(ctx, 'drag pan · wheel/+/- zoom · click a zone · B/Esc close', 530);
    buttons.push({ x: 880, y: 16, w: 64, h: 30, fn: () => close() });
    ctx.fillStyle = C.panel; ctx.fillRect(880, 16, 64, 30); ctx.strokeStyle = C.pink; ctx.strokeRect(880, 16, 64, 30);
    ctx.fillStyle = C.paper; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('CLOSE', 912, 36);
  }
  function drawWheel(ctx) {
    ctx.fillStyle = 'rgba(7,6,11,0.72)'; ctx.fillRect(0, 0, 960, 540);
    const entries = wheelEntries(game.weaponLoadout);
    const cx = 480; const cy = 270; const R = 150;
    entries.forEach((entry, i) => {
      const step = (Math.PI * 2) / entries.length;
      const a0 = -Math.PI / 2 + i * step - step / 2; const a1 = a0 + step;
      const sel = i === wheelHover;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, sel ? R + 14 : R, a0 + 0.02, a1 - 0.02); ctx.closePath();
      ctx.fillStyle = sel ? 'rgba(255,46,154,0.55)' : 'rgba(20,16,31,0.92)'; ctx.fill();
      ctx.strokeStyle = entry.weapon.color || C.pink; ctx.lineWidth = sel ? 3 : 1; ctx.stroke();
      const mid = (a0 + a1) / 2; const gx = cx + Math.cos(mid) * (R - 42); const gy = cy + Math.sin(mid) * (R - 42);
      ctx.font = '30px monospace'; ctx.textAlign = 'center'; ctx.fillText(entry.weapon.glyph, gx, gy + 10);
      ctx.fillStyle = sel ? C.yellow : C.paper; ctx.font = 'bold 11px monospace';
      ctx.fillText(entry.weapon.name.toUpperCase(), gx, gy + 30);
      ctx.fillStyle = C.dim; ctx.font = '10px monospace';
      ctx.fillText(entry.durability === Infinity ? '∞' : `dur ${Math.ceil(entry.durability)}`, gx, gy + 44);
    });
    ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fillStyle = C.panel; ctx.fill(); ctx.strokeStyle = C.green; ctx.stroke();
    const sel = entries[wheelHover];
    ctx.fillStyle = C.paper; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
    ctx.fillText(sel.weapon.name.toUpperCase(), cx, cy - 8);
    ctx.fillStyle = C.dim; ctx.font = '11px monospace';
    ctx.fillText(`DMG ${sel.weapon.damage} · ${sel.weapon.kind}`, cx, cy + 10);
    ctx.fillText(`$${Math.floor(character.cash / 100)} cash`, cx, cy + 28);
    foot(ctx, 'hold Tab + mouse/touch aim, release to equip · click equips · 1-8 quick · wheel cycles');
  }
  function drawSave(ctx) {
    const p = panel(ctx, 'SAVE / LOAD');
    [1, 2, 3].forEach((n, i) => {
      const y = p.y + 110 + i * 84;
      ctx.fillStyle = C.paper; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
      ctx.fillText(`SLOT ${n}`, p.x + 36, y);
      ctx.fillStyle = C.dim; ctx.font = '12px monospace';
      ctx.fillText(slotMeta(n) || '— empty —', p.x + 36, y + 22);
      for (const [label, dx, fn] of [['SAVE', 330, () => saveToSlot(n)], ['LOAD', 430, () => loadFromSlot(n)]]) {
        const b = { x: p.x + dx, y: y - 22, w: 86, h: 40, fn };
        buttons.push(b);
        ctx.fillStyle = label === 'SAVE' ? C.pink : C.panel; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = C.green; ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = label === 'SAVE' ? '#14101f' : C.paper; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
        ctx.fillText(label, b.x + b.w / 2, b.y + 26);
      }
    });
    foot(ctx, 'Esc back · saves keep player, cash, day/hour, weapons, settings', p.y + p.h - 18);
  }
  function drawDead(ctx) {
    ctx.fillStyle = 'rgba(20,2,8,0.78)'; ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = C.red; ctx.font = 'bold 54px monospace'; ctx.textAlign = 'center';
    ctx.fillText('THE BLOCK TOOK YOU', 480, 180);
    ctx.fillStyle = C.paper; ctx.font = '15px monospace';
    const stain = game.lastStain;
    ctx.fillText(stain?.cause ? `Cause: ${stain.cause}` : 'It does not say why.', 480, 222);
    if (stain) ctx.fillText(`Your stain waits at (${Math.round(stain.x)}, ${Math.round(stain.y)}) — go and meet yourself.`, 480, 250);
    ctx.fillStyle = C.dim; ctx.font = '12px monospace';
    ctx.fillText('Rep is not buried with the body. The hand comes back empty.', 480, 278);
    const mk = (label, x, fn, primary) => {
      const b = { x, y: 320, w: 220, h: 52, fn }; buttons.push(b);
      ctx.fillStyle = primary ? C.pink : C.panel; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = C.green; ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = primary ? '#14101f' : C.paper; ctx.font = 'bold 16px monospace';
      ctx.fillText(label, b.x + b.w / 2, b.y + 33);
    };
    mk('RESPAWN  (Enter)', 250, () => onRespawn?.('respawn'), true);
    mk('LOAD SAVE  (L)', 490, () => open('save'), false);
  }
  function draw(ctx) {
    buttons = [];
    // touch HUD buttons while playing
    if (game.state === 'play' && screen === 'none') {
      [['MAP', () => open('map')], ['WPN', () => open('wheel')], ['❚❚', () => open('pause')]]
        .forEach(([label, fn], i) => {
          const b = { x: 960 - 58 - i * 62, y: 8, w: 54, h: 36, fn }; buttons.push(b);
          ctx.fillStyle = 'rgba(20,16,31,0.78)'; ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.strokeStyle = C.pink; ctx.lineWidth = 1; ctx.strokeRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = C.paper; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
          ctx.fillText(label, b.x + b.w / 2, b.y + 23);
        });
      if (tutorialText && performance.now() < tutorialUntil) {
        ctx.font = 'bold 14px monospace';
        const w = ctx.measureText(tutorialText).width + 36;
        ctx.fillStyle = 'rgba(20,16,31,0.88)'; ctx.fillRect((960 - w) / 2, 462, w, 34);
        ctx.strokeStyle = C.green; ctx.strokeRect((960 - w) / 2, 462, w, 34);
        ctx.fillStyle = C.yellow; ctx.textAlign = 'center'; ctx.fillText(tutorialText, 480, 484);
      }
    }
    if (game.state === 'dead' && screen === 'none') drawDead(ctx);
    else if (screen === 'pause') {
      const p = panel(ctx, 'PAUSED — EVEN THE PIGEONS ARE WAITING');
      PAUSE_ROWS.forEach(([label, fn], i) => {
        const b = row(ctx, i, label, p.y + 92 + i * 36);
        buttons.push({ ...b, fn: () => { cursor = i; fn(); } });
      });
      foot(ctx, '↑↓/WASD choose · Enter/click/tap open · Esc resume', p.y + p.h - 16);
    } else if (screen === 'settings') {
      const p = panel(ctx, 'SETTINGS');
      SETTING_ROWS.forEach((r, i) => {
        const b = row(ctx, i, r.label(), p.y + 110 + i * 44, 480);
        buttons.push({ ...b, fn: () => { cursor = i; if (r.activate) r.activate(); else { r.adjust(1); persistSettings(); } } });
        if (r.adjust) {
          buttons.push({ x: b.x, y: b.y, w: 44, h: 30, fn: () => { cursor = i; r.adjust(-1); persistSettings(); } });
          ctx.fillStyle = C.green; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
          ctx.fillText('◀', b.x + 22, b.y + 21); ctx.fillText('▶', b.x + b.w - 22, b.y + 21);
        }
      });
      foot(ctx, '◀ ▶ / A D adjust · click right side + · Esc back', p.y + p.h - 16);
    } else if (screen === 'map') drawMap(ctx);
    else if (screen === 'wheel') drawWheel(ctx);
    else if (screen === 'save') drawSave(ctx);
    if (toast && performance.now() < toastUntil && screen !== 'none') {
      ctx.fillStyle = C.green; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillText(toast, 480, 28);
    }
  }

  return { attach, update, draw, open, close, isOpen, equip, saveToSlot, loadFromSlot,
    get screen() { return screen; }, get settings() { return settings; },
    PAUSE_ROWS, SETTING_ROWS };
}
