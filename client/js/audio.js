import { createSynthAudio, SFX_RECIPES, sceneFor } from './synth-audio.js';
const ROOT = 'assets/audio/';
// Music channel: old generated loops REMOVED 2026-11-24 on Zack's
// order (archived, receipts/SOUNDTRACK-REMOVAL.md). NEW procedural
// synth music + SFX ordered 2026-12-31 — synth-audio.js, zero
// samples, zone/time scenes. That order supersedes the removal
// for this new channel only.
const SFX = {
  cash: 'soundtrack/cash.wav',
  success: 'soundtrack/success.wav',
  warning: 'soundtrack/warning.wav',
  click: 'soundtrack/click.wav',
};

let unlocked = false;
let muted = false;
let voice = null;
let failed = false;

// --- player audio prefs (Closure Lane F, Unit 5) --------------
// Mute used to be a module variable that forgot itself on
// reload, and there was no volume at all (audit §2.3). Both
// now persist in the browser's own storage, and every level
// below is a base level times the player's volume scalar.
const PREFS_KEY = 'skidz.audio.v1';
const BASE_LEVELS = { sfx: 0.52, warning: 0.38, voice: 0.82 };
let volume = 1;
let musicOn = true;
try {
  const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PREFS_KEY) : null;
  const prefs = raw ? JSON.parse(raw) : null;
  if (prefs && typeof prefs === 'object') {
    muted = prefs.muted === true;
    if (Number.isFinite(prefs.volume)) volume = Math.max(0, Math.min(1, prefs.volume));
    musicOn = prefs.musicOn !== false;
  }
} catch { /* storage refused: session-only prefs, the game still sounds */ }

function persistPrefs() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ muted, volume, musicOn }));
    }
  } catch { /* same refusal rule: never let a prefs write break sound */ }
}

function setVolume(value) {
  if (!Number.isFinite(value)) return volume;
  volume = Math.max(0, Math.min(1, value));
  if (voice) voice.volume = BASE_LEVELS.voice * volume;
  persistPrefs();
  return volume;
}

const synth = createSynthAudio({ getVolume: () => volume, isMuted: () => muted });
function unlock() {
  if (unlocked) return;
  unlocked = true;
  synth.ensure();
  if (musicOn && !muted) synth.startMusic();
}

function play(id) {
  if (!unlocked) return false;
  if (SFX_RECIPES[id]) return synth.play(id); // procedural first
  if (!SFX[id]) return false;
  const sound = new Audio(ROOT + SFX[id]);
  sound.volume = (id === 'warning' ? BASE_LEVELS.warning : BASE_LEVELS.sfx) * volume;
  sound.muted = muted;
  sound.play().catch(() => { failed = true; });
  return true;
}

function playVoice(path, pitch = 1) {
  if (!unlocked || !path) return false;
  if (voice) {
    voice.pause();
    voice.src = '';
  }
  voice = new Audio(ROOT + path);
  voice.volume = BASE_LEVELS.voice * volume;
  voice.muted = muted;
  voice.preservesPitch = false;
  voice.playbackRate = Math.max(0.7, Math.min(1.35, Number(pitch) || 1));
  voice.play().catch(() => { failed = true; });
  return true;
}

function toggleMute() {
  unlocked = true;
  muted = !muted;
  persistPrefs();
  if (voice) voice.muted = muted;
  if (muted) synth.stopMusic(); else if (musicOn) synth.startMusic();
  return muted;
}

function status() {
  return {
    unlocked,
    muted,
    volume,
    failed,
    voicePlaying: Boolean(voice && !voice.paused),
    musicOn, ...synth.status(),
  };
}

window.addEventListener('keydown', unlock, { passive: true });
window.addEventListener('pointerdown', unlock, { passive: true });

function setMusicOn(on) {
  musicOn = !!on; persistPrefs();
  if (musicOn && unlocked && !muted) synth.startMusic(); else synth.stopMusic();
  return musicOn;
}
export const AudioSFX = {
  unlock, play, playVoice, toggleMute, status,
  setVolume, getVolume: () => volume, isMuted: () => muted,
  setMusicOn, isMusicOn: () => musicOn,
  setScene: (zone, hour, heat, nye) => synth.setScene(sceneFor({ zone, hour, heat, nye })),
  startMusic: () => synth.startMusic(), stopMusic: () => synth.stopMusic(),
  synth,
};
