# VANCOUVER NEIGHBOURHOODS — recurse + pivot lane receipt
2026-12-31. Deliverable: `client/data/neighbourhoods.json` (46,117 bytes, JSON validated).

## Coverage — 43 entries
- **22/22 official local areas** (City definition, N02) with 2021 population / change / density-per-ha / renters% / most-common-home (City 2025 Social Indicators via N01). **Population sum = 663,905, exactly the city total — denominator reconciles.**
- **14 district sub-areas**: Gastown, Chinatown, Oppenheimer/former Japantown, Victory Square, Thornton Park, Industrial Lands (DTES Plan's 7 minus Strathcona, already official, N04), Commercial Drive/Little Italy, Punjabi Market, Davie Village, Yaletown, Granville Entertainment, Coal Harbour/Canada Place, False Creek/Olympic Village, CRAB Park waterfront.
- **7 regional origins**: Burnaby, Surrey/Delta, Richmond, North Shore, UBC/Endowment Lands, rest-of-BC/Canada, international visitors. Everyone shows up on the block; the block's catchment is regional + national, not just the 22.

## Per entry
Character, whoShowsUpOnTheBlock (anonymized types), clothingMarkers, activityMarkers (aligned to npc-ontology behaviour vocabulary), dtesFlow {strength0to1 DERIVED, routesAndReasons, peakArrivalHours, spawnOriginWeight normalized, sum 0.9998 rounding}.

## Pivot findings
- Density span 13x inside one city: West End 242/ha vs Shaughnessy 18/ha. Strathcona: 78% renters, 9% canopy (lowest), contains most of DTES; DTES spans Downtown+Strathcona (N03).
- Migration PROVEN: DTES cohort share 17%->52% over 10y (BMJ Open 2016, n=433, N05); trajectories 47.8% stay / 21.5% early-out / 20.1% late-out / 10.6% frequent-revisit (2019, N06). SRO tenants 93% Canada-born, 13% Vancouver-born; turnover 15-20%/yr (secondary, DERIVED, N07).
- Ethnic-enclave succession is the city's engine: Chinatown->Richmond satellite, Little Italy Strathcona->Commercial Drive->suburbs, Punjabi Market->Surrey/Delta (75 businesses, 40% South Asian-oriented 2023, N08). Origin flows follow those kinship lines back downtown for festivals, associations, elder circuits.
- Gateways matter: Thornton Park/Pacific Central arrivals, Waterfront SeaBus/SkyTrain, Canada Place cruise, Hastings bus corridor R5/14/16, Main St bus 3 — peakArrivalHours encode shift/event/nightlife pulses (Granville 23-02 drift east, PNE surges, cheque-day already in telemetry).

## Labels / UNKNOWNs
- PROVEN: 22-area stats, DTES 7 sub-areas, migration cohort numbers, Punjabi Market business counts.
- DERIVED: character, who/clothing/activity markers, all flow strengths (distance x transit x draw model — NOT measured arrival rates).
- UNKNOWN: per-neighbourhood origin-destination counts into DTES (no public matrix exists); most district populations (null, not invented); 2026 census refresh pending.
- Invariant in file: cultural history = neighbourhood character, never criminal class or behaviour modifier; markers are observable street dress/activity, not identity.

## Integration seam (not done this lane)
proc-people/herd spawner can sample `spawnOriginWeight` -> origin -> clothing/activity markers + peakArrivalHours gating. Data-only lane; no code touched, other lanes' dirty files untouched.
