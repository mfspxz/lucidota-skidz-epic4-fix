// SPARKLE GPS HAIL — WHERE IS THE SPARKLE PONY? CALL THE SPARKLE PONY!!!
// Zack opt-in live GPS (Samsung) in-game like the buses, Snapchat-map
// style hail. PRIVACY-FIRST, non-negotiable invariants:
//  - OFF by default. Nothing publishes until Zack turns it ON.
//  - Big OFF switch in the same menu, one tap, kills marker + feed.
//  - Coarse mode (default ON when live): location snapped to a
//    ~250 m grid + 2 min delay before anyone sees it. Precise mode
//    is a deliberate second choice, never the default.
//  - No history: only the latest point exists, server-side TTL,
//    client keeps no trail. Audit log records on/off/hail events,
//    never coordinates.
//  - Schedule: armed from 20:00 local (Zack order Dec 31) — but
//    arming is not publishing; first publish still needs his ON.
// Publisher routes (either): (a) Muse polls paired Galaxy S23
// location.get and POSTs with token; (b) Zack opens the game with
// ?sparkle-publish=1 on the phone, browser watchPosition POSTs.
// Backend: worker/sparkle-location-worker.js (token in Worker
// secret, never in repo). This module is the client + pure logic.

export const SPARKLE_GPS = {
  endpoint: '/api/sparkle-location',
  hailEndpoint: '/api/sparkle-hail',
  armHourLocal: 20,          // 8 PM tonight onwards (manual ON still required)
  coarseGridM: 250,
  coarseDelaySec: 120,
  staleSec: 300,             // marker greys out after 5 min, gone after 15
  goneSec: 900,
  pollSec: 20,
  trikeSpeedKmh: 14,         // CUTESHITTY EAT PUSSY OR DIE trike pace
  originLat: 49.32, originLon: -123.17, pxPerM: 32,
};

const M_PER_DEG = 111320;
export function latLonToWorld(lat, lon, cfg = SPARKLE_GPS) {
  return {
    x: (lon - cfg.originLon) * M_PER_DEG * Math.cos(cfg.originLat * Math.PI / 180) * cfg.pxPerM,
    y: (cfg.originLat - lat) * M_PER_DEG * cfg.pxPerM,
  };
}
export function haversineM(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(h));
}
// Snap to grid centre — coarse mode never reveals better than grid.
export function coarsen(lat, lon, gridM = SPARKLE_GPS.coarseGridM) {
  const latStep = gridM / M_PER_DEG;
  const lonStep = gridM / (M_PER_DEG * Math.cos(lat * Math.PI / 180));
  return {
    lat: (Math.floor(lat / latStep) + 0.5) * latStep,
    lon: (Math.floor(lon / lonStep) + 0.5) * lonStep,
    coarse: true, gridM,
  };
}
export function etaMinutes(fromLatLon, toLatLon, kmh = SPARKLE_GPS.trikeSpeedKmh) {
  if (!fromLatLon || !toLatLon) return null;
  return Math.max(1, Math.round(haversineM(fromLatLon, toLatLon) / 1000 / kmh * 60));
}
export function freshness(point, nowSec, cfg = SPARKLE_GPS) {
  if (!point?.ts) return 'none';
  const age = nowSec - point.ts;
  if (age < 0) return 'live';
  if (age <= cfg.staleSec) return 'live';
  if (age <= cfg.goneSec) return 'stale';
  return 'gone';
}
export function armedAt(date = new Date(), cfg = SPARKLE_GPS) {
  return date.getHours() >= cfg.armHourLocal || date.getHours() < 4; // 20:00–04:00 window
}

