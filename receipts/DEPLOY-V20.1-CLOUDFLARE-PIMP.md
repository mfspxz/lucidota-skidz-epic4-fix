# DEPLOY V20.1 — Cloudflare pimp (2026-12-31)
- Live: play.cutecity.cc = skidz-bundle-v20.1-0809a7c7db, inventory 0809a7c7db704a7c9bfb8c6935461816ed707934e5294d13484151b1a1ce9403, HEAD 6dc52f7e (P0 100b2c31 + app ffab01a3 + map/merch), SW_CACHE 11, 740 files/386MB, 38 new uploaded.
- Gate: boot BOOT OK 180 frames at HEAD.
- Byte-verify: / b63bd06c5aaaedf1 match, /sw.js 034cbac8da1bfa22 match, /js/config.js a67529788bcadc83 match. Rollback oldplay v19 verified.
- Worker worker/skidz-play-worker.js run_worker_first=true: security headers (nosniff, referrer, permissions geolocation=self, COOP, frame), cache html/sw/manifest no-cache, /assets/* 1d+SWR7d, js/css/json/img 1h+SWR1d. Brotli+HTTP3 already on; min TLS raised 1.0->1.2, early hints on. Analytics-free, no cookies.
- KV created batched: skidz-sparkle d9daf84a..., skidz-complaints e233a09d... Secret SPARKLE_PUBLISH_TOKEN set as Worker secret (value in ~/workspace/keys/sparkle-publish-token 0600, never repo).
- Endpoints live: GET /api/health {analytics:false}, GET /api/sparkle-location {point:null} (OFF default), POST sparkle publish/off token-gated, POST /api/sparkle-hail rate-limited, POST/GET /api/complaints (queue count only public, rate-limited).
- Batching: 1 audit execute, 1 KV+settings execute, session+script+domain executes; uploads local JWT. Completion-token-consumed on first header redeploy -> fresh session (0 buckets) -> run_worker_first PUT success.
- Not included: multiplayer (uncommitted at freeze, other lane), art-audit dirty files.
