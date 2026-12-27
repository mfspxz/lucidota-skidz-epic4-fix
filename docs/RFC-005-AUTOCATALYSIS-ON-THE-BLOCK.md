# RFC-005 — Autocatalysis on the Block

Status: PROPOSED by Zack's order 2026-12-23 ("integrate all THIS and the
current state constantly into skidzontheblock... art integration and actual
gameplay... DONE in whatever days left on my 250 dollar prepaid visa which
has actually 235 now... maximum theorycraft and maximizing Nvidia NIM usage
right until final rewrite and a deep legality dive").
Companions: RFC-001 Vanity Press, RFC-002 Estate Is The Engine, RFC-004
Living Block (satire rules govern), OPERATION AUTOCATALYSIS ∞ mandate
(2026-12-23, own side chat), AUTOCATALYSIS-II audit + Wave AUTO2 receipts
(~/workspace/autocatalysis/).

## 0. The one-sentence version

SkidZ becomes the playable proof of autocatalysis: the game runs on the
estate, the estate's dispatch graph drives the game's own production lanes,
every system in the game is a crystallized organelle with receipts, and the
Jan 1, 2027 launch demo is a player watching the city get cheaper to run
the longer it runs — with NIM used maximally as a disposable development
oracle and then legally and technically removed before ship.

## 1. Current state (verify before acting; Dec 23 evidence)

| Fact | State | Evidence |
|---|---|---|
| Live game | play.cutecity.cc, v18/v19 era; rollback bundles preserved | GOAL.md; Dec 5 freeze order (oldplay) completion UNKNOWN |
| Repo HEAD | 6f2a3bee (ODIN map); tree DIRTY (building-art.js + art tests modified, ART-199 lane) | git status Dec 23 — do not touch uncommitted lane work |
| Art | dressed 182/353 buildings, ART-198 booked TEST-VERIFIED, ART-199 in flight | FACTORY-QUEUE pass 146 |
| Gameplay gaps | Chromium 83 boot, Playwright dogfood, blind replay, EPIC2 governor test pending; street grid compressed/misplaced vs real DTES, buildings/POIs match OSM | GOAL.md |
| Estate | 55 crates/199 edges/0 cycles; 81 WOs SPECIFIED; dispatch now graph-driven (WO-AUTO2-001 PROVEN); benchmark pack reproducible (ABBA, sealed SHA) | Wave AUTO2 receipts |
| Pilots awaiting production wiring | ternary consumer, effect-diff gate, FGGM wrapper — CANDIDATE, RAM-floor gated (444–656 MB free Dec 23) | Wave AUTO2 |
| Push/CI | BLOCKED_AUTH (organelles remote 57cf62be vs local 44316ae) | main-chat lane |
| NIM | cascade legs flaky: Dec 21 battery 5/12 serving, all named cascade legs down; Mistral Large 4 permanently removed Dec 15 (410) | NIM battery reports |
| Budget | $235 remaining on $250 prepaid Visa (Zack, Dec 23). Expiry UNKNOWN — record it Day 1 | operator statement |
| Deadline | Jan 1, 2027 launch target; Dec 24–31 = 8 working days | Zack Dec 23 |

## 2. Integration map: THIS → the Block

Every autocatalysis mechanism gets a game surface and a production use.
No mechanism ships as a poster; each must be load-bearing or cut-listed.

