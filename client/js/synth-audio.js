// synth-audio.js — procedural WebAudio SFX + music, zero samples.
// Zack order 2026-12-31: music, sound effects, generated — this
// supersedes the 2026-11-24 soundtrack removal for NEW procedural
// music (old loops stay archived). No external/copyrighted audio:
// every sound is oscillators + filtered noise synthesized live.
// Pure data + injectable AudioContext so node tests can verify
// recipes, scenes, scheduling without a browser.

// ---------- SFX recipes ----------
// kind: tone (osc sweep) | noise (filtered burst) | seq (notes)
export const SFX_RECIPES = {
  swing:        { kind: 'noise', dur: 0.16, filter: [900, 2400], q: 6, gain: 0.25 },
  combat_hit:   { kind: 'noise', dur: 0.12, filter: [300, 90], q: 1, gain: 0.5, tone: [140, 60] },
  combat_heavy: { kind: 'noise', dur: 0.22, filter: [220, 55], q: 1, gain: 0.7, tone: [95, 40] },
  combat_stab:  { kind: 'noise', dur: 0.1, filter: [2600, 700], q: 3, gain: 0.4, tone: [700, 180] },
  combat_kill:  { kind: 'seq', notes: [[392, 0], [523, 0.09], [659, 0.18]], dur: 0.16, wave: 'square', gain: 0.22 },
  hurt:         { kind: 'tone', wave: 'sawtooth', freq: [220, 110], dur: 0.18, gain: 0.3 },
  spray:        { kind: 'noise', dur: 0.35, filter: [5200, 4200], q: 0.7, gain: 0.16 },
  whinny:       { kind: 'tone', wave: 'sawtooth', freq: [880, 1320, 990, 1480, 740], dur: 0.55, gain: 0.2, vibrato: 28 },
  stamp:        { kind: 'noise', dur: 0.14, filter: [500, 120], q: 2, gain: 0.65, tone: [180, 70] },
  coin:         { kind: 'seq', notes: [[988, 0], [1319, 0.06]], dur: 0.14, wave: 'square', gain: 0.18 },
  footstep:     { kind: 'noise', dur: 0.07, filter: [420, 180], q: 1, gain: 0.12 },
  bus_brake:    { kind: 'noise', dur: 0.7, filter: [3400, 2600], q: 14, gain: 0.14 },
  bus_door:     { kind: 'noise', dur: 0.4, filter: [1800, 900], q: 2, gain: 0.16 },
  rain:         { kind: 'noise', dur: 1.2, filter: [1400, 1100], q: 0.4, gain: 0.07 },
  crowd:        { kind: 'noise', dur: 1.0, filter: [650, 500], q: 0.6, gain: 0.09 },
  pickup:       { kind: 'seq', notes: [[659, 0], [880, 0.07]], dur: 0.12, wave: 'triangle', gain: 0.25 },
  break:        { kind: 'noise', dur: 0.25, filter: [3000, 500], q: 1, gain: 0.4 },
  throw:        { kind: 'noise', dur: 0.2, filter: [700, 1900], q: 7, gain: 0.2 },
  bottle_break: { kind: 'noise', dur: 0.3, filter: [4200, 900], q: 2, gain: 0.45 },
  levelup:      { kind: 'seq', notes: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3]], dur: 0.22, wave: 'square', gain: 0.2 },
  quest:        { kind: 'seq', notes: [[784, 0], [1047, 0.12]], dur: 0.25, wave: 'triangle', gain: 0.25 },
  death:        { kind: 'seq', notes: [[392, 0], [370, 0.22], [349, 0.44], [311, 0.66]], dur: 0.4, wave: 'sawtooth', gain: 0.2 },
  respawn:      { kind: 'seq', notes: [[262, 0], [392, 0.12], [523, 0.24]], dur: 0.25, wave: 'triangle', gain: 0.25 },
  tag_complete: { kind: 'seq', notes: [[587, 0], [880, 0.09], [1175, 0.18]], dur: 0.2, wave: 'square', gain: 0.2 },
  heat_up:      { kind: 'seq', notes: [[440, 0], [440, 0.14], [554, 0.28]], dur: 0.16, wave: 'square', gain: 0.22 },
  deescalate:   { kind: 'seq', notes: [[880, 0], [659, 0.14], [523, 0.28]], dur: 0.3, wave: 'sine', gain: 0.25 },
  glitter:      { kind: 'seq', notes: [[1568, 0], [2093, 0.06], [2637, 0.12], [2093, 0.18]], dur: 0.16, wave: 'sine', gain: 0.16 },
  bell:         { kind: 'tone', wave: 'sine', freq: [1568, 1560], dur: 0.6, gain: 0.25 },
  ui_move:      { kind: 'tone', wave: 'square', freq: [660, 660], dur: 0.05, gain: 0.1 },
  ui_select:    { kind: 'seq', notes: [[880, 0], [1320, 0.05]], dur: 0.1, wave: 'square', gain: 0.14 },
  pigeon:       { kind: 'tone', wave: 'sine', freq: [520, 430, 520, 430], dur: 0.32, gain: 0.14 },
  siren_far:    { kind: 'tone', wave: 'triangle', freq: [700, 950, 700, 950], dur: 1.1, gain: 0.06 },
};

