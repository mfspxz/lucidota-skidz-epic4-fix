// Simulated clients vs SkidzRoom DO logic + client netcode.
import { SkidzRoom } from '../worker/multiplayer-worker.js';
import { createMultiplayer, interpPos, skidName } from '../client/js/multiplayer.js';
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

// --- fake DO state with hibernation-style sockets ---
function fakeSocket() {
  return { sent: [], att: null,
    send(s) { this.sent.push(JSON.parse(s)); },
    serializeAttachment(a) { this.att = a; },
    deserializeAttachment() { return this.att; } };
}
const store = new Map();
const sockets = [];
const state = {
  storage: { get: async (k) => store.get(k), put: async (k, v) => store.set(k, v) },
  getWebSockets: () => sockets,
  acceptWebSocket: (ws) => sockets.push(ws),
};
globalThis.WebSocketPair = class { constructor() { this[0] = fakeSocket(); this[1] = fakeSocket(); } };
// Object.values(pair) needs enumerable 0/1 — class fields above are.
const RealResponse = Response;
globalThis.Response = class extends RealResponse {
  constructor(body, init = {}) { if (init.status === 101) { super(null, { status: 200 }); this._s = 101; } else super(body, init); }
  get status() { return this._s ?? super.status; }
};
const room = new SkidzRoom(state);
async function join(name) {
  const before = sockets.length;
  const res = await room.fetch(new Request(`https://multi.cutecity.cc/ws?room=block&name=${name}`,
    { headers: { upgrade: 'websocket' } }));
  ok(res.status === 101, `join ${name} 101`);
  return sockets[before];
}
const a = await join('Alice<script>');
const b = await join('Bob');
ok(a.sent[0].t === 'welcome' && a.sent[0].name === 'Alicescript', 'welcome + name sanitized');
ok(b.sent[0].roster.length === 2, 'roster sees 2');
ok(a.sent.some((m) => m.t === 'join' && m.name === 'Bob'), 'join broadcast');
await room.webSocketMessage(a, JSON.stringify({ t: 'state', x: 100, y: 200, f: 1, pony: true, weapon: 'pipe' }));
const st = b.sent.find((m) => m.t === 'state');
ok(st && st.x === 100 && st.pony === true && st.weapon === 'pipe', 'state relay pony+weapon');
ok(!a.sent.some((m) => m.t === 'state'), 'no echo to sender');
await room.webSocketMessage(b, JSON.stringify({ t: 'chat', text: 'whinny <b>hi</b>' }));
ok(a.sent.some((m) => m.t === 'chat' && m.text === 'whinny bhi/b'), 'chat relay sanitized');
await room.webSocketMessage(b, JSON.stringify({ t: 'chat', text: 'spam' }));
ok(!a.sent.some((m) => m.text === 'spam'), 'chat rate limited');
await room.webSocketMessage(a, JSON.stringify({ t: 'complaint', cat: 'THE HEAT', text: 'too much heat' }));
ok(b.sent.some((m) => m.t === 'complaint' && m.entry.text === 'too much heat'), 'complaint broadcast');
ok((store.get('board') || []).length === 1, 'board persisted in DO storage');
await room.webSocketMessage(a, JSON.stringify({ t: 'hail' }));
ok(b.sent.some((m) => m.t === 'hail' && m.x === 100), 'hail relay with pos');
await room.webSocketMessage(a, 'not json');
ok(true, 'garbage ignored');
await room.webSocketClose(b);
ok(a.sent.some((m) => m.t === 'leave' && m.name === 'Bob'), 'leave broadcast');
const c = await join('Carol');
ok(c.sent[0].board.length === 1, 'late joiner gets board sync');

// --- client netcode ---
const peer = { prev: { x: 0, y: 0, ts: 0 }, cur: { x: 100, y: 50, ts: 100 } };
const mid = interpPos(peer, 170); // 170-120=50ms into span
ok(Math.abs(mid.x - 50) < 1 && Math.abs(mid.y - 25) < 1, 'interpolation midpoint');
ok(skidName(() => 0).startsWith('SparklePony'), 'skid name gen');
class FakeWS {
  constructor(url) { this.url = url; this.readyState = 1; this.sent = []; FakeWS.last = this;
    queueMicrotask(() => this.onopen?.()); }
  send(s) { this.sent.push(JSON.parse(s)); }
  close() { this.readyState = 3; this.onclose?.(); }
}
const events = [];
const mp = createMultiplayer({ player: { x: 5, y: 6, facing: 2 }, WebSocketImpl: FakeWS,
  url: 'wss://example/ws', locationSearch: '?room=test&name=Zed', onEvent: (e) => events.push(e.text) });
ok(FakeWS.last.url.includes('room=test') && FakeWS.last.url.includes('name=Zed'), 'client url room+name');
FakeWS.last.onmessage({ data: JSON.stringify({ t: 'welcome', id: 'me', roster: [{ id: 'me', name: 'Zed', x: 0, y: 0 }, { id: 'x1', name: 'Bob', x: 10, y: 10 }], board: [{ text: 'old' }] }) });
ok(mp.status === 'online' && mp.peers.size === 1 && mp.board.length === 1, 'client welcome roster+board');
mp.update(0.2, true, 'pipe');
ok(FakeWS.last.sent.some((m) => m.t === 'state' && m.x === 5 && m.pony), 'client sends state 10Hz');
ok(mp.chat('yo') && mp.hail() && mp.complaint('X', 'y'), 'client chat/hail/complaint send');
FakeWS.last.onmessage({ data: JSON.stringify({ t: 'state', id: 'x1', name: 'Bob', x: 20, y: 20 }) });
ok(mp.peers.get('x1').cur.x === 20, 'client peer state stored');
mp.close();
console.log(`multiplayer: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
