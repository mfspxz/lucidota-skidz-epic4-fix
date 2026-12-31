// DOGFOOD long session — scripted player, all pure systems, simulated day 06:00->02:00 NYE.
import fs from 'node:fs';
const log=[], defects=[]; const say=s=>{log.push(s);console.log(s)};
const defect=(sev,sys,msg)=>{defects.push({sev,sys,msg});say(`DEFECT ${sev} [${sys}] ${msg}`)};
const store={m:{},getItem(k){return this.m[k]??null},setItem(k,v){this.m[k]=v}};
let seed=20261231; const rng=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
async function sys(name,fn){try{await fn()}catch(e){defect('P1',name,`threw: ${e.message}`)}}
const data=n=>JSON.parse(fs.readFileSync(new URL(`../client/data/${n}`,import.meta.url),'utf8'));

// DATA census
await sys('data',async()=>{for(const n of ['person-types.json','neighbourhoods.json','city-flows.json','telemetry-zones.json','loot-tables.json','npc-ontology.json','balmoral-nightlife.json','newyear-event.json']){
  const d=data(n); const count=Array.isArray(d)?d.length:Object.keys(d).length;
  say(`data ${n}: top-level ${count}`);}});

// HERD a full day
await sys('herd',async()=>{const {buildSpawnSpots,createHerd,herdIntensity}=await import('../client/js/herd.js');
  const {Map}=await import('../client/js/map.js');
  const {ALL_ZONES}=await import('../client/js/v1-corners.js');const spots=buildSpawnSpots(Map.streets,Map.crossStreets,ALL_ZONES); say(`herd spots=${spots.length}`);
  const herd=createHerd({spots,seed:7}); const player={x:spots[0].x,y:spots[0].y};
  for(const hour of [4,7,12,17,19,23,23.9,0.2]){let st;const t0=performance.now();
    for(let i=0;i<600;i++)st=herd.update(1/60,{hourFloat:hour,player});
    say(`herd ${hour}:00 intensity=${herdIntensity(hour).toFixed(2)} simulated=${st?.simulated??herd.stats(hour).simulated} ms/frame=${((performance.now()-t0)/600).toFixed(3)}`);}});

// PROC PEOPLE 6969
await sys('proc-people',async()=>{const {generatePopulation,combinatorialSpace}=await import('../client/js/proc-people.js');
  const t0=performance.now(); const popRes=generatePopulation({spawns:6969,seed:42});const pop=popRes.people??popRes.out??popRes; say(`proc-people result=${JSON.stringify(popRes).slice(0,160)}`);
  say(`proc-people space=${JSON.stringify(combinatorialSpace?.()??'n/a')} pop=${Array.isArray(pop)?pop.length:typeof pop} ${(performance.now()-t0).toFixed(0)}ms`);
  if(Array.isArray(pop)){const keys=new Set(pop.map(p=>JSON.stringify(p)));say(`proc-people unique=${keys.size}/${pop.length}`);}});

// COMBAT + LOOT + INTEGRATION long grind
await sys('combat',async()=>{const {createLoadout,createCombatWorld,equippedWeapon,swapWeapon}=await import('../client/js/systems/weapons.js');
  const {createStamina}=await import('../client/js/combat-feel.js');
  const {createIntegration}=await import('../client/js/integration.js');
  const {rollLoot,seededRng}=await import('../client/js/loot.js');
  let cash=40,kills=0,deaths=0,lootItems=0;
  for(let round=0;round<30;round++){const player={id:'player',x:0,y:0,angle:0,stats:{health:100}};
    const seams=createIntegration({rng,onLoot:()=>{},onPlayerDamage:d=>{player.stats.health-=d},stamina:createStamina(),playerRef:player});
    const world=createCombatWorld({}); const loadout=createLoadout(['pipe','throwing_knife','bottle']);
    const bodies=Array.from({length:12},(_,i)=>({id:'b'+i,x:35+(i%4)*15,y:(i%3-1)*25,hp:35+(i%5)*15,
      combatRole:i%4?'civilian':'hostile-hustler',lootTable:'hustler'}));
    for(let step=0;step<600&&player.stats.health>0;step++){const alive=bodies.filter(b=>!b.dead);
      if(!alive.length)break; const tgt=alive.find(b=>String(b.combatRole).startsWith('hostile'))??alive[0];
      player.angle=Math.atan2(tgt.y-player.y,tgt.x-player.x);
      const dist=Math.hypot(tgt.x-player.x,tgt.y-player.y);
      if(dist>28){player.x+=Math.cos(player.angle)*55;player.y+=Math.sin(player.angle)*55;} // 180px/s x 0.33s cycle
      if(step%40===39)swapWeapon(loadout);
      const w=equippedWeapon(loadout);
      if(w.kind==='melee')world.swing(player,loadout,bodies);else world.throwWeapon(player,loadout,player.angle);
      world.update(1/30,[{actor:player,loadout}],bodies);
      for(const e of world.events.splice(0))if(e.type==='hit'){seams.handleDamage(e,bodies);if(e.dead){kills++;
        const loot=rollLoot('hustler',seededRng(round*100+step));lootItems+=loot?.length??0;cash+=(loot??[]).reduce((a,i)=>a+(i.value??0)*(i.qty??1),0);}}
      seams.step(1/30,{player,bodies,hourFloat:23});for(let k=0;k<9;k++){world.update(1/30,[{actor:player,loadout}],bodies);seams.step(1/30,{player,bodies,hourFloat:23});}}
    if(player.stats.health<=0)deaths++;}
  say(`combat grind 30 rounds: kills=${kills} playerDeaths=${deaths} lootItems=${lootItems} cash=$${cash.toFixed(2)}`);
  if(kills===0)defect('P0','combat','zero kills in 30 rounds');});

