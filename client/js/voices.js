// VOICES — generated literal talking voices for everyone (2026-12-31).
// Web Speech API TTS, per-character pitch/rate/voice selection.
// No recording of real people, no cloned voices: every voice is the
// browser's own synthetic TTS (or gibberish blips when TTS absent),
// shaped per fictional character. Subtitles always available.
//
// Pure core (profiles, queue, dedupe) + injected synth/audio so node
// tests drive it headless. Browser adapter at bottom wires DOM
// subtitle overlay; main.js feeds dialogue nodes + bark events.

export const VOICE_PREFS_KEY = 'skidz.voices.v1';

// Named cast: pitch 0.5..2, rate 0.5..2, hint = preferred system-voice
// name fragments (best-effort; pitch/rate carry identity if absent).
export const CAST_VOICES = {
  'miss-information-boots': { name: 'Miss Information Boots', pitch: 1.15, rate: 0.92, hint: ['zira', 'samantha', 'female', 'aria'], blip: 620 },
  boots: { name: 'Miss Information Boots', pitch: 1.15, rate: 0.92, hint: ['zira', 'samantha', 'female', 'aria'], blip: 620 },
  'hobo-cop': { name: 'Hobo Cop', pitch: 0.62, rate: 0.86, hint: ['david', 'daniel', 'male', 'george'], blip: 180 },
  'sparkle-pony-cop': { name: 'Sparkle Pony Cop', pitch: 1.55, rate: 1.08, hint: ['samantha', 'zira', 'female', 'jenny'], blip: 880 },
  'metal-sparkle-rider': { name: 'Metal Sparkle Pony', pitch: 1.35, rate: 1.18, hint: ['jenny', 'aria', 'female'], blip: 990 },
  'sparkle-pony': { name: 'Metal Sparkle Pony', pitch: 1.35, rate: 1.18, hint: ['jenny', 'aria', 'female'], blip: 990 },
  // Balmoral cast (fictional adults)
  'velvet-val': { name: 'Velvet Val', pitch: 0.92, rate: 0.88, hint: ['aria', 'female'], blip: 520 },
  'cherry-bomb': { name: 'Cherry Bomb', pitch: 1.42, rate: 1.22, hint: ['jenny', 'female'], blip: 840 },
  'madame-midnight': { name: 'Madame Midnight', pitch: 0.78, rate: 0.82, hint: ['zira', 'female'], blip: 440 },
  'sugar-rush': { name: 'Sugar Rush', pitch: 1.65, rate: 1.32, hint: ['samantha', 'female'], blip: 1020 },
  'ruby-rocket': { name: 'Ruby Rocket', pitch: 1.25, rate: 1.12, hint: ['aria', 'female'], blip: 760 },
  'holly-wood': { name: 'Holly Wood', pitch: 1.08, rate: 0.98, hint: ['jenny', 'female'], blip: 660 },
  'big-dee': { name: 'Big Dee', pitch: 0.55, rate: 0.84, hint: ['david', 'male'], blip: 150 },
  'marla-pour': { name: 'Marla Pour', pitch: 1.0, rate: 0.9, hint: ['zira', 'female'], blip: 560 },
  'dj-pantydrop': { name: 'DJ Pantydrop', pitch: 0.85, rate: 1.28, hint: ['daniel', 'male'], blip: 380 },
  'coats-mcgee': { name: 'Coats McGee', pitch: 1.18, rate: 0.94, hint: ['samantha', 'female'], blip: 640 },
  'regular-ron': { name: 'Regular Ron', pitch: 0.72, rate: 0.9, hint: ['george', 'male'], blip: 230 },
  'trixie-taxi': { name: 'Trixie Taxi', pitch: 1.32, rate: 1.16, hint: ['aria', 'female'], blip: 800 },
  // person-type aliases for balmoral herd bodies
  'balmoral-dancer': { name: 'Balmoral Dancer', pitch: 1.2, rate: 1.05, hint: ['aria', 'female'], blip: 720 },
  'balmoral-bouncer': { name: 'Balmoral Bouncer', pitch: 0.58, rate: 0.85, hint: ['david', 'male'], blip: 160 },
  'balmoral-bartender': { name: 'Balmoral Bartender', pitch: 1.0, rate: 0.92, hint: ['zira', 'female'], blip: 560 },
  'balmoral-dj': { name: 'Balmoral DJ', pitch: 0.85, rate: 1.25, hint: ['daniel', 'male'], blip: 380 },
  'balmoral-coatcheck': { name: 'Coat Check', pitch: 1.18, rate: 0.95, hint: ['samantha', 'female'], blip: 640 },
  'balmoral-regular': { name: 'Balmoral Regular', pitch: 0.75, rate: 0.92, hint: ['george', 'male'], blip: 240 },
  narrator: { name: 'The Block', pitch: 0.9, rate: 0.95, hint: [], blip: 420 },
  player: { name: 'You', pitch: 1.0, rate: 1.05, hint: [], blip: 500 },
};

