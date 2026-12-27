# MAP AUDIT — SkidZ v18 map provenance, scale, and placement

Investigation run: 2026-12-05, in response to the operator's live
playtest of v18 (01:32 MST): "the map seems wildly wrong and
compressed… the 44 seems to be in a dumb spot, Funky Winker Beans
still way off… pigs are TINY still no motion… no generated people…
the maps should be a 1:1 match of the DTES… how did it go from
OpenStreetMap data to what the fuck is the map made off now."

Evidence only. No code changed, nothing deployed, nothing repaired.
Repos read: `~/workspace/skidz-release-v16` (live v18 source) and
`~/workspace/skidzontheblock` (main, read-only).

**Method note / limitation:** partway through this session an
execution-risk check flagged the main repo's tool output; from that
point no git commands were run in `skidzontheblock` and no repo
scripts were executed anywhere. Git-history evidence below comes
from the release-branch log read at session start, plus in-repo
receipts and docs that cite commit ids. Two estate-wide `find`/`grep`
sweeps exceeded this shared box's budget and were killed; the
bounded searches that completed are recorded verbatim in Q2.

---

## Q0 — The Shambhala C2 mapping corpus, and whether SkidZ ever ate it

**Verdict: the corpus EXISTS (PROVEN). It is NOT a DTES GIS dataset
(PROVEN). SkidZ consumed NONE of it — no code, no data (PROVEN).**

### What is actually on the shelf

1. **`~/workspace/shambhala/`** — 13 Rust crates, 402 files, 1.9 MB.
   A C2/GIS *engine*, not a map of anywhere:
   - `sham_spatial` — lat/lon coordinates as fixed-point E7 pairs,
     haversine distance, bearings, destination points, turn-radius /
     road-width geometry (`crates/sham_spatial/src/lib.rs`).
   - `sham_odin` — the ODIN registry: exactly 196 features,
     integrity-checked (`RECEIPTS.md`).
   - `sham_layers` — a layer stack with GeoTIFF import and CSV/GPX
     import (`RECEIPTS.md`, sham-021/022).
   - `sham_routing` — A* routing with turn/width constraints;
     `sham_vehicles`, `sham_api` (:8080), `sham_webui` (:8088),
     `sham_odin_svc` (:8090), `sham_offline`, `sham_redteam`.
   - 348 tests passed at the recorded checkpoint (RECEIPTS.md).
   - **Epistemic status, in its own file:** `PRESERVATION.md` —
     "RECONSTRUCTION, not the original bytes… rebuilt 2026-10-07
     under MASTER-SCAFFOLD… after the loss of his phone/laptop/SSDs."
     The forensic brief (`~/workspace/lost-tech/specs/
     shambhala-forensic-spec-brief-2026-11-20.md`) confirms the
     original (~29 crates, path `/home/mfspx/LUCIDOTA/S_H_A_M_B_A_L_A`)
     is **LOST, confirmed by exhaustion**; the tree here is the seed
     reconstruction. Its domain is **festival parking/GIS** — the
     brief's own constraint line: "Shambhala is festival PARKING/GIS,
     not pedicab… The C2 map patterns transfer; the code does not."
   - **DTES coverage: none.** No DTES street names, no Vancouver
     geography in the crates; the fixtures are festival parking
     widths and a 500-car ingress sim (RECEIPTS.md). It triangulates
     no DTES sources because it holds no DTES sources.
   - Satellites confirmed present: `~/workspace/user/files/
     CLIENT_ONTOLOGY_SHAMBHALA_5_qn6t.md`,
     `~/workspace/github-push/bundles/lucidota-shambhala.bundle`,
     `~/workspace/repomix/shambhala.md`, `~/workspace/restored/
     shambhala/` (restoration v1, 2026-11-20), `~/workspace/
     shambhala-review2-17/`, `~/workspace/shambhala-dig/`,
     `~/workspace/shambhala-wt-c2b/`.

2. **`~/workspace/cute-city-geospatial/`** (2026-11-18) — the
   "geospatial city" build. `SYNTHESIS-2026-11-18.md` + `city/`:
   38 GeoJSON features but only **5 distinct coordinate points**
   (9 located / 29 unlocated, 0 invented coordinates — unlocated
   features stay "in the mist" by rule), 97 triples / 83 things,
   10 districts / 15 streets / 15 stations / 8 shelters, and a
   homing framework whose assignment rule is "no geographic home
   without a proven coordinate/address or Zack's explicit
   placement." This is an *estate-programme* map (homing repos and
   programmes to places), not a DTES street map. `~/workspace/
   cutecity/DEV-MAP.md` maps the factory onto Cute City product
   tracks (Exchange = compute seeking, ODIN/heartbeat = presence) —
   it contains no street geometry.

