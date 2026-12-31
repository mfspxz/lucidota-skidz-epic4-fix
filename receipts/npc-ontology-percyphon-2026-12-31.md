# NPC ontology — Percyphon x NVIDIA Auto-Ontology pattern (2026-12-31)

Percyphon in estate: deterministic Rust persona engine (128-slot vector from
master seed/index/env, 18 roles, ternary valence, Kronenberg FACE/VOICE/WORDS/
STYLE/HANDS/MIND) at ~/workspace/longtail/rust/percyphon + percy-mcp; in-game
consumer client/js/systems/charactergen.js (WO-11). Identities, not sprites.
NOT identity machinery (Zack correction Dec 3).

NVIDIA Auto Ontology: real, github.com/NVIDIA/auto-ontology, Apache-2.0,
semantic layer over enterprise metadata, discover/ground/validate/expose/learn,
defaults nemotron-3.5-lightning-30b-a3b on NIM. Stack (Docker/Postgres/
pgvector) NOT deployed — wrong weight for game client. Pattern + model adopted.

NIM calls: 1 (nemotron-3.5-lightning-30b-a3b, 24 items, finish stop,
4735 tokens). Deterministic validation: schema/zone vocab/weight/dedupe PASS.

Ontology: roles 27, behaviours 26, relationships 17, clothing 10 (real art
paths), zones 8. GO-50/D-25/CO-25 independent axes, never collapsed.
Entropy breadbasket spec in npc-ontology.json: sha256(worldSeed|zone|index|
dayBucket) -> xoshiro256**, group size 1-3 weighted .55/.30/.15, no Math.random.
Generator: tools/gen_npc_ontology.mjs -> client/data/npc-ontology.json.
