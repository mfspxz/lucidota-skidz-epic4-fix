// THE DUO — Hobo Cop & Sparkle Pony Cop (2026-12-31, Zack riff).
// Two fictional adult-satire patrol NPCs. Hobo Cop: half man, half
// horse, all alley — knows every shortcut, bin, and warm grate on
// the block. Sparkle Pony Cop: gives the best... de-escalations on
// the block. Ask anyone. (Innuendo stays innuendo; the joke is that
// what she actually gives is calm.) Procedural art until sprites
// land — SPRITE_SWAP is the single swap point.
export const SPRITE_SWAP = { hoboCop: null, sparklePonyCop: null };

export const CHARACTERS = {
  hoboCop: {
    id: 'hobo-cop', name: 'HOBO COP', title: 'Half man. Half horse. All alley.',
    speed: 46, radius: 80, calmRadius: 0, deescalate: 1,
    barks: [
      'Hobo Cop: I know every alley. The alleys know me back. We have an arrangement.',
      'Hobo Cop: Four hooves, one badge, zero fixed address. Beat that, mounted unit.',
      'Hobo Cop: That bin? Ours. That grate? Warm. That shortcut? Classified.',
      'Hobo Cop: I am not lost. I am pre-found.',
      'Hobo Cop: Neigh means neigh. Also means move along, kindly.',
      'Hobo Cop: The horse half files the reports. The man half loses them. Balance.',
    ],
    jokes: [
      'Why did Hobo Cop cross the alley? He was already in three of them.',
      'Hobo Cop walks into a bar. The horse half ducks. The man half orders oats.',
      'His patrol car is a shopping cart with one good wheel. It has never once been towed. Respect.',
      'He can hear a dropped can from two blocks. Legally that is probable cause to be helpful.',
    ],
    greet: 'Evening. Officer Hobo. Yes, the horse part is also an officer. We share the badge and the opinions.',
    quest: {
      id: 'alley-census', title: 'THE ALLEY CENSUS',
      offer: 'Three alleys need counting before the city pretends they do not exist. Walk my markers, come back, tell me they are still alleys.',
      points: [[-260, -140], [180, -300], [420, 220]],
      reward: { cred: 25, item: 'Alley Map (hand-drawn, mostly accurate)' },
      done: 'Counted. Still alleys. The city hates when I am right. Take the map — X marks the warm grate.',
    },
  },
  sparklePonyCop: {
    id: 'sparkle-pony-cop', name: 'SPARKLE PONY COP', title: 'Gives the best… de-escalations on the block.',
    speed: 58, radius: 90, calmRadius: 240, deescalate: 2,
    barks: [
      'Sparkle Pony Cop: Everybody breathe. In through the glitter, out through the drama.',
      'Sparkle Pony Cop: I give the best de-escalations on this block. Ask anyone. They will blush and agree.',
      'Sparkle Pony Cop: Heat is just feelings with a siren. Let us turn yours down, sweetie.',
      'Sparkle Pony Cop: No one is getting arrested in this much glitter. It would ruin the photos.',
      'Sparkle Pony Cop: Hooves down, voices down, blood pressure down. There we go.',
      'Sparkle Pony Cop: The mane is regulation. The sparkle is a public service.',
    ],
    jokes: [
      'Sparkle Pony Cop does not chase suspects. Suspects slow down to watch her trot past. Works every time.',
      'Her incident reports are 40% glitter by weight. Forensics has given up. Forensics is sparkling.',
      'She once de-escalated a riot with a hair flip and a firm "gentlemen." The riot apologized.',
      'The best what? De-escalations. Obviously. What did you think she gives? Parking validation?',
    ],
    greet: 'Hi hi. Officer Sparkle Pony. I give the best de-escalations on the block — that is the whole sentence, no follow-up questions.',
    quest: {
      id: 'glitter-patrol', title: 'GLITTER PATROL',
      offer: 'Three tense corners need a sprinkle of calm. Walk my markers, breathe at them, come back glowing.',
      points: [[300, -180], [-320, 160], [80, 380]],
      reward: { cred: 25, item: 'Pocket Glitter (emergency morale)' },
      done: 'Corners calmed, corners sparkling. You may keep the pocket glitter. Use it responsibly, or fabulously.',
    },
  },
};

function makeNpc(key, cx, cy, phase) {
  const c = CHARACTERS[key];
  const route = [[-180, 0], [0, -160], [200, 40], [40, 190], [-160, 120]]
    .map(([dx, dy]) => ({ x: cx + dx, y: cy + dy }));
  return {
    key, ...c, x: route[0].x, y: route[0].y, route, wp: 1, facing: 1,
    barkIdx: phase, barkCooldown: 0, calmCooldown: 0, open: false,
  };
}

