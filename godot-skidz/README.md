# SkidZ on the Block — Godot cohesive world

Godot 4.3 stable. ALL SkidZ art imported, zero SVG.

## Art import (ALL)
`python3 tools/import_all_art.py` — sources: `~/workspace/SKIDZ-ALL-ORIGINAL-ART.zip`
(1349 PNG + 19 JPG; 286 SVG excluded per Zack's SVG purge), current `client/` PNGs,
`godot-assets/` PNGs. Deduped by sha256 into `art/all/<category>/`
(buildings/parks/sprites/tiles/furniture/landmarks/clothing-layers/enemies/icons/
benchmark/characters/machine-001/misc), game-ready copies max-dim 448
(opaque facades as JPG, transparency kept PNG); originals untouched.
Every source item in `tools/ALL-ART-MANIFEST.csv`; counts in `ALL-ART-SUMMARY.json`.
Godot import verified: `godot --headless --import --path godot-skidz`.

## World
Continuous tiled ground — his asphalt/sidewalk/alley/grass/shop tiles, no floating
islands. Hastings/Main/Cordova/Pender/Abbott/Gore roads with curbs, dashes,
crosswalks, street signs. Contiguous grounded building-facade rows (bottom-cropped,
plinth + ground shadow, collision), hero Carnegie/Balmoral/Astoria/Rickshaw at
Main & Hastings, Pigeon/Oppenheimer parks, furniture, Boots complaints desk.
Pokemon-like movement: WASD/arrows 4-dir, 2-frame walk anim + bob + shadow,
camera smoothing/zoom/limits. 28 NPCs stroll sidewalks; bus R5/20, taxi, sedan,
bike traffic loops. E near Boots = complaint stamped.

Play: `godot --path godot-skidz`
Proof: `xvfb-run godot --path godot-skidz -- --demo` (scripted stroll, frames to
`../receipts/godot-cohesive/`, movement.mp4).
Web export: needs export templates (~1GB) — named gap.
