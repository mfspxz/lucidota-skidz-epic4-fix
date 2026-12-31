# Herd engine — 2026-12-31
674 spawn spots derived from real DTES grid (9 avenues x 16 cross
streets): 465 sidewalk lane, 120 transit, 89 crosswalk desire-line.
Each zoned to nearest of 79 dealt zones (71 used), unit lane vector,
capacity weights sum 6969. Groups 1-3 (55/30/15), walk 0.9-1.7 m/s,
heading spread +-0.175 rad, recycle on travel life.
Ebb/flow intensity curve (04:00 0.15, 12:00 0.78, 19:00 1.0) +
quarter-hour transit pulse. LOD: near 360 full/census, mid 1400
simple, far statistical per-zone counters. Peak: target 6969,
simulated 1760, statistical 5209. Perf 0.84 ms/frame node harness.
Seeded mulberry32 deterministic; game uses entropy seed.
Integrated: v1-entities update/drawPopulation/populationBodies,
RealArt sprites by type. Tests: herd 19/19, npc_spawn 674/674,
boot 180 frames OK. UNKNOWN: live visual density at play.cutecity.cc.