export function createDuoCops({ x = 0, y = 0, storage = null, onEvent = null } = {}) {
  let state = { quests: {}, jokesTold: 0, deescalations: 0 };
  try { const raw = storage?.getItem('skidz-duo-cops'); if (raw) state = { ...state, ...JSON.parse(raw) }; } catch {}
  const save = () => { try { storage?.setItem('skidz-duo-cops', JSON.stringify(state)); } catch {} };
  const npcs = [makeNpc('hoboCop', x - 340, y + 240, 0), makeNpc('sparklePonyCop', x + 420, y - 260, 3)];
  const emit = (e) => { onEvent?.(e); return e; };

  const duo = {
    npcs, get state() { return state; },
    near(px, py) {
      return npcs.filter((n) => Math.hypot(px - n.x, py - n.y) < n.radius)
        .sort((a, b) => Math.hypot(px - a.x, py - a.y) - Math.hypot(px - b.x, py - b.y))[0] || null;
    },
    bark(npc) { const b = npc.barks[npc.barkIdx % npc.barks.length]; npc.barkIdx += 1; return b; },
    joke(npc) {
      const j = npc.jokes[state.jokesTold % npc.jokes.length];
      state.jokesTold += 1; save(); return j;
    },
    questState(npc) { return state.quests[npc.quest.id] || { stage: 'offer', visited: [] }; },
    talk(npc) {
      const q = duo.questState(npc);
      if (q.stage === 'offer') {
        state.quests[npc.quest.id] = { stage: 'active', visited: [] }; save();
        return emit({ type: 'quest-start', npc: npc.id, text: `${npc.greet} ${npc.quest.offer}` });
      }
      if (q.stage === 'active' && q.visited.length >= npc.quest.points.length) {
        state.quests[npc.quest.id] = { stage: 'done', visited: q.visited }; save();
        return emit({ type: 'quest-done', npc: npc.id, reward: npc.quest.reward, text: npc.quest.done });
      }
      if (q.stage === 'active')
        return emit({ type: 'quest-progress', npc: npc.id, text: `${npc.name}: ${q.visited.length}/${npc.quest.points.length} markers. The block believes in you. So do I, professionally.` });
      return emit({ type: 'chat', npc: npc.id, text: duo.bark(npc) });
    },
    // Sparkle aura + Hobo alley-tip: returns heat to shed, caller applies.
    deescalate(npc, heatLevel) {
      if (!heatLevel || npc.calmCooldown > 0) return 0;
      npc.calmCooldown = 45; state.deescalations += 1; save();
      const shed = Math.min(npc.deescalate, heatLevel);
      emit({ type: 'deescalate', npc: npc.id, shed,
        text: npc.key === 'sparklePonyCop'
          ? 'Sparkle Pony Cop de-escalates you. Best on the block. Heat down.'
          : 'Hobo Cop points at an alley that legally does not exist. Heat down.' });
      return shed;
    },
    step(dt, player, heatLevel = 0) {
      const events = [];
      for (const npc of npcs) {
        npc.barkCooldown = Math.max(0, npc.barkCooldown - dt);
        npc.calmCooldown = Math.max(0, npc.calmCooldown - dt);
        const target = npc.route[npc.wp];
        const dx = target.x - npc.x, dy = target.y - npc.y, d = Math.hypot(dx, dy);
        if (d < 8) npc.wp = (npc.wp + 1) % npc.route.length;
        else { npc.x += dx / d * npc.speed * dt; npc.y += dy / d * npc.speed * dt; npc.facing = dx < 0 ? -1 : 1; }
        const pd = Math.hypot(player.x - npc.x, player.y - npc.y);
        if (pd < npc.radius && npc.barkCooldown === 0) {
          npc.barkCooldown = 18; events.push(emit({ type: 'bark', npc: npc.id, text: duo.bark(npc) }));
        }
        if (npc.calmRadius && pd < npc.calmRadius && heatLevel > 0) {
          const shed = duo.deescalate(npc, heatLevel);
          if (shed) events.push({ type: 'heat-shed', npc: npc.id, shed });
        }
        // quest markers: player walks them, duo remembers
        const q = duo.questState(npc);
        if (q.stage === 'active') {
          npc.quest.points.forEach(([ox, oy], i) => {
            if (!q.visited.includes(i) && Math.hypot(player.x - (x + ox), player.y - (y + oy)) < 60) {
              q.visited.push(i); state.quests[npc.quest.id] = q; save();
              events.push(emit({ type: 'marker', npc: npc.id,
                text: `${npc.quest.title}: ${q.visited.length}/${npc.quest.points.length}` }));
            }
          });
        }
      }
      return events;
    },
    markers() {
      return npcs.flatMap((npc) => {
        const q = duo.questState(npc);
        return q.stage === 'active'
          ? npc.quest.points.map(([ox, oy], i) => ({ x: x + ox, y: y + oy, done: q.visited.includes(i), npc: npc.id }))
          : [];
      });
    },
    draw(ctx, camera, t = 0) {
      for (const m of duo.markers()) {
        ctx.save(); ctx.fillStyle = m.done ? '#5a8a5a' : '#f5e84a';
        ctx.beginPath(); ctx.arc(m.x - camera.x, m.y - camera.y, 7 + Math.sin(t * 4) * 2, 0, 7); ctx.fill(); ctx.restore();
      }
      for (const npc of npcs) drawNpc(ctx, npc, camera, t);
    },
    openUI(npc, onDone) {
      if (typeof document === 'undefined') return null;
      npc.open = true;
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;inset:0;background:rgba(10,8,4,.85);z-index:60;display:flex;align-items:center;justify-content:center;font-family:monospace';
      const accent = npc.key === 'sparklePonyCop' ? '#ff8ad8' : '#8a6a3a';
      el.innerHTML = `<div style="background:#f3e9c8;color:#14100a;max-width:500px;width:92%;padding:18px;border:4px solid #14100a;box-shadow:8px 8px 0 ${accent}">
        <h2 style="margin:0">${npc.key === 'sparklePonyCop' ? '✨🐴' : '🐴🧥'} ${npc.name}</h2>
        <p><i>${npc.title}</i></p><div id="duo-out" style="min-height:60px">${npc.greet}</div>
        <button id="duo-talk" style="padding:10px 14px;font-weight:bold">TALK / QUEST</button>
        <button id="duo-joke" style="padding:10px 14px">JOKE</button>
        <button id="duo-calm" style="padding:10px 14px">DE-ESCALATE ME</button>
        <button id="duo-close" style="padding:10px 14px">LEAVE</button></div>`;
      document.body.appendChild(el);
      const out = el.querySelector('#duo-out');
      el.querySelector('#duo-talk').onclick = () => { const e = duo.talk(npc); out.textContent = e.text; onDone?.(e); };
      el.querySelector('#duo-joke').onclick = () => { out.textContent = duo.joke(npc); };
      el.querySelector('#duo-calm').onclick = () => {
        const shed = duo.deescalate(npc, 5);
        out.textContent = shed ? 'Heat shed. Breathe. Sparkle responsibly.' : 'Already calm, or recently calmed. Hydrate.';
        if (shed) onDone?.({ type: 'heat-shed', npc: npc.id, shed });
      };
      el.querySelector('#duo-close').onclick = () => { npc.open = false; el.remove(); };
      return el;
    },
  };
  return duo;
}

