# AUDIO SFX+MUSIC — 2026-12-31

Census: 4 wav SFX wired (cash/success/warning/click), voice wavs,
music channel removed 2026-11-24 (old loops archived). Zack's
2026-12-31 order supersedes for NEW procedural audio.

Built `client/js/synth-audio.js`: zero samples, WebAudio oscillators
+ deterministic filtered noise, injectable ctx for node tests.

- **32 SFX recipes**: swing, combat_hit/heavy/stab/kill, hurt, spray
  hiss, whinny, stamp, coin, footstep, bus_brake, bus_door, rain,
  crowd, pickup, break, throw, bottle_break, levelup, quest, death,
  respawn, tag_complete, heat_up, deescalate, glitter, bell,
  ui_move, ui_select, pigeon, siren_far.
- **9 music scenes** (16-step funk bass + chiptune lead + hat/kick):
  dtes-day 96, dtes-night 82, gastown 104, chinatown 92,
  balmoral 112, market 100, park 76, nye 124, chase 132 bpm.
- `sceneFor(zone,hour,heat,nye)`: balmoral/gastown/chinatown/
  market/park by zone, night/day by hour, heat>=3 chase, NYE override.

Wiring: AudioSFX.play delegates synth ids (wav ids unchanged);
music starts on first unlock gesture; mute stops music; volume
scales all; prefs persist musicOn. Settings menu MUSIC ON/OFF row.
Combat sound ids pass straight through (was success/warning only).
Spray hiss = real `spray` recipe (was click placeholder),
tag complete jingle. Scene updates per step from zone+hour+heat.

Proof: `tools/synth_audio_test.mjs` 74 PASS / 0 FAIL (every recipe
plays on fake ctx, mute/volume silence, 9 scenes schedule a bar,
sceneFor mapping). menus 11/11, spray 11/11, boot 180 frames OK
(Merch 404 pre-existing).

UNKNOWN: real-speaker mix/balance unverified (no browser/audio
here); footstep/rain/crowd/bus recipes exist, ambient triggers
not yet wired to weather/transit systems.
