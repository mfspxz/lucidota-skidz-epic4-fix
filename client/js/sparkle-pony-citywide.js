// SPARKLE PONY CITYWIDE (2026-12-31, Zack order: not-so-subtly).
// The entire city is hereby notified: THE SPARKLE PONY HIMSELF —
// half man, half cop, half hobo, half horse, 100% metal, maths
// is not the point — is looking to WHINNY, ride his tricycle,
// and be the funniest cringe in the DTES. Joe Cartoon stickdeath
// energy, Tinder-for-just-me energy. All profiles fictional
// adults, consensual satire, innuendo stays innuendo: what he
// actually offers is a tricycle ride and devastating eye contact.

export const HERO = {
  name: 'THE SPARKLE PONY HIMSELF',
  fractions: '½ man · ½ cop · ½ hobo · ½ horse · 100% metal',
  tagline: 'Looking to WHINNY. Tricycle seats one (you). No subtlety survived.',
  bio: 'BoJack energy, Mr Peanutbutter enthusiasm, shopping-cart patrol car. I will ride my tricycle past your window at a legally romantic speed. Cringe is just confidence that showed up early.',
};

export const POSTER_SLOGANS = [
  'WHINNY O\'CLOCK. CITYWIDE. NO EXCEPTIONS.',
  'HE HAS A TRICYCLE AND HE IS NOT AFRAID TO USE IT (SLOWLY)',
  'HALF MAN. HALF COP. HALF HOBO. HALF HORSE. FULL POSTER.',
  'THE SPARKLE IS REGULATION. THE PONY IS A PUBLIC SERVICE.',
  'NOW ACCEPTING: EYE CONTACT, SNACKS, TRICYCLE ADMIRATION',
  'HE GIVES THE BEST… TRICYCLE TOURS ON THE BLOCK. ASK ANYONE.',
  'CRINGE? BABE, THIS IS A CAMPAIGN.',
  'METAL PONY. SOFT HEART. THREE WHEELS. ZERO CHILL.',
];

// Poster spots relative to spawn — plaster all five.
export const POSTER_SPOTS = [
  { id: 'gastown-lamp', label: 'Gastown lamp post', dx: -520, dy: -380 },
  { id: 'chinatown-wall', label: 'Chinatown wall', dx: 480, dy: -300 },
  { id: 'balmoral-door', label: 'Balmoral door (respectfully, beside it)', dx: 140, dy: 260 },
  { id: 'opark-fence', label: 'Oppenheimer fence', dx: 760, dy: 180 },
  { id: 'waterfront-pillar', label: 'Waterfront pillar', dx: -760, dy: 60 },
];

export const TICKER_LINES = [
  '+++ CITYWIDE ALERT: SPARKLE PONY HIMSELF SPOTTED WHINNYING WITH INTENT +++',
  '+++ TRICYCLE TRAFFIC ADVISORY: ONE (1) METAL PONY, THREE (3) WHEELS, ZERO (0) SUBTLETY +++',
  '+++ LOCAL PIGEONS CONFIRM: HE GIVES THE BEST TRICYCLE TOURS ON THE BLOCK +++',
  '+++ WEATHER: GLITTER, WITH SCATTERED NEIGH +++',
  '+++ COMPLAINTS DEPT REPORTS 40% OF COMPLAINTS ARE NOW JUST "HE WHINNIED AT ME (COMPLIMENTARY)" +++',
  '+++ HOBO COP DECLINES COMMENT, THEN COMMENTS FOR TWENTY MINUTES +++',
  '+++ SPARKLE PONY COP: "HE IS NOT WITH THE DEPARTMENT. THE DEPARTMENT IS WITH HIM." +++',
];

// NPCs reacting to the campaign — the city has NOTICED.
export const REACTION_BARKS = [
  'Poster guy again. The pony. He whinnied at my bus. The bus blushed.',
  'I saw the tricycle. Three wheels. One legend. Zero brakes, emotionally.',
  'Half horse? Which half? Asking for my diary.',
  'He put a poster on the poster about posters. City Hall is furious. City Hall is also smiling.',
  'My grandmother matched with him on TRICYCLE. She says he texts in neighs and compliments.',
  'That whinny rearranged my priorities. I bought a helmet for a tricycle I do not own.',
  'Cringe? Sure. But have you seen the confidence? That is load-bearing cringe.',
  'The sparkle got in my soup. Best soup of my life. No notes.',
];

