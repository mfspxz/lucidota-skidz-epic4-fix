# SPARKLE GPS HAIL — 2026-12-31

Zack opt-in order: Samsung actual GPS live in game like the buses
from 20:00 tonight, manual toggle, simple Muse commands on/off,
big menu WHERE IS THE SPARKLE PONY? CALL THE SPARKLE PONY!!!

## Built
- `client/js/sparkle-gps.js` — pure logic + DOM big menu + marker.
  Key **P** in game (H is whinny). Buttons: 📣 CALL THE SPARKLE PONY!!! /
  📍 LIVE (COARSE) / 🎯 LIVE (PRECISE) / ⛔ OFF / ✕ CLOSE.
  Pink pulsing pony pin in-world, LIVE/stale label, trike ETA
  (14 km/h) on hail, manual check-in fallback, audit log
  (events only, never coordinates).
- `worker/sparkle-location-worker.js` — Cloudflare backend:
  POST/GET `/api/sparkle-location`, POST `.../off`,
  POST `/api/sparkle-hail` (60s/IP rate limit). KV `SPARKLE_KV`,
  secret `SPARKLE_PUBLISH_TOKEN` (Worker secret, never in repo).
  Latest point only, 900s TTL, coarse enforced server-side.
- Wired in `main.js`: `game.sparkleGps`, 20s poll when ON,
  marker drawn after citywide layer.
- Tests: `tools/sparkle_gps_test.mjs` **16 PASS / 0 FAIL**.

## Privacy invariants
OFF by default · arming at 20:00 ≠ publishing, first publish
needs Zack ON · coarse default = ~250m grid + 2min delay ·
precise is a deliberate second choice · OFF kills marker
instantly + publisher `/off` deletes server point · no trail,
no history, audit has no coordinates.

## Device route investigation (2026-12-31 ~14:22 PST)
- Galaxy S23 (SM-S911W) paired, **offline**, last seen
  2026-12-31T22:09Z. `location.get` command exists;
  **location permission NOT granted** on device.
- Route A (Muse publisher): Zack grants location permission +
  phone online → Muse polls `location.get` every ~60s while ON
  and POSTs to Worker with token. Simple commands to Muse:
  "sparkle GPS on" / "sparkle GPS off" / "sparkle coarse".
- Route B (phone browser): open game on Samsung with publisher
  page, `watchPosition` POSTs. Needs token entry once.
- Route C fallback: manual check-in (named corner, coarse).

## Blockers needing Zack
1. Phone online + grant Muse location permission (device prompt).
2. Worker deploy: create KV `SPARKLE_KV`, set secret
   `SPARKLE_PUBLISH_TOKEN`, add routes to skidz-play Worker
   (deploy lane owns live Worker; not deployed by this lane).
3. Say "sparkle GPS on" at/after 20:00 — or tap LIVE in H menu.

## How to turn on/off
- ON: tell Muse **"sparkle GPS on"** (coarse) or in game **P →
  📍 LIVE (COARSE)**. Precise only on explicit "sparkle precise".
- OFF: tell Muse **"sparkle GPS off"** or **P → ⛔ OFF**.
  Instant, total, server point deleted.
