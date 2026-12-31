# Telemetry zones — 2026-12-31 (NPC wave, lane TELEMETRY)

Deliverable: `client/data/telemetry-zones.json` (41K, validated).
30 zones, Cambie–Clark × Alexander–Prior/Terminal, centres on map.js OSM-median
street geometry. Types: transit 8, commercial 6, residential 5, shelter 3,
market 2, nightlife 2, park 2, service 2. Each zone: centre lat/lon, radiusM,
peakWeight (relative herd share, not headcount), 24h hourlyIntensity shape,
4 directional vectors (bearing/distance/weight) to nearest zones, source IDs,
confidence label, note. Modifiers: cheque-day, stadium event spike, NYE.

## Real telemetry used (19 sources T01–T19 in file)
- City Water St counts: 31,700/day busiest block, Sat peak hour 2,734 (PROVEN)
- Hastings corridor 68,000 daily transit trips, ~1,000 buses/day (PROVEN)
- TransLink boardings: Waterfront 10.68M, Stadium-Chinatown 4.80M,
  Main St–Science World 3.62M (2025); bus 16 = 5.32M, R5 = 4.35M (2024)
- Stadium event spike +29% / +116% concert (PROVEN)
- Main & Hastings >100 present (2001 floor), Insite 480–1,028 visits/day
- SRO stock 6,681 units; DTES jobs 21,105; Strathcona 13,235 residents
- DTES Street Market 52 E Cordova Mon–Sat 10:00–16:30
- Cheque-effect pulse; homeless PiT 2,715 citywide
- Built on existing population-density.json (42 sources S01–S42): that file is
  magnitude (people present), this file is flow/shape/vectors.

## UNKNOWN / gaps (labelled in file, not filled)
- No per-block pedestrian series east of Gore; CoV counts live in VanMap,
  no public DTES pedestrian API series (T19).
- Chinatown footfall never counted; Oppenheimer Park daily population uncounted.
- DTES share of homeless PiT unpublished.
- Hourly curves for shelter/market/residential/nightlife are DERIVED shapes
  anchored to cited volumes, not measured hourly counts.

Validation: JSON parses; 30 unique ids; all curves 24 values in [0,1];
all vector targets exist; all source refs resolve.
