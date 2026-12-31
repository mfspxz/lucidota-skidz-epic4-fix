# Playthrough 2 — Combat Gremlin (2026-12-31)

Method: scripted real play through the actual systems main.js wires —
`tools/playthrough2_combat.mjs` drives weapons world + integration seams
(enemy-ai, herdReact, heat, loot-on-death, stamina) + combat-feel
simulateFight matrix (200 seeded runs/cell) + enemy tier duels.
Not a visual/browser playthrough; feel claims are mechanics-level.
Boot 180 frames OK (Merch 404 pre-existing), weapons 35/35,
combat QA 21/21, enemy-ai 34/34 after fix below.

## Session log (abridged, full log reproducible via harness)
- Start pipe/throwing-knife/bottle. First pipe swing: hit hustler AND
  civilian civ1 (arc AoE, no friendly distinction) → 21 witnesses,
  heat 4, then 5 on second hit; 19-20 civilians fleeing. One swing in
  a crowd = max heat.
- Knockback (190×1.4 px/s) launched hustler out of pipe range;
  next 4 swings whiffed air. Gremlin must chase his own knockback.
  Hustler never died → lootRolls 0 in live session.
- Throwing knife at cop 150px: hit civilian civ2 in the flight path
  (-20), cop untouched, knife landed ground-recoverable. Projectiles
  hit first body, no aim assist/target lock.
- Bottle/brick/slingshot all connected on dummies; bat swing hit
  5 bodies at once (-18 each); knife 2; fists 5 bodies (-6 each).
  Arc AoE is the real crowd weapon; single-target TTK understates it.
- Enemy attacks during session: 30 attacks, player 100 → -65.
  Seams keep stepping/attacking past player death in harness;
  main.js death door is separate (not exercised here).
- Herd: gunshot herdReact 31 witnesses, 30/30 civilians FLEE,
  LAW ally → CHASE. Herd flee works and is total/instant.
- Loot (standalone): hustler 1000 rolls, 1601 items, avg cash $5.21.

## TTK measured (perfect accuracy, BALANCE enemy HP)
DPS: knife 47.1 > throwing_knife 44.4 > bat 29.0 ≈ pipe 28.0 >
brick 25.0 > bottle 20.0 > fists 18.8 > slingshot 14.5.
- Pipe vs hustler 3 hits/1.0s, dealer 4/1.5s, cop 7/3.0s, bouncer 8/3.5s.
- Knife vs bouncer 7 hits/2.04s — knife is strictly best melee DPS
  AND bleed; only range 34/durability 25 check it.
- Slingshot worst DPS in game, below fists, despite 420px range;
  pebble ammo not modelled in weapons.js (durability wear only).
- Enemy-ai HP (DTES night): biipig 72, undercover 99, skypig 126,
  greenpig 153, swatpig 180 — vs BALANCE cop 90. Pipe vs SWAT =
  13 hits/~6s perfect, realistically far longer under fire.
- Tier duels vs stationary player: biipig kills in 13.4s (melee
  15/16 hits — hitChance .85 rolled hot), undercover 16.7s,
  greenpig 7.4s, swatpig 9.2s. Ranged tiers park at 200px and shoot;
  no cover/dodge model, so player must close 200px under fire.
- simulateFight: fists/pipe vs hustler ~0-1.5% "win" — hustler flees
  at 25% HP, counted enemies-fled, player hp ~94. Fight is won,
  metric says otherwise. Pipe vs 3 dealers: 58% dead. Pipe vs
  6 hustlers: 100% dead in 4.7s despite groupAggroCap 4 (cap is in
  simulateFight slice; integration cap counts attacks/frame, weaker).
  Knife vs bouncer 100% win, 72hp left. Pipe vs cop 100%, 58hp left.

## Heat
- One witnessed death (10 witnesses): score +6 → level 5, SWAT in
  responders immediately. First crowd swing also reached 5.
  Escalation has no ramp: 0 → SWAT in one event.
- FIXED (trivial): score was unbounded — 8 deaths = 48, 60s unseen
  decay → 45, heat permanent. Capped score 5.99 in heatStep;
  now 60s unseen → level 2. enemy_ai 34/34.

## Defects ranked
1. Heat ramp absent: single witnessed death/crowd swing = level 5
   SWAT. Witness count saturates (min(3, w×0.5)) + death 3 = 6.
   Needs per-event gain cap ~1.5-2 or level gates over time.
2. Two balance tables diverge: weapons.js vs combat-feel BALANCE
   (pipe 14 vs 15, knife 16 vs 18, bottle thrown vs melee,
   bat/brick absent from BALANCE, bearSpray absent from weapons).
   HUD/menus difficulty mutates BALANCE; live damage uses weapons.js.
   One canonical table needed.
3. Knockback outranges follow-up: pipe/bat launch target beyond
   next swing; no lunge/chase assist. Feels like whiffing air.
4. Arc AoE + projectile first-body hits make civilians unavoidable
   collateral in crowds → instant heat (see 1). Either narrower
   arcs, civilian damage immunity with shove, or heat only for
   intentional/death outcomes.
5. Knife DPS dominance (47 vs pipe 28) + bleed; slingshot below
   fists. Rebalance pass: knife cd/dmg, slingshot dmg/ammo identity.
6. Group cap inconsistency: simulateFight caps attackers at 4,
   integration caps attacks counted per frame; 6v1 = certain death
   4.7s. Cap should be simultaneous attackers in live seams too.
7. Enemy HP inflation at night DTES (×1.2 zone ×1.25 night) makes
   SWAT 180hp sponge; tier weapon damage flat. TTK vs incoming DPS
   (kill player 7-9s) is unfair without cover/healing mid-fight.
8. Flee metric: enemies-fled reads as non-win in QA; loot denied
   when they flee — correct behaviour, wrong scoreboard.
9. Bleed uses Math.random in weapons update — breaks seeded replay
   determinism claimed elsewhere.
10. No combat audio assets (sound ids map to warning/success);
    tutorial prompts exist, swing whiff has no feedback event.

## Verdict
Combat is real and wired: all 8 weapons function, AI tiers chase/
attack/flee, herd flees, heat reaches SWAT, loot rolls. Game-feel
core (arc, knockback, stagger, throw-recover) is gremlin-fun.
Fairness is not there yet: heat is a cliff, crowds are heat traps,
knife/slingshot balance inverted, two number tables. Fix heat ramp
+ unify balance table before calling combat fair. Score: systems
8/10, balance 4/10, fairness 3/10.
