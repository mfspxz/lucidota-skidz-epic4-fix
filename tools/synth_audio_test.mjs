// synth_audio_test.mjs — procedural SFX/music verification, fake ctx.
import { createSynthAudio, SFX_RECIPES, MUSIC_SCENES, sceneFor } from '../client/js/synth-audio.js';
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log('FAIL', m); };

function fakeCtx() {
  const nodes = { osc: 0, noise: 0, gain: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  return {
    nodes, currentTime: 10, sampleRate: 44100, state: 'running', destination: {},
    resume() {},
    createGain: () => { nodes.gain++; return { gain: param(), connect() {} }; },
    createOscillator: () => { nodes.osc++; return { type: '', frequency: param(), connect() {}, start() {}, stop() {} }; },
    createBuffer: (c, len) => ({ getChannelData: () => new Float32Array(len) }),
    createBufferSource: () => { nodes.noise++; return { buffer: null, loop: false, connect() {}, start() {}, stop() {} }; },
    createBiquadFilter: () => ({ type: '', Q: param(), frequency: param(), connect() {} }),
  };
}
const ctx = fakeCtx();
let vol = 1, muted = false;
const a = createSynthAudio({ ctxFactory: ctx, getVolume: () => vol, isMuted: () => muted });

// every recipe plays and creates nodes
for (const id of Object.keys(SFX_RECIPES)) ok(a.play(id) === true, `play ${id}`);
ok(Object.keys(SFX_RECIPES).length >= 28, `sfx count ${Object.keys(SFX_RECIPES).length}`);
ok(ctx.nodes.osc > 20 && ctx.nodes.noise > 10, `nodes osc=${ctx.nodes.osc} noise=${ctx.nodes.noise}`);
ok(a.play('nope') === false, 'unknown id refused');
muted = true; ok(a.play('swing') === false, 'muted silent'); muted = false;
vol = 0; ok(a.play('swing') === false, 'volume 0 silent'); vol = 1;

// scenes: patterns well-formed
for (const [name, sc] of Object.entries(MUSIC_SCENES)) {
  ok(sc.bass.length === 16 && sc.lead.length === 16, `${name} 16 steps`);
  ok(sc.bpm >= 70 && sc.bpm <= 140, `${name} bpm`);
}
ok(Object.keys(MUSIC_SCENES).length === 9, '9 scenes');
ok(sceneFor({ zone: 'balmoral', hour: 23 }) === 'balmoral', 'balmoral scene');
ok(sceneFor({ zone: 'gastown', hour: 12 }) === 'gastown', 'gastown scene');
ok(sceneFor({ zone: 'core', hour: 2 }) === 'dtes-night', 'night scene');
ok(sceneFor({ zone: 'core', hour: 12 }) === 'dtes-day', 'day scene');
ok(sceneFor({ zone: 'core', hour: 12, heat: 4 }) === 'chase', 'chase scene');
ok(sceneFor({ zone: 'core', hour: 23, nye: true }) === 'nye', 'nye scene');

// sequencer schedules notes for a full bar in each scene
for (const name of Object.keys(MUSIC_SCENES)) {
  a.setScene(name);
  const before = ctx.nodes.osc + ctx.nodes.noise;
  for (let s = 0; s < 16; s++) a._scheduleStep(s, ctx.currentTime);
  ok(ctx.nodes.osc + ctx.nodes.noise > before, `${name} schedules`);
}
ok(a.startMusic('balmoral') === true && a.currentScene() === 'balmoral', 'startMusic');
a.stopMusic(); ok(a.status().playing === false, 'stopMusic');
ok(a.setMusicOn(false) === false, 'music off toggle');

console.log(`synth_audio: ${pass} PASS / ${fail} FAIL · ${Object.keys(SFX_RECIPES).length} SFX · ${Object.keys(MUSIC_SCENES).length} music scenes`);
process.exit(fail ? 1 : 0);
