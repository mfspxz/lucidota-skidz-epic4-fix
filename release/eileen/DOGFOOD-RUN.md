# DOGFOOD RUN — SkidZ v17, scripted Playwright regression

- **Target:** https://play.cutecity.cc
- **Pinned build:** `skidz-bundle-v17-8e27be0ae2`
- **Date:** 2026-12-05 (run executed ~06:20–07:10 UTC)
- **Scope:** scripted developer-side dogfood only. No game files were patched, fixed, or modified; the release tree was not touched. This run is independent of the blind replay (separate agent, separate evidence; nothing about it was read or used here).

## Verdict: **DOGFOOD PASS** (attempt 2, the run of record)

All eight milestones passed on attempt 2. Attempt 1 is retained below as evidence: it failed on harness navigation (M5/M6), not on a game defect — the failure analysis is included because it produced two real findings about how the game behaves.

## Tooling (what actually ran)

- **Harness:** Node v24.22.1 + `playwright-core` (harness in `dogfood/harness/`).
- **Browser:** Chrome Headless Shell 159.0.8154.6 (Playwright chromium-headless-shell v1255), downloaded into `~/workspace/.playwright-browsers`. A full Chromium 159 build was also installed as a fallback and not needed.
- **EXTRA STEP (VM workaround, not architecture):** Chromium's own CONNECT to this VM's egress proxy is rejected (`ERR_TUNNEL_CONNECTION_FAILED`, all hosts, both browser builds), while curl through the same proxy works. The harness therefore ran a 60-line local CONNECT relay (`harness/relay.js`, 127.0.0.1:18080) that issues the upstream CONNECT itself and pipes bytes; Chromium pointed at the relay. Page traffic itself was unmodified end-to-end TLS to Cloudflare.
- **Input discipline:** ordinary player input only — real keyboard events (WASD movement, Shift sprint, E interact, Space action, Enter at the cabinet) and one mouse click to focus the canvas. No state was injected and no game function was called to move the game. Assertions **read** only: `window.__eastVanGame` (the game's own published global), the localStorage jam save `skidz.jam.v1`, the served `/BUNDLE-MANIFEST.txt`, and the DOM.
- **Steering:** position reads decide which movement keys to hold (the same information a player sees). Attempt 2's waypoints were computed offline by BFS over the collision grid of the game's own served map module (`js/map.js`, imported in Node) — developer-side route knowledge, disclosed here; the blind replay does not have it.
- **Controls (as the game itself presents them):** cabinet says "PRESS ACTION — PLAY"; in-game footer: "WASD move · E interact · Space action · Shift sprint · J journal · Esc pause". At Mira the prompt is "E talk to Mira · Space buy soup".

---

## Attempt 2 — run of record (fresh profile, all milestones)

### M0 — BUILD PIN — **PASS**
- Assertion: the served build identifies itself as the pinned build: `/BUNDLE-MANIFEST.txt` Build-Id === `skidz-bundle-v17-8e27be0ae2` and Inventory-Sha256 === `8e27be0ae20cd103b247471e4d133c36521155b998da4ced044b49721b79ffd3`.
- Observed: Build-Id=`skidz-bundle-v17-8e27be0ae2`, Inventory-Sha256=`8e27be0ae20cd103b247471e4d133c36521155b998da4ced044b49721b79ffd3` — exact match on both.
- Screenshot: `dogfood-a2-m0-cabinet.png`

### M1 — CABINET OPENS — **PASS**
- Assertion: page loads, `canvas#game` is rendered and visible with nonzero size, zero fatal page errors, cabinet screen presented.
- Observed: canvas present, rect 1280×720, pageErrors=0, page text "PRESS ACTION — PLAY | MACHINE 001 · FRONT KNUCKLE OF A DEAD THEORY ARCADE STADIUM DOWNS".
- Note (observed, not fatal): the console carries resource noise — a set of asset 404s, certificate errors on side fetches, and CORS refusals from `skidz-governor.cutecity.workers.dev` (online governor features; the game runs offline-first). None were page errors and the game booted and played. Zero `pageerror` events across the whole run.
- Screenshot: `dogfood-a2-m1-cabinet.png`

### M3 — PLAYER ENTERS THE WORLD — **PASS** (asserted before the movement test)
- Assertion: after starting at the cabinet, game state === `play`, the player entity stands at a concrete world position, and the jam is fresh (mission=start, cash=40).
- Observed: state=`play`, player=(139499, 137335) — the Hastings-at-Cambie sidewalk spawn — mission=`start`, cash=40, hunger=97.
- Screenshot: `dogfood-a2-m3-world-entry.png`

### M2 — INPUT ACCEPTED — **PASS**
- Assertion: holding the ordinary movement key D for 1s changes the player's world position materially (a click alone proves nothing; this is state change caused by input).
- Observed: before=(139499, 137335), after=(139605, 137335), delta=(+106, 0).
- Screenshots: `dogfood-a2-m2-before.png`, `dogfood-a2-m2-after.png`

### M4 — BUY THE BOWL — **PASS**
- Flow discovered as a player: walk ~45px east of spawn to Mira, press **E** (talk) — the mission bowl is granted: soup 0→1, mission `start`→`deliver_soup`, cash unchanged at 40 (the mission bowl is a grant, not a purchase). Press **Space** (buy) — a second bowl is purchased at Mira's price.
- Assertion: the buy adds exactly one bowl and cash decreases by exactly the bowl's price ($3).
- Observed: grant — soup=1, cash=40, mission=`deliver_soup`. Buy — soup 1→2, cash 40→37 (exactly −$3). (Repeat buys behave identically: recon observed soup 2→3→4→5 at −$3 each.)
- Screenshot: `dogfood-a2-m4-bowl-bought.png`

### M5 — WALK THE ROUTE — **PASS**
- Assertion: on ordinary WASD+sprint input — south to Hastings, east on Hastings to Main, south at the corner — the player arrives within the 78px interact range of Eileen's stand point (162302, 137523).
- Observed: all 5 route legs completed. Route followed the Hastings road band (road rect y 136,951–137,271 per the game's map data) east, then south through the corner gap to Eileen. Final player position (162284, 137526) — **18.2px** from Eileen's stand point. Arrival state: hunger=59, health=96 (one "suspicious puddle" event, −4 health, seen in the M6 frame).
- Screenshots: `dogfood-a2-m5-route-start.png`, `dogfood-a2-m5-mid-route.png`, `dogfood-a2-m5-main-corner.png`, `dogfood-a2-m5-arrival-eileen.png`

### M6 — DELIVERY PAYS EXACTLY +$20 — **PASS**
- Assertion: cash immediately before delivery vs after: delta exactly +20; exactly one soup consumed; mission leaves `deliver_soup`.
- Observed: cash **37 → 57** (exactly +20), soup **2 → 1**, mission `deliver_soup` → **`soup_done`**. One E press at Eileen; no other transactions intervened.
- Visual corroboration in the screenshot: HUD reads "CASH $57", objective panel reads "V1 · Soup delivered · neighborhood legend adjacent", "Soup 1", and Eileen's dialogue box: "Hot soup and no excuses. You are learning, dear. Twenty dollars."
- Screenshot: `dogfood-a2-m6-delivered.png`

### M7 — SAVE PERSISTS — **PASS**
- Assertion: after a full browser close and relaunch on the same persistent profile (same storage), the jam save still shows the completed delivery — mission, cash, and soup all equal to the post-delivery values, with the mission advanced past `deliver_soup`.
- Observed: reopened jam — mission=`soup_done`, cash=57, soup=1 — identical to the post-delivery state (pre-close settled save, savedAt=1796453374609). The reopened HUD likewise showed the delivered state.
- Screenshot: `dogfood-a2-m7-reopened.png`

**Attempt 2 overall: 8/8 milestones PASS.**

Machine-readable results: `dogfood-a2-results.json` (harness output, verbatim).

---

## Attempt 1 — FAILED (retained as evidence; harness failure, plus two game-behavior findings)

Same script shape, run first on a fresh profile. M0, M1, M2, M3, M4 all passed with the same values as attempt 2 (manifest pin exact; canvas 1280×720; spawn (139499, 137335); D-hold delta (+86, 0); grant soup=1/cash=40, buy soup 1→2 / cash 40→37).

### M5 — FAIL
- The harness steered along **y=137,470**, believing it to be the Hastings road. It is not: per the game's own map data the Hastings road band is **y 136,951–137,271**; y=137,470 runs inside the building blocks south of the road. Collision spans along that line (body-fit predicate over the game's collision grid): blocked at x 142,372–142,772, 143,652–144,308, 144,580–147,764, 150,628–152,788, 153,060–154,484, 159,940–162,400.
- The player wedged against the first building band at (142393, 137399), 19,909.4px short of Eileen, after 188 wall-escape wiggles. Screenshots show the player in the dark block interior beside the SAVE-ON-MEATS building. This was a harness navigation error — the road was ~200px north the whole time.
- Screenshots: `dogfood-m5-route-start.png`, `dogfood-m5-mid-route.png`, `dogfood-m5-main-corner.png`, `dogfood-m5-arrival-eileen.png`

### M6 — FAIL (consequential)
- Never reached Eileen, so no delivery: cash 37→37, mission stayed `deliver_soup`.
- **Finding (game behavior, proven by this run):** soup went **2 → 0** during M6 with no transaction. Cause, isolated by attempt 2's contrast: the attempt-1 interact helper pressed **Space** to "advance dialogue" after each failed poll. Space is the action/eat key — the player, by then starving (hunger had drained to 0 during the long M5 stall; health had fallen 96→69 from starvation/exposure), **ate both held bowls**. In attempt 2, Space was pressed exactly once (the buy at Mira) and the bowls survived a route that ended at hunger=59. A starving courier eating the merchandise is the game's own stated hazard ("Do not eat the merchandise") — recorded as behavior, not a defect claim.
- Screenshot: `dogfood-m6-delivered.png` (shows the undelivered state at the wrong location)

### M7 — NOT VERIFIED as specified
- The attempt-1 script's coded check compared the reopened save to the pre-close state and they matched (mission=`deliver_soup`, cash=37, soup=0) — i.e., the save round-trip mechanism demonstrably worked — but there was **no delivery to persist**, so the milestone as specified ("verify the delivery persisted") was not satisfiable on attempt 1. It is recorded here as NOT VERIFIED rather than passed; attempt 2's M7 is the verified one.
- Screenshot: `dogfood-m7-reopened.png`

**Attempt 1 overall: DOGFOOD FAIL** (M5, M6 failed; M7 not verified). Machine-readable results: `dogfood-results.json`.

---

## Method notes

- Recon (throwaway profile, not part of either run): `harness/probe.js`, `recon.js`–`recon5.js`, `explore.js` — used to learn the cabinet flow, the published state shape, Mira's buy key, and movement speeds before the official runs. The official runs used fresh profiles (`profile-run`, `profile-run2`) and stand on their own evidence.
- Route computation for attempt 2: `harness` used the game's served `js/map.js` module offline (BFS over its collision grid, body-fit predicate identical in shape to the game's own spawn test) producing 6 line-of-sight-verified waypoints, path length 22,887px. All locomotion in the browser was real key events.
- The game clock runs slower than real time in this headless shell; hunger is the journey's real budget. Attempt 2 finished the route at hunger 59 of ~97 — the margin comes from not standing against walls.

— Muse (dogfood lane)
