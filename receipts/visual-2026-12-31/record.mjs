// Canvas recorder: run real main.js, record draw ops per frame.
import { readFile, writeFile, access } from 'node:fs/promises';
const ROOT = '/home/hatch/workspace/skidzontheblock/client/';
let ops = [], frameOps = [];
let transform = { x: 0, y: 0, sx: 1, sy: 1 };
let stack = [];
const grad = { addColorStop() {} };
function makeCtx(canvas) {
  const state = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, font: '', textAlign: '', lineWidth: 1, globalCompositeOperation: 'source-over', imageSmoothingEnabled: true };
  const ctx = { canvas, ...state,
    save() { stack.push({ ...transform, fillStyle: ctx.fillStyle, globalAlpha: ctx.globalAlpha, font: ctx.font }); },
    restore() { const s = stack.pop(); if (s) { transform = { x: s.x, y: s.y, sx: s.sx, sy: s.sy }; ctx.fillStyle = s.fillStyle; ctx.globalAlpha = s.globalAlpha; ctx.font = s.font; } },
    translate(x, y) { transform.x += x * transform.sx; transform.y += y * transform.sy; },
    scale(x, y) { transform.sx *= x; transform.sy *= y; },
    rotate() {}, setTransform(a,b,c,d,e,f){ transform={x:e||0,y:f||0,sx:a||1,sy:d||1}; },
    createLinearGradient: () => grad, createRadialGradient: () => grad, createPattern: () => null,
    measureText: (t) => ({ width: String(t).length * 6 }),
    getImageData: (x,y,w,h) => ({ data: new Uint8ClampedArray(Math.max(4,w*h*4)), width:w, height:h }),
    createImageData: (w,h) => ({ data: new Uint8ClampedArray(w*h*4), width:w, height:h }),
    putImageData() {},
    beginPath() { ctx._path = []; }, closePath() {},
    moveTo(x,y){ ctx._path?.push(['m',x,y]); }, lineTo(x,y){ ctx._path?.push(['l',x,y]); },
    rect(x,y,w,h){ ctx._path?.push(['r',x,y,w,h]); },
    arc(x,y,r){ ctx._path?.push(['a',x,y,r]); }, ellipse(x,y,rx,ry){ ctx._path?.push(['e',x,y,rx,ry]); },
    quadraticCurveTo(){}, bezierCurveTo(){}, clip(){ ops.push({op:'clip', path:ctx._path, t:{...transform}}); },
    fill() { ops.push({op:'fill', style:String(ctx.fillStyle), alpha:ctx.globalAlpha, path:ctx._path, t:{...transform}}); },
    stroke() { ops.push({op:'stroke', style:String(ctx.strokeStyle), alpha:ctx.globalAlpha, path:ctx._path, t:{...transform}}); },
    fillRect(x,y,w,h){ ops.push({op:'fillRect', style:String(ctx.fillStyle), alpha:ctx.globalAlpha, x,y,w,h, t:{...transform}}); },
    strokeRect(x,y,w,h){ ops.push({op:'strokeRect', style:String(ctx.strokeStyle), x,y,w,h, t:{...transform}}); },
    clearRect(x,y,w,h){ ops.push({op:'clearRect', x,y,w,h, t:{...transform}}); },
    fillText(text,x,y){ ops.push({op:'fillText', text:String(text), style:String(ctx.fillStyle), font:ctx.font, x,y, t:{...transform}}); },
    strokeText(text,x,y){ ops.push({op:'fillText', text:String(text), style:String(ctx.strokeStyle), font:ctx.font, x,y, t:{...transform}}); },
    drawImage(img, ...a){ ops.push({op:'drawImage', src: img?.src || img?._src || '(canvas)', nw: img?.naturalWidth||img?.width||0, nh: img?.naturalHeight||img?.height||0, args:a, alpha:ctx.globalAlpha, t:{...transform}}); },
  };
  return ctx;
}
const canvasStub = { width: 960, height: 540, style:{}, dataset:{},
  getContext() { if (!this._ctx) this._ctx = makeCtx(this); return this._ctx; },
  addEventListener(){}, removeEventListener(){}, setPointerCapture(){},
  getBoundingClientRect: () => ({left:0,top:0,width:960,height:540}),
  toDataURL: () => 'data:,' };
