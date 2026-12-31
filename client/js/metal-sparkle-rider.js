// METAL SPARKLE PONY RIDER (2026-12-31, Zack order: "MAKE METAL
// FUCKING SPARKLE PONY LITERALLY AN IN GAME RIDER").
//
// He is: metal. Sparkle. Pony. Sexy coppy hobosexual whinyhorse
// Mulder-boi pirate baby, riding the sickest trike on the block.
// The trike sign says what it says. Adult satire, fictional,
// non-graphic — the romance is with the open alley and a
// devastating eye contact; consent is load-bearing cringe.
//
// Systems: rideable trike (Player.mount-compatible ride object,
// real ride physics: accel/top-speed/slope/weather), pony
// companion (follow / patrol / sidecar modes), sparkle trail,
// whinny horn (synth neigh, no .wav needed), wheelies, and a
// three-stage quest chain. Procedural art; SPRITE_SWAP is the
// single swap point when his sprite lands.
export const SPRITE_SWAP = { metalSparklePony: null, trike: null };
export const TRIKE_SIGNAGE = 'CUTESHITTY EAT PUSSY OR DIE BRO';

export const RIDER = {
  id: 'metal-sparkle-pony',
  name: 'METAL SPARKLE PONY',
  title: 'Sexy coppy hobosexual whinyhorse Mulder-boi pirate baby.',
  subtitle: 'Half man. Half cop. Half hobo. Half horse. Full rider.',
  trike: {
    id: 'sparkle-trike', name: 'THE SICKEST TRIKE', signage: TRIKE_SIGNAGE,
    topSpeedMps: 9.5, accelMps2: 3.0, wheeled: true,
  },
  barks: [
    'Metal Sparkle Pony: The truth is out there. It is glitter. I checked. Twice. In a trench coat.',
    'Metal Sparkle Pony: I want to believe. In the trike. The trike believes back. That is the whole religion.',
    'Metal Sparkle Pony: Arr, baby. Pirate rules: ask nicely, tip properly, whinny responsibly.',
    'Metal Sparkle Pony: Hobosexual means I am attracted to a warm grate and a person who respects boundaries.',
    'Metal Sparkle Pony: This badge is fake. This mane is real. Priorities, sweetie.',
    'Metal Sparkle Pony: Ride a pony, save a cow. Ride the trike, save the whole block.',
    'Metal Sparkle Pony: My eyepatch is for looking at the sun of my own fabulousness. Safety first.',
    'Metal Sparkle Pony: Whinyhorse is a slur when you say it. When I say it, it is a brand.',
  ],
  greet: 'HEYYYYYYYY. Officer Metal Sparkle Pony, Mulder-boi pirate baby, at your service. '
    + 'That is my trike. Read the sign. The sign is the whole personality and also the safety briefing.',
  quests: [
    {
      id: 'saddle-up', title: 'SADDLE UP, BABY',
      offer: 'Mount the trike (V) and ride 300 metres. Feel the metal. Feel the sparkle. Feel the third wheel judging nobody.',
      goal: { rideMetres: 300 }, reward: { cred: 30, item: 'Chrome Horseshoe (lucky, legally a paperweight)' },
      done: 'Three hundred metres of pure trike. You ride like a rumour now.',
    },
    {
      id: 'whinny-tour', title: 'THE WHINNY TOUR',
      offer: 'Hit the whinny horn (H) at my three markers. Let the entire city know. Not subtly. We tried subtle, it was boring.',
      goal: { whinnyMarkers: 3 }, reward: { cred: 40, item: 'Golden Tricycle Bell (rings in neigh)' },
      done: 'The city has been notified. Three times. In neigh. Beautiful.',
    },
    {
      id: 'trike-parade', title: 'TRIKE PARADE OF ONE',
      offer: 'Ride 800 more metres and pop 5 wheelies (Space while rolling). A parade of one is still a parade if the pony believes.',
      goal: { rideMetres: 800, wheelies: 5 }, reward: { cred: 69, item: 'Pirate Baby Flag (trike-sized, heart enormous)' },
      done: 'PARADE COMPLETE. The cow is saved. The pony is ridden. The block will never recover, in a good way.',
    },
  ],
};

