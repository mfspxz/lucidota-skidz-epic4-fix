# Godot import ALL + cohesive world — 2026-12-31

Zack: import ALL art assets into the game dev IDE; road texture/cohesive world,
not floating islands, Pokemon-like movement.

## Import
Sources: SKIDZ-ALL-ORIGINAL-ART.zip (1349 PNG + 19 JPG, 286 SVG excluded — SVG
purge), client/ current PNGs, godot-assets/ PNGs = 2027 source items.
Unique-by-sha256 imported into godot-skidz/art/all/<category>/, game-ready
max-dim 448 (opaque facades JPG q82, alpha PNG), duplicates recorded in
tools/ALL-ART-MANIFEST.csv, summary ALL-ART-SUMMARY.json.
Godot 4.3 headless --import exit 0; .import count = imported file count.

## Cohesive world (main.gd rewrite)
Continuous sidewalk base tiled 4096x2560; asphalt Hastings/Main/Cordova/Pender/
Abbott/Gore with curbs/dashes/crosswalks/signs; alley + shop-apron tiles;
contiguous building rows bases on sidewalks, bottom-cropped facades, plinth +
shadow + collision; Carnegie/Balmoral/Astoria/Rickshaw heroes; parks grass+art;
furniture grounded with shadows; Boots desk.
Movement: 4-dir WASD, player_<dir>_<0/1> walk frames, bob, shadow, y-sort,
camera zoom 1.45 smoothing+limits. 28 NPCs moving, bus/taxi/sedan/bike traffic.

## Proof
--demo scripted stroll 10.5s under xvfb: frames frame-0..4.png (1280x720),
movement.mp4, complaints=1 stamped in demo. Frames visually inspected:
continuous road/sidewalk, grounded facades, readable characters — not islands.
Gaps: building art black margins remain in some facades; web export templates
not downloaded; NPC kinds limited to 5 sprite families (tinted variants).
