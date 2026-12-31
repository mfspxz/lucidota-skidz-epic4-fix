# VISUAL REGRESSION — no art anywhere (2026-12-31)

Zack: "game is worse, no art anywhere added at all." He was right
about the first screen. Headless Chrome is policy-blocked on this
VM, so proof is a canvas recorder: real main.js draw code run
headless, every draw op recorded, frame composited with PIL from
the actual art files (clip/gradient/relief approximated; ops and
pixel stats are exact).

## Root causes (measured)

1. **Spawn view had zero building art.** 2117 buildings, 186
   bespoke portraits (8.8%); spawn (Hastings at Cambie) view:
   6 buildings, 0 with portraits. Flat procedural slabs.
2. **Godot building set loaded, never drawn** (real-art SETS;
   later purged by art-audit lane 5453f036).
3. **Player drew procedural rects**; player sprite set loaded,
   unused.
4. **292MB of 2400px building portraits + 24MB parks fired at
   import**, all concurrent — small sprites starved, procedural
   fallback is what a phone sees for ages. Live v20 freeze
   cdb98f87 also predates post-freeze lanes; SW cache-first.
5. Relief contour alpha 120 painted over façades (last in
   ground pass).

## Fixes

- map.js `buildingArtImage()`: bespoke portrait wins; every
  other building wears a deterministic portrait-pool façade
  (concurrent visual lane refined godot pick → PNG pool).
  Depth caps use same image.
- player.js: real `player_{facing}_{frame}` sprite, procedural
  fallback kept.
- assets.js: small WebP derivatives (buildings max 768px,
  parks max 1024px): **292+24MB → 7.0+4.4MB**; light sprites
  first (cap 12), heavy after (cap 6).
- topo.js: contour alpha 120 → 36.

## Before / after (same spawn frame, recorder)

- frame-before.png: onscreen drawImage 413, building art 0,
  unique colours 7,097.
- frame-after.png: onscreen drawImage 357 (fewer, larger art),
  building portraits drawn onscreen, player sprite drawn,
  unique colours **63,364**.
- Screenshots: receipts/visual-2026-12-31/frame-{before,after}.png
  (composite ignores canvas clip, so portraits paint their full
  rect; browser clips to footprint ∪ roof).

## Tests

- tools/visual_art_test.mjs: 4 PASS / 0 FAIL — every building
  in world (2117) has an art image, small derivative exists
  for every registered portrait/card.
- boot_test: BOOT OK 180 frames.

## Still true / UNKNOWN

- HUD covers top/right/bottom heavily (double HUD named in
  playthrough 3) — not fixed here.
- Live play.cutecity.cc is v20 freeze; this fix needs v20.1
  deploy (cloudflare lane) + SW cache bump to reach Zack.
- Real-browser/phone visual UNKNOWN (no browser on VM).
