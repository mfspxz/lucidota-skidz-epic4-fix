# REDTEAM P0 FIXES — 2026-12-31

- GPS KeyP dead: menus.js no longer captures KeyP for pause (Escape only);
  main.js KeyP opens Sparkle GPS big menu.
- Radio N double-fire: mute moved N→U (input.js), N is radio station-next
  only; radio comment corrected.
- Merch wear dead code: merch-shop imported in main.js, game.merchShop wired
  to V1Economy.inventory, worn drawn on player, O cycles owned merch.
- Integration bark denominator: dynamic (types×3+16), 217 PASS rerun.
- Multiplayer abuse: per-socket rate limits state 80ms/chat 400ms/
  complaint 10s/hail 30s/ping 1s; coords clamped to world frame
  220589×181675, facing ±π; reserved names (Zack/admin/Boots/pony…)
  suffixed -fan; Origin allowlist cutecity.cc + localhost.
  REDEPLOYED skidz-multi batched (1 connector execute, bindings preserved
  ROOMS DO), live health ok, bad-origin probe 403.
- GPS privacy: coarse delay now SERVER-side pending queue (direct GET
  cannot bypass), precise auto-expires 300s server-side, hail coords
  dropped server + never sent by client, constant-time token compare,
  off deletes pending too. Backend still not deployed (KV/secret lane).
- SW precache: +10 modules (duo-cops, merch-shop, rider, multiplayer,
  radio, sage-cult, sparkle-gps, citywide, synth-audio, voices),
  SW_CACHE version 10→11.
- Sage poster: CLAIMED label first in same line/size, poster text wraps
  full (no crop), unverified 40sqft bark dropped.

Proof: tools/redteam_p0_test.mjs 30 PASS; integration 217, multiplayer 23,
radio 23, merch 34, sage 15, gps 16, p0 10, menus 11; boot 180 OK.