function drawNpc(ctx, npc, camera, t) {
  const sx = npc.x - camera.x, sy = npc.y - camera.y, f = npc.facing;
  const bob = Math.sin(t * 6 + npc.barkIdx) * 1.5;
  ctx.save(); ctx.translate(sx, sy + bob);
  if (npc.key === 'hoboCop') {
    // horse body + man torso: half man, half horse, badge on both
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-20 * f, -6, 34, 14); // horse barrel
    ctx.fillRect(-20 * f - 3, 6, 5, 16); ctx.fillRect(8 * f, 6, 5, 16); // legs
    ctx.fillRect(-24 * f, -12, 6, 14); // tail
    ctx.fillStyle = '#4a5a3a'; ctx.fillRect(6 * f - 7, -30, 14, 24); // coat torso
    ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(6 * f, -36, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#2a2a4a'; ctx.fillRect(6 * f - 9, -44, 18, 5); // cop cap
    ctx.fillStyle = '#f5e84a'; ctx.beginPath(); ctx.arc(6 * f + 4, -22, 3, 0, 7); ctx.fill(); // badge
    ctx.strokeStyle = '#8a6a3a'; ctx.beginPath(); ctx.moveTo(-14 * f, -8); ctx.lineTo(-22 * f, -26); ctx.stroke(); // bindle stick
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(-23 * f, -28, 6, 0, 7); ctx.fill(); // bindle
  } else {
    // sparkle pony: pastel body, rainbow mane, glitter trail, badge
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = ['#ff8ad8', '#7df9ff', '#f5e84a', '#b8ff8a'][i % 4];
      ctx.fillRect(-26 * f - i * 4 * f, -4 + Math.sin(t * 8 + i) * 4, 3, 3);
    }
    ctx.fillStyle = '#f7c8e8'; ctx.fillRect(-18, -8, 34, 15);
    ctx.fillRect(-16, 6, 5, 15); ctx.fillRect(9, 6, 5, 15);
    ctx.fillStyle = '#f7c8e8'; ctx.beginPath(); ctx.arc(20 * f, -16, 9, 0, 7); ctx.fill(); // head
    ctx.fillStyle = '#ff4fb0'; ctx.fillRect(12 * f - 3, -30, 7, 20); // mane
    ctx.fillStyle = '#7df9ff'; ctx.fillRect(12 * f - 3, -30, 7, 6);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(20 * f, -34, 3, 0, 7); ctx.fill(); // horn sparkle
    ctx.fillStyle = '#2a2a4a'; ctx.fillRect(14 * f - 8, -27, 16, 4); // cap
    ctx.fillStyle = '#f5e84a'; ctx.beginPath(); ctx.arc(2, -2, 3.5, 0, 7); ctx.fill(); // badge
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
  ctx.fillText(npc.name, 0, -52);
  ctx.restore();
}
export default createDuoCops;
