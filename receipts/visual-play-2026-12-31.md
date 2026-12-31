# VISUAL PLAY SERVICE — 2026-12-31

Installed: chrome-headless-shell 159.0.8154.112 (282MB, gitignored) + puppeteer-core 26.3.0 in tools/visual-play/.
Run: `cd tools/visual-play && npm i && npx @puppeteer/browsers install chrome-headless-shell@stable --path ./browsers && node capture2.mjs local`
Live via Chrome: BLOCKED by egress proxy tunnel auth (ERR_TUNNEL_CONNECTION_FAILED) — live v20.1 manifest verified by curl instead; local HEAD captured visually. SwiftShader GL required; --disable-gpu renderer crashed reproducibly after start.

## Evidence (receipts/visual-play-2026-12-31/)
- local-head-01-first-screen.png 1280x720: arcade cabinet art, PRESS ACTION — PLAY. Art present, strong.
- local-head-02-started.png: in-game. DOUBLE HUD confirmed visually (old top bar + new cluster + minimap + weapon + toasts occlude ~40% screen), world dark grey/purple polygons, characters tiny, Sage posters visible, radio bar + ticker.
- local-03-walked.png / 04-map.png / 05-pause.png 960x540: HUD GONE entirely, giant purple/grey roof polygons dominate, yellow rectangle windows, 3 tiny NPC sprites (Mira/Marty/Roland), player not visible, M map did NOT open (04 identical to 03), pause identical. Frame fault in console: ReferenceError x is not defined.
- local-06-mobile.png: cabinet fills phone, readable.
- local-walk.mp4: 24-frame walk capture.
- local-report.json: fps 11.3 headless SwiftShader, canvas 960x540, 1669 sampled colours, 99.6% non-black.
- 404s: assets/parks/small/*.webp (15+ park images missing).
- External WS (multi/governor) tunnel-failed from VM browser; offline fallback held.

## Verdict
Zack is right visually: art exists (cabinet, sprites, posters) but in-world art is sparse/tiny under giant flat polygons and HUD occlusion; then HUD vanishes and map/pause don't visibly respond in this sequence. First screen sells, first minute doesn't. Fix order: frame fault x, HUD persistence/occlusion, player visibility/scale, roof polygon dominance, park webp 404s, fps.
