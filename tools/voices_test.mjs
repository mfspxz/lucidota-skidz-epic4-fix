// VOICES test: cast profiles, person-type coverage, TTS queue,
// blip fallback, dedupe, toggle/subtitles, clean speech.
import { readFileSync } from 'node:fs';
import { createVoices, voiceFor, cleanForSpeech, pickSystemVoice, CAST_VOICES } from '../client/js/voices.js';

let pass = 0, fail = 0;
const ok = (c, label) => { if (c) pass++; else { fail++; console.log('FAIL', label); } };

// Named cast distinct
const boots = voiceFor('boots'), hobo = voiceFor('hobo-cop'), pony = voiceFor('sparkle-pony-cop');
ok(boots.pitch !== hobo.pitch && pony.pitch > 1.4 && hobo.pitch < 0.7, 'cast pitch spread');
ok(Object.keys(CAST_VOICES).length >= 24, `cast >=24 (${Object.keys(CAST_VOICES).length})`);
for (const id of ['velvet-val', 'big-dee', 'dj-pantydrop', 'metal-sparkle-rider', 'madame-midnight'])
  ok(!!CAST_VOICES[id], `cast ${id}`);

// Every person-type gets a voice, deterministic, in range
const pt = JSON.parse(readFileSync(new URL('../client/data/person-types.json', import.meta.url)));
const seen = new Set();
for (const t of pt.types) {
  const v = voiceFor(t.id, t.category);
  ok(v.pitch >= 0.5 && v.pitch <= 2 && v.rate >= 0.6 && v.rate <= 1.6, `range ${t.id}`);
  ok(voiceFor(t.id, t.category).pitch === v.pitch, `deterministic ${t.id}`);
  seen.add(`${v.pitch}/${v.rate}`);
}
ok(seen.size > 40, `person-type voice variety ${seen.size}`);

// Clean speech strips prefix/emoji/markdown
ok(cleanForSpeech('Hobo Cop: Neigh means neigh. 🐴', 'Hobo Cop') === 'Neigh means neigh.', 'clean prefix+emoji');
ok(cleanForSpeech('**Bold** claim') === 'Bold claim', 'clean markdown');

// System voice pick by hint, stable fallback
const fakeVoices = [{ name: 'Microsoft Zira', lang: 'en-US' }, { name: 'Microsoft David', lang: 'en-US' }];
ok(pickSystemVoice(fakeVoices, boots).name.includes('Zira'), 'hint pick female');
ok(pickSystemVoice(fakeVoices, hobo).name.includes('David'), 'hint pick male');
ok(pickSystemVoice([], boots) === null, 'no voices null');

// TTS path with fake synth
const spoken = [], subs = [];
const synth = {
  getVoices: () => fakeVoices,
  speak(u) { spoken.push(u); u.onend?.(); },
  cancel() {},
};
const store = { d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = v; } };
const v = createVoices({ synth, makeUtterance: (text) => ({ text }), storage: store, safetyMs: 0, onSubtitle: (s) => subs.push(s) });
ok(v.speak('Hobo Cop: Four hooves, one badge.', { speaker: 'hobo-cop' }), 'speak accepted');
ok(spoken.length === 1 && spoken[0].text === 'Four hooves, one badge.' && spoken[0].pitch === hobo.pitch, 'utterance shaped');
ok(subs.length === 1 && subs[0].speaker === 'Hobo Cop', 'subtitle emitted');
ok(!v.speak('Hobo Cop: Four hooves, one badge.', { speaker: 'hobo-cop' }), 'dedupe bark');
ok(v.stats().deduped === 1, 'dedupe counted');
v.speak('Glitter for everyone!', { speaker: 'sparkle-pony-cop' });
ok(spoken[1].pitch === pony.pitch && spoken[1].voice.name.includes('Zira'), 'pony voice+hint');

// Toggle off: subtitles still, no speech; prefs persist
ok(v.toggle() === false, 'toggle off');
const before = spoken.length;
v.speak('Anyone there?', { speaker: 'boots' });
ok(spoken.length === before && subs.at(-1).speaker === 'Miss Information Boots', 'off = subtitles only');
const v2 = createVoices({ synth, makeUtterance: (t) => ({ text: t }), storage: store, safetyMs: 0 });
ok(v2.prefs().enabled === false, 'prefs persisted');
v2.toggle();

// Blip fallback: no synth, fake AudioContext counts oscillators
let osc = 0;
const fakeCtx = () => ({
  currentTime: 0, destination: {},
  createOscillator: () => { osc++; return { type: '', frequency: {}, connect() {}, start() {}, stop() {} }; },
  createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }),
});
const vb = createVoices({ synth: null, audioContext: fakeCtx, safetyMs: 0 });
ok(vb.speak('Neigh means neigh, move along kindly please.', { speaker: 'hobo-cop' }), 'blip speak accepted');
ok(osc >= 4 && vb.stats().blipped === 1 && !vb.stats().ttsAvailable, `blips fired (${osc} osc)`);

// Bark helper from herd body
const vb2 = createVoices({ synth, makeUtterance: (t) => ({ text: t }), safetyMs: 0 });
ok(vb2.bark({ personType: 'chinatown-grandmother', category: 'resident', bark: 'Eat something, you look thin.' }), 'herd bark speaks');

console.log(`voices_test: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