const PX_PER_M = 32; // world scale, matches v1-rides PIXELS_PER_METER
const WHINNY_MARKERS = [[-420, -220], [380, -320], [120, 460]];
const TRAIL_MAX = 90;

export function trikeRide() {
  const t = RIDER.trike;
  return {
    id: t.id, name: t.name, wheeled: t.wheeled, signage: t.signage,
    stats: {
      topSpeedMps: t.topSpeedMps, accelMps2: t.accelMps2,
      topSpeedPxS: t.topSpeedMps * PX_PER_M,
      accelPxS2: t.accelMps2 * PX_PER_M,
    },
  };
}

export function createMetalSparkleRider({ x = 0, y = 0, storage = null, onEvent = null } = {}) {
  let state = {
    questIdx: 0, stage: 'offer', rideMetres: 0, questRideStart: 0,
    whinnyAt: [], wheelies: 0, questWheelieStart: 0,
    totalWhinnies: 0, totalRideMetres: 0, mode: 'follow',
  };
  try {
    const raw = storage?.getItem('skidz-metal-sparkle-rider');
    if (raw) state = { ...state, ...JSON.parse(raw) };
  } catch {}
  const save = () => { try { storage?.setItem('skidz-metal-sparkle-rider', JSON.stringify(state)); } catch {} };
  const emit = (e) => { onEvent?.(e); return e; };

  const trike = { x: x + 320, y: y - 140, angle: 0, wheelSpin: 0, mounted: false };
  const pony = {
    x: trike.x - 70, y: trike.y + 30, vx: 0, vy: 0, facing: 1,
    gait: 0, barkIdx: 0, barkCooldown: 0, whinnyCooldown: 0,
    patrolWp: 0, wheelieT: 0,
  };
  const trail = [];
  let lastPlayer = null;

  const quest = () => RIDER.quests[state.questIdx] || null;

  function questProgress() {
    const q = quest();
    if (!q) return { done: true, label: 'ALL RIDER QUESTS DONE · THE PONY ABIDES' };
    if (state.stage === 'offer') return { label: `V — RIDE WITH ${RIDER.name} · ${q.title}` };
    const parts = [];
    if (q.goal.rideMetres) parts.push(`ride ${Math.min(q.goal.rideMetres, Math.floor(state.rideMetres - state.questRideStart))}/${q.goal.rideMetres}m`);
    if (q.goal.whinnyMarkers) parts.push(`whinny ${state.whinnyAt.length}/${q.goal.whinnyMarkers}`);
    if (q.goal.wheelies) parts.push(`wheelies ${Math.min(q.goal.wheelies, state.wheelies - state.questWheelieStart)}/${q.goal.wheelies}`);
    return { label: `${q.title}: ${parts.join(' · ')}` };
  }

  function questMet() {
    const q = quest();
    if (!q || state.stage !== 'active') return false;
    if (q.goal.rideMetres && state.rideMetres - state.questRideStart < q.goal.rideMetres) return false;
    if (q.goal.whinnyMarkers && state.whinnyAt.length < q.goal.whinnyMarkers) return false;
    if (q.goal.wheelies && state.wheelies - state.questWheelieStart < q.goal.wheelies) return false;
    return true;
  }

  function maybeComplete(events) {
    if (!questMet()) return;
    const q = quest();
    state.questIdx += 1;
    state.stage = quest() ? 'offer' : 'done';
    state.whinnyAt = [];
    save();
    events.push(emit({
      type: 'quest-done', npc: RIDER.id, reward: q.reward,
      text: `${q.done} (+${q.reward.cred} cred · ${q.reward.item})`,
    }));
  }

  const rider = {
    pony, trike, trail, RIDER,
    get state() { return state; },
    get mounted() { return trike.mounted; },
    quest, questProgress,

    nearTrike(px, py) { return Math.hypot(px - trike.x, py - trike.y) < 110; },
    nearPony(px, py) { return Math.hypot(px - pony.x, py - pony.y) < 110; },

    bark() {
      const b = RIDER.barks[pony.barkIdx % RIDER.barks.length];
      pony.barkIdx += 1;
      return b;
    },

    // Mount/dismount the trike. Caller passes Player; we hand
    // Player.mount() a roster-shaped ride so the shipped ride
    // physics (accel, slope, weather) drive the trike.
    toggleMount(player) {
      if (trike.mounted) {
        trike.mounted = false;
        trike.x = player.x + 40 * pony.facing;
        trike.y = player.y + 26;
        player.dismount?.();
        pony.x = trike.x - 70; pony.y = trike.y + 30;
        save();
        return emit({ type: 'dismount', text: 'Dismounted. The trike gleams where you left it. The pony applauds with hooves.' });
      }
      const res = player.mount ? player.mount(trikeRide()) : { ok: true };
      if (res && res.ok === false) return emit({ type: 'mount-failed', reason: res.reason, text: 'The trike refuses. Even metal has standards.' });
      trike.mounted = true;
      if (state.stage === 'offer' && quest()) {
        state.stage = 'active';
        state.questRideStart = state.rideMetres;
        state.questWheelieStart = state.wheelies;
        save();
        return emit({ type: 'quest-start', npc: RIDER.id, text: `${RIDER.greet} ${quest().offer}` });
      }
      return emit({ type: 'mount', text: `Mounted ${RIDER.trike.name}. Sign reads: ${TRIKE_SIGNAGE}. H whinnies, Space wheelies, V dismounts.` });
    },

    // The whinny horn. Counts, checks tour markers, synth neigh
    // in browser (guarded; headless just counts).
    whinny(player) {
      if (pony.whinnyCooldown > 0) return null;
      pony.whinnyCooldown = 0.8;
      state.totalWhinnies += 1;
      synthNeigh();
      const events = [emit({ type: 'whinny', text: '🐴 WHINNY! The entire city has been notified. Not subtly.' })];
      const q = quest();
      if (q?.goal.whinnyMarkers && state.stage === 'active' && player) {
        WHINNY_MARKERS.forEach(([ox, oy], i) => {
          if (!state.whinnyAt.includes(i) && Math.hypot(player.x - (x + ox), player.y - (y + oy)) < 130) {
            state.whinnyAt.push(i);
            events.push(emit({ type: 'marker', text: `${q.title}: whinnied ${state.whinnyAt.length}/${q.goal.whinnyMarkers}` }));
          }
        });
      }
      save();
      maybeComplete(events);
      return events;
    },

    wheelie(player) {
      const speed = Math.hypot(player?.vx || 0, player?.vy || 0);
      if (!trike.mounted || speed < 90 || pony.wheelieT > 0) return null;
      pony.wheelieT = 0.9;
      state.wheelies += 1;
      save();
      const events = [emit({ type: 'wheelie', text: `WHEELIE! Front wheel up, dignity down, sparkle everywhere. (${state.wheelies})` })];
      maybeComplete(events);
      return events;
    },

    // V away from the trike: call the pony / flip follow<->patrol.
    callPony(player) {
      if (state.mode === 'follow') {
        state.mode = 'patrol';
        save();
        return emit({ type: 'mode', text: 'Metal Sparkle Pony patrols the block. The alleys salute. The truth remains out there, sparkling.' });
      }
      state.mode = 'follow';
      pony.x = player.x - 80; pony.y = player.y + 40; // gallops in, cringe teleport, load-bearing
      save();
      return emit({ type: 'mode', text: 'Metal Sparkle Pony gallops in, whinnying. He was never far. He is never far. That is the Mulder part.' });
    },

    markers() {
      const q = quest();
      if (!q?.goal.whinnyMarkers || state.stage !== 'active') return [];
      return WHINNY_MARKERS.map(([ox, oy], i) => ({ x: x + ox, y: y + oy, done: state.whinnyAt.includes(i) }));
    },

    step(dt, player) {
      const events = [];
      pony.barkCooldown = Math.max(0, pony.barkCooldown - dt);
      pony.whinnyCooldown = Math.max(0, pony.whinnyCooldown - dt);
      pony.wheelieT = Math.max(0, pony.wheelieT - dt);

      // Ride distance accounting (metres, world scale).
      if (trike.mounted && lastPlayer) {
        const dPx = Math.hypot(player.x - lastPlayer.x, player.y - lastPlayer.y);
        const dM = dPx / PX_PER_M;
        state.rideMetres += dM;
        state.totalRideMetres += dM;
        trike.x = player.x; trike.y = player.y;
        const sp = Math.hypot(player.vx || 0, player.vy || 0);
        trike.wheelSpin += sp * dt * 0.09;
        if (sp > 12) trike.angle = Math.atan2(player.vy, player.vx);
        if (sp > 40) spawnSparkle(player.x, player.y + 18, dt);
        maybeComplete(events);
      }
      lastPlayer = { x: player.x, y: player.y };

      // Pony locomotion: sidecar when mounted, follow at heel,
      // patrol loop otherwise. Steering with accel cap — he is
      // metal, he does not teleport (except when called, above,
      // for cringe).
      let tx, ty, maxSpeed;
      if (trike.mounted) {
        tx = player.x - Math.cos(trike.angle) * 6 + Math.sin(trike.angle) * 44;
        ty = player.y - Math.sin(trike.angle) * 6 - Math.cos(trike.angle) * 44 + 10;
        maxSpeed = 460;
      } else if (state.mode === 'follow') {
        const pd = Math.hypot(player.x - pony.x, player.y - pony.y);
        tx = player.x - 72; ty = player.y + 34;
        maxSpeed = pd > 420 ? 430 : pd > 150 ? 300 : 190;
      } else {
        const route = [[-380, 260], [60, 420], [460, 60], [300, -340], [-240, -300]];
        const [ox, oy] = route[pony.patrolWp % route.length];
        tx = x + ox; ty = y + oy; maxSpeed = 170;
        if (Math.hypot(tx - pony.x, ty - pony.y) < 26) pony.patrolWp += 1;
      }
      const dx = tx - pony.x, dy = ty - pony.y, d = Math.hypot(dx, dy);
      const want = d < 14 ? 0 : Math.min(maxSpeed, d * 2.2);
      const wvx = d ? dx / d * want : 0, wvy = d ? dy / d * want : 0;
      const accel = 900 * dt;
      pony.vx += Math.max(-accel, Math.min(accel, wvx - pony.vx));
      pony.vy += Math.max(-accel, Math.min(accel, wvy - pony.vy));
      pony.x += pony.vx * dt;
      pony.y += pony.vy * dt;
      const ponySpeed = Math.hypot(pony.vx, pony.vy);
      if (Math.abs(pony.vx) > 8) pony.facing = pony.vx < 0 ? -1 : 1;
      pony.gait += dt * (2 + ponySpeed * 0.045);
      if (ponySpeed > 90) spawnSparkle(pony.x - 22 * pony.facing, pony.y + 14, dt);

      // Trail decay.
      for (let i = trail.length - 1; i >= 0; i -= 1) {
        trail[i].life -= dt;
        trail[i].y -= 14 * dt;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }

      // Barks when close and not riding.
      const pd = Math.hypot(player.x - pony.x, player.y - pony.y);
      if (!trike.mounted && pd < 130 && pony.barkCooldown === 0) {
        pony.barkCooldown = 20;
        events.push(emit({ type: 'bark', npc: RIDER.id, text: rider.bark() }));
      }
      return events;
    },

    draw(ctx, camera, t = 0) {
      // Sparkle trail under everything.
      for (const s of trail) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, s.life));
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - camera.x - 2, s.y - camera.y - 2, 4, 4);
        ctx.restore();
      }
      for (const m of rider.markers()) {
        ctx.save();
        ctx.fillStyle = m.done ? '#5a8a5a' : '#ff8ad8';
        ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
        ctx.fillText('🐴', m.x - camera.x, m.y - camera.y + Math.sin(t * 4) * 3);
        ctx.restore();
      }
      drawTrike(ctx, trike, camera, t, pony.wheelieT > 0);
      drawPony(ctx, pony, camera, t, trike.mounted);
    },
  };

  function spawnSparkle(sx, sy, dt) {
    // Deterministic-ish rate cap; colours cycle the rainbow.
    if (trail.length >= TRAIL_MAX) trail.shift();
    const colors = ['#ff8ad8', '#7df9ff', '#f5e84a', '#b8ff8a', '#c8a2ff'];
    trail.push({
      x: sx + Math.sin(pony.gait * 7 + trail.length) * 12,
      y: sy + Math.cos(pony.gait * 5 + trail.length) * 6,
      life: 0.9, color: colors[trail.length % colors.length],
    });
    void dt;
  }

  return rider;
}

