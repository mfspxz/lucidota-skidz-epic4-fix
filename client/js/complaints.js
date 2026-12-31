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
// BEG FOR COMPLAINTS campaign — Boots is not above begging. She is
// below it, kneeling on the good rug, holding the stamp like a rose.
export const BEG_LINES = [
  'PLEASE. I am BEGGING you. Complain at me. The drawer is empty and so am I.',
  'One complaint. ONE. I will stamp it so hard the pigeons feel it in their knees.',
  'Darling, I have a queue board and no queue. This is a cry for paperwork.',
  'Tell me what the city did. Tell me what the WEATHER did. I can take it. I cannot take silence.',
  'Every complaint filed is a love letter to a functioning grievance system. Write me one.',
  'The mail slot is hungry. lucidota@muse.ai. Feed it your dumbest, brilliantest grievance.',
  'Praise counts too, coward. NOT A COMPLAINT is a category and I will weep stamping it.',
];
export const POSTERS = [
  { head: 'PLEASE COMPLAIN', sub: 'Miss Information Boots is BEGGING', foot: 'Complaints Dept · east of spawn · E to file' },
  { head: 'YOUR GRIEVANCE HERE', sub: 'Stamped. Numbered. Entered into the record.', foot: 'lucidota@muse.ai — fun & encouraged' },
  { head: 'SILENCE = NO STAMP', sub: 'The pigeon counsel needs cases', foot: 'File one. File seven. Get rewarded.' },
  { head: 'BEGGING, OFFICIALLY', sub: 'Boots kneels so the block can stand', foot: 'play.cutecity.cc — bring a complaint' },
];
// Quest chain: cumulative filings -> reward. Claimed once, persisted.
export const BEG_QUESTS = [
  { id: 'first-grievance', at: 1, title: 'FIRST GRIEVANCE', cred: 5, item: 'Warm Stamp Kiss' },
  { id: 'triple-stamp', at: 3, title: 'TRIPLE STAMP', cred: 10, item: 'Loud Drawer Key' },
  { id: 'lucky-seven', at: 7, title: 'LUCKY SEVEN SINS OF THE CITY', cred: 25, item: 'Golden Complaint Pad' },
  { id: 'bakers-dozen', at: 13, title: "BAKER'S DOZEN OF BEEF", cred: 40, item: 'Pigeon Counsel Retainer' },
  { id: 'quarter-century', at: 25, title: 'QUARTER-CENTURY OF COMPLAINT', cred: 69, item: 'Boots Kneels For You (Once)' },
  { id: 'half-hundred', at: 50, title: 'HALF-HUNDRED HERO OF THE QUEUE', cred: 150, item: 'Absurd Tribunal Gavel' },
];
export function shareText(entry = null) {
  const base = entry
    ? `I filed complaint ${entry.id} [${entry.stamp}] at Miss Information Boots' Complaints Department in SkidZ on the Block. She BEGGED me to.`
    : 'Miss Information Boots is literally BEGGING for complaints in SkidZ on the Block.';
  return `${base} File yours, get stamped, maybe get written into the game: https://play.cutecity.cc — or email the mail slot ${MAIL_SLOT}. Send the dumb ones too. 📋📌`;
}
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
  let state = { next: 1, reputation: 0, queue: [], filed: 0, claimed: [], shares: 0 };
  try { const raw = storage?.getItem('skidz-complaints'); if (raw) state = { ...state, ...JSON.parse(raw) }; } catch {}
  const save = () => { try { storage?.setItem('skidz-complaints', JSON.stringify(state)); } catch {} };
  const dept = {
    x, y, radius: 90, open: false,
    get reputation() { return state.reputation; },
    queue: () => [...state.queue],
    bark: (n = state.next) => BARKS[n % BARKS.length],
    begLine: (n = state.filed) => BEG_LINES[n % BEG_LINES.length],
    filedCount: () => state.filed,
    questProgress() {
      const nextQ = BEG_QUESTS.find((q) => !state.claimed.includes(q.id)) || null;
      return { filed: state.filed, claimed: [...state.claimed], next: nextQ,
        label: nextQ ? `${nextQ.title}: ${Math.min(state.filed, nextQ.at)}/${nextQ.at} complaints` : 'ALL BEGGING QUESTS COMPLETE — Boots is sated' };
    },
    share(entry = null) { state.shares += 1; save(); return shareText(entry); },
    // Surface the multiplayer board (entries from other skids) merged
    // with the local queue, newest first, deduped by text+name.
    boardSurface(mpBoard = []) {
      const seen = new Set(); const out = [];
      for (const e of [...mpBoard].reverse()) {
        const k = `${e.name || ''}|${e.text || ''}`; if (seen.has(k)) continue; seen.add(k);
        out.push({ who: e.name || 'a skid', cat: e.cat || 'block', text: String(e.text || '').slice(0, 120), remote: true });
      }
      for (const q of state.queue) out.push({ who: 'you', cat: q.category, text: q.text.slice(0, 120), id: q.id, stamp: q.stamp, remote: false });
      return out.slice(0, 12);
    },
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
      state.filed += 1;
      const quest = BEG_QUESTS.find((q) => state.filed >= q.at && !state.claimed.includes(q.id)) || null;
      if (quest) { state.claimed.push(quest.id); entry.quest = quest; entry.reward = { cred: quest.cred, item: quest.item }; }
      entry.begNext = dept.questProgress().label;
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
      // BEGGING posters flanking the desk, rotating by filings.
      for (const [i, dx] of [[0, -118], [1, 118]]) {
        const p = POSTERS[(state.filed + i) % POSTERS.length];
        ctx.fillStyle = i ? '#f5e84a' : '#ff7ad9'; ctx.fillRect(sx + dx - 52, sy - 62, 104, 74);
        ctx.fillStyle = '#14100a'; ctx.font = 'bold 10px monospace';
        ctx.fillText(p.head, sx + dx, sy - 46);
        ctx.font = '7px monospace';
        ctx.fillText(p.sub.slice(0, 34), sx + dx, sy - 32);
        ctx.fillText(p.foot.slice(0, 36), sx + dx, sy - 18);
        ctx.font = 'bold 8px monospace'; ctx.fillText('E — FILE · PLEASE', sx + dx, sy + 2);
      }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace';
      ctx.fillText(`🙏 ${dept.questProgress().label}`, sx, sy + 70);
      ctx.restore();
    },
    // DOM overlay: categories + free text + stamp receipt + queue board + mail slot
    openUI(onDone, mpBoard = []) {
      if (typeof document === 'undefined') return null;
      dept.open = true;
      const el = document.createElement('div');
      el.id = 'complaints-dept';
      el.style.cssText = 'position:fixed;inset:0;background:rgba(10,8,4,.88);z-index:60;display:flex;align-items:center;justify-content:center;font-family:monospace';
      el.innerHTML = `<div style="background:#f3e9c8;color:#14100a;max-width:520px;width:92%;padding:18px;border:4px solid #14100a;box-shadow:8px 8px 0 #d94f8a">
        <h2 style="margin:0">📋 COMPLAINTS DEPARTMENT</h2>
        <p><b>Miss Information Boots</b> presiding. “${dept.bark()}”</p><p style="background:#d94f8a;color:#fff;padding:8px"><b>🙏 BEGGING, OFFICIALLY:</b> ${dept.begLine()}<br><small>${dept.questProgress().label} — rewards at 1/3/7/13/25/50 filings</small></p>
        <label>Category<br><select id="cd-cat" style="width:100%;padding:8px">${CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select></label>
        <label>Your complaint (be specific, be funny, be furious)<br>
        <textarea id="cd-text" rows="4" maxlength="500" style="width:100%;padding:8px" placeholder="The pigeons have unionized against me personally…"></textarea></label>
        <div id="cd-out" style="min-height:44px;margin:8px 0"></div>
        <button id="cd-file" style="padding:10px 14px;font-weight:bold">FILE IT 📌</button>
        <a id="cd-mail" href="${dept.mailto(null)}" style="padding:10px 14px;display:inline-block;background:#14100a;color:#7df9ff">✉️ EMAIL THE MAIL SLOT — FUN &amp; ENCOURAGED</a>
        <button id="cd-share" style="padding:10px 14px">📣 COPY SHARE TEXT</button><button id="cd-close" style="padding:10px 14px">LEAVE</button>
        <p style="font-size:12px">Real mail slot: <b>${MAIL_SLOT}</b> — complaints &amp; suggestions forwarded to Zack so he can write that shit into the game. Seriously. Send the dumb ones too.</p>
        <div id="cd-queue" style="font-size:12px;max-height:110px;overflow:auto;border-top:2px dashed #14100a;padding-top:6px"></div></div>`;
      document.body.appendChild(el);
      const renderQueue = () => {
        const rows = dept.boardSurface(mpBoard);
        el.querySelector('#cd-queue').innerHTML = '<b>QUEUE BOARD — THE WHOLE BLOCK (multiplayer)</b><br>' +
          (rows.map((r) => `${r.remote ? '🌐' : '📌'} ${r.who}${r.id ? ' ' + r.id + ' [' + r.stamp + ']' : ''} — ${r.text.slice(0, 60)}`).join('<br>') || 'Empty. Suspiciously peaceful. Boots is BEGGING.');
      };
      renderQueue();
      el.querySelector('#cd-file').onclick = () => {
        const entry = dept.file(el.querySelector('#cd-cat').value, el.querySelector('#cd-text').value);
        el.querySelector('#cd-out').innerHTML = `<b style="border:3px solid #c0392b;color:#c0392b;padding:2px 8px;transform:rotate(-3deg);display:inline-block">${entry.stamp} ${entry.id}</b><br>${entry.reply}<br>Reputation +${entry.repDelta} (now ${state.reputation})`;
        el.querySelector('#cd-mail').href = dept.mailto(entry);
        el.querySelector('#cd-mail').textContent = `✉️ EMAIL ${entry.id} TO THE MAIL SLOT`;
        el.querySelector('#cd-out').innerHTML += entry.quest ? `<br>🏆 QUEST ${entry.quest.title} — +${entry.reward.cred} CRED · ${entry.reward.item}` : `<br>${entry.begNext}`; lastEntry = entry; renderQueue(); onDone?.(entry);
      };
      let lastEntry = null; el.querySelector('#cd-share').onclick = async () => { const t = dept.share(lastEntry); try { await navigator.clipboard.writeText(t); el.querySelector('#cd-share').textContent = '📣 COPIED — GO BEG ELSEWHERE'; } catch { window.prompt('Copy share text:', t); } }; el.querySelector('#cd-close').onclick = () => { dept.open = false; el.remove(); };
      return el;
    },
  };
  return dept;
}
