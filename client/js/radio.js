// RADIOS — switchable in-game stations, procedural WebAudio beds
// + speechSynthesis DJ (no audio files: the old generated
// soundtrack was removed on Zack's order 2026-11-24; these are
// live-synthesized beds, not that soundtrack coming back).
//
// Stations: OFF · pAIrate (Julie's rules) · DTES TALK ·
// TRANSIT SCANNER · BALMORAL FM · NYE COUNTDOWN.
// Keys: N next station · Shift+N prev · -/= volume ·
// Shift+V DJ voice on/off. U mute (AudioSFX) also silences radio. N = station only.
//
// pAIrate rotation (Julie's rules, exact): "Laundry Day Riot"
// after every 4 songs, Tay comments after every 7th song, a
// fake commercial after every 3rd song. Songs are the counter;
// inserts queue in order commercial -> laundry -> Tay when
// several land on the same song boundary.

export const STATIONS = [
  { id: 'off', name: 'RADIO OFF', freq: '—', color: '#888', bpm: 0, root: 0, mode: [], wave: 'sine', djPitch: 1, djRate: 1 },
  { id: 'pairate', name: 'pAIrate RADIO', freq: '88.8', color: '#ff4fd8', bpm: 132, root: 220, mode: [0, 3, 5, 7, 10], wave: 'sawtooth', djPitch: 1.15, djRate: 1.05 },
  { id: 'talk', name: 'DTES TALK', freq: '101.1', color: '#ffd23f', bpm: 72, root: 147, mode: [0, 2, 4, 7, 9], wave: 'triangle', djPitch: 0.85, djRate: 0.95 },
  { id: 'transit', name: 'TRANSIT SCANNER', freq: '462.6', color: '#4fd8ff', bpm: 96, root: 330, mode: [0, 5, 7, 12], wave: 'square', djPitch: 0.7, djRate: 1.1 },
  { id: 'balmoral', name: 'BALMORAL FM', freq: '69.9', color: '#ff7a59', bpm: 104, root: 196, mode: [0, 3, 7, 10, 14], wave: 'triangle', djPitch: 1.3, djRate: 0.98 },
  { id: 'nye', name: 'NYE COUNTDOWN', freq: '2027', color: '#b6ff4f', bpm: 128, root: 262, mode: [0, 4, 7, 11, 12], wave: 'sawtooth', djPitch: 1.0, djRate: 1.12 },
];

