# TOPOGRAPHY / SCALE — 2026-12-31

Order: world stretched, not real life; real elevations/topography.

## Audit verdict
- World frame already real: 32 px/m, equirect cos-corrected,
  origin -123.170/49.320, 220589x181675 px = 6894x5677 m.
  world_scale_test PASS (person 2.00 m, doors 2.1 m).
- DEM already shipped 2026-11-23: client/data/elevation.json
  NRCan HRDEM LiDAR DTM 20 m posts + AWS Terrain fill,
  345x284. Range full frame -8.6..80.7 m; DTES slice land
  0.6..34.9 m; Main/Hastings bench ~11.7 m over inlet ~1.3 m.
  Hillshade/water/high-tint in topo.js; slope physics player+bike.

## Stretch found + fixed
1. Full-map projection (menus.js) claimed cos-corrected, wasn't:
   degrees mapped straight to a 640x392 rect = x stretched 8.3%.
   Now true-metre uniform scale, letterboxed; east metre ==
   south metre test-enforced.
2. Full-map streets/player inverse used PRE-life-size origin
   (-123.112/49.2845) on current-frame world px: displaced
   ~4.2 km. Now worldToLatLon() correct frame inverse.
3. Zone radius used rect.w/3350 fudge; now radiusM * mapScale.

## Slope/topography extended
- Herd agents now take slopeSpeedFactor (was flat): uphill
  slows, downhill quickens, same bounds 0.5..1.35 as player/bike.
- 5 m contour lines darkened in relief hillshade.
- Millennium Gate exports real ground elevation from DEM.

## Tests
topo_scale_test 5/5, menus 11/11, herd 19/19, topo 18/18,
world_scale PASS, boot (see commit).
