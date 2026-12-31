# MULTIPLAYER — 2026-12-31

Worker `skidz-multi` + Durable Object `SkidzRoom` (SQLite class,
migration v1), custom domain **multi.cutecity.cc** bound.
Separate from skidz-play static host — v20 untouched.
Deploy: 2 batched Cloudflare connector executes total
(1 failed migrations-array format 10021, fixed to REST
{new_tag,steps} object; 1 success script+zone+domain).
Zack standing Cloudflare authorization honoured.

## Protocol
`wss://multi.cutecity.cc/ws?room=block&name=YOU`
- state 10Hz: x/y/facing/pony/weapon, relayed, no echo
- chat (rate-limited 400ms), bark bubbles, hail relay
- complaint -> board persisted in DO storage, cap 50,
  late joiners get board sync in welcome
- roster/join/leave presence, room cap 64, names/text sanitized
- WebSocket hibernation API (acceptWebSocket + attachments)

## Client
client/js/multiplayer.js wired in main.js (swept into
concurrent commit, verified at HEAD): interpolation 120ms
behind, remote skids drawn with name/bark bubble/pony marker,
status pill, offline fallback solo + backoff reconnect.
Enter = chat prompt, Shift+Enter = bark.
Join together: same URL, e.g.
play.cutecity.cc/?room=block&name=Zack (client ships next
bundle deploy; server live now).

## Proof
- tools/multiplayer_test.mjs 23 PASS / 0 FAIL (simulated
  clients vs DO logic + client netcode)
- LIVE: GET multi.cutecity.cc/health ok; two real WebSocket
  clients: A welcome, A join, B welcome roster=2, A state,
  A chat "Bob whinny from live test"
- boot 180 frames OK

## Gaps
- Client not in live v20 bundle yet — next deploy (v20.1)
  carries it; server already live.
- No auth/accounts (by design), no anti-cheat, positions
  client-trusted. Complaints filed in-game UI not yet
  auto-synced (api game.multiplayer.complaint exists).
