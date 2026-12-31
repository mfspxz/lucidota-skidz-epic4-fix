# Balmoral Nightlife — 2026-12-31

Adult fictional cast only (all 25+), consensual, satirical, non-graphic.
No real people. Dignity + agency: dancers set terms, door enforces consent,
walk-home train is the safety system.

## Shipped
- `client/data/balmoral-nightlife.json` — venue (159 E Hastings, existing
  `balmoral.png` art), theme, signage/posters, cast, jokes, quests,
  clothing sets (Zack proc-people models/layers), tip economy.
- Cast 12: Velvet Val (headliner), Cherry Bomb, Madame Midnight,
  Sugar Rush, Ruby Rocket, Holly Wood (dancers); Big Dee (door host);
  Marla Pour (bartender); DJ Pantydrop; Coats McGee (coat check/house mom);
  Regular Ron, Trixie Taxi (regulars / walk-home captain).
- Person-types +6 (`balmoral-dancer/bouncer/bartender/dj/coatcheck/regular`),
  nightlife category 6→12, hastings-100block zone, night schedules,
  civilian-flee except door host (hostile-bouncer, existing antagonist role).
  Integration spawner + bark pool consume them automatically.
- Dialogue +24 lines (dlg-183..206, event=balmoral, night, hastings_100block).
- Quests 4: Tip Like Rent's Due; Hands In Your Own Postal Code
  (de-escalate, no punch); The 2AM Walk-Home Train;
  Poster Run: EAT PUSSY OR DIE (Ask Nicely).
- Theme: slogan "EAT PUSSY OR DIE — ask nicely, tip properly, walk her
  home safe"; song "Eat Pussy or Die (Ask Nicely)" with hook lyrics.
- Signage: HOUSE RULES: EYES YES. HANDS NO. TIPS LOUD. / motto poster /
  Madame Midnight revue / walk-home train / coat check.

## Economy
Cover $10, tip minimum $5, generous $20 (= half starting cash), coat $2.
Anchored: soup $3, coffee $4, spray $8, start $40.

## Proof
- `tools/balmoral_test.mjs` 61 PASS / 0 FAIL
- person_types_test PASS (concurrent lanes moved total since)
- boot 180 frames OK (Merch 404 pre-existing)

## Gaps
- No interior scene yet: cast spawns as herd bodies at hastings-100block;
  enterable bar interior is follow-up.
- Glitter particle hook named, not implemented. Theme song is lyrics only,
  no audio. Stage choreography animation not built.