const elStub = () => ({ classList:{add(){},remove(){},toggle(){},contains:()=>false}, style:{}, dataset:{}, children:[],
  textContent:'', innerHTML:'', hidden:false, width:300, height:150,
  addEventListener(){}, removeEventListener(){}, appendChild(){}, remove(){}, focus(){}, click(){},
  querySelector:()=>elStub(), querySelectorAll:()=>[], setAttribute(){}, getAttribute:()=>null,
  getContext(){ if(!this._ctx) this._ctx=makeCtx(this); return this._ctx; },
  getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}), setPointerCapture(){} });
globalThis.document = { getElementById:(id)=> id==='game'?canvasStub:elStub(), querySelector:()=>elStub(),
  querySelectorAll:()=>[], createElement:(tag)=> tag==='canvas'?{...canvasStub,_ctx:null,width:300,height:150,getContext(){if(!this._ctx)this._ctx=makeCtx(this);return this._ctx;}}:elStub(),
  addEventListener(){}, body:elStub(), documentElement:elStub(), hidden:false };
globalThis.window = globalThis;
const listeners = {};
globalThis.addEventListener = (t,f)=>{ (listeners[t] ||= []).push(f); };
globalThis.removeEventListener = ()=>{};
const rafQueue = [];
globalThis.requestAnimationFrame = (cb)=>{ rafQueue.push(cb); return rafQueue.length; };
globalThis.cancelAnimationFrame = ()=>{};
globalThis.localStorage = { getItem:()=>null, setItem(){}, removeItem(){} };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.location = { href:'http://127.0.0.1:8791/', search:'', reload(){} };
Object.defineProperty(globalThis,'navigator',{value:{userAgent:'recorder',maxTouchPoints:0},configurable:true});
globalThis.fetch = async (url) => { try { const p = String(url).replace(/^https?:\/\/[^/]+\//,'').replace(/^\.\//,'');
  const text = await readFile(ROOT+p,'utf8'); return { ok:true,status:200,json:async()=>JSON.parse(text),text:async()=>text };
 } catch { return { ok:false,status:404,json:async()=>({}),text:async()=>'' }; } };
globalThis.AudioContext = undefined;
let imgOk=0, imgFail=[];
globalThis.Image = class { constructor(){ this.naturalWidth=64; this.naturalHeight=64; }
  set src(v){ this._src=v; const p=ROOT+String(v).replace(/^\.\//,'');
    access(p).then(async()=>{ imgOk++;
      try{ const b=await readFile(p); if(b[0]===0x89){ this.naturalWidth=b.readUInt32BE(16); this.naturalHeight=b.readUInt32BE(20);} }catch{}
      this.width=this.naturalWidth; this.height=this.naturalHeight; this.onload?.();
    }).catch(()=>{ imgFail.push(v); this.onerror?.(); }); }
  get src(){ return this._src; } };
await import(ROOT+'js/main.js');
const game = globalThis.__eastVanGame;
console.log('state after import', game?.state, 'hour', game?.hour);
let t = Date.now();
async function pump(n, label){
  for(let i=0;i<n;i++){ ops=[]; transform={x:0,y:0,sx:1,sy:1}; stack=[];
    const q=rafQueue.splice(0); if(!q.length){ console.log(label,'raf empty at',i); break; }
    for(const cb of q) cb(t += 16.7);
    frameOps = ops;
    await new Promise(r=>setTimeout(r,0));
  }
  const di = frameOps.filter(o=>o.op==='drawImage');
  const bySrc = {}; for(const o of di) bySrc[o.src]=(bySrc[o.src]||0)+1;
  console.log(`\n== ${label}: state=${game?.state} hour=${game?.hour?.toFixed?.(2)} ops=${frameOps.length} drawImage=${di.length} fillRect=${frameOps.filter(o=>o.op==='fillRect').length} fill=${frameOps.filter(o=>o.op==='fill').length} text=${frameOps.filter(o=>o.op==='fillText').length}`);
  console.log('drawImage by src:', JSON.stringify(bySrc,null,1).slice(0,3000));
  console.log('imgOk',imgOk,'imgFail',imgFail.length, imgFail.slice(0,10));
  return frameOps;
}
await pump(30,'boot frames');
await new Promise(r=>setTimeout(r,1500));
await pump(5,'after image load wait');
// try start: dispatch keydown space/enter/action
for(const f of listeners.keydown||[]) { try{ f({code:'Space',key:' ',preventDefault(){}}); }catch(e){} }
await pump(60,'after action key');
await writeFile('/home/hatch/workspace/skidzontheblock/receipts/visual-2026-12-31/frame-ops.json', JSON.stringify(frameOps));
console.log('game keys', game && Object.keys(game).slice(0,40));
process.exit(0);
