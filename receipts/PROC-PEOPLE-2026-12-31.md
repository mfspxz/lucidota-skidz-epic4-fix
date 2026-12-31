# Proc-gen people — 2026-12-31 (NPC wave, lane PROC GEN PEOPLE)

Zack: 6969 extra spawns of 1–3, real entropy, MY ART AT ALL COSTS.

## Census (real art only)
- Clothing layers `client/assets/layers/` (55 PNG): base 4 dirs;
  tops 6, bottoms 4, feet 3, heads 6, gloves 2, glasses 2,
  accessories 3 (up+down; acc_bag_shoulder down-only, fallback coded).
- Models (27): godot character sets 6 (mira/eileen/conspiracy_uncle/
  elder/musician/nightlife_regular), pedestrians 6, delivery/transit 4,
  hustler, sprite-skins 6, sprite chars 4 (grandma/down/rock/side).

## Generator `client/js/proc-people.js`
- Entropy breadbasket: refillable 256-word pool from
  crypto.getRandomValues; seeded xoshiro128** mode for replay/tests;
  unbiased bounded ints (rejection sampling).
- Person = zone (12) × role (20, zone-biased weights — auto-ontology
  editable data tables) × model × palette (12 hue-rotates) × clothing
  (18,144 combos) × name (42×34) × epithet (17) × bark (16) ×
  scale/pace/headingBias for herd lanes.
- Combinatorial space: clothing 18,144; identity 30,203,228,160;
  total 548,007,371,735,040 (5.48e14).
- Spawn = 1–3 people weighted 50/35/15 (mean 1.65).
- Draw: layered composite base→bottom→feet→top(hue-rotated)→gloves→
  acc→head→glasses via RealArt cache; falls back to godot role sprite
  until layers load. Every census body lazily dressed, seeded by id
  (clothes persist). Integrated in v1-entities drawPopulationBody.

## Proof `tools/proc_people_test.mjs` — 14 PASS / 0 FAIL
- Uniqueness @10,000 seeded: 10,000/10,000 unique keys (100%).
- Capacity 6,969 spawns: 11,407 people, 11,407 unique, 0 dupes,
  mean group 1.637, all 12 zones 561–606 spawns, 20 roles,
  generated in ~0.8–1.2 s.
- Seeded determinism proven; crypto entropy mode proven by invocation.
- Every clothing layer asset exists on disk.
- Boot test: BOOT OK 180 frames (merch 404 pre-existing stub).

## Limits
- Layer art is up/down only; left/right reuse down.
- Herd movement/zones telemetry is sibling lanes; pace/headingBias
  fields are the interface.
- Visual composite unproven in browser on this VM (no headless
  Chrome); live check after deploy.
