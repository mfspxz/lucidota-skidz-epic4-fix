// Playthrough 2 combat gremlin — real systems, scripted player.
import { WEAPONS, createLoadout, createCombatWorld, equippedWeapon, swapWeapon } from '../client/js/systems/weapons.js';
import { createEnemy, stepEnemy, damageEnemy, herdReact, heatStep, respondersFor } from '../client/js/systems/enemy-ai.js';
import { BALANCE, simulateFight, createStamina, respawnState } from '../client/js/combat-feel.js';
import { createIntegration } from '../client/js/integration.js';
import { rollLoot, seededRng } from '../client/js/loot.js';
let seed=6969; const rng=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const log=[]; const say=s=>{log.push(s);console.log(s);};
// TTK table: weapons dmg/cooldown vs BALANCE enemy hp, and vs enemy-ai hp tiers
say('== TTK (hits / seconds of cooldowns, perfect accuracy) ==');
for(const [id,w] of Object.entries(WEAPONS)){
  const row=Object.entries(BALANCE.enemies).map(([n,e])=>{const h=Math.ceil(e.hp/w.damage);return `${n}:${h}hit/${((h-1)*w.cooldownS).toFixed(2)}s`;}).join(' ');
  say(`${id} dmg${w.damage} cd${w.cooldownS} dps${(w.damage/w.cooldownS).toFixed(1)} | ${row}`);
}
say('== enemy-ai tiers ==');
for(const pig of ['biipig','mallpig','undercoverpig','skypig','greenpig','swatpig']){
  const e=createEnemy(pig,{x:0,y:0},{zoneKind:'dtes',hour:23});
  say(`${pig} tier${e.tier} hp${e.maxHp} aggro${e.aggroRadius} speed${e.speed} weapon ${e.weapon.name} ${e.weapon.damage}dmg range${e.weapon.range} cd${e.weapon.cooldownMs} morale${e.morale.toFixed(2)}`);
}
// Gremlin session via combat world + integration
const player={id:'player',x:0,y:0,angle:0,stats:{health:100}};
let playerDmgTaken=0, lootDrops=[];
const seams=createIntegration({rng,onLoot:(d,t)=>lootDrops.push(d),onPlayerDamage:(d)=>{playerDmgTaken+=d;player.stats.health-=d;},stamina:createStamina(),playerRef:player});
const world=createCombatWorld({});
const loadout=createLoadout(['pipe','throwing_knife','bottle']);
say(`\n== GREMLIN SESSION start loadout ${loadout.slots.map(s=>s.weaponId)} equipped ${equippedWeapon(loadout).id} ==`);
// crowd: civilians + hostiles
let bodies=[];
for(let i=0;i<20;i++)bodies.push({id:'civ'+i,x:40+i*8,y:(i%5)*20-40,hp:30,combatRole:'civilian'});
bodies.push({id:'h1',x:35,y:0,hp:50,combatRole:'hostile-hustler',lootTable:'hustler'});
bodies.push({id:'cop1',x:120,y:0,hp:90,combatRole:'hostile-law',lootTable:'law'});
let t=0; const dt=1/30;
function tick(n=30){for(let i=0;i<n;i++){t+=dt;world.update(dt,[{actor:player,loadout}],bodies);
  for(const e of world.events.splice(0)) if(e.type==='hit'){const r=seams.handleDamage(e,bodies);say(` t=${t.toFixed(1)} HIT ${e.weaponId} -${e.damage} ${e.target.id} hp${e.healthBefore}->${e.healthAfter}${e.dead?' DEAD':''} witnesses=${r.witnesses} heat=${r.heat} fleeing=${bodies.filter(b=>b.fleeing).length}`);}
  seams.step(dt,{player,bodies,hourFloat:23.5});}}
