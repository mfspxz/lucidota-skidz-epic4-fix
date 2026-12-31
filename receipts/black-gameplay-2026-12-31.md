# BLACK GAMEPLAY P0 — root cause + fix (2026-12-31)

Symptom (browser, reproduced 3x): title cabinet art renders,
PLAY/Space/Enter -> full canvas almost entirely black, pink
border, faint bands, no character/HUD/art, keys dead, 15s waits.

## Root cause 1 (live): mixed bundle, missing module
Live v20.1 (`skidz-bundle-v20.1-0809a7c7db`) shipped main.js
from a dirty tree importing `./multiplayer.js`, while the
bundle file list came from a git-archive freeze that excluded
multiplayer.js (receipt DEPLOY-V20.1: "Not included:
multiplayer (uncommitted at freeze)"). Verified live:
`GET /js/multiplayer.js` = **404**. ES module graph fails to
link -> boot() never runs -> black canvas, dead keys. Title
still worked because start-screen.js is an independent module.
Also 404 live: js/gis-base.js, js/gis-data.js,
data/dogfood-nim-content.json (.sig 404s are by design).
Boot watchdog only healed SW-controlled pages, so a fresh
browser sat black forever with no message.

## Root cause 2 (HEAD): draw aborted every frame
proc-people.js drawProcPerson: `const w=..., h=... // ART
VISIBLE scale, x = body.x - w/2, y = ...` — x/y declarations
were inside the comment. ReferenceError every frame, caught
by frame hardening, draw died inside V1.draw before
Player/HUD. Headless stack captured; screenshot
black-gameplay-2026-12-31/before-procfix-no-hud.png (world
bands + NPCs, no player, no HUD).

## Fixes committed
- `6974c52e` tools/bundle_link_test.mjs — static link gate:
  every relative import in the shipped tree resolves + named
  exports exist. PASS on client/ (125 modules, 991 checks),
  FAIL on the downloaded live bundle exactly:
  `js/main.js: ./multiplayer.js does not export
  createMultiplayer`. Run against the exact dist dir pre-deploy.
  Watchdog now shows failure on fresh-browser link failure.
  SW_CACHE 11 -> 12 retires the broken v11 cache.
- `8e66ef40` proc-people x/y declarations restored.

## Bundle ready to deploy
dist-v202/ from `git archive HEAD client` (consistent tree,
no dirty-tree mixing), *.sig excluded, 843 files,
BUILD_ID `skidz-bundle-v20.2-8e03c24b71`,
inventory sha256 8e03c24b715385a934ee1fefe95631b0a31754ff608ba913231d3cff5c65f8ce,
bundle_link_test PASS on dist-v202.

## Headless proof (local dist-v202, chrome-headless-shell)
- ready=true, start screen dismisses on Space
- canvas non-black 97.2%, bright 18.4%, 776-842 colour buckets
- KeyD 2s: player x 139024 -> 139087 (keys move)
- Screenshots: black-gameplay-2026-12-31/gameplay-spawn.png,
  gameplay-after-keyd.png — HUD, minimap, NPCs, complaints
  dept, radio card all visible.
- Live headless load impossible from VM (proxy tunnel fails
  in headless chrome); live verified by curl bytes/status.

## Deploy status: BLOCKED on approval
Cloudflare connector execute approval timed out
(approval_expired, action not performed; not retried).
Surrogate deploy.py route returns 401. Deploy needs Zack's
approval tap, then: assets-upload-session for dist-v202
manifest -> bucket uploads with session JWT -> PUT
worker/skidz-play-worker.js preserving KV bindings
(SPARKLE_KV, COMPLAINTS_KV), secret SPARKLE_PUBLISH_TOKEN
(keep_bindings secret_text), ASSETS + run_worker_first ->
verify live /js/multiplayer.js 200, config BUILD_ID v20.2,
byte-compare /, /sw.js, /js/config.js, browser play check.

## Named gaps (not this P0)
- assets/parks/small/*.webp: only 22 of PARKS ids generated,
  rest 404 in console (visual lane).
- External services (governor/weather/translink/multi WS)
  unreachable from VM headless via proxy; multiplayer server
  itself proven live by its lane.

## Update 23:33Z
Concurrent lane bumped SW_CACHE 12->13 (`404c6cf7` "Deploy
v20.2") — live still v20.1 / multiplayer.js 404 at last check.
Whoever deploys: bundle from HEAD >= 8e66ef40 (proc fix) with
SW 13, run bundle_link_test.mjs against the exact dist dir
first. dist-v202 here is SW12 and superseded on that axis.