// SPRAY full zone sweep
await sys('spray',async()=>{const C=await import('../client/js/systems/spray-paint.js');
  const s=C.createSprayState();C.addCan(s,20);
  C.seedRivals(s,Array.from({length:24},(_,i)=>({x:i*300,y:0,zone:['gastown','chinatown','dtes-core','strathcona'][i%4]})));
  for(let z=0;z<4;z++){s.designIndex=z%6;for(let i=0;i<45;i++)C.paintTick(s,{x:z*900,y:z*100,dt:.1,zone:['gastown','chinatown','dtes-core','strathcona'][z]});}
  s.buffMode=true;for(let i=0;i<24;i++)for(let j=0;j<35;j++)C.paintTick(s,{x:i*300,y:0,dt:.1});
  say(`spray completed=${s.completed} buffed=${s.buffed}/24 cansLeft=${s.cans} zones=${JSON.stringify(C.zoneCompletion(s))}`);});

// COMPLAINTS x50
await sys('complaints',async()=>{const {createComplaints,CATEGORIES}=await import('../client/js/complaints.js');
  const d=createComplaints({x:0,y:0,storage:store});const outcomes={};
  for(let i=0;i<50;i++){const e=d.file(CATEGORIES[i%CATEGORIES.length].id??CATEGORIES[i%CATEGORIES.length],'grievance '+i);outcomes[e.outcome]=(outcomes[e.outcome]||0)+1;}
  say(`complaints 50 filed outcomes=${JSON.stringify(outcomes)} rep=${d.reputation} queue=${d.queue().length}`);});

// RADIO all stations + pAIrate rules
await sys('radio',async()=>{const {STATIONS,createRotation}=await import('../client/js/radio.js');
  for(const st of STATIONS){if(st.id==='off')continue;const r=createRotation(st.id,99);
    const items=Array.from({length:60},()=>r.next());const types={};items.forEach(i=>types[i.type]=(types[i.type]||0)+1);
    say(`radio ${st.id}: ${JSON.stringify(types)} first="${items[0].title}"`);}});

// VOICES + AUDIO scenes
await sys('voices-audio',async()=>{const {CAST_VOICES,voiceFor}=await import('../client/js/voices.js');
  const {SFX_RECIPES,MUSIC_SCENES,sceneFor}=await import('../client/js/synth-audio.js');
  say(`voices cast=${Object.keys(CAST_VOICES).length} sample=${JSON.stringify(voiceFor('hustler'))}`);
  say(`audio sfx=${Object.keys(SFX_RECIPES).length} scenes=${Object.keys(MUSIC_SCENES).length} scene(nye)=${sceneFor({zone:'dtes',hour:23.9,nye:true})} scene(chase)=${sceneFor({zone:'dtes',hour:12,heat:4})}`);});

// DUO + RIDER + CITYWIDE + SAGE smoke
await sys('characters',async()=>{const {createDuoCops,CHARACTERS}=await import('../client/js/duo-cops.js');
  const duo=createDuoCops({x:0,y:0,storage:store,onEvent:()=>{}});
  for(const c of Object.values(CHARACTERS)){say(`duo ${c.id??c.name}: talk=${JSON.stringify(duo.talk(c))?.slice(0,120)}`)}
  const {createMetalSparkleRider,TRIKE_SIGNAGE}=await import('../client/js/metal-sparkle-rider.js');
  const r=createMetalSparkleRider({x:0,y:0,storage:store});say(`rider signage=${JSON.stringify(TRIKE_SIGNAGE)} methods=${Object.keys(r).join(',')}`);
  const {POSTER_SLOGANS,TICKER_LINES,PROFILES}=await import('../client/js/sparkle-pony-citywide.js');
  say(`citywide slogans=${POSTER_SLOGANS.length} ticker=${TICKER_LINES.length} profiles=${PROFILES.length}`);
  const {CULTISTS,PLAQUES,FICTIONAL_GANGS}=await import('../client/js/sage-cult.js');
  say(`sage cultists=${CULTISTS.length} plaques=${PLAQUES.length} fictionalGangs=${FICTIONAL_GANGS.length}`);});

// NYE beats
await sys('nye',async()=>{const {beatsDue}=await import('../client/js/integration.js');
  const ev=data('newyear-event.json');say(`nye event keys=${Object.keys(ev)}`);
  for(const m of [23*60+50,23*60+55,0,15,30])say(`beatsDue(${m})=${JSON.stringify(beatsDue(ev.eventBeats,m-10,m))?.slice(0,160)}`);});

say(`\nDOGFOOD DONE defects=${defects.length}`);defects.forEach(d=>say(` ${d.sev} ${d.sys}: ${d.msg}`));
fs.writeFileSync(new URL('../receipts/dogfood-session-log.txt',import.meta.url),log.join('\n')+'\n');
process.exit(defects.some(d=>d.sev==='P0')?1:0);
