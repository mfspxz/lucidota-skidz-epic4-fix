// SKIDZ merch: buy at the merch-main-10 stall (v1-merch ordinary
// buy path -> economy inventory), wear from inventory here.
// Pure logic + localStorage persistence; main.js seam:
// game.merchShop = createMerchShop({inventory:()=>Economy.getState().inventory})
export const MERCH_ITEMS = [
  { id: 'trike_sign_tee', slot: 'torso', label: 'Trike Sign Tee', render: { body: '#111111', trim: '#ff2ea6', title: 'EAT PUSSY OR DIE' } },
  { id: 'boots_stamp_hoodie', slot: 'torso', label: 'Boots Stamp Hoodie', render: { body: '#f5e84a', trim: '#c81e1e', title: 'RECEIVED' } },
  { id: 'balmoral_tee', slot: 'torso', label: 'Balmoral House Rules Tee', render: { body: '#1a1a2e', trim: '#ff7a59', title: 'EYES YES. HANDS NO.' } },
  { id: 'hobo_cop_cap', slot: 'head', label: 'Hobo Cop Cap', render: { body: '#2e4a2e', trim: '#c0c0c0', title: 'HOBO COP' } },
  { id: 'pony_glitter', slot: 'sparkle', label: 'Pony Glitter (Pocket)', render: { body: '#ffb6e8', trim: '#ffffff', title: '✨' } },
  { id: 'complaint_pad', slot: 'held', label: 'Complaint Form Pad', render: { body: '#ffffff', trim: '#c81e1e', title: 'CD-####' } },
  { id: 'sparkle_pony_plush', slot: 'companion', label: 'Metal Sparkle Pony Plush', render: { body: '#c0c0c0', trim: '#ff2ea6', title: 'NEIGH' } },
  { id: 'famation_poster', slot: 'held', label: 'FAMATION Poster', render: { body: '#ffd700', trim: '#111111', title: 'LOUDLY SUPPORT' } },
];
const BY_ID = Object.fromEntries(MERCH_ITEMS.map(i => [i.id, i]));
const KEY = 'skidz-merch-worn-v1';

export function createMerchShop({ inventory = () => ({}), storage = null } = {}) {
  let worn = {};
  try { worn = JSON.parse(storage?.getItem(KEY) || '{}') || {}; } catch { worn = {}; }
  const save = () => { try { storage?.setItem(KEY, JSON.stringify(worn)); } catch {} };
  return {
    catalog: MERCH_ITEMS,
    owned() { const inv = inventory() || {}; return MERCH_ITEMS.filter(i => (inv[i.id] || 0) > 0); },
    wear(id) {
      const item = BY_ID[id];
      if (!item) return { ok: false, code: 'unknown-merch' };
      if (!((inventory() || {})[id] > 0)) return { ok: false, code: 'not-owned', label: item.label };
      worn[item.slot] = id; save();
      return { ok: true, slot: item.slot, label: item.label, render: item.render };
    },
    unwear(slot) { delete worn[slot]; save(); return { ok: true, slot }; },
    worn() { return { ...worn }; },
    // Shape player.js appearance cosmetics expects for outfit slot.
    outfitCosmetic() {
      const item = BY_ID[worn.torso];
      return item ? { name: item.label, render: item.render } : null;
    },
    drawWorn(ctx, x, y) {
      for (const id of Object.values(worn)) {
        const item = BY_ID[id]; if (!item) continue;
        ctx.save(); ctx.fillStyle = item.render.trim;
        ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
        ctx.fillText(item.render.title, x, y - 34); ctx.restore();
      }
    },
  };
}