// ---------- music scenes ----------
// 16-step patterns, semitone offsets from root (null = rest).
// Funk basslines + chiptune lead + hat/kick noise drums.
const P = (s) => s.split(' ').map((t) => (t === '.' ? null : Number(t)));
export const MUSIC_SCENES = {
  'dtes-day':   { bpm: 96,  root: 55,  wave: 'triangle', bass: P('0 . . 0 . . 3 . 0 . . 0 5 . 3 .'), lead: P('12 . . . 15 . 12 . . . 10 . 12 . . .'), hat: 2, kick: [0, 8] },
  'dtes-night': { bpm: 82,  root: 49,  wave: 'sine',     bass: P('0 . . . . . 0 . . . 3 . . . . .'), lead: P('. . 12 . . . . 10 . . . . 8 . . .'), hat: 4, kick: [0] },
  gastown:      { bpm: 104, root: 62,  wave: 'triangle', bass: P('0 . 7 . 0 . 7 . 5 . 7 . 3 . 5 .'), lead: P('12 . 16 . 19 . 16 . 12 . . . 14 . . .'), hat: 2, kick: [0, 8] },
  chinatown:    { bpm: 92,  root: 59,  wave: 'sine',     bass: P('0 . . 7 . . 9 . 7 . . 4 . 2 . .'), lead: P('12 . 14 . 16 . 19 . 16 . 14 . 12 . . .'), hat: 4, kick: [0, 10] },
  balmoral:     { bpm: 112, root: 53,  wave: 'sawtooth', bass: P('0 0 . 0 3 . 0 . 5 5 . 5 3 . 10 .'), lead: P('12 . 15 12 . 17 . 15 12 . 10 . 12 . . .'), hat: 1, kick: [0, 4, 8, 12] },
  market:       { bpm: 100, root: 57,  wave: 'square',   bass: P('0 . 3 . 5 . 3 . 0 . 3 . 7 . 5 .'), lead: P('. 12 . 15 . 12 . 10 . 12 . . . . . .'), hat: 2, kick: [0, 8] },
  park:         { bpm: 76,  root: 60,  wave: 'sine',     bass: P('0 . . . 7 . . . 9 . . . 7 . . .'), lead: P('12 . . 16 . . 19 . . . 16 . . . . .'), hat: 0, kick: [] },
  nye:          { bpm: 124, root: 55,  wave: 'square',   bass: P('0 . 0 . 3 . 3 . 5 . 5 . 7 . 10 .'), lead: P('12 12 . 15 19 . 15 12 17 . 19 . 24 . 19 .'), hat: 1, kick: [0, 4, 8, 12] },
  chase:       { bpm: 132, root: 51,  wave: 'sawtooth', bass: P('0 0 1 0 0 0 3 0 0 0 1 0 6 5 3 1'), lead: P('12 . 13 . 12 . 15 . 12 . 13 . 18 . 15 .'), hat: 1, kick: [0, 4, 8, 12] },
};
// zone id / type -> scene; hour + flags override.
export function sceneFor({ zone = '', hour = 12, heat = 0, nye = false } = {}) {
  if (nye) return 'nye';
  if (heat >= 3) return 'chase';
  const z = String(zone).toLowerCase();
  if (z.includes('balmoral') || z.includes('nightlife')) return 'balmoral';
  if (z.includes('gastown')) return 'gastown';
  if (z.includes('chinatown')) return 'chinatown';
  if (z.includes('market')) return 'market';
  if (z.includes('park')) return 'park';
  return (hour >= 22 || hour < 6) ? 'dtes-night' : 'dtes-day';
}
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function createSynthAudio({ ctxFactory = null, getVolume = () => 1, isMuted = () => false } = {}) {
  let ctx = null, master = null, musicGain = null, noiseBuf = null;
  let musicOn = true, scene = 'dtes-day', step = 0, nextStepAt = 0, timer = null;
  const played = []; // test/audit log of ids

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume?.(); return true; }
    const AC = ctxFactory || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
    if (!AC) return false;
    ctx = typeof AC === 'function' ? new AC() : AC;
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let seed = 22222; // deterministic noise, no Math.random in audio path
    for (let i = 0; i < d.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = seed / 0x40000000 - 1; }
    return true;
  }
  const level = () => (isMuted() ? 0 : Math.max(0, Math.min(1, getVolume())));
  function env(gainNode, t, peak, dur) {
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone({ wave = 'sine', freq, dur, gain, at = 0, dest = null, vibrato = 0 }) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave;
    const f = Array.isArray(freq) ? freq : [freq, freq];
    o.frequency.setValueAtTime(f[0], t);
    f.slice(1).forEach((v, i) => o.frequency.exponentialRampToValueAtTime(Math.max(20, v), t + dur * (i + 1) / (f.length - 1 || 1)));
    if (vibrato && ctx.createOscillator) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = vibrato; lg.gain.value = f[0] * 0.06;
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
    }
    env(g, t, gain, dur); o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise({ dur, filter, q = 1, gain, at = 0, dest = null }) {
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = q;
    flt.frequency.setValueAtTime(filter[0], t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, filter[1]), t + dur);
    const g = ctx.createGain(); env(g, t, gain, dur);
    src.connect(flt); flt.connect(g); g.connect(dest || master);
    src.start(t); src.stop(t + dur + 0.05);
  }
  function play(id) {
    const r = SFX_RECIPES[id];
    if (!r || level() === 0 || !ensure()) return false;
    const v = level();
    if (r.kind === 'noise') { noise({ ...r, gain: r.gain * v }); if (r.tone) tone({ wave: 'sine', freq: r.tone, dur: r.dur, gain: r.gain * 0.8 * v }); }
    else if (r.kind === 'tone') tone({ ...r, gain: r.gain * v });
    else if (r.kind === 'seq') for (const [f, at] of r.notes) tone({ wave: r.wave, freq: [f, f], dur: r.dur, gain: r.gain * v, at });
    played.push(id);
    return true;
  }
  // --- music sequencer: schedule one 16th step ---
  function scheduleStep(s, at) {
    const sc = MUSIC_SCENES[scene]; if (!sc) return;
    const rel = at - ctx.currentTime, v = level();
    if (v === 0) return;
    const b = sc.bass[s], l = sc.lead[s];
    if (b !== null) tone({ wave: sc.wave, freq: [midi(sc.root + b), midi(sc.root + b)], dur: 0.22, gain: 0.5 * v, at: rel, dest: musicGain });
    if (l !== null) tone({ wave: 'square', freq: [midi(sc.root + 12 + l), midi(sc.root + 12 + l)], dur: 0.16, gain: 0.14 * v, at: rel, dest: musicGain });
    if (sc.hat && s % sc.hat === 0) noise({ dur: 0.04, filter: [7000, 6000], q: 1, gain: 0.1 * v, at: rel, dest: musicGain });
    if (sc.kick.includes(s)) tone({ wave: 'sine', freq: [120, 45], dur: 0.14, gain: 0.7 * v, at: rel, dest: musicGain });
  }
  function pump() {
    if (!ctx || !musicOn) return;
    const spb = 60 / MUSIC_SCENES[scene].bpm / 4;
    while (nextStepAt < ctx.currentTime + 0.18) {
      scheduleStep(step, Math.max(nextStepAt, ctx.currentTime));
      step = (step + 1) % 16; nextStepAt += spb;
    }
  }
  function startMusic(nextScene) {
    if (nextScene && MUSIC_SCENES[nextScene]) scene = nextScene;
    if (!ensure()) return false;
    musicOn = true;
    if (!timer) { nextStepAt = ctx.currentTime + 0.05; step = 0; timer = setInterval(pump, 60); pump(); }
    return true;
  }
  function stopMusic() { musicOn = false; if (timer) { clearInterval(timer); timer = null; } }
  function setScene(next) {
    if (!MUSIC_SCENES[next] || next === scene) return scene;
    scene = next; step = 0; if (ctx) nextStepAt = Math.min(nextStepAt, ctx.currentTime + 0.05);
    return scene;
  }
  return {
    play, startMusic, stopMusic, setScene, ensure,
    setMusicOn: (on) => { musicOn = !!on; if (!musicOn) stopMusic(); return musicOn; },
    isMusicOn: () => musicOn, currentScene: () => scene,
    status: () => ({ scene, musicOn, playing: !!timer, playedCount: played.length }),
    _played: played, _pump: pump, _scheduleStep: scheduleStep,
  };
}
