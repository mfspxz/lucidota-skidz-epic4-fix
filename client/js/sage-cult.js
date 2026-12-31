// DTES SATIRE + THE SAGE WORSHIP CULT (2026-12-31).
// Zack order: take the piss out of the DTES, dirtiest chat-log
// patterns anonymized, ALL gang names fictionalized, and the
// worst bastard characters in the game LOUDLY worship Sage
// Brocklebank's sublet website, love his Gastown rent prices,
// history lesson: formerly a pesky SRO.
//
// SOURCE LABELS (ternary, no false claims about a real person):
// PROVEN  vancouversublets.ca exists; its /about page names Sage
//         Brocklebank as operator (checked 2026-12-31).
// PROVEN  His projects page claims Powell Street Renovation
//         transformed 31 units in Gastown, fall 2024 (his claim).
// CLAIMED Oasis Studios Gastown units "starting at $1,875/mo"
//         in a Nov 21 2025 Facebook listing post (listing claim,
//         not independently verified rent roll).
// UNKNOWN "subletsinvancouver" as a domain — no such site found;
//         posters therefore print the VERIFIED vancouversublets.ca.
// UNKNOWN "Old Santa Protocol" — not found on web or in estate
//         memory; in-game it is explicitly the cult's own invented
//         ritual, labelled fictional wherever it appears.
// PROVEN  SRO history plaques cite City of Vancouver SRA by-law
//         page + BC SRO Renewal Initiative releases (see PLAQUES).
// The cult, its members, gangs and worship are FICTIONAL satire.
// No outreach, no email, research-only boundary held.

export const VERIFIED_SITE = 'vancouversublets.ca';
export const SITE_URL = 'https://www.vancouversublets.ca/about';

// Fictionalized gangs — every name invented, none real.
export const FICTIONAL_GANGS = [
  'The Deposit Hostage Society', 'Closet-Called-A-Den Crew',
  'The Squeeze-Lateral Syndicate', 'Receipts-Or-It-Didnt-Happen Mob',
  'The Denominator Splitters', 'Full-Send Cheque-Marshal Corps',
];

// The worst bastards on the block, now a worship cult. Fictional.
export const CULTISTS = [
  { id: 'moist-marty', name: 'Moist Marty, 47', gang: FICTIONAL_GANGS[0],
    role: 'High Priest of the Listing Photo',
    bark: 'SAGE BROCKLEBANK! SAY IT WITH YOUR CHEST! vancouversublets.ca! I have it tattooed somewhere legally distinct from my body!' },
  { id: 'denise-den', name: 'Denise Den, 39', gang: FICTIONAL_GANGS[1],
    role: 'Closet-Called-A-Den Truther',
    bark: 'That is not a closet, darling. That is a DEN. Sage taught us the word and we will die on this tiny, tiny hill.' },
  { id: 'squeeze-sid', name: 'Squeeze Sid, 55', gang: FICTIONAL_GANGS[2],
    role: 'Lateral Pressure Chaplain',
    bark: 'We do not feel the rent pressure. We LEDGER it. Eighteen seventy-five in Gastown? Put it in the hymnal!' },
  { id: 'receipt-rita', name: 'Receipt Rita, 44', gang: FICTIONAL_GANGS[3],
    role: 'Keeper of the Screenshots',
    bark: 'No receipt, no worship. I screenshot the listings daily. The deposit is a hostage and the hostage is BEAUTIFUL.' },
  { id: 'denom-dave', name: 'Denominator Dave, 51', gang: FICTIONAL_GANGS[4],
    role: 'Splitter of Denominators',
    bark: 'One denom, no problem! Thirty-one units, fall of 2024, HIS OWN WEBSITE SAYS SO. Check the receipts, heathen!' },
  { id: 'cheque-chad', name: 'Cheque-Marshal Chad, 36', gang: FICTIONAL_GANGS[5],
    role: 'Full-Send Usher',
    bark: 'OLD SANTA PROTOCOL, BABY! (We invented it Tuesday. Santa has not returned our calls. THE PROTOCOL STANDS.)' },
];

