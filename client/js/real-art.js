// real-art.js — Zack PNG art wiring. SVG PURGE 2026-12-31:
// every set below is PNG (sprites/layers/furniture/tiles/
// parks/landmarks/enemies/benchmark); building portraits
// load via assets.js Sprites (assets/buildings/small/*.png).
// OG Municipal Window palette is in the art itself; procedural
// fallbacks stay when an image has not loaded yet.
const SETS = {"FURNITURE": ["furniture/barricade.png", "furniture/bench.png", "furniture/cart.png", "furniture/cone.png", "furniture/dumpster.png", "furniture/fence.png", "furniture/hydrant.png", "furniture/lamp.png", "furniture/newsbox.png", "furniture/pole.png", "furniture/tires.png", "furniture/vending.png"], "LAYERS": ["layers/acc_backpack_grey_down.png", "layers/acc_backpack_grey_up.png", "layers/acc_backpack_red_down.png", "layers/acc_backpack_red_up.png", "layers/acc_bag_shoulder_down.png", "layers/base_down.png", "layers/base_left.png", "layers/base_right.png", "layers/base_up.png", "layers/bottom_jeans_down.png", "layers/bottom_jeans_up.png", "layers/bottom_pants_black_down.png", "layers/bottom_pants_black_up.png", "layers/bottom_shorts_khaki_down.png", "layers/bottom_shorts_khaki_up.png", "layers/bottom_track_grey_down.png", "layers/bottom_track_grey_up.png", "layers/feet_boots_brown_down.png", "layers/feet_boots_brown_up.png", "layers/feet_runners_white_down.png", "layers/feet_runners_white_up.png", "layers/feet_shoes_black_down.png", "layers/feet_shoes_black_up.png", "layers/glasses_shades_down.png", "layers/glasses_shades_up.png", "layers/glasses_specs_down.png", "layers/glasses_specs_up.png", "layers/gloves_mitts_down.png", "layers/gloves_mitts_up.png", "layers/gloves_work_down.png", "layers/gloves_work_up.png", "layers/head_cap_ev_detail_down.png", "layers/head_cap_ev_detail_up.png", "layers/head_cap_ev_down.png", "layers/head_cap_ev_up.png", "layers/head_hair_bun_grey_down.png", "layers/head_hair_bun_grey_up.png", "layers/head_hair_long_down.png", "layers/head_hair_long_up.png", "layers/head_hood_grey_down.png", "layers/head_hood_grey_up.png", "layers/head_toque_red_down.png", "layers/head_toque_red_up.png", "layers/top_hoodie_rust_down.png", "layers/top_hoodie_rust_up.png", "layers/top_jacket_black_down.png", "layers/top_jacket_black_up.png", "layers/top_parka_green_down.png", "layers/top_parka_green_up.png", "layers/top_slicker_yellow_down.png", "layers/top_slicker_yellow_up.png", "layers/top_tee_logo_down.png", "layers/top_tee_logo_up.png", "layers/top_tee_white_down.png", "layers/top_tee_white_up.png"], "LANDMARKS": ["landmarks/gate-lantern.png", "landmarks/gate-medallion.png", "landmarks/gate-panel.png", "landmarks/gate-roof-strip.png", "landmarks/millennium-gate.png"], "ENEMIES": ["enemies/official/chauvinist-pigs.png", "enemies/official/hobo-warmage-concept.png", "enemies/official/pig-powers.png"], "PARKS_OFFICIAL": ["parks/small/andy-livingstone-park.webp", "parks/small/ashtray-alley-v1.webp", "parks/small/ashtray-alley.webp", "parks/small/blood-alley.webp", "parks/small/crab-park.webp", "parks/small/oppenheimer-park.webp", "parks/small/pigeon-park.webp", "parks/small/piss-alley.webp", "parks/small/stanley-park-seawall.webp", "parks/small/sun-yat-sen-garden.webp", "parks/small/thornton-park.webp", "parks/small/victory-square.webp"], "MCP_PROOF": ["mcp-proof/street-kid-frame-a.png", "mcp-proof/street-kid-frame-b.png", "mcp-proof/street-kid-preview.png", "mcp-proof/street-kid-sheet.png"]};
const SPRITES = ["sprites/cop_down_0.png", "sprites/cop_left_0.png", "sprites/cop_right_0.png", "sprites/cop_up_0.png", "sprites/down_down_0.png", "sprites/down_left_0.png", "sprites/down_right_0.png", "sprites/down_up_0.png", "sprites/grandma_down_0.png", "sprites/grandma_left_0.png", "sprites/grandma_right_0.png", "sprites/grandma_up_0.png", "sprites/player_down_0.png", "sprites/player_down_1.png", "sprites/player_left_0.png", "sprites/player_left_1.png", "sprites/player_right_0.png", "sprites/player_right_1.png", "sprites/player_up_0.png", "sprites/player_up_1.png", "sprites/rock_down_0.png", "sprites/rock_left_0.png", "sprites/rock_right_0.png", "sprites/rock_up_0.png", "sprites/side_down_0.png", "sprites/side_left_0.png", "sprites/side_right_0.png", "sprites/side_up_0.png"];
const EXTRA = [...SPRITES,'sprites/bike.png','sprites/car_sedan.png','sprites/car_taxi.png',
 'sprites/acid.png','sprites/bag.png','sprites/bus_16.png','sprites/bus_20.png','sprites/bus_R5.png',
 'sprites/cps_van.png','sprites/phone.png','sprites/spray_paint.png','sprites/weed.png',
 'tiles/alley.png','tiles/asphalt.png','tiles/pigeon_grass.png','tiles/shop_bar.png',
 'tiles/shop_bodega.png','tiles/shop_hotel.png','tiles/shop_pharmacy.png','tiles/sidewalk.png',
 'benchmark/bus.png','benchmark/junkyard.png','benchmark/npc-grandma.png','benchmark/player.png',
 'benchmark/street-corner.png','benchmark/street-props.png','benchmark/ui-screen.png','benchmark/vfx-sheet.png',
 'parks/small/andy-livingstone.webp','parks/small/blood-alley.webp','parks/small/crab.webp','parks/small/maclean.webp',
 'parks/small/oppenheimer.webp','parks/small/pigeon.webp','parks/small/stanley-park.webp','parks/small/strathcona.webp',
 'parks/small/sun-yat-sen.webp','parks/small/thornton.webp','parks/small/trillium-north.webp','parks/small/victory-square.webp'];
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
// Population bodies: Zack's PNG sprite families by role,
// deterministic per body so a person keeps their face.
// SVG PURGE (2026-12-31, Zack): no SVG in load/draw paths;
// godot/skin/hustler SVG sets deleted, PNG families only.
const ROLE_SETS = {
  vendor: ['side', 'down'], dealer: ['side', 'rock'],
  grandmother: ['grandma'], law: ['cop'], security: ['cop'],
  outreach: ['grandma', 'down'], student: ['down', 'side'],
  regular: ['down', 'side', 'rock', 'grandma'],
  mutant: ['rock'], connection: ['side'], crew: ['down', 'rock'],
  conga: ['down'], tribe: ['side'], hustler: ['side'],
  player: ['player'],
};
function bodyDir(body) {
  const d = body.dir || body.direction || body.facing;
  if (['down','up','left','right'].includes(d)) return d;
  const vx = body.vx ?? body.dx ?? 0, vy = body.vy ?? body.dy ?? 0;
  if (Math.abs(vx) > Math.abs(vy) && vx) return vx < 0 ? 'left' : 'right';
  if (vy) return vy < 0 ? 'up' : 'down';
  return 'down';
}
function bodyImage(body) {
  const sets = ROLE_SETS[body.type] || ROLE_SETS[body.role] || ROLE_SETS.regular;
  const pick = sets[hash(body.id || body.name || (body.x + ',' + body.y)) % sets.length];
  const dir = bodyDir(body);
  const frame = pick === 'player' ? Math.abs(Math.floor((body.x + body.y) / 24)) % 2 : 0;
  return get(`sprites/${pick}_${dir}_${frame}.png`)
      || get(`sprites/${pick}_down_0.png`);
}
function drawBody(ctx, body) {
  const img = bodyImage(body); if (!img) return false;
  // ART VISIBLE (2026-12-31 screenshot proof): 32x48 bodies
  // read as ants under a 1200px camera + HUD. 46x69 with a
  // contact shadow matches player sprite scale (48x64).
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(body.x, body.y + 9, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(img, Math.round(body.x - 23), Math.round(body.y - 59), 46, 69);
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
    for (let d = 60; d < len; d += 105) { // ART VISIBLE density
      const t = d / len, x = s.x1 + (s.x2 - s.x1) * t, y = s.y1 + (s.y2 - s.y1) * t;
      if (x < view.x - 80 || y < view.y - 80 || x > view.x + view.width + 80 || y > view.y + view.height + 80) continue;
      const h = hash(Math.round(x) + ':' + Math.round(y));
      const img = get(names[h % names.length]); if (!img) continue;
      const off = (h % 2 ? 1 : -1) * 34;
      const fx = horizontal ? x : x + off, fy = horizontal ? y + off : y;
      const w = 54, hh = w * img.naturalHeight / Math.max(1, img.naturalWidth);
      ctx.drawImage(img, fx - w / 2, fy - hh, w, hh); drawn++;
    }
  }
  return drawn;
}
function status() { return { loaded: cache.size, expected: Object.values(SETS).flat().length + EXTRA.length }; }
export const RealArt = { load, get, drawBody, drawVehicle, drawFurniture, status, SETS, SPRITES };
