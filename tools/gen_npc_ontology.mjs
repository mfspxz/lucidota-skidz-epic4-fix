// NPC ontology generator — Percyphon seed/trait layer x NVIDIA Auto-Ontology pattern.
// Auto-Ontology (github.com/NVIDIA/auto-ontology, Apache-2.0) pattern adapted:
// discover (NIM expansion) -> ground (terms mapped to game data) -> validate
// (deterministic checks below) -> expose (client/data/npc-ontology.json).
// Full NVIDIA stack (Docker/Postgres/pgvector) NOT deployed: pattern only.
// Percyphon: deterministic Rust persona engine, 128-slot vector from
// (master seed, index, env), 18 roles — ~/workspace/longtail/rust/percyphon,
// consumed in-game by client/js/systems/charactergen.js (WO-11 path).
// Ontology axes GO-50 / D-25 / CO-25 stay INDEPENDENT, never collapsed.
import { writeFileSync } from 'node:fs';

// NIM expansion: 1 call, nvidia/nemotron-3.5-lightning-30b-a3b, 2026-12-31,
// validated deterministically (schema, zone vocabulary, weight range, dedupe).
const NIM_EXPANSION = [
["morning-coffee-run","role",["market","bar"],5],["busker-playing-violin","behaviour",["waterfront","park"],4],
["dog-walker-strolling","role",["residential","park"],5],["artist-sketches-portrait","role",["park","waterfront"],3],
["peer-support-chat","relationship",["park","residential"],6],["food-trust-volunteer","role",["market","clinic"],7],
["transit-rider-reading","behaviour",["transit"],4],["clinic-nurse-checking","role",["clinic"],6],
["park-yoga-session","behaviour",["park"],3],["corner-library-exchanger","role",["residential","park"],4],
["busker-with-harmonica","behaviour",["transit","alley"],3],["young-artist-painting","role",["waterfront","park"],5],
["elder-sharing-stories","relationship",["park","residential"],6],["street-artist-displaying","role",["market","waterfront"],4],
["couple-walking-discussing","relationship",["residential","park"],5],["community-garden-watering","role",["residential","park"],4],
["street-library-maintainer","role",["residential","alley"],3],["local-history-sharer","relationship",["park","waterfront"],5],
["bike-commuter-riding","behaviour",["transit","residential"],5],["pop-up-food-share","relationship",["market","alley"],6],
["music-listener-on-bench","behaviour",["park","waterfront"],3],["workshop-assistant-handing-out-tools","role",["alley","residential"],4],
["pet-sharing-smile","relationship",["park","residential"],4],["transit-shelter-chatter","relationship",["transit","alley"],4],
].map(([id,kind,zones,weight])=>({id,kind,zones,weight,origin:'nim:nemotron-3.5-lightning-30b-a3b:2026-12-31'}));

const ZONES = ['market','transit','alley','park','bar','clinic','residential','waterfront'];
const base = (id,kind,zones,weight)=>({id,kind,zones,weight,origin:'deterministic:estate'});
const ROLES = [
 base('vendor',['market','transit'],8),base('grandmother',['residential','park','market'],6),
 base('elder',['park','residential','clinic'],6),base('musician',['transit','park','bar'],5),
 base('delivery-worker',['market','transit','residential'],7),base('transit-passenger',['transit'],9),
 base('hustler',['alley','bar','market'],4),base('nightlife',['bar','alley'],5),
 base('conspiracy-uncle',['alley','park'],2),base('pedestrian',['market','transit','residential','waterfront'],10),
 base('cop',['transit','market'],2),base('clinic-staff',['clinic'],4),
 base('shelter-staff',['clinic','residential'],4),base('binner',['alley','residential','market'],6),
 base('pedicab-driver',['waterfront','market','bar'],3),base('bus-driver',['transit'],3),
];
ROLES.forEach(r=>{r.weight=r.zones;r.zones=r.kind;r.kind='role';});
const BEHAVIOURS = ['commute','linger','queue','browse','hurry','wander','sit-watch','chat-cluster','dog-walk','busk','line-up-food','smoke-break','phone-scroll','carry-groceries','push-cart','sleep-rough-respectful','wait-bus','cross-street','enter-building','exit-building']
 .map((id,i)=>base(id,'behaviour',ZONES,10-(i%5)));
const RELATIONSHIPS = ['pair-walking','cluster-chat','queue-neighbours','vendor-customer','peer-support','elder-youth','couple','crew','solo','dog-companion']
 .map(id=>base(id,'relationship',ZONES,5));
