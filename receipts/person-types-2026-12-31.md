# PERSON TYPES — 2026-12-31

Recurse+pivot lane: every type of person who shows up on the DTES block.

**Deliverable:** `client/data/person-types.json` — **79 archetypes, 16 categories**
(resident 14, worker 10, visitor 6, nightlife 6, outreach 5, transit 5,
market 5, active 5, family 4, health 3, student 3, artist 3, authority 3,
street 3, faith 2, youth 2).

Each type: schedule (active + peak hours), telemetry zones (30-zone ids),
clothing (proc-people models + layer sets, Zack's art only), ontology
behaviours, 3 barks, herd vector (speed/group/lane/flow), combat role +
loot-table mapping, spawn weight.

**Extends, duplicates nothing:** npc-ontology roles/behaviours,
telemetry-zones ids, proc-people models/layers/roles, loot roleTables,
combat-feel/enemy-ai antagonist roles.

**Dignity invariant (test-enforced):** archetypes are roles/situations,
never ethnic/nationality/gender classes. Resident/family/youth/faith/
health/outreach types are civilian-flee/aid/protected — never hostile.
Hostile mapping only on pre-existing antagonist roles
(law/security/bouncer/hustler/dealer). School kids, stroller parents,
wheelchair neighbour, street-involved youth = protected.

**Pivot sources:** City of Vancouver DTES Local Area Plan boards (22%
seniors, immigrant + artist communities, ~20k jobs), Downtown East study
area factsheet (15,105 jobs 2016, informal economy binning/vending),
DTES Plan newsletter 2019 (21,105 jobs), Pivot Legal survival vending,
UBC Learning Exchange DTES overview, telemetry-zones receipts.

**Validation:** `node tools/person_types_test.mjs` —
79 types, 16 categories, **913 PASS / 0 FAIL** (every zone/behaviour/
loot/model/layer reference cross-checked against source files).

**Not yet wired:** herd/proc-people spawner does not consume this file yet;
integration = weighted pick by zone+hour from `types[]`. Barks are new
writing in estate voice, not yet merged into dialogue-street.json.
