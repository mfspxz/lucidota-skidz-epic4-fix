// MULTIPLAYER client — presence, interpolation, chat/barks,
// complaints board sync, sparkle hail. Offline fallback: game
// plays solo, reconnect with backoff, status line only.
// Join: ?room=NAME&name=YOU in URL, or defaults room=block,
// name from localStorage / generated skid name. Keys: Enter chat,
// Shift+Enter bark. Server: wss://multi.cutecity.cc/ws
export const MP_DEFAULT_URL = 'wss://multi.cutecity.cc/ws';
const SEND_HZ = 10, INTERP_MS = 120;

export function interpPos(peer, now) {
  const { prev, cur } = peer;
  if (!cur) return { x: peer.x || 0, y: peer.y || 0 };
  if (!prev) return { x: cur.x, y: cur.y };
  const span = Math.max(1, cur.ts - prev.ts);
  const k = Math.min(1, Math.max(0, (now - INTERP_MS - prev.ts) / span));
  return { x: prev.x + (cur.x - prev.x) * k, y: prev.y + (cur.y - prev.y) * k };
}
export function skidName(rand = Math.random) {
  const a = ['Sparkle', 'Alley', 'Pigeon', 'Trike', 'Glitter', 'Hobo', 'Neon', 'Soup'];
  const b = ['Pony', 'Skid', 'Cop', 'Rat', 'Wizard', 'Binner', 'Ghost', 'Mayor'];
  return a[Math.floor(rand() * a.length)] + b[Math.floor(rand() * b.length)] + Math.floor(rand() * 90 + 10);
}