// TRICYCLE — Tinder, but just for him. Fictional adults only.
export const PROFILES = [
  { id: 'glitter-gwen', name: 'Glitter Gwen, 34', vibe: 'Balmoral regular. Owns four helmets, one tricycle-shaped hole in her heart.',
    prompt: 'Two truths and a neigh.', likesYou: true,
    chat: ['okay the poster campaign?? iconic. unhinged. iconic.', 'is the tricycle seat really reserved or is that just campaign talk', 'fine. ONE lap around the block. bring snacks and that whinny'] },
  { id: 'alley-al', name: 'Alley Al, 41', vibe: 'Knows every shortcut. Judges every poster placement. Yours passed.',
    prompt: 'Best wall in the DTES and why is it already yours.', likesYou: true,
    chat: ['poster at eye level. professional. respect.', 'i do not date cops or horses. you are somehow both and neither. intriguing', 'meet by the warm grate. bring the trike'] },
  { id: 'professor-pigeon', name: 'Professor Pigeon, 29', vibe: 'Urban ornithologist. Here for the sparkle, staying for the fractions.',
    prompt: 'Half man half horse is 100%. You are 200%. Explain.', likesYou: false,
    chat: ['the maths simply does not—', 'okay the whinny was statistically significant', 'peer review pending. bring breadcrumbs'] },
  { id: 'night-bus-nadia', name: 'Night Bus Nadia, 37', vibe: 'Drives the 3am route. Has seen everything. Had not seen you. Now has.',
    prompt: 'Worst vehicle you have ever romanced.', likesYou: true,
    chat: ['you whinnied at my bus and three passengers applauded', 'tricycle vs night bus. race you to Waterfront. loser buys coffee', 'deal. and pony? nice sparkle'] },
  { id: 'buff-crew-bev', name: 'Buff Crew Bev, 45', vibe: 'Paints over tags for the city. Keeps leaving yours up. "Oversight."',
    prompt: 'Your poster survived my shift. Twice.', likesYou: false,
    chat: ['i am legally required to buff that poster', 'i am emotionally required to frame it', 'conflict of interest. coffee?'] },
  { id: 'sro-sam', name: 'SRO Sam, 52', vibe: 'Long-timer. Window seat, front row to the whole campaign.',
    prompt: 'Saw the first poster go up. Saw the fifth. Cinema.', likesYou: true,
    chat: ['kid, i have seen this block do everything. this is new', 'whinny quieter after midnight, louder at dawn. house rules', 'tricycle parking is by my window. i will guard it with gossip'] },
];

export const QUEST = {
  id: 'whinny-across-the-city', title: 'WHINNY ACROSS THE CITY',
  stages: [
    { id: 'posters', label: 'Plaster the campaign', goal: POSTER_SPOTS.length,
      hint: 'E at each poster spot. Not subtle. That is the brief.' },
    { id: 'whinny', label: 'Whinny at the landmarks', goal: 3,
      hint: 'E at any three poster spots again — full chest, citywide.' },
    { id: 'tricycle', label: 'Tricycle victory laps', goal: 3,
      hint: 'Visit three spots in a row without the campaign dying. It will not die.' },
    { id: 'finale', label: 'The city knows', goal: 1, hint: 'Open TRICYCLE (Y). Read your reviews.' },
  ],
  reward: { cred: 69, item: 'Golden Tricycle Bell (rings in neigh)' },
};

// Stick-figure cartoon cutscene cards (Joe Cartoon energy,
// procedural — no assets, all elbows).
export const CUTSCENE_CARDS = [
  { title: 'CARD 1: THE POSTER', line: 'He put his face on a lamp post. The lamp post felt seen.' },
  { title: 'CARD 2: THE WHINNY', line: 'One whinny. Three neighbourhoods. A bus blushed.' },
  { title: 'CARD 3: THE TRICYCLE', line: 'Three wheels. No brakes. All heart. Mostly downhill.' },
  { title: 'CARD 4: THE MATCH', line: 'TRICYCLE says: IT\'S A MATCH. The city says: we know. We ALL know.' },
];

