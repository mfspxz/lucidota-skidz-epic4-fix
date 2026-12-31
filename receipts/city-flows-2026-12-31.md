# City Flows — 2026-12-31 (lane VANCOUVER FLOWS)
Deliverable: client/data/city-flows.json — 30 flows, all 30 telemetry zones gated (validated), 16 new F-sources + inherited T-sources.
Categories: transit x6, stadium x2, tourism x3, university x3, hospital x2, court, port, film, festival x2, income, service, weather, event(NYE), nightlife, commute, neighbourhood x3.
Biggest surges: BC Place x4 (54.5k cap, 65,061 record), festivals/parades x3.5 (Chinatown parade 100k+), Stadium-Chinatown station x3.2 (+116% concert period proven), Rogers Arena x3 (18,871), NYE tonight x3 (free transit 17:00-05:00, 63 extra buses, last train 02:16, last SeaBus 02:22), cruise x2.5 (1.32M pax 2024, 50k peak Fri-Mon, zero winter).
Each flow: origin, gateZones, routeVector bearing+via, magnitude annual/daily/peak, hourlyCurve24, weeklyShape, seasonalCurve12, surgeTriggers, spawn roles/group/multiplier/behaviour, sourceIds, confidence label.
UNKNOWNs labelled: SFU/UBC-downtown/VCC headcounts, Chinatown footfall, nightlife capacity, NYE magnitude.
Composition: herd intensity x product(active flow multipliers per zone, capped); roles bias proc-people; surgeTriggers = game-clock flags. Not yet wired into herd.js.
