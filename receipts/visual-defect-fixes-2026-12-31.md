# VISUAL DEFECT FIXES — 2026-12-31

Source: receipts/visual-play-2026-12-31.md. Before screenshots there;
after screenshots in receipts/visual-defect-fixes-2026-12-31/
(after-02-started / 03-walked / 04-map / 05-pause, headless Chrome
960x540 local HEAD, same sequence: click, Space, KeyD walk, KeyF,
KeyM map, Escape, Escape pause).

## Root cause (the big one)
`ReferenceError: x is not defined` at proc-people.js drawProcPerson:
a trailing comment had swallowed the `x`/`y` declarations. The throw
happened mid-draw inside V1.draw, so everything painted after
population — player, depth caps, lighting, HUD, menus (map/pause) —
never reached the canvas. That single fault explains HUD vanishing,
player invisible, and M/Esc identical frames. Fixed (concurrent lane
landed the same line fix; verified at HEAD). frame() catch now logs
the stack so the next fault names itself.

## Fixes
- ONE HUD: ui.js old top bar/zone plate/minimap no longer draw in
  play state; hud.js GTA cluster owns cash/clock/health/weapon.
  Prompt/dialogue/menus unchanged. Contradictory cash gone.
- Minimap: whole-world scale black box -> 700m local window around
  player, clipped; streets + NPC dots + player arrow visible.
- Player: pink ground ring, sprite 48x64 -> 56x74.
- Park webp 404s: assets.js requested small webp for 15 PARKS ids
  with no shipped art file; now only the 11 with art are requested.
  Capture after: failed404 [].
- Roof dominance: roof polygon inset 7% toward centroid with
  parapet rim + clipped seam grid; wall band shows around roof.
- FPS: removed per-person ctx.filter hue-rotate (offscreen pass per
  body per frame) and the duplicate HUD/minimap paint.

## Proof
- Capture after: errors [] (excl. VM proxy tunnel noise), 404s [].
- after-04-map.png: THE BLOCK map opens (GIS ways, zones, YOU).
- after-05-pause.png: PAUSED menu opens. Neither responded before.
- after-03-walked.png: single HUD, minimap populated, NPCs/posters/
  complaints desk visible.
- Tests: boot 180 frames OK; hud 28/28; menus 11/11;
  proc_people 14/14; visual_art 4/4.

## Honest remainders
- Headless fps measured 5.3 in final capture vs 11.3 in the source
  receipt — SwiftShader + concurrent-lane box load; contention vs
  code split UNKNOWN. Real-browser/phone fps still owed.
- Text occlusion still heavy at spawn (V1 panel, status lines,
  ticker, radio, tutorial, dialogue stack). Named, not fixed here.
- Player sprite at spawn sits behind dialogue/tutorial boxes in the
  capture; ring helps in open street, boxes still cover centre.
- Not deployed; ships with next bundle. Live visual UNKNOWN.