const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

export function createCitywide({ x = 0, y = 0, storage = null, onEvent = null } = {}) {
  let state = { plastered: [], whinnied: [], laps: [], swipes: {}, matches: [], chats: {}, stage: 0, done: false, card: -1 };
  try { const raw = storage?.getItem('skidz-sparkle-citywide'); if (raw) state = { ...state, ...JSON.parse(raw) }; } catch {}
  const save = () => { try { storage?.setItem('skidz-sparkle-citywide', JSON.stringify(state)); } catch {} };
  const emit = (e) => { onEvent?.(e); return e; };
  const spots = POSTER_SPOTS.map((s, i) => ({ ...s, x: x + s.dx, y: y + s.dy, slogan: POSTER_SLOGANS[i % POSTER_SLOGANS.length] }));

  const api = {
    spots, get state() { return state; }, open: false,
    nearSpot(px, py, r = 90) {
      return spots.filter((s) => Math.hypot(px - s.x, py - s.y) < r)
        .sort((a, b) => Math.hypot(px - a.x, py - a.y) - Math.hypot(px - b.x, py - b.y))[0] || null;
    },
    bark(i) { return REACTION_BARKS[Math.abs(i) % REACTION_BARKS.length]; },
    tickerAt(tSec) { return TICKER_LINES[Math.floor(tSec / 14) % TICKER_LINES.length]; },
    questStage() { return state.done ? null : QUEST.stages[state.stage]; },
    progress() {
      const st = api.questStage(); if (!st) return { label: 'DONE', have: 1, goal: 1 };
      const have = st.id === 'posters' ? state.plastered.length
        : st.id === 'whinny' ? state.whinnied.length
        : st.id === 'tricycle' ? state.laps.length : (state.matches.length ? 1 : 0);
      return { label: st.label, have, goal: st.goal, hint: st.hint };
    },
    advance() {
      const p = api.progress();
      if (!state.done && p.have >= p.goal) {
        state.card = Math.min(state.stage, CUTSCENE_CARDS.length - 1);
        state.stage += 1;
        if (state.stage >= QUEST.stages.length) {
          state.done = true; save();
          return emit({ type: 'quest-done', reward: QUEST.reward,
            text: `🏆 WHINNY ACROSS THE CITY complete. The city knows. The city has always known. +${QUEST.reward.cred} cred, ${QUEST.reward.item}.` });
        }
        save();
        return emit({ type: 'quest-stage', card: CUTSCENE_CARDS[state.card],
          text: `${CUTSCENE_CARDS[state.card].title} — ${CUTSCENE_CARDS[state.card].line} Next: ${QUEST.stages[state.stage].label}.` });
      }
      return null;
    },
    // E at a spot does whatever the current stage needs.
    interact(spot) {
      if (!spot) return null;
      const st = api.questStage();
      if (!st) return emit({ type: 'chat', text: `${spot.label}: "${spot.slogan}" — still up. Still working.` });
      const bucket = st.id === 'posters' ? 'plastered' : st.id === 'whinny' ? 'whinnied' : st.id === 'tricycle' ? 'laps' : null;
      if (!bucket) return emit({ type: 'chat', text: 'Open TRICYCLE with Y. Your reviews await, legend.' });
      if (state[bucket].includes(spot.id))
        return emit({ type: 'chat', text: `${spot.label}: already ${st.id === 'posters' ? 'plastered' : st.id === 'whinny' ? 'whinnied at' : 'lapped'}. The campaign appreciates thoroughness. Move on.` });
      state[bucket].push(spot.id); save();
      const verb = st.id === 'posters' ? `PLASTERED: "${spot.slogan}"`
        : st.id === 'whinny' ? 'WHINNY DELIVERED. Windows rattled romantically.'
        : 'TRICYCLE LAP COMPLETE. Bell rung. Dignity optional, sparkle mandatory.';
      const adv = api.advance();
      return adv || emit({ type: st.id, text: `${verb} (${state[bucket].length}/${st.goal}) ${api.bark(hash(spot.id))}` });
    },
    // TRICYCLE swipe: 'wheelie' = like, 'pass' = pass.
    swipe(profileId, dir) {
      const p = PROFILES.find((q) => q.id === profileId);
      if (!p || state.swipes[profileId]) return null;
      state.swipes[profileId] = dir;
      let matched = false;
      if (dir === 'wheelie' && p.likesYou) { matched = true; state.matches.push(profileId); state.chats[profileId] = 0; }
      save();
      const adv = matched ? api.advance() : null;
      return emit({ type: matched ? 'match' : 'swipe', profile: p, matched,
        text: matched ? `💘 IT'S A MATCH with ${p.name}! ${p.chat[0]}`
          : dir === 'wheelie' ? `${p.name} is reviewing your fractions. The sparkle is under peer review.`
          : `Passed on ${p.name}. The tricycle rolls on.` , advance: adv });
    },
    nextProfile() { return PROFILES.find((p) => !state.swipes[p.id]) || null; },
    chatReply(profileId) {
      const p = PROFILES.find((q) => q.id === profileId);
      if (!p || !state.matches.includes(profileId)) return null;
      const i = Math.min(state.chats[profileId] || 0, p.chat.length - 1);
      state.chats[profileId] = i + 1; save();
      return emit({ type: 'chat', profile: p, text: `${p.name.split(',')[0]}: ${p.chat[i]}` });
    },
    // ---- drawing (procedural, swap-point free) ----
    draw(ctx, camera) {
      for (const s of spots) {
        const sx = s.x - camera.x, sy = s.y - camera.y;
        if (sx < -120 || sy < -120 || sx > (camera.width || 960) + 120 || sy > (camera.height || 540) + 120) continue;
        const up = state.plastered.includes(s.id);
        ctx.save();
        ctx.fillStyle = up ? '#ff2e9a' : 'rgba(255,46,154,0.25)';
        ctx.fillRect(sx - 26, sy - 64, 52, 68);
        ctx.strokeStyle = '#fff'; ctx.strokeRect(sx - 26, sy - 64, 52, 68);
        drawStickPony(ctx, sx, sy - 38, 1);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
        ctx.fillText(up ? 'WHINNY!' : 'POSTER?', sx, sy - 2);
        ctx.restore();
      }
    },
    drawTicker(ctx, w, h, tSec) {
      const line = api.tickerAt(tSec);
      const off = (tSec * 90) % (line.length * 8 + w);
      ctx.save();
      ctx.fillStyle = 'rgba(10,0,20,0.85)'; ctx.fillRect(0, h - 26, w, 26);
      ctx.fillStyle = '#ff2e9a'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
      ctx.fillText(line, w - off, h - 8);
      ctx.restore();
    },
    drawCard(ctx, w, h) {
      if (state.card < 0) return;
      const c = CUTSCENE_CARDS[state.card];
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ff2e9a'; ctx.lineWidth = 3;
      ctx.strokeRect(w / 2 - 260, h / 2 - 150, 520, 300);
      ctx.fillStyle = '#111'; ctx.fillRect(w / 2 - 260, h / 2 - 150, 520, 300);
      drawStickPony(ctx, w / 2, h / 2 - 30, 3.2);
      ctx.fillStyle = '#ff2e9a'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
      ctx.fillText(c.title, w / 2, h / 2 + 70);
      ctx.fillStyle = '#fff'; ctx.font = '14px monospace';
      ctx.fillText(c.line, w / 2, h / 2 + 100);
      ctx.fillStyle = '#aaa'; ctx.font = '11px monospace';
      ctx.fillText('Y — continue being cringe', w / 2, h / 2 + 132);
      ctx.restore();
    },
    // TRICYCLE phone overlay (DOM; no-op headless).
    openApp(onEventCb) {
      if (typeof document === 'undefined' || !document.body?.appendChild) return false;
      api.closeApp();
      const el = document.createElement('div');
      el.id = 'tricycle-app';
      el.style.cssText = 'position:fixed;inset:0;background:rgba(10,0,20,.92);z-index:9999;display:flex;align-items:center;justify-content:center;font-family:monospace;color:#fff';
      document.body.appendChild(el); api.open = true;
      const render = (msg = '') => {
        const p = api.nextProfile();
        const matches = state.matches.map((id) => PROFILES.find((q) => q.id === id)?.name).filter(Boolean);
        el.innerHTML = `<div style="width:min(430px,92vw);border:3px solid #ff2e9a;padding:18px;background:#16001f">
          <div style="color:#ff2e9a;font-weight:bold;font-size:22px">🚲 TRICYCLE</div>
          <div style="opacity:.8;font-size:12px">Tinder, but just for ${HERO.name}. ${HERO.fractions}.</div>
          ${p ? `<h3>${p.name}</h3><p>${p.vibe}</p><p><i>"${p.prompt}"</i></p>
            <button id="tri-pass" style="padding:12px 18px">✖ PASS</button>
            <button id="tri-like" style="padding:12px 18px;background:#ff2e9a;color:#fff;font-weight:bold">💘 WHEELIE</button>`
          : '<p>No more profiles. The whole city has seen the campaign. As intended.</p>'}
          <p style="color:#ffd7ef">${msg}</p>
          <p style="font-size:12px">Matches: ${matches.join(' · ') || 'none yet — whinny harder'}</p>
          ${state.matches.map((id) => `<button data-chat="${id}" style="margin:2px">💬 ${PROFILES.find((q) => q.id === id).name.split(',')[0]}</button>`).join('')}
          <div><button id="tri-close" style="margin-top:10px;padding:10px 16px">CLOSE (Y)</button></div></div>`;
        el.querySelector('#tri-close').onclick = () => api.closeApp();
        if (p) {
          el.querySelector('#tri-pass').onclick = () => { const e = api.swipe(p.id, 'pass'); onEventCb?.(e); render(e?.text); };
          el.querySelector('#tri-like').onclick = () => { const e = api.swipe(p.id, 'wheelie'); onEventCb?.(e); render(e?.text); };
        }
        el.querySelectorAll('[data-chat]').forEach((b) => { b.onclick = () => { const e = api.chatReply(b.dataset.chat); onEventCb?.(e); render(e?.text); }; });
      };
      render(state.done ? 'The city knows. 🏆' : '');
      return true;
    },
    closeApp() {
      api.open = false;
      if (typeof document !== 'undefined') document.getElementById?.('tricycle-app')?.remove?.();
    },
    dismissCard() { if (state.card >= 0) { state.card = -1; save(); return true; } return false; },
  };
  return api;
}

