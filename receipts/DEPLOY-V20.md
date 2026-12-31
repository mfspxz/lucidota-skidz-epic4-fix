# DEPLOY-V20 — SkidZ New Years, all real art (2026-12-31)

Zack verbatim: "OKAY SO CAN YOU FUCKIN SEND IT ON SKIDZONTHEBLOCK? ITS NEW YEARS. WIRE IN ALL OF THE REAL ART. MAX AGENTS MAX NIM"

## Live
- play.cutecity.cc = **skidz-bundle-v20-fa608de3f5**, Inventory-Sha256 fa608de3f5e0da2998d1b696d956ff5d5aa7d79d82146f5de95bf042d951e9f2
- Worker skidz-play, deployment abfce5568d3548d78d54761f80e8019c, modified 2026-12-31T22:19:33Z, domain bind play.cutecity.cc re-asserted.
- Rollback oldplay.cutecity.cc still v19 skidz-bundle-v19-01fcb86907 (verified cache-busted).
- Byte-compare live vs dist-v20: / index.html 0edfb0d595c1cb19 match, /sw.js b7b4c17b8636e523 match, /js/config.js ed7eb088fb719a35 match.

## Bundle
- Freeze HEAD cdb98f87 (git archive client/) — includes art lane 631982d8 (187 real-art files), play lane 3bda265b (street grid east of Gore corrected, Dunlevy/Princess/Vernon/Alexander/Union), NYE event, plus max-agent lanes landing through freeze (herd, city-flows, combat-feel, person-types, integration seams).
- 724 content files, 386,067,462 bytes manifest (725 with manifest), *.sig + .edge-* excluded.
- Config: BUILD_ID restored (client had lost it vs live v19), stamped skidz-bundle-v20-fa608de3f5; SW_CACHE version 5->10 (live v19 was 9). Inventory hashing normalizes BUILD_ID to placeholder per v18/v19 rule.
- Upload: assets-upload-session via Cloudflare connector, 3 buckets / 114 new files uploaded locally with session JWT (dedup vs v19), script PUT + domain bind via connector. State: ~/workspace/skidz-release-v16/release/deploy-state/*-v20.json.

## Gate (honest)
- Full tools/*_test.mjs: 328 tests, 315 exit-0 in parallel sweep.
- Deploy-critical green: boot BOOT OK, sw_guard 943/943, sw_cache PASS, bundle 63/63.
- Serial adjudication: wo101_governor + wo107_cognition flake-green serial; dialogue_box_loop 24/24 + transit_live OK pass-then-hang (open timers); respawn_body/spawn_traffic/wave3_cast_stock/entities_update long sims timed out >60-180s, last markers PASS, completion UNKNOWN.
- Known reds at freeze (gameplay logic from lanes landing mid-gate, not boot/deploy): port_test 5 failures, save_schema 1/30 (v1 Hastings band vs corrected grid), unwired_world_loop 1/8 (zone status phantom headless), wave4_census_determinism 4, zone_derivation missing tools/rust build-corners binary.
- Deployed on Zack's explicit New Years order with reds named here, not hidden.