const SONGS = [
  'Dumpster Serenade', 'Cheque Day Waltz', 'SRO Stairwell Echo',
  'Hastings Raincoat', 'Pigeon Parliament', 'Bus Transfer Blues',
  'Alley Cat Anthem', 'Neon No Vacancy', 'Granville Drift',
  'Soup Kitchen Samba', 'Skytrain Window', 'Last Call Lullaby',
];
const COMMERCIALS = [
  'FAKE AD: Honest Ed\'s Umbrella Emporium — now with 40% less umbrella!',
  'FAKE AD: Try new Invisible Soup. Tastes like nothing. Costs double!',
  'FAKE AD: Rent-A-Pigeon. He judges you, but punctually.',
  'FAKE AD: Deluxe Cardboard — now waterproof-ish. Ish sold separately.',
];
const TAY = [
  'Tay here. Listener, I saw what you did at that crosswalk. Iconic.',
  'Tay checking in: you are doing great, statistically improbable, but great.',
  'This is Tay. Hydrate. Tip your busker. That is the whole forecast.',
  'Tay again. The pigeons have unionized and they demand your respect.',
];
const TALK = [
  'Caller, you are on DTES Talk. The line is open and so is the alley.',
  'Weather: rain, with a chance of more rain wearing a hat.',
  'Traffic: Hastings is a river, Main is a suggestion, Gore is a vibe.',
  'Lost and found: one glove, one dignity, both near Oppenheimer.',
];
const SCANNER = [
  'Unit 14, R5 Hastings eastbound, two minutes late and proud of it.',
  'SkyTrain Expo Line: doors closing, dignity optional.',
  'Bus 16 to 29th Avenue, standing room only, sit if you dare.',
  'SeaBus departing Waterfront. Seagulls have right of way.',
];
const BALMORAL = [
  'Balmoral FM: tip like rent is due, because it is, darling.',
  'Hands in your own postal code, hearts on the dance floor.',
  'Velvet Val at midnight. Big Dee at the door. Manners mandatory.',
  'Walk her home safe. That is the whole love song.',
];
const NYE = [
  'Countdown check: the city is warming up its confetti arm.',
  'Free transit tonight. The buses are the real party bus.',
  'Last SkyTrain 02:16. Plan your legend accordingly.',
  'Glitter forecast: scattered neigh, heavy at midnight.',
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pure rotation engine — node-testable, no DOM/audio.
export function createRotation(stationId = 'pairate', seed = 888) {
  const rng = mulberry32(seed);
  let songCount = 0;
  let queue = [];
  let songIdx = Math.floor(rng() * SONGS.length);
  let adIdx = 0, tayIdx = 0, talkIdx = 0;
  const pick = (arr, i) => arr[i % arr.length];

  function nextSong() {
    songCount += 1;
    const title = pick(SONGS, songIdx++);
    const item = { type: 'song', title, songNumber: songCount, seconds: 24 };
    if (stationId === 'pairate') {
      if (songCount % 3 === 0) queue.push({ type: 'commercial', title: pick(COMMERCIALS, adIdx++), seconds: 8 });
      if (songCount % 4 === 0) queue.push({ type: 'laundry', title: 'Laundry Day Riot', seconds: 24 });
      if (songCount % 7 === 0) queue.push({ type: 'tay', title: pick(TAY, tayIdx++), seconds: 8 });
    }
    return item;
  }

  return {
    stationId,
    get songCount() { return songCount; },
    get queued() { return queue.length; },
    next() {
      if (queue.length) return queue.shift();
      if (stationId === 'pairate' || stationId === 'balmoral' || stationId === 'nye') {
        // Talk breaks between songs on the music stations.
        if (songCount > 0 && stationId !== 'pairate' && songCount % 2 === 0 && !this._talked) {
          this._talked = true;
          const pool = stationId === 'balmoral' ? BALMORAL : NYE;
          return { type: 'dj', title: pick(pool, talkIdx++), seconds: 8 };
        }
        this._talked = false;
        return nextSong();
      }
      const pool = stationId === 'transit' ? SCANNER : TALK;
      return { type: stationId === 'transit' ? 'scanner' : 'talk', title: pick(pool, talkIdx++), seconds: 10 };
    },
  };
}

export function nyeCountdown(hourFloat) {
  // Seconds of game-clock to midnight; hour 23.5 -> 1800.
  const h = ((hourFloat % 24) + 24) % 24;
  return Math.round((24 - h) * 3600) % 86400;
}

const PREFS_KEY = 'skidz.radio.v1';

export function createRadio(opts = {}) {
  const storage = opts.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  const isMuted = opts.isMuted ?? (() => false);
  let stationIdx = 1; // pAIrate on by default once unlocked by a keypress
  let volume = 0.5;
  let voiceOn = true;
  try {
    const p = JSON.parse(storage?.getItem(PREFS_KEY) || 'null');
    if (p) {
      const i = STATIONS.findIndex((s) => s.id === p.station);
      if (i >= 0) stationIdx = i;
      if (Number.isFinite(p.volume)) volume = Math.max(0, Math.min(1, p.volume));
      voiceOn = p.voiceOn !== false;
    }
  } catch { /* session-only */ }
  const persist = () => {
    try { storage?.setItem(PREFS_KEY, JSON.stringify({ station: STATIONS[stationIdx].id, volume, voiceOn })); } catch { /* never break play */ }
  };

  let rotation = createRotation(STATIONS[stationIdx].id);
  let current = null;
  let itemLeft = 0;
  let cardUntil = 0;
  let ctx = null, master = null, stepTimer = 0, step = 0;
  const rng = mulberry32(2027);

  function ensureCtx() {
    if (ctx || typeof AudioContext === 'undefined') return ctx;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = volume * 0.16;
    master.connect(ctx.destination);
    return ctx;
  }
  function blip(freq, dur, type, gain, when = 0) {
    if (!ctx || !master) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    const t = ctx.currentTime + when;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noiseHat(dur = 0.04, gain = 0.05) {
    if (!ctx || !master) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (rng() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }

  function speak(text) {
    if (!voiceOn || isMuted() || typeof speechSynthesis === 'undefined') return false;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/^FAKE AD: /, ''));
      u.pitch = STATIONS[stationIdx].djPitch;
      u.rate = STATIONS[stationIdx].djRate;
      u.volume = Math.min(1, volume + 0.3);
      speechSynthesis.speak(u);
      return true;
    } catch { return false; }
  }

  function advance() {
    current = rotation.next();
    itemLeft = current.seconds;
    if (current.type !== 'song' && current.type !== 'laundry') speak(current.title);
    else if (current.type === 'laundry') speak('Laundry Day Riot!');
    return current;
  }

  function setStation(idx, announce = true) {
    stationIdx = ((idx % STATIONS.length) + STATIONS.length) % STATIONS.length;
    rotation = createRotation(STATIONS[stationIdx].id);
    current = null; itemLeft = 0; step = 0;
    cardUntil = performance.now() / 1000 + 3.5;
    persist();
    if (STATIONS[stationIdx].id === 'off') {
      try { speechSynthesis?.cancel(); } catch { /* noop */ }
    } else {
      ensureCtx(); ctx?.resume?.();
      if (announce) speak(STATIONS[stationIdx].name);
      advance();
    }
    return STATIONS[stationIdx];
  }

  // Own key handling so input.js stays untouched (concurrent lanes).
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyN') setStation(stationIdx + (e.shiftKey ? -1 : 1));
      else if (e.code === 'Minus') setVolume(volume - 0.1);
      else if (e.code === 'Equal') setVolume(volume + 0.1);
      else if (e.code === 'KeyV' && e.shiftKey) { voiceOn = !voiceOn; persist(); cardUntil = performance.now() / 1000 + 2; }
    }, { passive: true });
  }
  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
    if (master) master.gain.value = volume * 0.16;
    cardUntil = performance.now() / 1000 + 2;
    persist();
    return volume;
  }

  return {
    stations: STATIONS,
    get station() { return STATIONS[stationIdx]; },
    get current() { return current; },
    get volume() { return volume; },
    get voiceOn() { return voiceOn; },
    next: () => setStation(stationIdx + 1),
    prev: () => setStation(stationIdx - 1),
    setStationById(id) { const i = STATIONS.findIndex((s) => s.id === id); return i >= 0 ? setStation(i) : null; },
    setVolume,
    toggleVoice() { voiceOn = !voiceOn; persist(); return voiceOn; },
    update(dt, hourFloat = 22) {
      const st = STATIONS[stationIdx];
      if (st.id === 'off' || isMuted()) return null;
      if (!current) advance();
      itemLeft -= dt;
      if (itemLeft <= 0) advance();
      // Procedural bed: bass on beats, arp offbeats, hat 8ths.
      if (ctx && master) {
        master.gain.value = volume * 0.16;
        stepTimer -= dt;
        const stepDur = 60 / st.bpm / 2;
        if (stepTimer <= 0) {
          stepTimer = stepDur;
          const semi = st.mode[step % st.mode.length];
          const freq = st.root * Math.pow(2, semi / 12);
          if (step % 4 === 0) blip(st.root / 2, stepDur * 1.8, 'sine', 0.5);
          if (step % 2 === 1) blip(freq * 2, stepDur * 0.9, st.wave, 0.12);
          if (st.id === 'transit' && step % 16 === 0) blip(1568, 0.12, 'sine', 0.2);
          noiseHat(0.03, step % 4 === 2 ? 0.08 : 0.03);
          step += 1;
        }
      }
      return current;
    },
    draw(ctx2, w, h, nowSec, hourFloat = 22) {
      const st = STATIONS[stationIdx];
      if (nowSec > cardUntil && st.id === 'off') return;
      const label = st.id === 'off' ? '📻 RADIO OFF · N' :
        `📻 ${st.freq} ${st.name} · ${current ? current.title : ''}` +
        (st.id === 'nye' ? ` · T-${Math.floor(nyeCountdown(hourFloat) / 60)}m` : '') +
        ` · vol ${Math.round(volume * 10)}${voiceOn ? '' : ' · DJ muted'}`;
      ctx2.save();
      ctx2.font = 'bold 11px monospace';
      const tw = Math.min(w - 16, ctx2.measureText(label).width + 16);
      ctx2.fillStyle = 'rgba(10,12,14,0.72)';
      ctx2.fillRect(8, h - 34, tw, 22);
      ctx2.fillStyle = st.color;
      ctx2.fillRect(8, h - 34, 4, 22);
      ctx2.fillStyle = '#fff';
      ctx2.textAlign = 'left';
      ctx2.fillText(label.slice(0, 72), 18, h - 19);
      ctx2.restore();
    },
    status() {
      return { station: STATIONS[stationIdx].id, current, volume, voiceOn, songCount: rotation.songCount };
    },
  };
}