// swing pipe at hustler repeatedly
for(let i=0;i<6 && !bodies.find(b=>b.id==='h1').dead;i++){player.angle=Math.atan2(bodies.find(b=>b.id==='h1').y-player.y,bodies.find(b=>b.id==='h1').x-player.x);const r=world.swing(player,loadout,bodies);say(`swing pipe ok=${r.ok} hits=${r.hits.length} targets=${r.hits.map(h=>h.target.id)}`);tick(20);}
say(`hustler dead=${!!bodies.find(b=>b.id==='h1').dead} loot=${JSON.stringify(lootDrops)} playerHp=${player.stats.health} dmgTaken=${playerDmgTaken}`);
// swap to throwing knife, throw at cop
swapWeapon(loadout); say(`swap -> ${equippedWeapon(loadout).id}`);
player.angle=0; const cop=bodies.find(b=>b.id==='cop1'); cop.x=150;cop.y=0;
say(`throw knife: ${JSON.stringify(world.throwWeapon(player,loadout,0).ok)}`); tick(30);
say(`cop hp=${cop.hp} ground=${world.ground.map(g=>g.weaponId)} equipped=${equippedWeapon(loadout).id}`);
// bottle throw, brick/slingshot/bat/knife/fists via ground spawns
for(const wid of ['bottle','brick','slingshot','bat','knife']){
  world.spawnGround(wid,player.x+5,player.y); world.pickup(player,loadout);
  const dummy={id:'dummy-'+wid,x:player.x+30,y:player.y,hp:100,combatRole:'hostile-hustler'}; bodies.push(dummy);
  player.angle=0;
  if(WEAPONS[wid].kind==='melee'){const r=world.swing(player,loadout,bodies);say(`${wid} swing hits=${r.hits.map(h=>h.target.id+':'+h.damage)} dummyHp=${dummy.hp}`);}
  else {world.throwWeapon(player,loadout,0);tick(30);say(`${wid} thrown dummyHp=${dummy.hp} equippedAfter=${equippedWeapon(loadout).id} ground=${world.ground.map(g=>g.weaponId)}`);}
  tick(20);
}
// fists: drop all / swap to fists
while(loadout.slots.length)world.dropWeapon(player,loadout);
say(`fists equipped=${equippedWeapon(loadout).id}`);
const d2={id:'dummy-fists',x:player.x+20,y:player.y,hp:100};bodies.push(d2);player.angle=0;
say(`fists swing ${world.swing(player,loadout,bodies).hits.map(h=>h.target.id+':'+h.damage)} dummyHp=${d2.hp}`);tick(20);
// heat escalation: witnessed deaths
let heat={level:0,score:0};
for(let i=0;i<8;i++){heat=heatStep(heat,{witnesses:10,kind:'death'});say(`heat after witnessed death ${i+1}: level${heat.level} score${heat.score} responders(streets)=${respondersFor('streets',heat.level)} responders(citywide)=${respondersFor('citywide',heat.level)}`);}
let decay=heat; for(let i=0;i<60;i++)decay=heatStep(decay,null,1000);
say(`heat decay 60s unseen: level${decay.level} score${decay.score}`);
// herd flee
const crowd=Array.from({length:30},(_,i)=>({id:'c'+i,x:i*10,y:0,civilian:true,state:'PATROL'}));
const allies=[{id:'a1',x:50,y:0,faction:'LAW',state:'PATROL'}];
const hr=herdReact([...crowd,...allies],{x:0,y:0,kind:'gunshot',faction:'LAW'});
say(`herdReact gunshot: witnesses=${hr.witnesses} fleeing=${hr.actors.filter(a=>a.state==='FLEE').length} allyState=${hr.actors.at(-1).state}`);
// enemy AI tiers fight player: time to kill player standing still, and player pipe TTK
for(const pig of ['biipig','undercoverpig','greenpig','swatpig']){
  let e=createEnemy(pig,{x:200,y:0},{zoneKind:'dtes',hour:23}); e={...e,state:'CHASE',alertedBy:'player'};
  let hp=100,time=0,shots=0,hits=0; const r2=seededRng(pig);
  while(hp>0&&time<60){const s=stepEnemy(e,{player:{x:0,y:0,hostile:true},dtMs:100,rng:r2,heatLevel:5});e=s.actor;time+=0.1;
    if(s.action?.type==='attack'){shots++;if(r2()<s.action.hitChance){hits++;hp-=s.action.damage;}}}
  say(`${pig} vs stationary player: killTime=${time.toFixed(1)}s attacks=${shots} hits=${hits} finalDist=${Math.hypot(e.x,e.y).toFixed(0)} state=${e.state}`);
}
// simulateFight balance matrix
say('== simulateFight (combat-feel numbers, seeded) ==');
for(const [w,es] of [['fists',['hustler']],['pipe',['hustler']],['pipe',['dealer','dealer','dealer']],['knife',['bouncer']],['pipe',['cop']],['fists',['dog']],['pipe',Array(6).fill('hustler')]]){
  let wins=0,dead=0,fled=0,secs=0,hp=0; const N=200;
  for(let i=0;i<N;i++){const r=simulateFight({weapon:w,enemies:es,rng:seededRng(i*7+w.length)});if(r.result==='win')wins++;else if(r.result==='player-dead')dead++;else fled++;secs+=r.seconds;hp+=r.playerHp;}
  say(`${w} vs ${es.join('+')}: win${wins/N*100}% dead${dead/N*100}% fled/other${fled/N*100}% avgSec${(secs/N).toFixed(1)} avgHpLeft${(hp/N).toFixed(0)}`);
}
// loot EV
let cash=0,items=0; for(let i=0;i<1000;i++){const d=rollLoot({role:'hustler',seed:i});for(const it of d.items||d){items++;if(it.id==='cash')cash+=it.qty;}}
say(`loot hustler 1000 rolls: items=${items} cashTotal=$${cash} avgCash=$${(cash/1000).toFixed(2)} sample=${JSON.stringify(rollLoot({role:'hustler',seed:1}))}`);
// death loop
say(`death loop: playerHp=${player.stats.health} respawn=${JSON.stringify(respawnState())} seamsStats=${JSON.stringify(seams.stats())}`);
say(`events leftover=${world.events.length} projectiles=${world.projectiles.length} ground=${world.ground.length}`);
