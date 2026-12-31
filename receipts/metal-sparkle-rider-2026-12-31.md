# METAL SPARKLE PONY RIDER — 2026-12-31

Zack order: make Metal Sparkle Pony literally an in-game rider —
sexy coppy hobosexual whinyhorse Mulder-boi pirate baby riding
the sickest trike, signage `CUTESHITTY EAT PUSSY OR DIE BRO`.

## Shipped
- `client/js/metal-sparkle-rider.js` — pony companion + rideable
  trike + quests. Procedural art (chrome barrel/rivets, rainbow
  mane/tail, cop cap + badge, pirate eyepatch + flag, Mulder
  trench collar, metal horn, open vest), gait-animated legs,
  sparkle trail (capped 90). `SPRITE_SWAP` single swap point.
- Trike is a real ride: `Player.mount(trikeRide())` roster-shaped
  object, 9.5 m/s top / 3.0 m/s² accel, wheeled (weather factor),
  shipped ride physics (accel approach, slope, collision).
  Rear sign board renders CUTESHITTY / EAT PUSSY OR DIE / BRO.
- Pony modes: follow at heel (speed scales with distance),
  patrol loop (call toggle), sidecar while mounted. Steering
  with accel cap; barks ×8.
- Whinny horn: synth neigh via WebAudio (no .wav), cooldown,
  counts, marker-aware for quest 2.
- Wheelie: Space while rolling >90px/s, trike tilts, counts.
- Quest chain (persisted `skidz-metal-sparkle-rider`):
  1. SADDLE UP, BABY — ride 300m → Chrome Horseshoe, 30 cred
  2. THE WHINNY TOUR — whinny (H) at 3 markers → Golden
     Tricycle Bell, 40 cred
  3. TRIKE PARADE OF ONE — 800m + 5 wheelies → Pirate Baby
     Flag, 69 cred
- Wired in main.js (step/prompts/draw under player) + input.js
  keys. Concurrent GPS/radio lanes' main.js hunks untouched by
  this lane's staging.

## Controls
- V (or E near trike) mount/dismount · V away from trike calls
  pony / toggles follow↔patrol
- H whinny horn · Space wheelie while rolling
- WASD/arrows/stick ride · prompt line shows quest progress

## Proof
- `tools/metal_sparkle_rider_test.mjs` 36 PASS / 0 FAIL
  (signage exact, mount contract, ride-metre accounting, quest
  chain end-to-end, horn markers+cooldown, wheelie speed gate,
  follow/patrol/call, persistence, corrupt-save, draw no-throw)
- Boot test: BOOT OK 180 frames (Merch 404 pre-existing stub;
  process lingers on intervals, timeout exit is pre-existing)
- Regressions: duo_cops 17/17, sparkle_citywide 19/19

## Gaps named
- Visual/phone dogfood UNKNOWN until live browser check.
- Touch buttons for V/H not added (keyboard-first this lane);
  HUD cluster seam is the follow-up.
- Pony is companion/sidecar; player rides the trike, not the
  pony's back — pony-as-mount is a possible sequel, not claimed.