// Synth neigh: two glissando saw blasts through a bandpass-ish
// gain envelope. No audio file, guarded for headless.
let audioCtx = null;
function synthNeigh() {
  try {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    audioCtx = audioCtx || new window.AudioContext();
    const t0 = audioCtx.currentTime;
    for (const [off, f0, f1] of [[0, 880, 1320], [0.16, 1180, 660]]) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, t0 + off);
      osc.frequency.exponentialRampToValueAtTime(f1, t0 + off + 0.22);
      gain.gain.setValueAtTime(0.0001, t0 + off);
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + off + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.28);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0 + off); osc.stop(t0 + off + 0.3);
    }
  } catch {}
}

function drawTrike(ctx, trike, camera, t, wheelie) {
  const sx = trike.x - camera.x, sy = trike.y - camera.y;
  const f = Math.cos(trike.angle) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(sx, sy + 16);
  ctx.scale(f, 1);
  if (wheelie) ctx.rotate(-0.32);
  // Rear axle + two rear wheels, front wheel, chrome frame.
  const wheel = (wx, wy, r) => {
    ctx.strokeStyle = '#14100a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(wx, wy, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#d8dee8'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const a = trike.wheelSpin + i * 2.1;
      ctx.beginPath(); ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * r, wy + Math.sin(a) * r); ctx.stroke();
    }
    ctx.fillStyle = '#ff4fb0';
    ctx.beginPath(); ctx.arc(wx, wy, 3, 0, 7); ctx.fill();
  };
  wheel(-30, 8, 13); wheel(-30, 8, 13); // rear pair (side view, doubled rim)
  wheel(34, 10, 11); // front
  ctx.strokeStyle = '#c8d2e0'; ctx.lineWidth = 5; // metal frame
  ctx.beginPath(); ctx.moveTo(-30, 8); ctx.lineTo(-6, -16); ctx.lineTo(26, -10); ctx.lineTo(34, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(2, 6); ctx.stroke();
  ctx.fillStyle = '#2a2a4a'; ctx.fillRect(-16, -22, 22, 7); // seat
  ctx.strokeStyle = '#14100a'; ctx.lineWidth = 3; // ape-hanger bars
  ctx.beginPath(); ctx.moveTo(26, -10); ctx.lineTo(30, -30); ctx.lineTo(20, -34); ctx.stroke();
  // Pirate flag on a whip antenna.
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-34, 4); ctx.lineTo(-44, -44); ctx.stroke();
  ctx.fillStyle = '#14100a';
  ctx.beginPath();
  ctx.moveTo(-44, -44); ctx.lineTo(-44 + 24 + Math.sin(t * 9) * 3, -38); ctx.lineTo(-44, -31);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
  ctx.fillText('☠', -34, -35);
  // THE SIGN. Rear board, aggressive pink, reads what it reads.
  ctx.fillStyle = '#ff4fb0'; ctx.fillRect(-58, -18, 52, 26);
  ctx.strokeStyle = '#14100a'; ctx.lineWidth = 2; ctx.strokeRect(-58, -18, 52, 26);
  ctx.fillStyle = '#14100a'; ctx.font = 'bold 7px monospace';
  ctx.fillText('CUTESHITTY', -32, -9);
  ctx.fillText('EAT PUSSY OR DIE', -32, -1);
  ctx.fillText('BRO', -32, 7);
  ctx.restore();
}

