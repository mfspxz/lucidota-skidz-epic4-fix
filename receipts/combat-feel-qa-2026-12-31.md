# Combat feel/QA — 2026-12-31
client/js/combat-feel.js: BALANCE (7 weapons melee+ranged, 6 enemies, loot weights, groupAggroCap 4), stamina (100, regen 22/s after 0.7s), onHit feedback (flashRect/burst/floater/shake/hitstop/hurt/sound hook), 5-step tutorial, rollLoot, simulateFight, respawnState.
Wired main.js: game.combat {balance, stamina, tutorial, onHit}; stamina ticks; player damage now scaled feedback via onHit (was flat hurt+shake).
QA tools/combat_test.mjs 21 PASS: vs1, vs3 group punished, aggro cap, ranged, player+enemy flee, loot flow/distribution, stamina, feedback hooks, tutorial, respawn.
Boot 180 frames OK, respawn/death-causes suites pass.
Gaps: combat sound ids map to existing warning/success SFX (no dedicated combat wav), tutorial prompts not yet rendered in HUD (state machine ready), weapons/enemy-AI/loot-drop lanes must call game.combat.onHit + spend stamina.
