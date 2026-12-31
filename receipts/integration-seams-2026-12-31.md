# Integration seams — GOOD LITTLE AGENT (2026-12-31)

Denominator: 7 named seams. Integrated: **7/7 wired, 5/7 fully,
2/7 partial** (named below). New module `client/js/integration.js`
(controller + pure helpers), hooks in `main.js` (swept into HUD
lane commit `72b40ce0` while concurrent — content verified at HEAD),
`herd.js` (decorate + intensityScale opts), `v1-entities.js`.

## Integrated
1. **Enemy-AI into main loop** — hostile person-type bodies within
   900px stepped via `stepEnemy` each frame, state written back
   (`aiState`), attacks capped at 4 simultaneous (combat-feel cap),
   hit-chance rolled, damage applied to player. Player hostile
   window 20s after attacking gates PATROL aggro.
2. **Weapons/loot/combat onHit+stamina** — combatWorld hit events
   drained per frame into `handleDamage`: stamina spend 12/swing,
   enemy stagger via `damageEnemy`, `herdReact` (civilians flee,
   witnesses counted), heat via `heatStep`, loot rolled on death
   by person-type lootTable and shown as prompt. (onHit juice was
   already wired by combat lane; this adds the missing consumers.)
3. **Herd x city-flows** — `flowMultiplier` = capped (x4) product
   of active flow multipliers gating a zone, interpolated by
   hourly x seasonal curves per city-flows composition spec;
   `herdFlowScale` softened mean feeds herd intensity. PARTIAL:
   global scale only — per-zone spot weighting not yet in herd
   pickSpot (zone multipliers computed and exposed via flowAt).
4. **Person-types weighted spawner** — herd bodies decorated at
   spawn: weighted pick by zone + active hours, peak-hour x2,
   sets personTypeId/procRole/combatRole/lootTable/speed/bark.
   PARTIAL: herd lane only; zone spawner population not yet
   person-typed.
5. **Neighbourhood origin sampling** — every herd body gets
   originId/originName by spawnOriginWeight, peak-arrival x1.5.
6. **NewYear triggers** — 8 beats parsed from trigger times,
   fired once on game-clock crossing 23:55..00:30 (wrap-safe),
   prompt shows title + line.
7. **Dialogue barks merge** — pool = 79 types x 3 + 16 NYE barks
   = 253; herd bodies carry a bark, NYE window mixes event barks
   at 35%. PARTIAL: bark carried on body, not yet rendered in
   dialogue UI (dialogue-street.json untouched).

## Proof
- `tools/integration_seams_test.mjs`: **217 PASS / 0 FAIL**
  (flow cap/gating/surge ordering, zone+hour picks x200, origin
  diversity, bark denominator 253, all 8 beats exactly once,
  stamina/herdReact/loot/enemy-step, herd capacity held).
- Boot: **180 frames OK** (Merch 404 pre-existing stub).
- Regressions: herd 19, enemy-ai 34, weapons 35/35, combat 21,
  loot ALL, person-types 913, proc-people 14, npc-spawn 674.

## Remaining
- Per-zone herd spot weighting from flowAt multipliers.
- Person-type decoration for zone-spawner population bodies.
- Bark rendering in dialogue UI; loot pickup entity (prompt only).
- Enemy bodies: only person-typed herd hostiles get AI; pigs
  roster bodies not yet spawned as enemies. Heat responders
  (`respondersFor`) not yet spawning.
- Visual/live verification UNKNOWN until deploy + browser check.