function drawPony(ctx, pony, camera, t, sidecar) {
  const sx = pony.x - camera.x, sy = pony.y - camera.y, f = pony.facing;
  const speed = Math.hypot(pony.vx, pony.vy);
  const bob = Math.sin(pony.gait * 2) * (speed > 20 ? 2.4 : 1);
  const legSwing = Math.sin(pony.gait * 2) * Math.min(10, speed * 0.04);
  ctx.save();
  ctx.translate(sx, sy + bob);
  ctx.scale(f, 1);
  // Rainbow tail, flowing.
  const rainbow = ['#ff4fb0', '#ff9a3d', '#f5e84a', '#5ad85a', '#4fb0ff', '#b04fff'];
  rainbow.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(-30 - i * 2, -14 + i * 3 + Math.sin(t * 7 + i) * 2, 12, 4);
  });
  // Legs (metal, animated gait).
  ctx.fillStyle = '#9aa6b8';
  ctx.fillRect(-18 + legSwing, 4, 6, 20);
  ctx.fillRect(-8 - legSwing, 4, 6, 20);
  ctx.fillRect(10 - legSwing, 4, 6, 20);
  ctx.fillRect(20 + legSwing, 4, 6, 20);
  ctx.fillStyle = '#14100a'; // hooves
  ctx.fillRect(-18 + legSwing, 22, 7, 4); ctx.fillRect(20 + legSwing, 22, 7, 4);
  // Chrome barrel with rivets + pink racing stripe.
  const grad = ctx.createLinearGradient ? ctx.createLinearGradient(0, -22, 0, 8) : null;
  if (grad) { grad.addColorStop(0, '#eef3fa'); grad.addColorStop(0.5, '#aeb9cc'); grad.addColorStop(1, '#6a768c'); }
  ctx.fillStyle = grad || '#aeb9cc';
  ctx.fillRect(-24, -20, 52, 26);
  ctx.fillStyle = '#ff4fb0'; ctx.fillRect(-24, -8, 52, 5);
  ctx.fillStyle = '#5a6478';
  for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(-18 + i * 11, -16, 1.6, 0, 7); ctx.fill(); }
  // Sexy coppy: open vest, badge, belt. Tasteful. Load-bearing.
  ctx.fillStyle = '#2a2a4a'; ctx.fillRect(8, -20, 16, 26);
  ctx.fillStyle = '#f7c8e8'; ctx.fillRect(14, -20, 5, 26); // chest stripe of fabulousness
  ctx.fillStyle = '#f5e84a'; ctx.beginPath(); ctx.arc(11, -12, 3.5, 0, 7); ctx.fill(); // badge
  ctx.fillStyle = '#14100a'; ctx.fillRect(8, 2, 16, 4); // belt
  // Neck + head: Mulder trench collar, pirate eyepatch, cop cap.
  ctx.fillStyle = '#c3cede'; ctx.fillRect(22, -34, 14, 22);
  ctx.fillStyle = '#d8e2f0'; ctx.beginPath(); ctx.arc(40, -36, 11, 0, 7); ctx.fill();
  ctx.fillRect(46, -34, 12, 8); // muzzle
  ctx.fillStyle = '#ff8ad8'; ctx.fillRect(54, -30, 4, 3); // nostril sparkle
  rainbow.forEach((c, i) => { // rainbow mane
    ctx.fillStyle = c;
    ctx.fillRect(24 - i * 2, -46 + i * 4 + Math.sin(t * 8 + i) * 1.5, 8, 5);
  });
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(18, -30, 10, 14); // trench collar
  ctx.fillStyle = '#14100a'; ctx.beginPath(); ctx.arc(42, -38, 4, 0, 7); ctx.fill(); // eyepatch
  ctx.strokeStyle = '#14100a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(34, -44); ctx.lineTo(48, -34); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(36, -38, 2, 0, 7); ctx.fill(); // other eye, devastating
  ctx.fillStyle = '#2a2a4a'; ctx.fillRect(30, -50, 22, 6); // cop cap
  ctx.fillRect(46, -46, 10, 3); // brim
  ctx.fillStyle = '#f5e84a'; ctx.beginPath(); ctx.arc(41, -47, 2.4, 0, 7); ctx.fill();
  // Horn: metal, sparkle tip. He is a pony of many halves.
  ctx.fillStyle = '#e8eef8';
  ctx.beginPath(); ctx.moveTo(38, -50); ctx.lineTo(44, -66); ctx.lineTo(46, -50); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7df9ff'; ctx.beginPath(); ctx.arc(44, -66, 3 + Math.sin(t * 10) * 1.2, 0, 7); ctx.fill();
  // Name plate.
  ctx.scale(f, 1);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
  ctx.fillText(sidecar ? 'METAL SPARKLE PONY (SIDECAR)' : 'METAL SPARKLE PONY', 0, -74);
  ctx.restore();
}
export default createMetalSparkleRider;
