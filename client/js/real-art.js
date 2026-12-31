// real-art.js — New Year art wiring (2026-12-31): every real art
// asset in the estate, loaded and drawn. Census: 639 images;
// buildings/parks/sprites/tiles were wired, these sets were not.
// OG Municipal Window palette is in the art itself; procedural
// fallbacks stay when an image has not loaded yet.
const SETS = {"GODOT": ["art/godot/buildings/apartment_flat.svg", "art/godot/buildings/auto_shop.svg", "art/godot/buildings/corner_store.svg", "art/godot/buildings/craftsman_house.svg", "art/godot/buildings/diner.svg", "art/godot/buildings/greenhouse.svg", "art/godot/buildings/rowhouses.svg", "art/godot/buildings/warehouse.svg", "art/godot/characters/bodega/mira_east_0.svg", "art/godot/characters/bodega/mira_east_1.svg", "art/godot/characters/bodega/mira_north_0.svg", "art/godot/characters/bodega/mira_north_1.svg", "art/godot/characters/bodega/mira_south_0.svg", "art/godot/characters/bodega/mira_south_1.svg", "art/godot/characters/bodega/mira_west_0.svg", "art/godot/characters/bodega/mira_west_1.svg", "art/godot/characters/church/eileen_east_0.svg", "art/godot/characters/church/eileen_east_1.svg", "art/godot/characters/church/eileen_north_0.svg", "art/godot/characters/church/eileen_north_1.svg", "art/godot/characters/church/eileen_south_0.svg", "art/godot/characters/church/eileen_south_1.svg", "art/godot/characters/church/eileen_west_0.svg", "art/godot/characters/church/eileen_west_1.svg", "art/godot/characters/conspiracy/conspiracy_uncle_east_0.svg", "art/godot/characters/conspiracy/conspiracy_uncle_east_1.svg", "art/godot/characters/conspiracy/conspiracy_uncle_north_0.svg", "art/godot/characters/conspiracy/conspiracy_uncle_north_1.svg", "art/godot/characters/conspiracy/conspiracy_uncle_south_0.svg", "art/godot/characters/conspiracy/conspiracy_uncle_south_1.svg", "art/godot/characters/conspiracy/conspiracy_uncle_west_0.svg", "art/godot/characters/conspiracy/conspiracy_uncle_west_1.svg", "art/godot/characters/elder/elder_east_0.svg", "art/godot/characters/elder/elder_east_1.svg", "art/godot/characters/elder/elder_north_0.svg", "art/godot/characters/elder/elder_north_1.svg", "art/godot/characters/elder/elder_south_0.svg", "art/godot/characters/elder/elder_south_1.svg", "art/godot/characters/elder/elder_west_0.svg", "art/godot/characters/elder/elder_west_1.svg", "art/godot/characters/musician/musician_east_0.svg", "art/godot/characters/musician/musician_east_1.svg", "art/godot/characters/musician/musician_north_0.svg", "art/godot/characters/musician/musician_north_1.svg", "art/godot/characters/musician/musician_south_0.svg", "art/godot/characters/musician/musician_south_1.svg", "art/godot/characters/musician/musician_west_0.svg", "art/godot/characters/musician/musician_west_1.svg", "art/godot/characters/nightlife/nightlife_regular_down_0.svg", "art/godot/characters/nightlife/nightlife_regular_down_1.svg", "art/godot/characters/nightlife/nightlife_regular_left_0.svg", "art/godot/characters/nightlife/nightlife_regular_left_1.svg", "art/godot/characters/nightlife/nightlife_regular_right_0.svg", "art/godot/characters/nightlife/nightlife_regular_right_1.svg", "art/godot/characters/nightlife/nightlife_regular_up_0.svg", "art/godot/characters/nightlife/nightlife_regular_up_1.svg", "art/godot/characters/pedestrians/helmet_cyclist.svg", "art/godot/characters/pedestrians/market_shopper.svg", "art/godot/characters/pedestrians/night_worker.svg", "art/godot/characters/pedestrians/punk.svg", "art/godot/characters/pedestrians/rain_commuter.svg", "art/godot/characters/pedestrians/skater.svg", "art/godot/palette/dave_palette.svg", "art/godot/player/dave_east_0.svg", "art/godot/player/dave_east_1.svg", "art/godot/player/dave_north_0.svg", "art/godot/player/dave_north_1.svg", "art/godot/player/dave_south_0.svg", "art/godot/player/dave_south_1.svg", "art/godot/player/dave_west_0.svg", "art/godot/player/dave_west_1.svg", "art/godot/roads/crossing.svg", "art/godot/roads/road.svg", "art/godot/roads/sidewalk.svg"], "SKINS": ["art/sprite-skins/bodega.svg", "art/sprite-skins/church.svg", "art/sprite-skins/hustler.svg", "art/sprite-skins/neighbor.svg", "art/sprite-skins/nightlife.svg", "art/sprite-skins/pedestrian.svg", "art/sprite-skins/player.svg"], "FURNITURE": ["furniture/barricade.png", "furniture/bench.png", "furniture/cart.png", "furniture/cone.png", "furniture/dumpster.png", "furniture/fence.png", "furniture/hydrant.png", "furniture/lamp.png", "furniture/newsbox.png", "furniture/pole.png", "furniture/tires.png", "furniture/vending.png"], "LAYERS": ["layers/acc_backpack_grey_down.png", "layers/acc_backpack_grey_up.png", "layers/acc_backpack_red_down.png", "layers/acc_backpack_red_up.png", "layers/acc_bag_shoulder_down.png", "layers/base_down.png", "layers/base_left.png", "layers/base_right.png", "layers/base_up.png", "layers/bottom_jeans_down.png", "layers/bottom_jeans_up.png", "layers/bottom_pants_black_down.png", "layers/bottom_pants_black_up.png", "layers/bottom_shorts_khaki_down.png", "layers/bottom_shorts_khaki_up.png", "layers/bottom_track_grey_down.png", "layers/bottom_track_grey_up.png", "layers/feet_boots_brown_down.png", "layers/feet_boots_brown_up.png", "layers/feet_runners_white_down.png", "layers/feet_runners_white_up.png", "layers/feet_shoes_black_down.png", "layers/feet_shoes_black_up.png", "layers/glasses_shades_down.png", "layers/glasses_shades_up.png", "layers/glasses_specs_down.png", "layers/glasses_specs_up.png", "layers/gloves_mitts_down.png", "layers/gloves_mitts_up.png", "layers/gloves_work_down.png", "layers/gloves_work_up.png", "layers/head_cap_ev_detail_down.png", "layers/head_cap_ev_detail_up.png", "layers/head_cap_ev_down.png", "layers/head_cap_ev_up.png", "layers/head_hair_bun_grey_down.png", "layers/head_hair_bun_grey_up.png", "layers/head_hair_long_down.png", "layers/head_hair_long_up.png", "layers/head_hood_grey_down.png", "layers/head_hood_grey_up.png", "layers/head_toque_red_down.png", "layers/head_toque_red_up.png", "layers/top_hoodie_rust_down.png", "layers/top_hoodie_rust_up.png", "layers/top_jacket_black_down.png", "layers/top_jacket_black_up.png", "layers/top_parka_green_down.png", "layers/top_parka_green_up.png", "layers/top_slicker_yellow_down.png", "layers/top_slicker_yellow_up.png", "layers/top_tee_logo_down.png", "layers/top_tee_logo_up.png", "layers/top_tee_white_down.png", "layers/top_tee_white_up.png"], "LANDMARKS": ["landmarks/gate-lantern.png", "landmarks/gate-medallion.png", "landmarks/gate-panel.png", "landmarks/gate-roof-strip.png", "landmarks/millennium-gate.png"], "ENEMIES": ["enemies/official/chauvinist-pigs.png", "enemies/official/hobo-warmage-concept.png", "enemies/official/pig-powers.png"], "PARKS_OFFICIAL": ["parks/official/andy-livingstone-park.png", "parks/official/ashtray-alley-v1.png", "parks/official/ashtray-alley.png", "parks/official/blood-alley.png", "parks/official/crab-park.png", "parks/official/oppenheimer-park.png", "parks/official/pigeon-park.png", "parks/official/piss-alley.png", "parks/official/stanley-park-seawall.png", "parks/official/sun-yat-sen-garden.png", "parks/official/thornton-park.png", "parks/official/victory-square.png"], "MCP_PROOF": ["mcp-proof/street-kid-frame-a.png", "mcp-proof/street-kid-frame-b.png", "mcp-proof/street-kid-preview.png", "mcp-proof/street-kid-sheet.png"], "HUSTLER": ["art/characters/hustler/hustler_down_0.svg", "art/characters/hustler/hustler_down_1.svg", "art/characters/hustler/hustler_left_0.svg", "art/characters/hustler/hustler_left_1.svg", "art/characters/hustler/hustler_right_0.svg", "art/characters/hustler/hustler_right_1.svg", "art/characters/hustler/hustler_up_0.svg", "art/characters/hustler/hustler_up_1.svg"]};
const SPRITES = ["sprites/cop_down_0.png", "sprites/cop_left_0.png", "sprites/cop_right_0.png", "sprites/cop_up_0.png", "sprites/down_down_0.png", "sprites/down_left_0.png", "sprites/down_right_0.png", "sprites/down_up_0.png", "sprites/grandma_down_0.png", "sprites/grandma_left_0.png", "sprites/grandma_right_0.png", "sprites/grandma_up_0.png", "sprites/player_down_0.png", "sprites/player_down_1.png", "sprites/player_left_0.png", "sprites/player_left_1.png", "sprites/player_right_0.png", "sprites/player_right_1.png", "sprites/player_up_0.png", "sprites/player_up_1.png", "sprites/rock_down_0.png", "sprites/rock_left_0.png", "sprites/rock_right_0.png", "sprites/rock_up_0.png", "sprites/side_down_0.png", "sprites/side_left_0.png", "sprites/side_right_0.png", "sprites/side_up_0.png"];
const EXTRA = [...SPRITES,'sprites/bike.png','sprites/car_sedan.png','sprites/car_taxi.png',
 'art/characters/delivery_transit/delivery_worker_cedar.svg',
 'art/characters/delivery_transit/delivery_worker_rush.svg',
 'art/characters/delivery_transit/transit_passenger_commercial.svg',
 'art/characters/delivery_transit/transit_passenger_rain.svg'];
