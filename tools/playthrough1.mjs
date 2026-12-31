// Playthrough 1 harness: new-player scripted session, captures drawn text.
import fs from 'node:fs'; import path from 'node:path';
const raf=[]; const handlers={}; const texts=new Map(); let drawCalls=0;
const grad={addColorStop(){}};
const ctx=new Proxy({},{get:(t,k)=>{
 if(k==='canvas')return canvas;
 if(k==='createLinearGradient'||k==='createRadialGradient'||k==='createPattern')return()=>grad;
 if(k==='measureText')return s=>({width:String(s).length*7});
 if(k==='getImageData')return()=>({data:new Uint8ClampedArray(4)});
 if(k==='fillText'||k==='strokeText')return s=>{drawCalls++;const v=String(s).trim();if(v)texts.set(v,(texts.get(v)||0)+1);};
 return typeof k==='string'?()=>{drawCalls++;}:undefined;},set:()=>true});
const canvas={width:1280,height:720,getContext:()=>ctx,addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720}),setPointerCapture(){},style:{}};
const el=()=>({classList:{add(){},remove(){},toggle(){},contains:()=>false},style:{},dataset:{},children:[],textContent:'',innerHTML:'',addEventListener(){},removeEventListener(){},appendChild(){},remove(){},focus(){},querySelector:()=>el(),querySelectorAll:()=>[],getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),setAttribute(){},getAttribute:()=>null,setPointerCapture(){}});
globalThis.document={getElementById:id=>id==='game'?canvas:el(),querySelector:()=>el(),querySelectorAll:()=>[],createElement:t=>t==='canvas'?{...canvas}:el(),addEventListener:(e,f)=>{(handlers[e]??=[]).push(f)},body:el(),documentElement:el(),hidden:false};
globalThis.window=globalThis;
globalThis.addEventListener=(e,f)=>{(handlers[e]??=[]).push(f)};
globalThis.removeEventListener=()=>{};
globalThis.requestAnimationFrame=cb=>{raf.push(cb);return raf.length};
globalThis.cancelAnimationFrame=()=>{};
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
globalThis.location={href:'http://localhost/',search:'',reload(){}};
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'playthrough',maxTouchPoints:0},configurable:true});
globalThis.fetch=async u=>{try{const p=path.join('client',String(u).replace(/^.*?(data\/|assets\/)/,'$1'));const b=fs.readFileSync(p);return{ok:true,status:200,json:async()=>JSON.parse(b),text:async()=>b.toString()};}catch{return{ok:false,status:404,json:async()=>({}),text:async()=>''}}};
globalThis.Image=class{constructor(){this.width=64;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}};
const log=[];const errors=[];
process.on('unhandledRejection',e=>errors.push('unhandled:'+e.message));
await import(new URL('../client/js/main.js',import.meta.url));
const g=window.__eastVanGame;
let t=performance.now();let frames=0;
function pump(n,label){const w0=Date.now();const s0={x:g.player.x,y:g.player.y,h:g.player.stats?.health,cash:g.player.stats?.cash??g.cash};const e0=errors.length;
 for(let i=0;i<n;i++){const q=raf.splice(0);if(!q.length){console.log(`${label}: RAF STARVED at frame ${frames}`);break}
  for(const cb of q){try{cb(t+=16.7)}catch(e){errors.push(label+': '+e.stack.split('\n').slice(0,2).join(' | '))}}frames++;}
 console.log(`${label}: frames=${frames} pos ${Math.round(s0.x)},${Math.round(s0.y)}->${Math.round(g.player.x)},${Math.round(g.player.y)} hp ${s0.h}->${g.player.stats?.health} state=${g.state} hour=${g.hour?.toFixed?.(2)} errs+${errors.length-e0} wall=${Date.now()-w0}ms`);}
const key=(code,down=true)=>{for(const f of handlers[down?'keydown':'keyup']||[])try{f({code,key:code.replace('Key','').toLowerCase(),preventDefault(){},repeat:false})}catch(e){errors.push('key '+code+': '+e.message)}};
const tap=(c,n=6)=>{key(c);pump(n,'tap '+c);key(c,false);pump(3,'release '+c)};
const hold=(c,n,label)=>{key(c);pump(n,label||('hold '+c));key(c,false)};
log.push(`SPAWN pos=${Math.round(g.player.x)},${Math.round(g.player.y)} hp=${g.player.stats?.health} state=${g.state} hour=${g.hour}`);
pump(300,'idle 5s (first impression)');
for(const [c,n] of [['KeyD',600],['KeyW',600],['KeyA',300],['KeyS',300],['KeyD',900],['KeyW',900]])hold(c,n,'walk '+c+' '+(n/60)+'s');
tap('KeyE',30); tap('Space',30); // talk/interact attempts
for(let i=0;i<10;i++)tap('KeyF',20); // fight swings
tap('KeyQ',10); tap('KeyR',30); tap('KeyQ',10); tap('KeyR',30); tap('KeyX',10); tap('KeyF',20); // swap throw drop pickup
hold('KeyG',240,'spray hold G 4s'); tap('KeyC',5); tap('KeyT',5); hold('KeyG',240,'spray again');
tap('KeyB',60); tap('KeyB',30); // map open/close?
tap('Escape',60); tap('ArrowDown',10); tap('Enter',30); tap('Escape',30); // pause navigate
tap('Tab',60); key('Tab',false); pump(30,'wheel release');
tap('KeyI',60); tap('Escape',30);
tap('KeyJ',60); tap('Escape',30);
// complaints: teleport near desk as walking there blind is untestable headless, note it
if(g.complaints){g.player.x=g.complaints.x??g.player.x+200; }
log.push('complaints object keys: '+Object.keys(g.complaints||{}).join(','));
tap('KeyE',60); tap('Enter',30); tap('Escape',30);
g.player.stats.health=1; tap('KeyF',30); log.push('after hp=1 state='+g.state);
try{g.onDeath()}catch(e){errors.push('onDeath '+e.message)} pump(120,'death'); tap('Enter',120); log.push('post-respawn state='+g.state+' hp='+g.player.stats.health);
log.push(`END frames=${frames} (${(frames/3600).toFixed(2)} min-equiv) hp=${g.player.stats?.health} state=${g.state} day=${g.day} hour=${g.hour?.toFixed?.(2)} drawCalls=${drawCalls} uniqueTexts=${texts.size} storageKeys=${[...store.keys()].join('|')}`);
console.log(log.join('\n'));
console.log('\n--- ERRORS ('+errors.length+') ---');console.log([...new Set(errors)].slice(0,30).join('\n')||'none');
console.log('\n--- TOP DRAWN TEXT (what player sees) ---');
console.log([...texts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,80).map(([s,n])=>n+'x '+s).join('\n'));