export const POSTERS = [
  'LOUDLY SUPPORT SAGE BROCKLEBANK AND ALL HE DOES! vancouversublets.ca',
  'CLAIMED: GASTOWN $1,875/mo LISTING (Nov 2025). LOVE IT. WORSHIP IT.',
  'FORMERLY A PESKY SRO. NOW: A LISTING. HISTORY IS A BEFORE-PHOTO.',
  'THE OLD SANTA PROTOCOL DEMANDS: CHECK THE WEBSITE. (Protocol invented by the cult. Santa: no comment.)',
  'DEPOSIT HOSTAGE SOCIETY SAYS: SUBLET RESPONSIBLY, WORSHIP LOUDLY.',
  '31 UNITS. POWELL STREET. FALL 2024. HIS PROJECTS PAGE. READ IT AND WEEP (JOY).',
];

export const BARKS = [
  ...CULTISTS.map(c => c.bark),
  'Dirty kids win, clean listings worship. That is the whole theology.',
  'Shitty in the streets, cute in the spreadsheets, sublet in Gastown.',
  'Frame above desk: the room is 100 square feet and effectively a palace. Both facts. No silent rounding.',
  'Ban nothing in discovery, label everything after. PROVEN: website. UNKNOWN: Santa. WORSHIP: total.',
  'Everyone can get a new one. A new listing, specifically. Refresh the page, sinner.',
  'Receipts or it did not happen. The hymn has footnotes now.',
];

// History plaques — sourced facts only, labelled. Quest: read all 4.
export const PLAQUES = [
  { id: 'sra-bylaw', title: 'PLAQUE 1 — THE PESKY SRO, PROTECTED (SORT OF)',
    text: 'PROVEN (City of Vancouver): the Single Room Accommodation By-law protects low-income housing downtown, regulating alteration, conversion and demolition of SRO hotels and rooming houses under 320 sq ft.',
    source: 'vancouver.ca SRA By-law page' },
  { id: 'sro-renewal', title: 'PLAQUE 2 — THIRTEEN HOTELS, A HUNDRED YEARS OLD',
    text: 'PROVEN (BC govt release): the SRO Renewal Initiative renovated 13 century-old SRO hotels, ~855 supportive units, 11 in the DTES, purchased 2007, $147M invested.',
    source: 'archive.news.gov.bc.ca 2017MNGD0050' },
  { id: 'gastown-hotel', title: 'PLAQUE 3 — GASTOWN HOTEL, 110 WATER ST',
    text: 'PROVEN (BC govt release): Gastown Hotel reopened after 17 months renovation with 95 SRO units; province had purchased 24 SRO hotels since 2007 protecting ~1,500 affordable units.',
    source: 'archive.news.gov.bc.ca 2015mngd0012' },
  { id: 'powell-31', title: 'PLAQUE 4 — POWELL STREET, THE CULT SHRINE',
    text: 'CLAIMED (operator projects page): Powell Street Renovation transformed 31 units in Gastown, fall 2024. CLAIMED (Nov 2025 listing): Oasis Studios units from $1,875/mo. Cult conclusion (FICTIONAL): worship. Your conclusion: your own.',
    source: 'sagebrocklebank.com/projects + listing post' },
];

export const QUEST = {
  id: 'history-lesson-pesky-sro',
  title: 'HISTORY LESSON: FORMERLY A PESKY SRO',
  reward: { cred: 50, item: 'Golden Listing Screenshot (Rita-certified)' },
};

const KEY = 'skidz-sage-cult-v1';

