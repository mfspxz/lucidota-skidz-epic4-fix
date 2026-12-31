# DOGFOOD + NIM — 2026-12-31

## Play session (scripted, all pure systems)
Harness `tools/dogfood_session.mjs`, log `receipts/dogfood-session-log.txt`, exit 0, defects 0 at end.
- Herd full day: 674 spots, simulated 1411@04:00 → 1760@12:00–23:00, 0.19–0.52 ms/frame.
- Proc-people: 6,969 spawns → 11,449 people, 11,449 unique keys, 0 dupes.
- Combat grind 30 rounds × 12 bodies: kills 360/360, player deaths 0, loot items 682 (cash counter sums value×qty, cash qty=value so cash overstated — harness note, not game).
- Spray: 4 tags, 24/24 rivals buffed, 4 zones 100%. Complaints: 50 filed, upheld 29/ignored 16/escalated 5, rep 137.
- Radio all 5 stations × 60 items; pAIrate 36 songs/11 commercials/8 laundry/5 Tay in 60 draws.
- Voices cast 26, audio 32 SFX/9 scenes, duo/rider/citywide/sage smoke OK, NYE beats fire 23:55/00:15/00:30.
- Visual/browser/phone dogfood UNKNOWN (no browser on VM).

## Defects found + fixed trivial
1. **P0 heat cliff**: one pipe swing hitting 4 bodies = 4 heat events = instant heat 5, stamina spent ×4.
   Fix `client/js/integration.js`: `heatBurstWindowS=1.0` — one burst = one heat/stamina event (death always counts).
2. **P0 incoming melt**: 3 melee hostiles ≈27 DPS, competent player died 30/30, 0 kills at slow harness speed;
   at real player speed (180px/s) still no pacing. Fix: `playerIFrameS=0.45` min between player damage events.
   After fixes + real speed: 360 kills, 0 deaths. Swing arc vs static crowd is now arguably OP — balance lane call.
3. Stale test denominator: integration_seams bark pool hard-coded 79 types; now dynamic. 217 PASS.
4. Harness-only bugs fixed en route (signatures, movement speed) — not game defects, named to keep denominator honest.

## NIM batch (actual counts)
`tools/dogfood_nim_batch.py`, model nemotron-3.5-lightning-30b-a3b, 40 prompts planned
(8 each barks/quests/complaints/movements/radio-ads), 4-wide.
**Calls fired 24, OK 13, items 67, errors 11, skipped 16.**
HTTP 429 hit on complaint #2 → hard stop, no retries, pending cancelled per law.
Errors: 10 JSON parse (reasoning/truncation), 1×429. Movements + radio-ads never fired (429 stop).
Integrated curated best into `client/data/dogfood-nim-content.json`:
48 barks, 3 quests, 16 complaint outcomes, labelled AI-generated fiction.
Best bark: "Umbrella's leaking, dignity's holding, rain taxes us all."

## Remaining ranked
1. Swing-arc crowd OP / civilian collateral still instant witness heat (ramp improved, not solved).
2. Loot pickup entity still prompt-only (known seam).
3. NIM movements/radio-ads batch owed a later run at lower parallelism.
4. Visual/phone verification UNKNOWN until live check.