export function createMultiplayer({ player, storage = null, onEvent = () => {}, WebSocketImpl = null, url = null, locationSearch = '' } = {}) {
  const q = new URLSearchParams(locationSearch || (typeof location !== 'undefined' ? location.search : ''));
  const room = (q.get('room') || 'block').slice(0, 32);
  let name = (q.get('name') || storage?.getItem?.('skidz-mp-name') || skidName()).slice(0, 24);
  try { storage?.setItem?.('skidz-mp-name', name); } catch {}
  const base = url || q.get('mp') || MP_DEFAULT_URL;
  const WS = WebSocketImpl || (typeof WebSocket !== 'undefined' ? WebSocket : null);
  const peers = new Map(); // id -> {id,name,prev,cur,pony,weapon,bark,barkUntil}
  const board = [];
  let ws = null, myId = null, status = 'offline', backoff = 1000, sendAcc = 0, closed = false;

  function emit(text) { onEvent({ text }); }
  function connect() {
    if (!WS || closed) { status = 'offline'; return; }
    status = 'connecting';
    try { ws = new WS(`${base}?room=${encodeURIComponent(room)}&name=${encodeURIComponent(name)}`); }
    catch { schedule(); return; }
    ws.onopen = () => { status = 'online'; backoff = 1000; };
    ws.onclose = () => { status = 'offline'; peers.clear(); myId = null; schedule(); };
    ws.onerror = () => { try { ws.close(); } catch {} };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      const now = performance.now();
      if (m.t === 'welcome') {
        myId = m.id; status = 'online';
        for (const p of m.roster || []) if (p.id !== myId) peers.set(p.id, { ...p, cur: { x: p.x, y: p.y, ts: now } });
        board.length = 0; board.push(...(m.board || []));
        emit(`🌐 MULTIPLAYER room "${room}" as ${name} · ${peers.size} other skid(s) · Enter=chat`);
      } else if (m.t === 'join') {
        peers.set(m.id, { id: m.id, name: m.name, cur: null });
        emit(`👋 ${m.name} hit the block`);
      } else if (m.t === 'leave') {
        peers.delete(m.id); emit(`🚪 ${m.name} left the block`);
      } else if (m.t === 'state' && m.id !== myId) {
        const p = peers.get(m.id) || { id: m.id, name: m.name };
        p.name = m.name; p.pony = m.pony; p.weapon = m.weapon; p.f = m.f;
        p.prev = p.cur; p.cur = { x: m.x, y: m.y, ts: now };
        peers.set(m.id, p);
      } else if (m.t === 'chat') {
        const p = peers.get(m.id);
        if (p) { p.bark = m.text; p.barkUntil = now + 5000; }
        emit(`💬 ${m.name}: ${m.text}`);
      } else if (m.t === 'bark') {
        const p = peers.get(m.id);
        if (p) { p.bark = m.text; p.barkUntil = now + 4000; }
      } else if (m.t === 'complaint') {
        board.push(m.entry); if (board.length > 50) board.shift();
        emit(`📬 COMPLAINT SYNCED · ${m.entry.name}: ${m.entry.text}`);
      } else if (m.t === 'hail') {
        emit(`📣 ${m.name} HAILS THE SPARKLE PONY!!!`);
      }
    };
  }
  function schedule() {
    if (closed) return;
    setTimeout(connect, backoff);
    backoff = Math.min(30000, backoff * 2);
  }
  function send(obj) {
    if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(obj)); return true; } catch {} }
    return false;
  }
  const api = {
    peers, board,
    get status() { return status; }, get id() { return myId; },
    get name() { return name; }, get room() { return room; },
    setName(n) { name = String(n).slice(0, 24) || name; try { storage?.setItem?.('skidz-mp-name', name); } catch {} },
    chat(text) { return send({ t: 'chat', text: String(text).slice(0, 200) }); },
    bark(text) { return send({ t: 'bark', text: String(text).slice(0, 200) }); },
    complaint(cat, text) { return send({ t: 'complaint', cat, text }); },
    hail() { return send({ t: 'hail' }); },
    close() { closed = true; try { ws?.close(); } catch {} },
    update(dt, pony = false, weapon = null) {
      sendAcc += dt;
      if (sendAcc < 1 / SEND_HZ) return;
      sendAcc = 0;
      if (player) send({ t: 'state', x: player.x, y: player.y, f: player.facing || 0, pony, weapon });
    },
    draw(ctx, camera, nowMs = performance.now()) {
      for (const p of peers.values()) {
        if (!p.cur) continue;
        const pos = interpPos(p, nowMs);
        const sx = pos.x - camera.x, sy = pos.y - camera.y;
        if (sx < -80 || sy < -80 || sx > (camera.width || 1200) + 80 || sy > (camera.height || 675) + 80) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.beginPath(); ctx.ellipse(sx, sy + 18, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.pony ? '#ff7ad9' : '#37d5ff';
        ctx.fillRect(sx - 9, sy - 26, 18, 42);
        ctx.fillStyle = '#ffe3c2'; ctx.beginPath(); ctx.arc(sx, sy - 34, 9, 0, Math.PI * 2); ctx.fill();
        if (p.pony) { ctx.font = '20px serif'; ctx.textAlign = 'center'; ctx.fillText('🦄', sx, sy - 44); }
        ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText(p.name, sx + 1, sy - 47);
        ctx.fillStyle = '#fff'; ctx.fillText(p.name, sx, sy - 48);
        if (p.bark && nowMs < p.barkUntil) {
          ctx.font = '11px monospace';
          const w = Math.min(220, ctx.measureText(p.bark).width + 14);
          ctx.fillStyle = 'rgba(255,255,255,.92)';
          ctx.fillRect(sx - w / 2, sy - 78, w, 18);
          ctx.fillStyle = '#111'; ctx.fillText(p.bark.slice(0, 42), sx, sy - 65);
        }
        ctx.restore();
      }
      // status pill (screen space approx: camera origin)
      ctx.save();
      ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
      ctx.fillStyle = status === 'online' ? 'rgba(20,120,60,.85)' : 'rgba(90,90,90,.75)';
      const label = status === 'online' ? `🌐 ${room} · ${peers.size + 1} online` : `🌐 multiplayer ${status} (solo OK)`;
      ctx.fillRect(camera.x ? 8 : 8, 8, ctx.measureText(label).width + 16, 20);
      ctx.fillStyle = '#fff'; ctx.fillText(label, 16, 22);
      ctx.restore();
    },
  };
  connect();
  return api;
}