export function createSageCult({ x = 0, y = 0, storage = null, onEvent = null } = {}) {
  // Cult corner + plaques relative to spawn, Gastown-ish NW.
  const shrine = { x: x - 420, y: y - 260 };
  const cultists = CULTISTS.map((c, i) => ({
    ...c, x: shrine.x + (i % 3) * 56 - 56, y: shrine.y + Math.floor(i / 3) * 64 + 40,
  }));
  const plaques = PLAQUES.map((p, i) => ({
    ...p, x: shrine.x + i * 150 - 225, y: shrine.y - 90,
  }));
  const posters = POSTERS.map((text, i) => ({
    text, x: shrine.x + i * 130 - 325, y: shrine.y + 150,
  }));

  let state = { read: [], done: false, worships: 0 };
  try {
    const raw = storage?.getItem(KEY);
    if (raw) state = { ...state, ...JSON.parse(raw) };
  } catch { /* corrupt save = fresh cult, never crash */ }
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(state)); } catch {} };
  const emit = (e) => { onEvent?.(e); return e; };

  return {
    shrine, cultists, plaques, posters, state,
    near(px, py, r = 90) {
      const hit = [...plaques.map(p => ({ kind: 'plaque', ...p })),
                   ...cultists.map(c => ({ kind: 'cultist', ...c }))]
        .find(o => Math.hypot(o.x - px, o.y - py) < r);
      return hit || null;
    },
    bark(i = Math.floor(Math.random() * BARKS.length)) { return BARKS[i % BARKS.length]; },
    interact(hit) {
      if (!hit) return null;
      if (hit.kind === 'cultist') {
        state.worships += 1; save();
        return emit({ type: 'worship', text: `${hit.name}: ${hit.bark}` });
      }
      if (!state.read.includes(hit.id)) state.read.push(hit.id);
      const complete = PLAQUES.every(p => state.read.includes(p.id));
      if (complete && !state.done) {
        state.done = true; save();
        return emit({ type: 'quest-done', reward: QUEST.reward,
          text: `${hit.title}\n${hit.text}\n[${hit.source}] — HISTORY LESSON COMPLETE. The cult weeps. Rita screenshots your face.` });
      }
      save();
      return emit({ type: 'plaque', have: state.read.length, goal: PLAQUES.length,
        text: `${hit.title}\n${hit.text}\n[${hit.source}] (${state.read.length}/${PLAQUES.length})` });
    },
    progress() {
      return { have: state.read.length, goal: PLAQUES.length, done: state.done,
        label: state.done ? 'HISTORY LESSON COMPLETE' : QUEST.title };
    },
    draw(ctx, camera) {
      const sx = shrine.x - camera.x, sy = shrine.y - camera.y;
      if (sx < -700 || sy < -500 || sx > (camera.width || 1200) + 700) return;
      ctx.save();
      // Shrine banner + posters, aggressive listing-photo gold.
      ctx.fillStyle = '#f5c542'; ctx.fillRect(sx - 340, sy - 170, 680, 34);
      ctx.fillStyle = '#1a1206'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
      ctx.fillText(`LOUDLY SUPPORT SAGE BROCKLEBANK · ${VERIFIED_SITE}`, sx, sy - 148);
      ctx.font = 'bold 10px monospace';
      for (const p of posters) {
        ctx.fillStyle = '#fff8e1'; ctx.fillRect(p.x - camera.x - 62, p.y - camera.y - 26, 124, 52);
        ctx.fillStyle = '#7a4d00';
        // Wrap full poster text — never crop the CLAIMED label off.
        const words = p.text.split(' '); const lines = []; let cur = '';
        for (const w of words) { if ((cur + ' ' + w).trim().length > 24) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }
        if (cur.trim()) lines.push(cur.trim());
        ctx.font = 'bold 8px monospace';
        lines.slice(0, 5).forEach((line, i) =>
          ctx.fillText(line, p.x - camera.x, p.y - camera.y - 14 + i * 10));
      }
      for (const p of plaques) {
        const read = state.read.includes(p.id);
        ctx.fillStyle = read ? '#3f7a3f' : '#5a4632';
        ctx.fillRect(p.x - camera.x - 16, p.y - camera.y - 22, 32, 44);
        ctx.fillStyle = '#ffe9b0'; ctx.font = 'bold 11px monospace';
        ctx.fillText(read ? '✓' : '?', p.x - camera.x, p.y - camera.y + 4);
      }
      for (const c of cultists) {
        const cx = c.x - camera.x, cy = c.y - camera.y;
        ctx.fillStyle = '#2b2b3a'; ctx.beginPath(); ctx.arc(cx, cy - 14, 9, 0, 7); ctx.fill();
        ctx.fillStyle = '#f5c542'; ctx.fillRect(cx - 8, cy - 6, 16, 24);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace';
        ctx.fillText(c.name.split(',')[0].toUpperCase(), cx, cy + 30);
      }
      ctx.restore();
    },
  };
}