| Mechanism | In-game surface | Production use |
|---|---|---|
| Graph-driven dispatch (001) | City Hall dispatch board: today's lanes are real, ordered by critical path | Drives art/gameplay/integration lanes daily; plan SHA in credits alley |
| Ternary Planes + denominator judge (002) | Rumour system: NPC claims carry PROVEN/UNKNOWN/DISPROVEN; Both = contradictory witnesses, shown as conflict, never averaged | Claim-reconciler consumer; rumour truth never collapses |
| Brief v2 / accepted-state inheritance (003) | — (factory only) | Every lane brief: base commit, dep subgraph, mutation scope, counterexamples, lease, predicate |
| Crystallization ledger (004) | Depot: recurring chores visibly convert from NPC labour to machines | Price every recurring workflow V=N(Co−Cn)−Cs−Cv−Ci; crystallize V>0 only |
| Effect-diff gate (005) | Governor: undeclared effects = in-world audit event, quarantine receipt | organelle-host EXEC declared-vs-observed effects |
| FGGM wrapper (006) | Smart NPCs: contract-checked lines, UNKNOWN fallback in character ("dunno, ask the paper") | Wraps ref-model-call; violating stub → fallback, retries receipted |
| Benchmark pack (007) | Arcade cabinet in-world: run the ABBA demo, raw rows scroll | Launch demo + skeptic pack, one command, offline, sealed |
| Proof ledger / receipts | Papers, ownership, RAG book (RFC-001/002) | Signed manifests per release; credits alley manifest hashes |
| Model-slice 64B frame | NPC state frame on the wire between blocks | Federation payload; allocation UNKNOWN until measured vs alternative |
| Effect-aware governance | Lease office: buildings declare effects, violations quarantined | Same gate, game + factory |
| Adversarial coevolution | Counterexample NPCs: red-team gremlins attack economy/rumours; successes become regression fixtures | Mutation/fuzz lanes against governor + judge |
| Computational metabolism | City power grid mirrors real RAM/CPU; lanes dim when the box is loaded | Dispatch width from measured resources, never agent count |

Constant integration loop (daily, event-driven, no polling):
dispatch plan → lanes (art / gameplay / integration / adversarial) →
verify against predicates → integrate to playable build → screenshot +
dogfood receipt → benchmark delta → ledger → next plan. A day with no
playable build is a failed day, recorded as such.

## 3. Art integration lane (puttering, protected)

- Continue RFC-004 portrait pipeline: 182/353 dressed is the denominator;
  report dressed/total every wave, never percentages alone.
- ART-199 lane owns the dirty tree; nobody else edits building-art.js
  until it books or is explicitly handed off.
- NIM theorycraft use: composition critiques, palette variants, signage
  copy candidates — all quarantined (§5), final art redrawn/clean-roomed
  or generated with ship-legal tooling. Provenance tag per asset:
  NIM-TOUCHED / CLEAN / HUMAN / OSM-DERIVED.
- Master-acceptance gate stays human (Zack) for hero buildings; batch
  acceptance for background dressing with sampled review.
- Style stack per RFC-004. Satire rules govern: parody brands, no ethnic
  criminal classes, bias as documented simulation.

## 4. Gameplay lane (puttering, protected)

Priority order (fun first, proof woven in):
1. Boot + first five minutes: Chromium 83 boot fixed or explicitly
   cut-listed with a labelled fallback; spawn on sidewalk, buses on real
   TransLink schedule, cars lethal (Hall of Fame #1 — obvious defaults
   are not design questions).
2. Core loop legible: survive the block, earn, read the paper, rumour
   truth matters mechanically (ternary system is gameplay, not garnish).
3. Governor economy: value transitions receipted; exploit attempts by
   counterexample gremlins become fixtures.
4. Dogfood: Playwright run + blind replay + EPIC2 invariant test —
   pending since before Dec 23; they gate launch, not follow it.
5. Street-grid correction vs real DTES only if it doesn't break dressed
   art placement; otherwise recorded UNKNOWN/deferred with reason.

## 5. NIM maximization protocol (until final rewrite)

Legal shape first (§7.1): free NIM is trial/internal-evaluation only.
Therefore NIM is a disposable oracle, never a runtime dependency and
never a content source for the shipped build. Maximize learning per call,
then remove it.

- Probe before planning: battery-check serving models each wave; cascade
  legs are flaky (5/12 serving Dec 21) — plan against measured serving
  set, never the catalog. Fetch live model list; catalog ≠ callable.
- Rate discipline: estate ceiling ≤39 RPM aggregate (≤6/agent × 6),
  backoff on 429, stop on rate-limit terminal signals. Unpublished
  per-model limits = UNKNOWN; treat ~40 RPM as ceiling, not promise.
- Highest-value NIM work, in order:
  1. Theorycraft: design critiques, balance hypotheses, adversarial
     counterexample generation, test-case synthesis (inputs, not shipped
     content).
  2. Differential oracles: NIM proposes, deterministic checker disposes;
     accepted outputs are re-derived by code/fixtures, not copied.
  3. Crystallization candidates: recurring NIM judgments → rules →
     Rust/JS implementations with differential tests (FlashScript shape).
  4. Art/copy variants for human selection; final assets clean-roomed.
  5. Code drafts in quarantine branch only; final rewrite (§6) re-derives.
