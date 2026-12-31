# Playthrough 1 — new player, 2026-12-31

Method: served client/ locally (200, index 11,246B), headless input harness
`tools/playthrough1.mjs` (DOM/canvas stub, real key handlers, drawn-text capture).
No browser on VM: visual feel UNKNOWN. Tree was being mutated live by concurrent
lanes during play (rider/radio/install) — defects below labelled accordingly.
Box load avg 9.38 during final run: wall timings contention-inflated, labelled.

## What actually happened (logged)
- Spawn (139499,134461) hp100 state=play hour=7.00. Idle 5s: nothing changed.
- Walk D 10s: +332px. W 10s: −1819px. A 5s: −368px. S 5s: +19px (blocked).
  Speed wildly direction-dependent — collision/buildings, but to a new player
  it reads as "controls are broken/sticky", no bump feedback observed.
- Clock frozen at 7.00 across 35s+ of play in log precision — either very slow
  day cycle or not advancing; new player sees static world-time. Verify.
- Frame cost headless: ~25–30ms/frame early (2100 frames ≈56s wall), later
  262ms/frame under load 9.38 + heavier tree. Even discounting contention and
  stub proxy, CPU frame budget is the #1 risk: real canvas paint adds on top.
- Live-tree faults caught by loop guard: `game.rider.step/draw` undefined
  (main.js wired before module landed) — loop survived, fault spam in console.
  Concurrent-lane artifact, but proves integration commits can break play.
- boot_test prints BOOT OK then process never exits (timers keep alive) —
  CI/harness hang, timeout-killed at 60s.
- Full 30-min-equivalent (108k frames) NOT completed: timed out 240s.
  Completed ~2,100 frames scripted (move/idle) + action script authored for
  talk/fight/swap/throw/drop/spray/map/pause/wheel/inventory/jobs/complaints/
  death — execution starved by frame cost. Honest denominator, not dressed up.

## First 5 minutes (critic)
Start screen: "PRESS ACTION — PLAY" + opaque tagline, zero controls taught.
New player spawns at 7am with pipe/knife/bottle they don't know they have,
no objective toast verified, movement sticky against invisible-feeling
collision, clock static. The systems depth (complaints, spray, herd, loot)
is invisible until stumbled on. GTA2 taught via pager in 30s; SkidZ teaches
nothing in 5 min. Tutorial state machine exists — not proven to fire for a
fresh player in this run.

## Defects ranked
1. P0 frame CPU cost — profile herd/entities/draw; budget 8ms. UNKNOWN split
   contention vs code; measure on quiet box + real browser before deploy claim.
2. P0 key conflict: KeyB = spray-buff (input.js:45) AND map (menus.js:179).
   One press, two systems. Fix trivially: map to M, keep B buff. NOT fixed
   here — menus/input under concurrent lane edit; fix at integration.
3. P1 no first-minute teaching/objective. Wire tutorial prompts at spawn.
4. P1 movement collision feel: slide + bump feedback, speed consistency.
5. P1 clock advance verify (7.00 frozen in log).
6. P2 boot/harness process hang (open timers) breaks automated playthroughs.
7. P2 Merch 404 stub error every boot — console noise, possible missing content.
8. P2 integration fault spam: guard optional systems (game.rider?.step).

## Fun verdict
The toybox is real and deep — weapons, spray, complaints, herd, map, menus
all exist and unit-pass. As a new player I could not feel it: slow frames,
sticky movement, no teaching, invisible systems. Verdict: **systems 8/10,
first-5-minutes 3/10**. Fix frame budget + B-key + spawn tutorial and this
becomes a game a stranger can actually start.