const cache = new Map(); let started = false;
function load() {
  if (started || typeof Image === 'undefined') return; started = true;
  for (const rel of [...Object.values(SETS).flat(), ...EXTRA]) {
    const img = new Image(); img.decoding = 'async';
    img.onload = () => cache.set(rel, img);
    img.src = 'assets/' + rel;
  }
}
const get = (rel) => cache.get(rel) || null;
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// Population bodies: godot character sets by role, deterministic
// per body so a person keeps their face. Frame from position.
const ROLE_SETS = {
  vendor: ['bodega/mira'], dealer: ['nightlife/nightlife_regular'],
  grandmother: ['church/eileen', 'elder/elder'], law: ['elder/elder'],
  security: ['nightlife/nightlife_regular'], outreach: ['church/eileen'],
  student: ['musician/musician'], regular: ['elder/elder', 'musician/musician', 'nightlife/nightlife_regular'],
  mutant: ['conspiracy/conspiracy_uncle'], connection: ['bodega/mira'],
  crew: ['musician/musician'], conga: ['elder/elder'], tribe: ['elder/elder'],
};
const DIRS = { mira: 'south', eileen: 'south', elder: 'south', musician: 'south', conspiracy_uncle: 'south', nightlife_regular: 'down' };
function bodyImage(body) {
  const sets = ROLE_SETS[body.type] || ROLE_SETS[body.role] || ROLE_SETS.regular;
  const pick = sets[hash(body.id || body.name || (body.x + ',' + body.y)) % sets.length];
  const name = pick.split('/')[1];
  const frame = Math.abs(Math.floor((body.x + body.y) / 24)) % 2;
  return get(`art/godot/characters/${pick}_${DIRS[name] || 'south'}_${frame}.svg`)
      || get(`art/godot/characters/${pick}_${DIRS[name] || 'south'}_0.svg`);
}
function drawBody(ctx, body) {
  const role = body.type || body.role;
  const sprite = role === 'law' || role === 'security' ? get('sprites/cop_down_0.png')
    : role === 'grandmother' ? get('sprites/grandma_down_0.png')
    : role === 'player' ? get('sprites/player_down_0.png') : null;
  const img = sprite || bodyImage(body); if (!img) return false;
  ctx.drawImage(img, Math.round(body.x - 16), Math.round(body.y - 38), 32, 48);
  return true;
}
const VEHICLE_ART = { car: 'sprites/car_sedan.png', taxi: 'sprites/car_taxi.png', pedicab: 'sprites/bike.png' };
function drawVehicle(ctx, vehicle, width, height) {
  const img = VEHICLE_ART[vehicle.type] && get(VEHICLE_ART[vehicle.type]);
  if (!img) return false;
  ctx.save(); ctx.translate(vehicle.x, vehicle.y);
  if ((vehicle.vx ?? vehicle.dx ?? 1) < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, -width / 2, -height, width, height * 1.6);
  ctx.restore(); return true;
}
// Street furniture: deterministic scatter along a view rect —
// real sprites (bench/dumpster/lamp/...) at hashed sidewalk spots.
function drawFurniture(ctx, view, streets) {
  const names = SETS.FURNITURE; let drawn = 0;
  for (const s of streets || []) {
    const horizontal = Math.abs(s.x2 - s.x1) >= Math.abs(s.y2 - s.y1);
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
    for (let d = 90; d < len; d += 170) {
      const t = d / len, x = s.x1 + (s.x2 - s.x1) * t, y = s.y1 + (s.y2 - s.y1) * t;
      if (x < view.x - 80 || y < view.y - 80 || x > view.x + view.width + 80 || y > view.y + view.height + 80) continue;
      const h = hash(Math.round(x) + ':' + Math.round(y));
      const img = get(names[h % names.length]); if (!img) continue;
      const off = (h % 2 ? 1 : -1) * 26;
      const fx = horizontal ? x : x + off, fy = horizontal ? y + off : y;
      const w = 34, hh = w * img.naturalHeight / Math.max(1, img.naturalWidth);
      ctx.drawImage(img, fx - w / 2, fy - hh, w, hh); drawn++;
    }
  }
  return drawn;
}
function status() { return { loaded: cache.size, expected: Object.values(SETS).flat().length + EXTRA.length }; }
export const RealArt = { load, get, drawBody, drawVehicle, drawFurniture, status, SETS, SPRITES };