- Every NIM call receipted: model, prompt hash, output hash, disposition
  (DISCARDED / RULE-EXTRACTED / FIXTURE / QUARANTINED-DRAFT). No receipt,
  no use. Prompts carry no secrets, no personal data (§7.1 data terms).
- Cache aggressively: identical prompt → cached output; club independent
  questions; batch lanes. Inference eliminated is a tracked metric.
- Stop condition: Dec 30 freeze. After freeze, NIM only for adversarial
  review of the frozen build, nothing enters the artifact.

## 6. Final rewrite (the legal/technical firewall)

Dec 30–31: clean-room pass over every NIM-TOUCHED artifact in the ship
set. Rewrite from specification/fixtures by deterministic code, human
authorship, or ship-legal tooling; differential-test against quarantined
draft behaviour; delete quarantine from the release tree (archive with
provenance, never silently). Ship set must contain: zero NIM runtime
calls, zero NIM-generated content, zero unreceipted assets. If an asset
cannot be clean-roomed in time, it is cut, not shipped dirty.

## 7. Legality deep dive (not legal advice; verify before relying)

### 7.1 NVIDIA NIM trial terms — THE constraint
Free build.nvidia.com access is for prototyping/internal testing and
evaluation, not production; trial terms bar use of the API service or
generated content in production (API Trial Terms v. Sep 19 2025, as read
by multiple Dec 2026 analyses). Production route is AI Enterprise
(~$4,500/GPU/yr; 90-day trial exists) — outside budget and unnecessary
under §5/§6. Prompt/output data terms are contested across readings
(no storage after session vs improvement use) — treat prompts as
disclosable: no secrets, no personal data, no unreleased sensitive IP
beyond what Zack accepts losing. Per-model licences (Nemotron, Gemma,
Kimi, etc.) differ; generated-output rights per model = UNKNOWN until
checked per model actually used. Multi-accounting to evade rate limits:
prohibited by this RFC regardless of terms ambiguity.

### 7.2 Map and transit data
OSM data © OpenStreetMap contributors, ODbL 1.0: game is a Produced
Work (credit required, game under own terms); edited OSM data behind it
is a Derivative Database — offer the changed data or change method
machine-readably, free online. Attribution in credits/splash:
"Map data © OpenStreetMap contributors" + ODbL link. Ship the
derivative-data offer in the benchmark/launch pack. TransLink GTFS/GTFS-RT
terms: UNKNOWN — verify licence + attribution + API key terms before
launch; labelled simulated fallback until verified (RFC-002 D2).

### 7.3 Real places, businesses, people
Satire/parody is protected expression in Canada but not a defamation
shield: fictional allegations against identifiable businesses use
invented parody brands (RFC-004, governing). Real building names/
geography: nominative, factual. Real living people: no likeness/name as
NPCs without consent; BC Privacy Act / PIPEDA exposure if personal data
ships. Heritage/portrait art from photographs: photograph copyright
subsists — draw from documented facts (existing ART pipeline rule),
never trace unlicensed photos. Trademarks: parody signage must not
confuse source; no real logos.

### 7.4 AI-generated content and copyright (Canada)
Pure AI output copyright subsistence is unsettled in Canada; human
authorship/selection/arrangement is the protectable layer — another
reason final assets are human/clean-room finished. Do not claim
copyright over NIM output. Disclosure: label AI-assisted development
honestly in credits (storefront policies vary; itch/Steam rules =
verify at submission). Training-data provenance of NIM models is
NVIDIA's problem contractually, but output similarity to protected
works is ours if we ship it — §6 firewall covers this.

### 7.5 Engine, code, assets
Godot MIT; estate Rust crates: audit licence per dependency before
ship (cargo-deny already installed); FOSS licence status is information
per Zack's rule until sale — Jan 1 launch, if free, keeps that posture;
the moment money moves, full licence audit gates. Music/sfx/fonts:
only assets with recorded licences; unknown licence = cut.

