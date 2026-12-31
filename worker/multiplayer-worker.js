// SKIDZ MULTIPLAYER — Cloudflare Worker + Durable Object rooms.
// One DO per room (?room=block default). WebSocket hibernation API.
// Protocol (JSON): client -> {t:'state',x,y,f,pony,weapon} 10Hz
//   {t:'chat',text} {t:'bark',text} {t:'complaint',cat,text}
//   {t:'hail'} {t:'ping'}
// server -> {t:'welcome',id,roster,board} {t:'join'|'leave',...}
//   {t:'state',id,...} {t:'chat'|'bark'|'complaint'|'hail',...}
// Privacy: names are self-chosen display strings, no accounts, no IPs
// stored, positions ephemeral, complaints board capped 50 in DO storage.
const MAX_NAME = 24, MAX_TEXT = 200, MAX_BOARD = 50, MAX_ROOM = 64;
const clean = (s, n) => String(s ?? '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, n);
const WORLD_W = 220589, WORLD_H = 181675;
const RESERVED = new Set(['zack','zachary','zacharycameron','admin','administrator','moderator','mod','system','sparklepony','sparkleponycop','missinformationboots','boots','hobocop']);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, lo = -WORLD_W, hi = WORLD_W) => (Number.isFinite(+v) ? clamp(Math.round(+v * 10) / 10, lo, hi) : 0);
export function safeName(raw) {
  const n = clean(raw, MAX_NAME) || 'skid';
  return RESERVED.has(n.toLowerCase().replace(/[^a-z]/g, '')) ? `${n.slice(0, 18)}-fan` : n;
}
function allow(a, key, intervalMs, now) {
  if (now - (a[key] || 0) < intervalMs) return false;
  a[key] = now; return true;
}

export class SkidzRoom {
  constructor(state) { this.state = state; this.board = null; }
  async loadBoard() {
    if (!this.board) this.board = (await this.state.storage.get('board')) || [];
    return this.board;
  }
  peers() {
    return this.state.getWebSockets().map((ws) => ({ ws, a: ws.deserializeAttachment() || {} }));
  }
  broadcast(obj, exceptId = null) {
    const s = JSON.stringify(obj);
    for (const { ws, a } of this.peers()) {
      if (a.id === exceptId) continue;
      try { ws.send(s); } catch {}
    }
  }
  roster() {
    return this.peers().filter(({ a }) => a.id).map(({ a }) => ({
      id: a.id, name: a.name, x: a.x || 0, y: a.y || 0, f: a.f || 0,
      pony: !!a.pony, weapon: a.weapon || null,
    }));
  }
  async fetch(req) {
    if (req.headers.get('upgrade') !== 'websocket')
      return new Response('skidz-multi: websocket only', { status: 426 });
    if (this.state.getWebSockets().length >= MAX_ROOM)
      return new Response('room full', { status: 503 });
    const url = new URL(req.url);
    const name = safeName(url.searchParams.get('name'));
    const id = crypto.randomUUID().slice(0, 8);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ id, name, x: 0, y: 0, f: 0, pony: false, lastChat: 0, lastState: 0, lastComplaint: 0, lastHail: 0, lastPing: 0 });
    const board = await this.loadBoard();
    server.send(JSON.stringify({ t: 'welcome', id, name, roster: this.roster(), board }));
    this.broadcast({ t: 'join', id, name }, id);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment() || {};
    if (!a.id) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    const now = Date.now();
    if (m.t === 'state') {
      if (!allow(a, 'lastState', 80, now)) return;
      a.x = num(m.x, 0, WORLD_W); a.y = num(m.y, 0, WORLD_H); a.f = num(m.f, -Math.PI, Math.PI);
      a.pony = !!m.pony; a.weapon = clean(m.weapon, 24) || null;
      ws.serializeAttachment(a);
      this.broadcast({ t: 'state', id: a.id, name: a.name, x: a.x, y: a.y, f: a.f, pony: a.pony, weapon: a.weapon }, a.id);
    } else if (m.t === 'chat' || m.t === 'bark') {
      if (!allow(a, 'lastChat', 400, now)) return;
      ws.serializeAttachment(a);
      const text = clean(m.text, MAX_TEXT);
      if (text) this.broadcast({ t: m.t, id: a.id, name: a.name, text, ts: now });
    } else if (m.t === 'complaint') {
      if (!allow(a, 'lastComplaint', 10000, now)) return;
      ws.serializeAttachment(a);
      const text = clean(m.text, MAX_TEXT);
      if (!text) return;
      const entry = { id: crypto.randomUUID().slice(0, 8), name: a.name,
        cat: clean(m.cat, 32) || 'THE GAME ITSELF', text, ts: Date.now() };
      const board = await this.loadBoard();
      board.push(entry);
      this.board = board.slice(-MAX_BOARD);
      await this.state.storage.put('board', this.board);
      this.broadcast({ t: 'complaint', entry });
    } else if (m.t === 'hail') {
      if (!allow(a, 'lastHail', 30000, now)) return;
      ws.serializeAttachment(a);
      this.broadcast({ t: 'hail', id: a.id, name: a.name, x: a.x || 0, y: a.y || 0, ts: now });
    } else if (m.t === 'ping') {
      if (!allow(a, 'lastPing', 1000, now)) return;
      ws.serializeAttachment(a);
      try { ws.send(JSON.stringify({ t: 'pong', ts: Date.now() })); } catch {}
    }
  }
  async webSocketClose(ws) {
    const a = ws.deserializeAttachment() || {};
    if (a.id) this.broadcast({ t: 'leave', id: a.id, name: a.name }, a.id);
  }
  async webSocketError(ws) { return this.webSocketClose(ws); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/health')
      return Response.json({ ok: true, service: 'skidz-multi' });
    if (url.pathname === '/ws') {
      const origin = req.headers.get('origin');
      if (origin && !/^https:\/\/([a-z0-9-]+\.)*cutecity\.cc$/.test(origin) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
        return new Response('bad origin', { status: 403 });
      const room = clean(url.searchParams.get('room'), 32).toLowerCase().replace(/[^a-z0-9-]/g, '') || 'block';
      const stub = env.ROOMS.get(env.ROOMS.idFromName(room));
      return stub.fetch(req);
    }
    return new Response('skidz-multi: /ws?room=block&name=you', { status: 404 });
  },
};
