// SPARKLE LOCATION WORKER — backend for WHERE IS THE SPARKLE PONY?
// Deploy as routes on the skidz-play Worker (or standalone):
//   POST /api/sparkle-location   publisher only (Bearer token)
//   GET  /api/sparkle-location   public, latest point or null
//   POST /api/sparkle-location/off  publisher only, instant kill
//   POST /api/sparkle-hail       public, rate-limited, note only
// Bindings: KV namespace SPARKLE_KV. Secret: SPARKLE_PUBLISH_TOKEN
// (wrangler secret put / dashboard — NEVER in repo, never in client).
// Privacy: only latest point stored, KV TTL 900s, coarse enforced
// server-side unless publisher explicitly sends mode:"precise"
// (Zack's switch), audit log = events only, no coordinates, capped.
const GRID_M = 250, TTL = 900, PRECISE_TTL = 300, COARSE_DELAY = 120, M_PER_DEG = 111320;
function coarsen(lat, lon) {
  const latStep = GRID_M / M_PER_DEG;
  const lonStep = GRID_M / (M_PER_DEG * Math.cos(lat * Math.PI / 180));
  return { lat: (Math.floor(lat / latStep) + 0.5) * latStep,
           lon: (Math.floor(lon / lonStep) + 0.5) * lonStep, coarse: true, gridM: GRID_M };
}
const json = (o, s = 200) => new Response(JSON.stringify(o),
  { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
async function audit(env, ev) {
  try {
    const raw = await env.SPARKLE_KV.get('audit');
    const log = raw ? JSON.parse(raw) : [];
    log.push({ ts: Math.floor(Date.now() / 1000), ev });
    await env.SPARKLE_KV.put('audit', JSON.stringify(log.slice(-100)));
  } catch {}
}
function authed(req, env) {
  const h = req.headers.get('authorization') || '';
  const want = `Bearer ${env.SPARKLE_PUBLISH_TOKEN || ''}`;
  if (!env.SPARKLE_PUBLISH_TOKEN || h.length !== want.length) return false;
  let diff = 0; for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}
export async function handleSparkle(req, env) {
  const url = new URL(req.url);
  if (url.pathname === '/api/sparkle-location' && req.method === 'GET') {
    const now = Math.floor(Date.now() / 1000);
    const pendRaw = await env.SPARKLE_KV.get('pending');
    if (pendRaw) {
      const pend = JSON.parse(pendRaw);
      if (now >= pend.releaseAt) {
        await env.SPARKLE_KV.put('point', JSON.stringify(pend.point), { expirationTtl: TTL });
        await env.SPARKLE_KV.delete('pending');
      }
    }
    const raw = await env.SPARKLE_KV.get('point');
    const point = raw ? JSON.parse(raw) : null;
    if (point?.mode === 'precise' && point.expiresAt != null && now > point.expiresAt) {
      await env.SPARKLE_KV.delete('point'); return json({ point: null, expired: 'precise' });
    }
    return json({ point });
  }
  if (url.pathname === '/api/sparkle-location' && req.method === 'POST') {
    if (!authed(req, env)) return json({ error: 'unauthorized' }, 401);
    const b = await req.json().catch(() => null);
    if (!b || !isFinite(b.lat) || !isFinite(b.lon) || Math.abs(b.lat) > 90 || Math.abs(b.lon) > 180)
      return json({ error: 'bad point' }, 400);
    const mode = b.mode === 'precise' ? 'precise' : 'coarse';
    const now = Math.floor(Date.now() / 1000);
    if (mode === 'precise') {
      const point = { lat: b.lat, lon: b.lon, coarse: false, ts: now, mode, expiresAt: now + PRECISE_TTL };
      await env.SPARKLE_KV.put('point', JSON.stringify(point), { expirationTtl: PRECISE_TTL });
      await env.SPARKLE_KV.delete('pending');
      return json({ ok: true, mode, coarse: false, expiresAt: point.expiresAt });
    }
    const point = { ...coarsen(b.lat, b.lon), ts: now, mode };
    await env.SPARKLE_KV.put('pending', JSON.stringify({ point, releaseAt: now + COARSE_DELAY }),
      { expirationTtl: TTL + COARSE_DELAY });
    return json({ ok: true, mode, coarse: true, releaseAt: now + COARSE_DELAY });
  }
  if (url.pathname === '/api/sparkle-location/off' && req.method === 'POST') {
    if (!authed(req, env)) return json({ error: 'unauthorized' }, 401);
    await env.SPARKLE_KV.delete('point');
    await env.SPARKLE_KV.delete('pending');
    await audit(env, 'off');
    return json({ ok: true, off: true });
  }
  if (url.pathname === '/api/sparkle-hail' && req.method === 'POST') {
    const ip = req.headers.get('cf-connecting-ip') || 'unknown';
    const key = `hail:${ip}`;
    if (await env.SPARKLE_KV.get(key)) return json({ error: 'rate limited, pony heard you' }, 429);
    await env.SPARKLE_KV.put(key, '1', { expirationTtl: 60 });
    const b = await req.json().catch(() => ({}));
    const hail = { ts: Math.floor(Date.now() / 1000), note: String(b.note || '').slice(0, 140) }; // coords dropped
    const raw = await env.SPARKLE_KV.get('hails');
    const hails = raw ? JSON.parse(raw) : [];
    hails.push(hail);
    await env.SPARKLE_KV.put('hails', JSON.stringify(hails.slice(-50)), { expirationTtl: 86400 });
    await audit(env, 'hail');
    return json({ ok: true, text: 'HAIL RECEIVED. WHINNY INBOUND.' });
  }
  return null; // not ours — caller falls through to static assets
}
export default {
  async fetch(req, env) {
    return (await handleSparkle(req, env)) || env.ASSETS.fetch(req);
  },
};
