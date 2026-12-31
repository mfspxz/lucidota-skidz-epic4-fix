# SkidZ game workflows — organelles by number

Eight workflows. Each is DO -> NEXT -> NEXT with exact organelle numbers
(1-based registry index, resolved live via `~/workspace/orderup-workflow/orderup.py list`),
real game commands, and refuse steps that fail closed naming the prerequisite.
Definitions: `game-workflows.json`. Runner: `run.py`. Receipts: hash-chained
`receipts.jsonl` (`run.py verify`).

```sh
python3 workflows/run.py list
python3 workflows/run.py run redteam            # resolve organelles + run game steps
python3 workflows/run.py run art-wire --organelles   # also really invoke orderup sequence
python3 workflows/run.py verify
```

Honest labels: organelle steps are `RESOLVED_NOT_INVOKED` unless `--organelles`
actually runs them through orderup (real cargo tests / artifact-bound /
DENY_UNKNOWN, receipted there). Game steps PASS/FAIL by exit code. Refuse
steps are `DENY_GATED` — deploy upload, worker redeploy, promo send, external
art import, live-browser screenshot, NIM batch, sender contact. Nothing in
this runner deploys, sends, or spends.

| workflow | organelles | game proof |
|---|---|---|
| art-wire | 182-316-338-7-42 | art_audit census + boot |
| visual-proof | 10-81-31-228 | boot + visual_art |
| deploy | 256-74-22-285-42 | bundle + sw_cache + boot |
| multiplayer | 19-20-234-76-1 | multiplayer_test |
| complaints | 338-81-321-42 | complaints + beg_complaints |
| dogfood | 89-100-52-246 | dogfood_session |
| redteam | 246-333-229-31-228 | redteam_p0 + p0_fixes + integration_seams |
| promo | 14-321-20-42 | merch_shop |

Why these numbers: capability index before building (182), content-addressed
art (316) + simhash dedupe (338), manifest law (7), evidence/DONE gates
(31/228) so "in game" means proven, publication fencing (285) before any
deploy effect, lease+quota+rate-limit (19/20/234) for multiplayer abuse,
notify-queued-never-sent (321) for complaints/promo honesty, falsification
log (246) so redteam findings cannot evaporate, PL append (42) receipts.