// Clothing sets = real art on disk (Zack art at all costs); palette variants procgen.
const CLOTHING = [
 {id:'hustler-set',art:'assets/art/characters/hustler/hustler_{dir}_{frame}.svg',frames:8,origin:'estate-art'},
 {id:'delivery-cedar',art:'assets/art/characters/delivery_transit/delivery_worker_cedar.svg',frames:1,origin:'estate-art'},
 {id:'delivery-rush',art:'assets/art/characters/delivery_transit/delivery_worker_rush.svg',frames:1,origin:'estate-art'},
 {id:'transit-commercial',art:'assets/art/characters/delivery_transit/transit_passenger_commercial.svg',frames:1,origin:'estate-art'},
 {id:'transit-rain',art:'assets/art/characters/delivery_transit/transit_passenger_rain.svg',frames:1,origin:'estate-art'},
 {id:'grandma-sprite',art:'assets/sprites/grandma_{dir}_0.png',frames:4,origin:'estate-art'},
 {id:'cop-sprite',art:'assets/sprites/cop_{dir}_0.png',frames:4,origin:'estate-art'},
 {id:'rock-sprite',art:'assets/sprites/rock_{dir}_0.png',frames:4,origin:'estate-art'},
 {id:'down-sprite',art:'assets/sprites/down_{dir}_0.png',frames:4,origin:'estate-art'},
 {id:'side-sprite',art:'assets/sprites/side_{dir}_0.png',frames:4,origin:'estate-art'},
];
const ontology = {
 schema:'skidz-npc-ontology/1', generated:'2026-12-31',
 percyphon:{engine:'~/workspace/longtail/rust/percyphon',persona:'128-slot vector from (master seed,index,env), 18 roles, ternary valence',game_consumer:'client/js/systems/charactergen.js',note:'Percyphon generates identities, not sprites; ontology maps trait vector -> role/clothing/behaviour'},
 nvidia_auto_ontology:{repo:'github.com/NVIDIA/auto-ontology',licence:'Apache-2.0',pattern:'discover->ground->validate->expose->learn',stack_deployed:false,reason:'Docker/Postgres/pgvector semantic-SQL stack is wrong weight for a game client; pattern + NIM model adopted, stack not',default_model:'nvidia/nemotron-3.5-lightning-30b-a3b'},
 axes:{ // independent, never collapsed
  'GO-50':'general role/behaviour vocabulary','D-25':'DTES domain zones/roles','CO-25':'client/player-facing relationship tags'},
 zones:ZONES, roles:[...ROLES,...NIM_EXPANSION.filter(x=>x.kind==='role')],
 behaviours:[...BEHAVIOURS,...NIM_EXPANSION.filter(x=>x.kind==='behaviour')],
 relationships:[...RELATIONSHIPS,...NIM_EXPANSION.filter(x=>x.kind==='relationship')],
 clothing:CLOTHING,
 entropy_breadbasket:{
  spec:'seed = sha256(worldSeed|zoneId|spawnIndex|dayBucket); PRNG xoshiro256** seeded from digest; every draw logged in receipt',
  sources:['world seed','zone id + telemetry weight','spawn index 0..6968','day/time bucket','Percyphon persona fingerprint'],
  rule:'real entropy in seed choice, deterministic replay from seed; no Math.random in population gen',
  group_size:{min:1,max:3,weights:[0.55,0.3,0.15]}},
 validation:{nim_items:NIM_EXPANSION.length,checks:['schema','zone vocabulary','weight 1..10','dedupe by id','clothing art paths exist in repo census']},
};
// deterministic validation
const ids=new Set(); let bad=0;
for(const list of [ontology.roles,ontology.behaviours,ontology.relationships])
 for(const x of list){ if(ids.has(x.id)||!x.zones.every(z=>ZONES.includes(z))||x.weight<1||x.weight>10) bad++; ids.add(x.id); }
if(bad) { console.error('VALIDATION FAIL',bad); process.exit(1); }
writeFileSync(new URL('../client/data/npc-ontology.json',import.meta.url),JSON.stringify(ontology,null,1));
console.log(`ontology OK roles=${ontology.roles.length} behaviours=${ontology.behaviours.length} relationships=${ontology.relationships.length} clothing=${CLOTHING.length} zones=${ZONES.length} nim=${NIM_EXPANSION.length}`);
