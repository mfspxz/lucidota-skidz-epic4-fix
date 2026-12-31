# ART VISIBLE — 2026-12-31

Screenshot proof: receipts/art-visible-2026-12-31/03-spawn-8s.png
(headless Chrome, local HEAD, title -> Space -> Space -> play).
Canvas pixel stats: spawn-2s 13,502 distinct colours sampled,
spawn-8s 17,949, spawn-20s 43,006; non-black 88-97%.
Before (select/frozen frame): 1,580 colours, flat slabs, tiny bodies.

## Root causes found by looking
1. Frame fault: proc-people x/y declarations sat inside a comment
   (ReferenceError aborted every draw before player/HUD) — fixed,
   committed 8e66ef40 by black-gameplay lane sweep.
2. Bodies 32x48 under 1200px camera read as ants -> 46x69 +
   contact shadow (real-art drawBody, proc-people drawProcPerson).
3. Furniture sparse/tiny: spacing 170->105, width 34->54.
4. Full-size park PNGs (56MB) in real-art load set -> parks/small
   WebP derivatives; renderer OOM/target-closed on start stopped.
5. Building façades flat until heavy portrait pool arrives ->
   light shop-tile PNG band on every south façade (map.js);
   bespoke/pool portraits replace whole building when loaded
   (59161521 priority loader, 292MB -> 11MB WebP).
6. Capture lesson: one Space = select screen, second = play;
   state verified 'play' in-page, Sprites 257/272 loaded.

## Visible in screenshot
Building portraits/storefronts, Sage/famation posters, Complaints
Dept desk + PLEASE COMPLAIN, Mira/Marty/Roland sprites at readable
scale, vending/dumpster furniture, HUD/radio/tutorial.

## Gaps
HUD occludes large frame share (other lane), roofs still slab-heavy
at spawn, 15 park small-WebP 404s (assets.js PARKS list), live
deploy of this HEAD owed by deploy lane, phone visual UNKNOWN.
Boot test: BOOT OK 180 frames.