// Category bases for the 87 person-types: everyone talks, nobody clones.
const CATEGORY_VOICE = {
  resident: [0.95, 0.95], worker: [0.9, 1.02], visitor: [1.1, 1.05],
  nightlife: [1.2, 1.1], outreach: [1.05, 0.92], transit: [0.95, 1.0],
  market: [1.0, 1.08], active: [1.05, 1.15], family: [1.1, 0.98],
  health: [1.05, 0.9], student: [1.2, 1.12], artist: [1.1, 1.0],
  authority: [0.7, 0.9], street: [0.85, 1.0], faith: [0.9, 0.85], youth: [1.45, 1.18],
};

function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// Deterministic per-id profile: same person-type, same voice, every run.
export function voiceFor(id, category = null) {
  const key = String(id || 'narrator').toLowerCase().replace(/[\s_]+/g, '-');
  if (CAST_VOICES[key]) return { id: key, ...CAST_VOICES[key] };
  const h = hash(key);
  const [bp, br] = CATEGORY_VOICE[category] || [1.0, 1.0];
  const pitch = Math.max(0.5, Math.min(2, bp + ((h % 41) - 20) / 100));
  const rate = Math.max(0.6, Math.min(1.6, br + (((h >> 8) % 31) - 15) / 100));
  return { id: key, name: key.replace(/-/g, ' '), pitch: +pitch.toFixed(2), rate: +rate.toFixed(2), hint: [], blip: 300 + (h % 600) };
}