export function createSparkleGps({ storage = null, fetchFn = null, onEvent = null, now = () => Date.now() / 1000 } = {}) {
  // mode: 'off' | 'coarse' | 'precise' — Zack's switch, persisted locally.
  let mode = 'off';
  try { mode = storage?.getItem('skidz-sparkle-gps-mode') || 'off'; } catch {}
  if (!['off', 'coarse', 'precise'].includes(mode)) mode = 'off';
  let point = null;        // latest published point as players see it
  let hail = null;         // {ts, note} last hail sent from this client
  const audit = [];        // events only, NEVER coordinates
  const log = (ev) => { audit.push({ ts: Math.floor(now()), ev }); if (audit.length > 100) audit.shift(); onEvent?.(ev); };
  const saveMode = () => { try { storage?.setItem('skidz-sparkle-gps-mode', mode); } catch {} };

  const api = {
    get mode() { return mode; }, get point() { return point; },
    get hail() { return hail; }, audit,
    open: false,
    // Zack's switch. OFF is instant and total.
    setMode(next) {
      if (!['off', 'coarse', 'precise'].includes(next)) return mode;
      mode = next; saveMode(); log(`mode:${next}`);
      if (next === 'off') point = null;
      return mode;
    },
    // What players may see, given a raw publisher point + Zack's mode.
    publishable(raw, nowSec = now()) {
      if (mode === 'off' || !raw) return null;
      if (mode === 'coarse') {
        if (nowSec - raw.ts < SPARKLE_GPS.coarseDelaySec) return point; // delay holds last
        return { ...coarsen(raw.lat, raw.lon), ts: raw.ts, mode };
      }
      return { lat: raw.lat, lon: raw.lon, ts: raw.ts, mode, coarse: false };
    },
    ingest(p) { point = (mode === 'off') ? null : p; return point; },
    status(nowSec = now()) {
      const f = freshness(point, nowSec);
      return {
        mode, armed: armedAt(new Date(nowSec * 1000)), freshness: f,
        visible: mode !== 'off' && (f === 'live' || f === 'stale'),
        ageSec: point ? Math.max(0, Math.floor(nowSec - point.ts)) : null,
        coarse: !!point?.coarse,
      };
    },
    // CALL THE SPARKLE PONY!!! — hail with optional note + player pos.
    async callPony(note = '', playerLatLon = null) {
      hail = { ts: Math.floor(now()), note: String(note).slice(0, 140) };
      log('hail');
      const eta = etaMinutes(point, playerLatLon);
      if (fetchFn) {
        try {
          await fetchFn(SPARKLE_GPS.hailEndpoint, {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ note: hail.note, lat: playerLatLon?.lat ?? null, lon: playerLatLon?.lon ?? null }),
          });
        } catch { /* hail still recorded locally; pony hears it in-game */ }
      }
      return { ...hail, etaMinutes: eta,
        text: eta ? `🐴📣 HAIL SENT. The pony whinnies back. Trike ETA ~${eta} min. SIT ON RIDE A PONY, SAVE A COW.`
                  : '🐴📣 HAIL SENT into the glitter void. If he is live, he is coming. Neigh means neigh.' };
    },
    async poll() {
      if (!fetchFn || mode === 'off') return point;
      try {
        const r = await fetchFn(SPARKLE_GPS.endpoint);
        if (r?.ok) { const d = await r.json(); return api.ingest(d?.point || null); }
      } catch {}
      return point;
    },
    // Manual check-in fallback (no GPS permission needed): Zack taps
    // a named corner, that coarse point is the marker.
    manualCheckIn(lat, lon, label = 'manual check-in') {
      if (mode === 'off') return null;
      point = { ...coarsen(lat, lon), ts: Math.floor(now()), mode, label };
      log('manual-checkin');
      return point;
    },
    // In-world marker: pink pony pin + pulse ring + name plate.
    draw(ctx, camera, tSec = 0) {
      const st = api.status();
      if (!st.visible || !point) return;
      const w = latLonToWorld(point.lat, point.lon);
      const x = w.x - camera.x, y = w.y - camera.y;
      ctx.save();
      const pulse = 18 + Math.sin(tSec * 4) * 5;
      ctx.strokeStyle = st.freshness === 'live' ? '#ff2fb3' : '#888';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff2fb3';
      ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🐴', x, y + 6);
      ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#fff';
      const label = st.freshness === 'live'
        ? `SPARKLE PONY · LIVE${st.coarse ? ' (~250m)' : ''}` : `SPARKLE PONY · ${Math.floor(st.ageSec / 60)}m ago`;
      ctx.fillText(label, x, y - 26);
      ctx.restore();
    },
    // THE BIG MENU. DOM so thumbs work. WHERE / CALL / OFF, huge.
    openMenu(doc = globalThis.document) {
      if (!doc || api.open) return null;
      api.open = true;
      const el = doc.createElement('div');
      el.id = 'sparkle-gps-menu';
      el.style.cssText = 'position:fixed;inset:0;background:rgba(20,0,24,.88);z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:monospace;color:#fff;text-align:center;padding:20px';
      const st = api.status();
      el.innerHTML = `
        <div style="font-size:34px;font-weight:900;color:#ff2fb3">🐴 WHERE IS THE<br>SPARKLE PONY?</div>
        <div id="sg-status" style="font-size:16px">${st.visible
          ? (st.freshness === 'live' ? `HE IS LIVE${st.coarse ? ' (coarse ~250m, 2min delay)' : ''}. FIND THE PINK PIN.` : `Last whinny ${Math.floor(st.ageSec / 60)} min ago.`)
          : (mode === 'off' ? 'Pony is OFF the map. Zack controls the switch.' : 'Armed from 8PM. Waiting for first GPS whinny…')}</div>
        <button id="sg-call" style="font-size:26px;font-weight:900;padding:20px 34px;background:#ff2fb3;color:#fff;border:4px solid #fff;border-radius:18px">📣 CALL THE SPARKLE PONY!!!</button>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
          <button id="sg-coarse" style="font-size:16px;padding:12px 18px;border-radius:12px">📍 LIVE (COARSE)</button>
          <button id="sg-precise" style="font-size:16px;padding:12px 18px;border-radius:12px">🎯 LIVE (PRECISE)</button>
          <button id="sg-off" style="font-size:16px;padding:12px 18px;border-radius:12px;background:#c00;color:#fff;font-weight:900">⛔ OFF</button>
          <button id="sg-close" style="font-size:16px;padding:12px 18px;border-radius:12px">✕ CLOSE</button>
        </div>
        <div style="font-size:12px;opacity:.8;max-width:520px">Zack-only opt-in. Off = gone instantly. Coarse = ~250m grid + 2min delay. No trail is stored, ever. Hail sends your note; ride the pony, save a cow.</div>`;
      doc.body.appendChild(el);
      const close = () => { el.remove(); api.open = false; };
      el.querySelector('#sg-close').onclick = close;
      el.querySelector('#sg-off').onclick = () => { api.setMode('off'); close(); };
      el.querySelector('#sg-coarse').onclick = () => { api.setMode('coarse'); close(); };
      el.querySelector('#sg-precise').onclick = () => { api.setMode('precise'); close(); };
      el.querySelector('#sg-call').onclick = async () => {
        const r = await api.callPony('HAIL FROM THE BLOCK');
        el.querySelector('#sg-status').textContent = r.text;
      };
      return el;
    },
  };
  return api;
}
