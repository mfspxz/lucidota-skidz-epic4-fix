# MAP REAL + MERCH + MORE BALMORAL — 2026-12-31

## Map verdict: REAL, with labelled simplification
Audit `tools/map_reality_audit.mjs` vs `data/osm-dtes-core-raw.json`
(OSM extract) + elevation provenance: **28 PASS / 0 FAIL**.
- Avenues (9) at Main St: all within 0.6 m of OSM median after fix.
- Cross streets (16) at Hastings: all within 23 m (Main worst,
  diagonal); east of Gore within 3.3 m.
- Elevation: NRCan HRDEM LiDAR DTM 20 m posts, 345×284, 32 px/m.
- Simplification labelled in map.js: real avenues/cross streets run
  diagonal (Gastown grid); game draws horizontal/vertical at
  Main/Hastings anchor latitudes. Buildings/alleys are OSM geometry.

### Discrepancies found + fixed
- Prior St spec 49.27300 was **419 m south** of real Prior at Main
  (49.27677). Fixed. (Terminal Ave diagonal south of that is not
  separately drawn — UNKNOWN/labelled.)
- All 9 avenue lats off 10–45 m at Main. Fixed to OSM medians.
- Abbott lon 43 m west, Cambie 35 m east of OSM @Hastings. Fixed.

## Merch: 8 items, buy + wear
Stall `merch-main-10` SKIDZ MERCH on Main (existing v1-merch buy
path → economy inventory, prices = catalog, registry lines added):
Trike Sign Tee $25, Boots Stamp Hoodie $40, Balmoral Tee $25,
Hobo Cop Cap $18, Pony Glitter $12, Complaint Pad $6,
Sparkle Pony Plush $30, FAMATION Poster $9.
Wear: `client/js/merch-shop.js` slots torso/head/sparkle/held/
companion, owned-only, persists, outfit cosmetic shape for
player.js. Seam: main.js `game.merchShop` wiring left to
integration (main.js under concurrent lane surgery at build time).

## Balmoral expansion
Cast 12→**20** (+Glitter Gwen, Professor Pigeon, Night Bus Nadia,
Buff Crew Bev, SRO Sam, Velvet Vice, Madame Ledger, Cherry Chrome;
all fictional adults 25+), jokes 24→**36** (dialogue dlg-207..218),
quests 4→**7** (Merch Run, Glitter Cleanup, Pony Duet Night).

## Tests
map-reality 28/28, merch-shop 34/34, balmoral 83/83,
boot 180 frames OK, herd 19/19, person-types 1001/1001.
