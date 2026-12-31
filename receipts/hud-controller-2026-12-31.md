# HUD + controller — NYE UI wave (2026-12-31)

Census: old HUD = full-width busy top bar (ui.js, gates pin it — kept
underneath), minimap top-right, controller = 9 equal 58px buttons in a
3x3 grid + fixed-base stick. Zack: shit-tier. Replaced controller,
layered GTA/VS HUD over the standing bar.

Shipped:
- `client/js/hud.js` — pure model (heatStars/credModel/weaponModel/
  objectiveModel/hudModel) + canvas draw: VS street-cred bar full-width
  top (rep -> level curve, level-up toast), GTA top-right cluster
  (cash $, day/clock, 5 heat stars from suspicion/heat level, health +
  stamina bars), weapon slot (glyph, name, ammo count for thrown /
  durability + bar, F/Q/R hint), objective toast top-centre (quest log
  active -> toast on change), pickup/cash feed (combat pickup/break
  events + cash-gain diff), damage-direction red arc toward attacker,
  bottom-left minimap (streets, NPC density dots capped 220 + count,
  player facing arrow, zone name).
- Controller: floating stick (base centres on thumb-down, clamped,
  returns home on release; vector math unchanged) + thumb cluster:
  92px HIT (attack) bottom-right, USE/ACT in reach, RUN/SWAP/THROW/
  SPRAY around, utility pills (JOBS/MUTE/PAUSE/COLOR/DONE) top-right.
  All 12 actions wired through existing Input pipeline.
- main.js: hudState on game.hud, game.hudFeed/hudToast seams, damage
  arc + pickup/break feed from combatWorld events, drawHud in play state
  with live suspicion.

Controls: WASD/stick move · F/HIT attack-pickup · Q/SWAP · R/THROW ·
E/USE interact · Space/ACT · Shift/RUN sprint · G/SPRAY · J jobs.

Tests: tools/hud_test.mjs 28/28, boot 180 frames OK, mobile_controls
44/44. UNKNOWN: visual on real phone (no browser here); old ui.js top
bar still draws above cred bar — slimming it is a follow-up lane
(gates compare its numbers).
