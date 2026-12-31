// THE COMPLAINTS DEPARTMENT — run by Miss Information Boots herself.
// A real desk on the block: file a complaint, she stamps it, numbers it,
// queues it, and the block remembers. Outcomes: ignored / upheld /
// escalated-absurd. Reputation moves. The mail slot is real: players are
// fun-and-encouraged to email complaints & suggestions, forwarded to
// lucidota@muse.ai, so Zack can write that shit into the game.

export const MAIL_SLOT = 'lucidota@muse.ai';
export const CATEGORIES = [
  { id: 'city', label: 'THE CITY DID IT', rep: 1 },
  { id: 'cops', label: 'THE HEAT', rep: 1 },
  { id: 'landlord', label: 'LANDLORD / SRO', rep: 2 },
  { id: 'block', label: 'SOMEONE ON THE BLOCK', rep: 0 },
  { id: 'game', label: 'THE GAME ITSELF', rep: 2 },
  { id: 'weather', label: 'THE WEATHER, PERSONALLY', rep: 0 },
  { id: 'praise', label: 'NOT A COMPLAINT (PRAISE)', rep: 3 },
];
export const BARKS = [
  'Miss Information Boots: Take a number. The number is also a complaint.',
  'Miss Information Boots: I have heard worse. I have filed worse. Sit.',
  'Miss Information Boots: Spell it like you mean it, honey.',
  'Miss Information Boots: The stamp is warm. The stamp is always warm.',
  'Miss Information Boots: Every grievance gets a drawer. Yours gets the loud drawer.',
  'Miss Information Boots: Email it too — the mail slot bites, but it forwards.',
];
const REPLIES = {
  ignored: 'Filed under: the city will get to it right after the heat death of the universe. Stamp says RECEIVED, which is bureaucrat for "we saw it and chose peace."',
  upheld: 'UPHELD. Boots bangs the stamp twice. The block nods. Somewhere a form apologizes.',
  escalated: 'ESCALATED TO THE ABSURD TRIBUNAL. A pigeon has been appointed counsel. The pigeon is winning.',
};
export function hashText(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function outcomeFor(category, text, n) {
  const roll = hashText(`${category}|${text}|${n}`) % 100;
  if (category === 'praise') return 'upheld';
  if (roll < 45) return 'ignored';
  if (roll < 85) return 'upheld';
  return 'escalated';
}
export function createComplaints({ x = 0, y = 0, storage = null } = {}) {
  let state = { next: 1, reputation: 0, queue: [] };
  try { const raw = storage?.getItem('skidz-complaints'); if (raw) state = { ...state, ...JSON.parse(raw) }; } catch {}
  const save = () => { try { storage?.setItem('skidz-complaints', JSON.stringify(state)); } catch {} };
  const dept = {
    x, y, radius: 90, open: false,
    get reputation() { return state.reputation; },
    queue: () => [...state.queue],
    bark: (n = state.next) => BARKS[n % BARKS.length],
    near: (px, py) => Math.hypot(px - x, py - y) < dept.radius,
    file(category, text) {
      const cat = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];
      const clean = String(text || '').trim().slice(0, 500) || '(silent glare, entered into record)';
      const n = state.next++;
      const outcome = outcomeFor(cat.id, clean, n);
      const repDelta = cat.rep + (outcome === 'upheld' ? 2 : outcome === 'escalated' ? 3 : 0);
      state.reputation += repDelta;
      const entry = {
        id: `CD-${String(n).padStart(4, '0')}`, n, category: cat.id, label: cat.label,
        text: clean, outcome, stamp: outcome === 'ignored' ? 'RECEIVED' : outcome.toUpperCase(),
        reply: REPLIES[outcome], repDelta,
      };
      state.queue.unshift(entry); state.queue = state.queue.slice(0, 50); save();
      return entry;
    },
    mailto(entry) {
      const subject = entry ? `COMPLAINT ${entry.id} — ${entry.label}` : 'COMPLAINT FOR THE DEPARTMENT';
      const body = entry
        ? `Miss Information Boots stamped this ${entry.stamp}.\n\n${entry.text}\n\n— filed at the Complaints Department, SkidZ on the Block. Write me into the game.`
        : 'Dear Complaints Department,\n\n(complaint / suggestion / dumb brilliant idea here)\n\n— write me into the game.';
      return `mailto:${MAIL_SLOT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    },
    draw(ctx, camera) {
      const sx = x - camera.x, sy = y - camera.y;
      ctx.save();
      // desk, sign, Boots herself (procedural until her sprite lands)
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(sx - 46, sy - 6, 92, 26);
      ctx.fillStyle = '#f5e84a'; ctx.fillRect(sx - 52, sy - 58, 104, 22);
      ctx.fillStyle = '#14100a'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText('COMPLAINTS DEPT', sx, sy - 49);
      ctx.font = '8px monospace'; ctx.fillText('MISS INFORMATION BOOTS', sx, sy - 40);
      ctx.fillStyle = '#d94f8a'; ctx.fillRect(sx - 8, sy - 34, 16, 28); // coat
      ctx.fillStyle = '#e8b88a'; ctx.beginPath(); ctx.arc(sx, sy - 40, 7, 0, 7); ctx.fill(); // head
      ctx.fillStyle = '#14100a'; ctx.fillRect(sx - 9, sy - 50, 18, 5); // hat brim
      ctx.fillRect(sx - 12, sy + 20, 7, 14); ctx.fillRect(sx + 5, sy + 20, 7, 14); // THE BOOTS
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace';
      ctx.fillText(`QUEUE ${state.queue.length} · REP ${state.reputation}`, sx, sy + 46);
      ctx.fillStyle = '#7df9ff'; ctx.font = '8px monospace';
      ctx.fillText(`MAIL SLOT: ${MAIL_SLOT}`, sx, sy + 57);
      ctx.restore();
    },
    // DOM overlay: categories + free text + stamp receipt + queue board + mail slot
    openUI(onDone) {
      if (typeof document === 'undefined') return null;
      dept.open = true;
      const el = document.createElement('div');
      el.id = 'complaints-dept';
      el.style.cssText = 'position:fixed;inset:0;background:rgba(10,8,4,.88);z-index:60;display:flex;align-items:center;justify-content:center;font-family:monospace';
      el.innerHTML = `<div style="background:#f3e9c8;color:#14100a;max-width:520px;width:92%;padding:18px;border:4px solid #14100a;box-shadow:8px 8px 0 #d94f8a">
        <h2 style="margin:0">📋 COMPLAINTS DEPARTMENT</h2>
        <p><b>Miss Information Boots</b> presiding. “${dept.bark()}”</p>
        <label>Category<br><select id="cd-cat" style="width:100%;padding:8px">${CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></label>
        <label>Your complaint (be specific, be funny, be furious)<br>
        <textarea id="cd-text" rows="4" maxlength="500" style="width:100%;padding:8px" placeholder="The pigeons have unionized against me personally…"></textarea></label>
        <div id="cd-out" style="min-height:44px;margin:8px 0"></div>
        <button id="cd-file" style="padding:10px 14px;font-weight:bold">FILE IT 📌</button>
        <a id="cd-mail" href="${dept.mailto(null)}" style="padding:10px 14px;display:inline-block;background:#14100a;color:#7df9ff">✉️ EMAIL THE MAIL SLOT — FUN &amp; ENCOURAGED</a>
        <button id="cd-close" style="padding:10px 14px">LEAVE</button>
        <p style="font-size:12px">Real mail slot: <b>${MAIL_SLOT}</b> — complaints &amp; suggestions forwarded to Zack so he can write that shit into the game. Seriously. Send the dumb ones too.</p>
        <div id="cd-queue" style="font-size:12px;max-height:110px;overflow:auto;border-top:2px dashed #14100a;padding-top:6px"></div></div>`;
      document.body.appendChild(el);
      const renderQueue = () => {
        el.querySelector('#cd-queue').innerHTML = '<b>QUEUE BOARD</b><br>' +
          (state.queue.slice(0, 8).map((q) => `${q.id} [${q.stamp}] ${q.label} — ${q.text.slice(0, 60)}`).join('<br>') || 'Empty. Suspiciously peaceful.');
      };
      renderQueue();
      el.querySelector('#cd-file').onclick = () => {
        const entry = dept.file(el.querySelector('#cd-cat').value, el.querySelector('#cd-text').value);
        el.querySelector('#cd-out').innerHTML = `<b style="border:3px solid #c0392b;color:#c0392b;padding:2px 8px;transform:rotate(-3deg);display:inline-block">${entry.stamp} ${entry.id}</b><br>${entry.reply}<br>Reputation +${entry.repDelta} (now ${state.reputation})`;
        el.querySelector('#cd-mail').href = dept.mailto(entry);
        el.querySelector('#cd-mail').textContent = `✉️ EMAIL ${entry.id} TO THE MAIL SLOT`;
        renderQueue(); onDone?.(entry);
      };
      el.querySelector('#cd-close').onclick = () => { dept.open = false; el.remove(); };
      return el;
    },
  };
  return dept;
}