3. **Did SkidZ consume any of it?** Search: `grep -ril
   "shambhala|sham_spatial|sham_odin"` over
   `skidz-release-v16/{client,data,tools,docs}` → **one hit**:
   `docs/FIND-PERCYPHON-PARKSEND.md` (a prose mention in a doc).
   Zero code imports, zero data files, zero shared coordinates.
   The game's map was built on a **separate foundation** — a direct
   Overpass fetch on 2026-11-23 (Q2) — while the Shambhala
   machinery (pinned E7 coordinates, layer stack, multi-source
   discipline) sat on the shelf unused. **PROVEN.**

---

## Q1 — What the live map is actually made of

**Verdict: PROVEN — the live world is OSM-derived building
footprints + hand-spec'd streets + lat/lon places, projected
equirectangular at 32 px/m. It is not one source; it is three
layers of very different fidelity (see Q3).**

The live client (`client/`, shipped as `dist/` in v18 —
`dist/js/dtes-geometry.js`, `dist/js/dtes-places.js`, `dist/js/
map.js` all present in the bundle):

- **Buildings + alleys (the ground truth layer):**
  `client/js/dtes-geometry.js` exports `DTES_BUILDINGS` /
  `DTES_ALLEYS` — baked pixel polygons whose ids are OSM way ids
  (e.g. way 24705904 "BC Place", way 37111511 "International
  Village"). Source: `data/osm-dtes-core-raw.json` (see Q2),
  imported as "V1 source, commit d2f840d" and converted by
  `tools/rescale_world.mjs` (`docs/WORLD-SCALE.md` §5). `map.js:4`
  imports it; `map.js:41,59` take the collision cell and scale
  from it.
- **Streets (the weak layer):** NOT geometry. `client/js/map.js`
  lines 89–110 hold two hand-typed constant tables —
  `AVENUE_SPECS` (7 avenues, one lat each) and `CROSS_SPECS`
  (13 cross streets, one lon each) — drawn as straight bands with
  stated cross-sections (8 m asphalt, 10 m arterials). Full table
  and error measurements in Q3.
- **Places / POIs:** `client/js/dtes-places.js` — a lat/lon list
  (`meta: pixelsPerMeter 32, originLat 49.320, originLon −123.170`),
  projected at load (`map.js:3, 348`). Parks: `client/js/parks.js`
  — real property-line lat/lon bounds, "from the City of Vancouver
  park footprints" (file header), projected by the same projection.
- **Coordinate system / extent / scale (as built):** equirectangular
  projection, `METERS_PER_DEGREE = 111320`, longitude scaled by
  cos(origin lat); origin lon −123.170, lat 49.320; bounds
  lon −123.170…−123.075, lat 49.269…49.320; **world 220,589 ×
  181,675 px = 6,894 × 5,677 m at 32 px/m** (`docs/WORLD-SCALE.md`
  §3; `data/derived-anchors.json` agrees: world 220589×181675,
  scale 32). Main & Hastings anchor: **(162586, 137111)**
  (`data/playable-anchors.json`, `data/corners.json`).
  Independent check by this audit: projecting the OSM Carnegie and
  Owl Drugs nodes through this frame lands within ~1–4 m of the
  shipped anchors (Q3) — the projection itself is honest.
- **The other world file:** `data/world.json` + `data/collision.bin`
  are the offline compiler's output (`tools/rust/src/bin/
  compile-world.rs`, from the same OSM raw) in the old V1 frame.
  Per `docs/WORLD-SCALE.md` §5: "**not migrated**: no web-client
  consumer reads it (the Godot experiment's data)". The live game
  does not run on world.json.

---

## Q2 — The OSM search (estate-wide, with the record)

**Verdict: an OSM import EXISTS, is in both repos, and is LIVE in
v18 (PROVEN). No build ever stopped using it (PROVEN for the
building/POI layer). The street grid was never OSM geometry at
all (PROVEN — Q3).**

### What exists

- `data/osm-dtes-core-raw.json` — 4,153,300 bytes, in BOTH
  `skidz-release-v16/data/` and `skidzontheblock/data/` (identical
  directory sets, verified by listing). `data/PROVENANCE.md`:
  fetched **2026-11-23T02:24:31Z** (factory unit U-001) from
  **OpenStreetMap via the Overpass API** (overpass-api.de;
  overpass.kumi.systems attempted first); query = highways +
  buildings + amenity/shop, bbox 49.276,−123.112 → 49.2845,−123.075
  (the V1 DTES core); 6,055 elements: 2,157 building ways, 2,490
  highway ways, 1,408 POIs, 1,726 named; ODbL, attribution ships
  in-game. File structure verified by this audit: 4,830 ways (each
  carrying inline `geometry` lat/lon arrays) + 1,225 POI nodes.
- `data/osm-sro-nightlife-raw.json` — 48,767 bytes, the second
  Overpass pull (SRO/nightlife POIs; `tools/rust/src/bin/
  fetch-sro.rs`).
- The fetch tooling is in-repo: `tools/rust/src/bin/fetch-osm.rs`
  (current), `tools/python-legacy/fetch_osm.py` (retired,
  `tools/python-legacy/RETIRED.md`). The compiler:
  `tools/rust/src/bin/compile-world.rs`, `build-dtes-places.rs`,
  `build-corners.rs`.

### Search record (commands as run, hit counts)

| Search | Result |
|---|---|
| `find` for `*.osm` in skidz-release-v16, skidzontheblock, cute-city-geospatial, shambhala | **0 files** (the import is Overpass JSON, not .osm XML) |
| `find` for `*.geojson` in the same four trees | **0 files** (the geospatial build's file is `cute-city-geo.json`) |
| `grep -ril "overpass"` in skidz-release-v16 `{data,docs,client/js,tools,receipts}` | **40+ files**, incl. `data/PROVENANCE.md`, both raw JSONs, `client/js/dtes-geometry.js`, fetch-osm/fetch-sro sources + port notes, `receipts/SHORE-PULL.md` |
| `grep -rl "openstreetmap"` (lowercase, case-sensitive) in `{data,docs,client/js}` | 0 — the name appears as "OpenStreetMap" in `data/PROVENANCE.md`; recorded so the zero is not misread |
| Estate-wide `find ~/workspace -name "*.osm"/"*.geojson"` and `grep -ril overpass` over all of `~/workspace` | **did not complete** — exceeded the shared box's budget twice, killed. The bounded searches above are the record; a full-workspace sweep remains UNKNOWN, and nothing in the bounded record suggests other OSM map work exists outside the SkidZ trees, `~/workspace/gis`, and the geospatial build (all three inspected directly) |

### When it changed (the honest timeline)

1. **2026-11-23** — OSM import (U-001 fetch, U-003 compile) at
   **8 px/m**, V1 frame, origin mid-harbour (−123.112, 49.2845);
   world 21,537×7,563 px for the DTES core (`docs/features/
   F01-real-osm-world.md`).
2. **2026-11-24** — the WORLD-SCALE lane, on the operator's
   2026-11-23 order ("THE WORLD needs to be bigger; LIKE LIFE
   SIZE… VECTOR SCALE IT ALL"): origin moved NW to (−123.170,
   49.320) and every baked cache converted ×4 to **32 px/m** by
   `tools/rescale_world.mjs` (`receipts/WORLD-SCALE.md`;
   `docs/WORLD-SCALE.md` §6.1: world_scale_test 13/13, anchor
   asserted both ways before writing). This is the change the
   operator is feeling: the world got 4× bigger per metre, so the
   camera now frames **30 × 17 m** at once, and the minimap —
   unchanged code mapping the whole frame linearly — now spans
   6.9 km, so "the DTES is a patch on it" (WORLD-SCALE §5, named
   there as a known consequence).
3. The rescaled frame shipped in the **v16 baseline** (release
   log: 97f52fe4 baseline freeze → dab7239d DEPLOY-V16) and is
   **unchanged in v17 and v18** — both were Eileen-only changes
   (commits 809ee0cf, e0574e7c and their receipts). No build
   removed or replaced the OSM layer.

So: "how did it go from OpenStreetMap data to what the map is
made of now" — **it didn't leave.** The buildings and POIs the
operator walks past in v18 are the Nov 23 Overpass pull, rescaled.
What was never OSM is the street grid under them (Q3).

---

## Q3 — Compression check: game geography vs real DTES geography

**Verdict: NOT uniformly scaled (PROVEN). The building/POI layer
matches OSM to within metres (PROVEN). The street-grid layer is
topologically ordered but positionally distorted — non-uniform,
worst east of Gore, with one real street missing entirely
(PROVEN). "The whole map is compressed" as a single claim:
DISPROVEN. "The east-side street grid is compressed to roughly
half-to-two-thirds scale" : PROVEN.**

Real values below are computed from the estate's own OSM raw file
(way `geometry` arrays and POI nodes — the triangulated source),
not from memory. Game values are the shipped constants
(`client/js/map.js` AVENUE_SPECS/CROSS_SPECS) and shipped anchors
(`data/derived-anchors.json`, `data/playable-anchors.json`).

### Anchor pairs — POIs (these are TRUE)

| Pair | Real (OSM) | Game (shipped) | Error |
|---|---|---|---|
| Main & Hastings → Carnegie Community Centre (node 1502585720) | 43.0 m | 43.6 m (dx −7.0, dy +43.0 m) | ~1 m |
| Main & Hastings → Owl Drugs (node 10925690442) | 10.2 m | 7.0 m | ~3 m |
| Main & Hastings → Funky Winker Beans (node 11514535412) | Δlon −425.1 m, Δlat +43.5 m | Δ −429.1 m, +43.6 m | ~4 m |

The POI layer is a faithful projection. Full stop.

### Avenues — N-S spacing (map.js:89–95 vs OSM centrelines near Main)

| Avenue | Game lat (spec) | Real lat (OSM) | Offset |
|---|---|---|---|
| Powell | 49.28333 | ≈49.28323 | +11 m N |
| Cordova | 49.28220 | ≈49.28232 | −13 m |
| Hastings | 49.28151 | ≈49.28137 | +16 m N |
| Pender | 49.28080 | ≈49.28041 | **+43 m N** |

Block heights (centreline to centreline):

| Block | Game | Real | Ratio |
|---|---|---|---|
| Powell → Cordova | 125.8 m | 101.3 m | **1.24× (stretched)** |
| Cordova → Hastings | 76.8 m | 105.8 m | **0.73× (compressed)** |
| Hastings → Pender | 79.0 m | 106.9 m | **0.74× (compressed)** |

### Cross streets — E-W spacing (map.js:98–110 vs OSM near Hastings)

| Street | Game lon (spec) | Real lon (OSM) | Offset |
|---|---|---|---|
| Cambie | −123.10984 | −123.11325…−123.10864 | within range |
| Abbott | −123.10780 | −123.10764…−123.10621 | ~15 m W of nearest edge |
| Carrall | −123.10415 | −123.10645…−123.10407 | within range (Carrall jogs) |
| Columbia | −123.10245 | −123.10235…−123.10218 | ~25 m W |
| Main | −123.09998 | ≈−123.10000 | ~2 m ✓ |
| Gore | −123.09750 | ≈−123.09747 | ~2 m ✓ |
| Jackson | −123.09555 | ≈−123.09343 | **154 m W** |
| Heatley | −123.09320 | ≈−123.08955 | **265 m W** |

Spans:

| Span | Game | Real | Ratio |
|---|---|---|---|
| Main → Gore | 179.9 m | 186.6 m | 0.96× |
| Main → Abbott | 567 m | ≈500 m | 1.13× |
| Main → Carrall | 303 m | ≈379 m | 0.80× |
| **Gore → Jackson** | **141.5 m** | **≈293 m** | **0.48×** |
| **Main → Heatley** | **492 m** | **≈762 m** | **0.65×** |

East of Gore the specs stop tracking OSM and become an evenly
spaced ladder (≈0.0019–0.00235° per street: Jackson −123.09555,
Heatley −123.09320, Hawks −123.09120, Campbell −123.08930,
Raymur −123.08740). **Dunbar Street — a real street between Gore
and Jackson — has no entry in CROSS_SPECS at all.** The real
Heatley Avenue sits roughly where the game draws "Campbell
Avenue." Street *order* is preserved; street *positions* east of
Gore are compressed into about two-thirds of their real span and
shifted up to ~265 m west of their names.

### The collision this causes (one concrete instance)

Oppenheimer Park's bounds in `client/js/parks.js` are true
City-of-Vancouver footprint lat/lon (lonW −123.09548, lonE
−123.09442, latS 49.28226, latN 49.28327; centre ≈369.6 m E,
139.7 m N of Main & Hastings in the game's own frame). The game's
Jackson Avenue spec (−123.09555) falls **~5 m west of the park's
west edge** — the drawn Jackson Ave runs through the park's west
edge, instead of ~154 m east of where it's drawn, clear of the
park. Two layers, two fidelities, visibly disagreeing on the same
screen. That is the mechanism behind "wildly wrong": not a broken
projection — a true building/POI/park layer laid over a
hand-approximated street grid that contradicts it.

### Why it also *feels* compressed even where it's true

At 32 px/m the camera view is 30 × 17 m (`docs/WORLD-SCALE.md`
§2) — one corner at a time, where the old 8 px/m frame showed
120 × 68 m. And the minimap spans the full 6,894 m frame, so the
DTES slice is a small patch on it. Both were named, deliberate
consequences of the Nov 24 life-size order; both read as
"compressed" from the player's seat.

---

## Q4 — The 44, and Funky Winker Beans

### The 44

**Verdict: there is NO route 44 anywhere in the shipped game's
transit data (PROVEN). There is no authored 44 placement to be in
a dumb spot (PROVEN). If the operator saw a 44 live, the only
remaining source is the real-time feed (UNKNOWN which he saw —
his session cannot be replayed from here).**

- `client/data/bus-timetables.json` route keys (the dealt GTFS
  timetable): 3, 4, 5, 6, 7, 8, 10, 14, 16, 17, 19, 20, 22, 23, 50,
  84, 209, 210, 211, 214, N8, N9, N10, N15, N17, N19, N20, N22,
  N24, N35, R5 — **no 44**.
- The ambient traffic deck, `client/js/minigames-extra.js:40`
  `BUS_ROUTES`: R5, 14, 16, 20, 7, 160, N20, N35, 19, 22, N19, N8,
  N15, N24, 3, 8 — **no 44**.
- `client/js/map.js` sim deck labels (line 457): '14 / R5',
  '20 / 16' — no 44. The only "44" string in client code is a
  building-portrait glyph comment (`client/js/building-art.js:6409`).
- The live path: `client/js/transit.js` + `bus-schedule.js` header
  — when the estate repeater's GTFS-RT feed is live, real vehicles
  are plotted by their real lat/lon through the projection. The
  real TransLink **44 (UBC ↔ Downtown/Waterfront via West 4th and
  the Burrard Bridge)** runs through downtown **west of Cambie** —
  at the far west edge of, and mostly outside, the DTES slice. On
  the 6.9 km-frame minimap a live 44 would appear far west of the
  action. That is the feed being truthful, not a placement bug —
  but from the player's seat, a 44 showing downtown-west while the
  dealt routes cluster on Hastings/Main can read as "in a dumb
  spot."

### Funky Winker Beans

**Verdict: the placement is PROVEN faithful to the triangulated
source. The operator's "way off" is DISPROVEN as a position error
in the POI — and PROVEN as a street-grid artifact (Q3) that makes
a correctly placed pub sit in the wrong place relative to the
drawn street.**

- Real: OSM node 11514535412, lat 49.2819011, lon −123.1058933,
  tags include `addr:housenumber: 37`, `addr:street: West Hastings
  Street`, `amenity: bar`, `check_date: 2026-01-28`
  (`data/osm-dtes-core-raw.json`; the same node, same coords, in
  `data/osm-sro-nightlife-raw.json` — two estate pulls agree).
- Game: `client/js/dtes-places.js` carries the identical lat/lon;
  `data/derived-anchors.json` puts it at (148855.02, 135717.44) —
  Δ from Main & Hastings (−429.1 m, +43.6 m) vs the real
  (−425.1 m, +43.5 m): **~4 m of total error**.
- Why it *looks* wrong in play: W Hastings genuinely jogs north
  west of Carrall — the pub's real latitude is 43.5 m north of
  E Hastings' latitude. But the game draws Hastings as one straight
  band at the spec lat 49.28151 (`map.js:91`), whose north edge
  sits at lat ≈49.28160. Against the **drawn** street, the pub
  floats **~38.5 m north of the band's north edge** — deep inside
  the block, off the street it belongs to. The POI is right; the
  street under it is a straightedge laid over a street that isn't
  straight.

---

## Q5 — Pigs and generated people (scope facts only)

### Pigs

**Verdict: "tiny" PROVEN. "No motion" PROVEN for animation (the
figures translate but never animate).**

- The visible pigs are the pig-cops: PIGGY 7UP and PIGGY SASHAY
  (`client/js/v1-entities.js:1176–1177`, state 'patrol', speed
  `serviceSpeedPx('police')`) and the dealt PIGGY PATROL people
  (role 'pig-cop', `v1-entities.js:1246–1247, 1295`).
- Sprite: `client/assets/sprites/cop_{down,up,left,right}_0.png` —
  **64×96 px, exactly ONE frame per direction.** The player is
  96×128 with **two** frames per direction.
- The loader says it plainly (`client/js/assets.js:7–8`):
  `WALKING_CHARACTERS = ['player']` — the player is the only
  character with walk frames; `DIRECTIONAL_CHARACTERS = ['grandma',
  'cop', 'rock', 'down', 'side']` are loaded as single static
  frames. No NPC of any kind has a walk cycle.
- Draw size: every person in the v1 world is drawn by `drawPerson`
  (`client/js/v1.js:1459`) at **32×48 px** — at 32 px/m that's a
  1.0 m × 1.5 m figure, against the player's 48×64 (1.5 m × 2.0 m).
  The pigs render at ⅔ the player's width and ¾ his height, as a
  static cut-out that slides. Patrol *movement* exists in code
  (patrol state + speed); sprite *motion* does not.
- The other "pigs" are logic, not pictures: `client/js/systems/
  pigs.js` — the Pig Powers roster (8 Pig Powers, 2 base ranks,
  6 Chauvinist Pigs; `tools/pigs_test.mjs` header) is a behaviour/
  jurisdiction state machine with no sprites of its own.
  `client/assets/enemies/official/chauvinist-pigs.png` and
  `pig-powers.png` are concept art, not in-game sprites.

### Generated people

**Verdict: the generator EXISTS, is tested, and ships in the
bundle (PROVEN). It is NOT wired into the live crowd (PROVEN) —
the people the operator sees are five stock sprite sets.**

- The Percyphon character generator is real:
  `client/js/systems/charactergen.js` + `spritegen.js`, with
  55 layer PNGs in `client/assets/layers/` (bases, bottoms,
  accessories…), and `tools/charactergen_test.mjs` proving
  byte-parity with the Rust Percyphon engine, determinism, and
  200 distinct residents from one seed. It ships:
  `dist/js/systems/charactergen.js` is in the v18 bundle.
- But the live crowd path never calls it. Import search across
  `client/js/*.js` + `client/js/systems/*.js`: `generateResident`
  is imported only by `systems/gender.js:42` and referenced by
  `systems/sewers.js:27–30` (as a discipline model). `npc.js`,
  `v1.js`, and `v1-entities.js` — which spawn and draw every
  person on the street — contain no charactergen import. The
  crowd the operator meets is drawn from the five stock
  directional sets in `assets.js:8` (grandma, cop, rock, down,
  side) plus the player.
- Ownership/scope facts for the operator's decision: charactergen
  is the WO-11 Percyphon work, carried in the EPIC3 programme
  (EPIC3 prep commit 696fcc3f "Percyphon wiring"; the EPIC3 packet
  is DRAFT and parked behind EPIC2 per the release record — the
  generator's crowd-wiring has no shipped lane yet).
  `release/epic3/asset-db.json` (211 entries) is an item/asset
  registry (mobility items, etc.), not a people generator.

---

## Summary for the operator

1. **The OSM data never left.** Buildings and POIs in v18 are the
   Nov 23 Overpass pull, rescaled — accurate to ~1–4 m at every
   anchor this audit checked.
2. **The street grid is the forgery** — hand-typed lat/lon
   constants in `map.js` that were never OSM geometry. North–south
   blocks run 0.73×–1.24× of real; east of Gore the grid compresses
   to ~0.48–0.65×, every street from Jackson east sits up to
   ~265 m west of its real line, and Dunbar Street doesn't exist.
   True layers (buildings, parks, POIs) visibly contradict it —
   e.g. Jackson Ave drawn through Oppenheimer Park's west edge.
3. **Funky Winker Beans is in the right place** — against a
   straightedge Hastings that isn't where the real street bends,
   so it reads as lost inside the block.
4. **There is no 44 in the game data.** A live 44 can only be the
   real-time TransLink feed plotting a real bus on its real
   (far-west) downtown routing.
5. **The pigs are 32×48 static cut-outs** — one frame, no walk
   cycle, ⅔ the player's width. The people generator exists,
   passes its tests, ships in the bundle — and is wired to
   nothing the player can see.
6. **Shambhala was never in this game.** The C2 corpus is a
   reconstruction of a lost festival-parking/GIS engine with zero
   DTES data; the game's map was built from a separate, direct
   OSM pull, and the C2 pinning/layering discipline was never
   applied to it.

— Muse (map audit, evidence only; no code changed)