export function cleanForSpeech(text, speakerName = '') {
  let t = String(text || '')
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, ' ')
    .replace(/[*_#>`~]/g, '')
    .replace(/\s+/g, ' ').trim();
  // Strip "Name:" bark prefix so they don't announce themselves twice.
  const m = t.match(/^([A-Za-z][A-Za-z .'-]{1,32}):\s+(.*)$/);
  if (m && (!speakerName || m[1].toLowerCase().includes(speakerName.split(' ')[0].toLowerCase()))) t = m[2];
  return t.slice(0, 280);
}

export function pickSystemVoice(voices, profile) {
  if (!voices?.length) return null;
  const en = voices.filter((v) => /^en/i.test(v.lang || ''));
  const pool = en.length ? en : voices;
  for (const hint of profile.hint || []) {
    const hit = pool.find((v) => (v.name || '').toLowerCase().includes(hint));
    if (hit) return hit;
  }
  // Stable spread across installed voices by character hash.
  return pool[hash(profile.id) % pool.length];
}

export function createVoices(opts = {}) {
  const synth = opts.synth !== undefined ? opts.synth
    : (typeof window !== 'undefined' ? window.speechSynthesis : null);
  const makeUtterance = opts.makeUtterance
    || ((text) => (typeof SpeechSynthesisUtterance !== 'undefined' ? new SpeechSynthesisUtterance(text) : { text }));
  const audioCtx = opts.audioContext || null; // () => AudioContext, for blips
  const storage = opts.storage || null;
  const onSubtitle = opts.onSubtitle || null;
  const now = opts.now || (() => Date.now());

  let prefs = { enabled: true, subtitles: true, mode: 'auto' }; // auto|tts|blips|off
  try { const raw = storage?.getItem(VOICE_PREFS_KEY); if (raw) prefs = { ...prefs, ...JSON.parse(raw) }; } catch { /* session prefs */ }
  const persist = () => { try { storage?.setItem(VOICE_PREFS_KEY, JSON.stringify(prefs)); } catch { /* never break talk */ } };

  const queue = [];
  const recent = new Map(); // speaker|text -> ts, dedupe barks
  let speaking = null;
  const stats = { spoken: 0, blipped: 0, subtitled: 0, deduped: 0, dropped: 0 };

  function subtitle(profile, text) {
    stats.subtitled += 1;
    if (prefs.subtitles && onSubtitle) onSubtitle({ speaker: profile.name, text, id: profile.id });
  }

  function blips(profile, text) {
    // Gibberish blips: Animal-Crossing-ish syllable chirps, pitch = character.
    stats.blipped += 1;
    const ctx = audioCtx?.();
    if (!ctx) return false;
    const syllables = Math.max(2, Math.min(24, Math.round(text.split(/\s+/).length * 1.6)));
    let t = ctx.currentTime + 0.02;
    for (let i = 0; i < syllables; i++) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = profile.blip * (0.9 + ((hash(text + i) % 30) / 100));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.08);
      t += 0.085 / profile.rate;
    }
    return true;
  }

  function pump() {
    if (speaking || !queue.length) return;
    const item = queue.shift();
    speaking = item;
    const done = () => { speaking = null; pump(); };
    const useTts = prefs.mode !== 'blips' && synth && typeof synth.speak === 'function';
    if (useTts) {
      try {
        const u = makeUtterance(item.text);
        u.pitch = item.profile.pitch; u.rate = item.profile.rate; u.volume = 0.9;
        const v = pickSystemVoice(synth.getVoices ? synth.getVoices() : [], item.profile);
        if (v) u.voice = v;
        u.onend = done; u.onerror = () => { blips(item.profile, item.text); done(); };
        stats.spoken += 1;
        synth.speak(u);
        // Safety: some engines never fire onend headless.
        if (opts.safetyMs !== 0) setTimeout(() => { if (speaking === item) done(); }, opts.safetyMs ?? 15000);
        return;
      } catch { /* fall through to blips */ }
    }
    blips(item.profile, item.text);
    setTimeout(done, Math.min(2500, 300 + item.text.length * 28));
  }

  function speak(text, o = {}) {
    const profile = o.profile || voiceFor(o.speaker || o.id || 'narrator', o.category);
    const clean = cleanForSpeech(text, profile.name);
    if (!clean) return false;
    subtitle(profile, clean);
    if (!prefs.enabled || prefs.mode === 'off') return false;
    const key = `${profile.id}|${clean}`;
    if (now() - (recent.get(key) || 0) < (o.dedupeMs ?? 20000)) { stats.deduped += 1; return false; }
    recent.set(key, now());
    if (o.interrupt) { queue.length = 0; try { synth?.cancel?.(); } catch { /* noop */ } speaking = null; }
    if (queue.length >= 3 && !o.priority) { stats.dropped += 1; return false; }
    queue.push({ text: clean, profile });
    pump();
    return true;
  }

  return {
    speak,
    bark: (body, text) => speak(text ?? body?.bark, {
      speaker: body?.personType || body?.type || body?.id || 'narrator',
      category: body?.category || null,
    }),
    toggle() { prefs.enabled = !prefs.enabled; if (!prefs.enabled) { queue.length = 0; try { synth?.cancel?.(); } catch { /* noop */ } speaking = null; } persist(); return prefs.enabled; },
    setMode(mode) { if (['auto', 'tts', 'blips', 'off'].includes(mode)) { prefs.mode = mode; persist(); } return prefs.mode; },
    setSubtitles(on) { prefs.subtitles = !!on; persist(); return prefs.subtitles; },
    prefs: () => ({ ...prefs }),
    stats: () => ({ ...stats, queued: queue.length, speaking: speaking?.profile.id || null, ttsAvailable: !!(synth && synth.speak) }),
    voiceFor, cast: CAST_VOICES,
  };
}

// Browser subtitle overlay: bottom-centre, speaker-coloured, auto-fade.
export function mountSubtitles(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.body) return null;
  const el = doc.createElement('div');
  el.id = 'skidz-subtitles';
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:12%;max-width:min(92vw,720px);'
    + 'background:rgba(10,8,14,.82);color:#fff;padding:8px 14px;border-radius:10px;'
    + 'font:600 16px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none;z-index:60;opacity:0;transition:opacity .18s';
  doc.body.appendChild(el);
  let timer = null;
  return ({ speaker, text }) => {
    el.textContent = `${speaker}: ${text}`;
    el.style.opacity = '1';
    clearTimeout(timer);
    timer = setTimeout(() => { el.style.opacity = '0'; }, Math.min(7000, 1800 + text.length * 55));
  };
}
