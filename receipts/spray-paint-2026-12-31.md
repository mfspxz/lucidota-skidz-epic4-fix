# Spray paint — 2026-12-31
Census: v1-spray.js modal panel existed but drawWorld/drawOverlay were never called — invisible. Rebuilt in-world.
Controls: hold G paint wall/ground you face · C colour · T design (SKIDZ/crown/pigeon/heart/star/freehand) · B buff mode.
Cans: loot/merch spray_can auto-equips, 12 walk-over ground cans, ~7s paint/can, meter HUD + reticle.
Tags: stencil reveals L→R over ~3s hold; freehand strokes; 24 rival tags buff grey; zone completion % (gastown/chinatown/dtes-core/strathcona) in HUD; NPC comment on completion; heat via existing main.js painting watcher (strokes book); particles; sound hook (click, no spray wav yet); persistence localStorage skidz-spray-v1.
Proof: tools/spray_test.mjs 11 PASS/0 FAIL; boot 180 frames OK (Merch 404 pre-existing).
