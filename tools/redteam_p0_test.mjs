// Redteam P0 fixes regression: keys, merch wire, SW precache,
// multiplayer abuse limits, GPS server delay/precise expiry/hail coords,
// Sage poster label.
import { readFileSync } from 'node:fs';
import { SkidzRoom, safeName } from '../worker/multiplayer-worker.js';
import { handleSparkle } from '../worker/sparkle-location-worker.js';
import { POSTERS } from '../client/js/sage-cult.js';
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const menus = read('../client/js/menus.js'), input = read('../client/js/input.js'),
  main = read('../client/js/main.js'), sw = read('../client/sw.js'), radio = read('../client/js/radio.js');

ok(!menus.includes("code === 'KeyP'"), 'menus no longer captures KeyP (GPS menu reachable)');
ok(main.includes("ev.code === 'KeyP'") && main.includes('sparkleGps.openMenu'), 'main KeyP opens GPS');
ok(input.includes("KeyU: 'mute'") && !input.includes("KeyN: 'mute'"), 'mute on U, N radio-only');
ok(radio.includes("e.code === 'KeyN'"), 'radio N station-next intact');
ok(main.includes("from './merch-shop.js'") && main.includes('game.merchShop = createMerchShop'), 'merchShop imported+wired');
ok(main.includes('merchShop?.drawWorn') && main.includes("ev.code !== 'KeyO'"), 'merch worn drawn, O cycles');
for (const m of ['duo-cops','merch-shop','metal-sparkle-rider','multiplayer','radio','sage-cult','sparkle-gps','sparkle-pony-citywide','synth-audio','voices'])
  ok(sw.includes(`./js/${m}.js`), `SW precaches ${m}`);
ok(POSTERS.some((p) => p.startsWith('CLAIMED:') && p.includes('$1,875')), 'Sage poster CLAIMED first, same line');
ok(!read('../client/js/sage-cult.js').includes('40-square-foot'), 'unverified sqft dropped');
ok(safeName('Zack') === 'Zack-fan' && safeName('Alice') === 'Alice', 'reserved names suffixed');

// multiplayer abuse
function fakeSocket() { return { sent: [], att: null, send(s){this.sent.push(JSON.parse(s));},
  serializeAttachment(a){this.att=a;}, deserializeAttachment(){return this.att;} }; }
const store = new Map(), sockets = [];
const state = { storage: { get: async k => store.get(k), put: async (k,v)=>store.set(k,v) },
  getWebSockets: () => sockets, acceptWebSocket: ws => sockets.push(ws) };
globalThis.WebSocketPair = class { constructor(){ this[0]=fakeSocket(); this[1]=fakeSocket(); } };
const RealResponse = Response;
globalThis.Response = class extends RealResponse {
  constructor(b, i={}) { if (i.status===101){super(null,{status:200});this._s=101;} else super(b,i); }
  get status(){ return this._s ?? super.status; } };
const room = new SkidzRoom(state);
const join = async (name) => { const n=sockets.length;
  await room.fetch(new Request(`https://multi.cutecity.cc/ws?name=${name}`,{headers:{upgrade:'websocket'}}));
  return sockets[n]; };
const a = await join('Zack'), b = await join('Bob');
ok(a.sent[0].name === 'Zack-fan', 'join reserved name renamed');
await room.webSocketMessage(a, JSON.stringify({t:'state',x:1e9,y:-5,f:99}));
const st = b.sent.find(m=>m.t==='state');
ok(st && st.x===220589 && st.y===0 && st.f<=Math.PI, 'coords clamped to world');
for (let i=0;i<5;i++) await room.webSocketMessage(a, JSON.stringify({t:'complaint',text:'spam'+i}));
ok((store.get('board')||[]).length===1, 'complaint rate limit 1/10s');
for (let i=0;i<3;i++) await room.webSocketMessage(a, JSON.stringify({t:'hail'}));
ok(b.sent.filter(m=>m.t==='hail').length===1, 'hail rate limit 1/30s');

// GPS worker: server delay, precise expiry, hail coords dropped
const kv = new Map();
const env = { SPARKLE_PUBLISH_TOKEN: 'tok', SPARKLE_KV: {
  get: async k => kv.get(k) ?? null, put: async (k,v)=>kv.set(k,v), delete: async k=>kv.delete(k) } };
const post = (path, body, auth=true) => handleSparkle(new Request(`https://play.cutecity.cc${path}`,
  { method:'POST', headers:{'content-type':'application/json', ...(auth?{authorization:'Bearer tok'}:{})},
    body: JSON.stringify(body) }), env);
let r = await post('/api/sparkle-location', { lat: 49.2827, lon: -123.1207 });
ok(r.status===200 && kv.has('pending') && !kv.has('point'), 'coarse queued server-side, not yet public');
r = await handleSparkle(new Request('https://play.cutecity.cc/api/sparkle-location'), env);
ok((await r.json()).point === null, 'direct GET cannot bypass coarse delay');
const pend = JSON.parse(kv.get('pending')); pend.releaseAt = 0; kv.set('pending', JSON.stringify(pend));
r = await handleSparkle(new Request('https://play.cutecity.cc/api/sparkle-location'), env);
const pt = (await r.json()).point;
ok(pt && pt.coarse && pt.mode==='coarse', 'coarse released after delay, grid-snapped');
r = await post('/api/sparkle-location', { lat: 49.2827, lon: -123.1207, mode:'precise' });
const pj = await r.json();
ok(pj.expiresAt && pj.expiresAt - Math.floor(Date.now()/1000) <= 300, 'precise auto-expire <=5min');
const stored = JSON.parse(kv.get('point')); stored.expiresAt = 0; kv.set('point', JSON.stringify(stored));
r = await handleSparkle(new Request('https://play.cutecity.cc/api/sparkle-location'), env);
ok((await r.json()).point === null, 'expired precise dropped on GET');
r = await post('/api/sparkle-hail', { note:'hi', lat:49.1, lon:-123.1 }, false);
const hails = JSON.parse(kv.get('hails') || '[]');
ok(hails.length===1 && !('lat' in hails[0]) && !('lon' in hails[0]), 'hail coords dropped server-side');
r = await post('/api/sparkle-location', { lat:1, lon:1 }, false);
ok(r.status===401, 'unauth publish rejected');

console.log(`redteam_p0_test: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
