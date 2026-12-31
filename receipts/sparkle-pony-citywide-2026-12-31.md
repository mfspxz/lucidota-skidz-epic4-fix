# SPARKLE PONY CITYWIDE — 2026-12-31

Zack order: not-so-subtly let the entire city know the half-man
half-cop half-hobo half-horse metal sparkle pony himself is
looking to whinny and ride his tricycle, cringe-funniest, Joe
Cartoon stickdeath, Tinder for just me.

## Shipped (`client/js/sparkle-pony-citywide.js`, wired in main.js)
- **Poster campaign**: 5 spots (Gastown lamp, Chinatown wall,
  Balmoral door respectfully beside it, Oppenheimer fence,
  Waterfront pillar), 8 slogans, procedural stick-pony posters
  drawn in-world, pink, unmissable. E to plaster.
- **News ticker**: bottom-of-screen scrolling alerts, 7 lines,
  rotates every 14s. "WEATHER: GLITTER, WITH SCATTERED NEIGH."
- **NPC reaction barks**: 8, city has NOTICED ("He whinnied at
  my bus. The bus blushed.").
- **TRICYCLE app (Y)**: Tinder-for-just-him phone overlay, 6
  fictional adult profiles (29–52), PASS/WHEELIE swipe, matches
  (4 like you back, 2 peer-review your fractions), scripted chat
  jokes per match.
- **Quest WHINNY ACROSS THE CITY**: plaster 5 → whinny at 3 →
  tricycle laps 3 → open TRICYCLE and match. Reward 69 cred +
  Golden Tricycle Bell (rings in neigh). Persisted localStorage.
- **Stick cutscene cards**: 4 procedural Joe-Cartoon cards
  between stages, Y to continue being cringe.

## Proof
`tools/sparkle_citywide_test.mjs` 19 PASS / 0 FAIL (quest chain
end-to-end, match/pass/peer-review, persistence, draw no-throw).
Boot test 180 frames OK (Merch 404 pre-existing stub).

## Boundaries
Fictional adults only, consensual satire, innuendo stays
innuendo — what he offers is a tricycle tour and eye contact.
Visual/phone dogfood UNKNOWN until live check.