// Stick pony on a tricycle: circle head, line body, three wheels,
// maximum elbows. Joe Cartoon would approve. Probably.
export function drawStickPony(ctx, cx, cy, s = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  const line = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
  // tricycle: two back wheels, one front, frame
  for (const [wx, wy, r] of [[-16, 16, 7], [2, 18, 7], [20, 14, 9]]) {
    ctx.beginPath(); ctx.arc(wx, wy, r, 0, Math.PI * 2); ctx.stroke();
  }
  line(-16, 16, 0, 2); line(0, 2, 20, 14); line(20, 14, 14, -8); // frame + fork
  line(-6, 0, 4, 0); // seat
  // pony: body, neck, head, ear, legs to pedals, tail, mane sparkles
  line(-8, -12, 10, -14); line(10, -14, 18, -26);
  ctx.beginPath(); ctx.arc(21, -28, 6, 0, Math.PI * 2); ctx.stroke();
  line(18, -33, 16, -40); line(25, -24, 30, -22); // ear + snout
  line(-2, -12, 2, 8); line(6, -13, 12, 6); // legs
  line(-8, -12, -18, -4); // tail
  line(2, -16, -4, -26); // arm waving, cringe-max
  ctx.fillStyle = '#ffe600';
  for (const [gx, gy] of [[-14, -30], [8, -38], [28, -40], [-2, -44]]) {
    ctx.beginPath(); ctx.arc(gx, gy, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