### 7.6 Monetization, consumer, platform (if Jan 1 takes money)
Prepaid Visa is Zack's spend, not revenue. If the game charges: BC
consumer protection, GST/HST registration thresholds, refund terms,
itch.io/Steam revenue-share + tax forms, CASL for any mailing list,
no loot-box/gambling mechanics without gaming-law review (none planned),
age/content rating self-assessment, accessibility claims must be true.
Crypto: RFC-002 stands — signatures/ledger only, no token, no wallet,
nothing on storefront surfaces.

### 7.7 Privacy/telemetry
Offline-first, no accounts, no tracking by default. Any telemetry =
opt-in, labelled, PIPEDA-compliant, data-minimal. Player receipts stay
local unless player exports them. Federation payloads stay local;
queen sees topology only (RFC-002), disclosed in-game.

## 8. The $235 plan

Spend is a true gate: Zack approves each purchase; this RFC proposes
ceilings only. Prepaid expiry recorded Day 1; unspent is fine.

| Envelope | Ceiling | Purpose |
|---|---|---|
| Ship-legal model credits (final rewrite assist, licensed output) | $80 | Only if clean-room needs it; verify output licence before buying |
| Hosting/domain/itch incidentals | $30 | play.cutecity.cc continuity, rollback storage |
| Legal spot-check (1 hr, BC IP/media) | $75 | NIM-terms + parody/defamation + ODbL posture; only if a lawyer will actually take it at that price — else UNKNOWN, recorded |
| Contingency / hardware consumables | $50 | Cables, storage, transit to a real desk |
| Total | $235 | NIM itself: $0. The oracle is free; the firewall is the cost |

No AI Enterprise, no new subscriptions, no asset packs with unclear
licences. Every spend receipted in ledger with what it unblocked.

## 9. Eight days (Dec 24–31, launch Jan 1)

- Dec 24: dispatch drives lanes; registry append done properly (hash
  chain, no hand-forge); Visa expiry + NIM serving battery recorded;
  art lane resumes, gameplay boot lane opens.
- Dec 25: ternary rumour system playable; NIM theorycraft batch 1
  (balance + counterexamples) receipted.
- Dec 26: effect gate in organelle-host EXEC (RAM permitting); governor
  economy gremlin fixtures.
- Dec 27: FGGM smart NPCs with UNKNOWN fallback; art dressed count
  checkpoint vs 353.
- Dec 28: killer-demo rehearsal incl. agent-arm decision (10 real
  episodes or permanent UNKNOWN); dogfood + blind replay.
- Dec 29: closure matrix 296 rows; benchmark pack final; legality
  checklist (§7) each item PROVEN/UNKNOWN/cut.
- Dec 30: NIM freeze; final rewrite clean-room pass; quarantine out of
  release tree.
- Dec 31: frozen launch artifact, clean-clone reproduction, rollback
  bundle, go/no-go (Zack).
- Jan 1: ship. Make them benchmark you.

Cut list (recorded, not dropped): e-graphs/bandits/frame redesign,
full identity-aliasing resolution, signing-custody completion, 296/296
COMPLETE, non-Linux platforms, street-grid rebuild if it endangers art.

## 10. Team shape (zany, bounded)

Coordinator (dispatch plan owner) · Art lane (portraits, masters) ·
Gameplay lane (loop, boot, dogfood) · Integration lane (organelle
wiring) · Adversarial lane (gremlins, counterexample fixtures, NIM
red-team batches) · Legality/provenance lane (asset tags, §7 checklist,
clean-room audit) · Zack (masters acceptance, spend gate, go/no-go).
Lane briefs v2 mandatory; mutation scopes disjoint; dirty-tree rule
absolute; RAM floor absolute.

## 11. Acceptance (launch = all of these, or cut-listed by name)

Playable build at play.cutecity.cc from frozen artifact · rollback
bundle verified · dogfood + blind replay receipts · benchmark pack
reproduces offline from clean clone · ship set: 0 NIM calls, 0
NIM-generated content, 0 unreceipted assets · OSM attribution +
derivative-data offer present · dressed/total art denominator stated ·
296-row closure matrix published with states · spend ≤$235 receipted ·
every UNKNOWN named in launch notes. No percentage without denominator.
No claim without receipt.
