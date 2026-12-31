// Radio rotation + station test (NYE radios lane).
let pass = 0, fail = 0;
const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? ' — ' + d : ''}`); };
const { STATIONS, createRotation, createRadio, nyeCountdown } = await import('../client/js/radio.js');

check('6 stations incl off+pairate', STATIONS.length === 6 && STATIONS[1].id === 'pairate');
check('station ids', STATIONS.map(s => s.id).join(',') === 'off,pairate,talk,transit,balmoral,nye');

// pAIrate Julie rules over 28 songs.
const rot = createRotation('pairate', 42);
const seq = [];
let songs = 0;
while (songs < 28) { const it = rot.next(); seq.push(it); if (it.type === 'song') songs++; }
// drain inserts after song 28
while (rot.queued) seq.push(rot.next());
const laundryAt = [], tayAfter = [], adAfter = [];
let sc = 0;
for (const it of seq) {
  if (it.type === 'song') sc = it.songNumber;
  if (it.type === 'laundry') laundryAt.push(sc);
  if (it.type === 'tay') tayAfter.push(sc);
  if (it.type === 'commercial') adAfter.push(sc);
}
check('Laundry Day Riot after every 4 songs', JSON.stringify(laundryAt) === '[4,8,12,16,20,24,28]', laundryAt.join(','));
check('Tay after every 7th song', JSON.stringify(tayAfter) === '[7,14,21,28]', tayAfter.join(','));
check('commercial after every 3rd song', adAfter.every(n => n % 3 === 0) && adAfter.length === 9, adAfter.join(','));
check('laundry title exact', seq.find(i => i.type === 'laundry').title === 'Laundry Day Riot');
// Order at song 12 boundary: commercial before laundry.
const i12 = seq.findIndex(i => i.type === 'song' && i.songNumber === 12);
check('boundary order ad->laundry', seq[i12 + 1].type === 'commercial' && seq[i12 + 2].type === 'laundry');
// Deterministic.
const a = createRotation('pairate', 7), b = createRotation('pairate', 7);
check('seeded deterministic', JSON.stringify([a.next(), a.next()]) === JSON.stringify([b.next(), b.next()]));

for (const id of ['talk', 'transit', 'balmoral', 'nye']) {
  const r = createRotation(id, 1);
  const items = Array.from({ length: 12 }, () => r.next());
  check(`${id} produces items`, items.every(i => i.title && i.seconds > 0), items[0].type);
}
check('nye countdown 23:30 = 1800s', nyeCountdown(23.5) === 1800);
check('nye countdown midnight wraps 0', nyeCountdown(0) === 0);

// Radio controller headless (no AudioContext/speechSynthesis in node).
const store = new Map();
const radio = createRadio({ storage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } });
check('default station pairate', radio.station.id === 'pairate');
check('next -> talk', radio.next().id === 'talk');
check('prev -> pairate', radio.prev().id === 'pairate');
check('wrap prev past off', radio.setStationById('off') && radio.prev().id === 'nye');
check('volume clamp', radio.setVolume(2) === 1 && radio.setVolume(-1) === 0);
radio.setVolume(0.5);
radio.setStationById('pairate');
const cur = radio.update(0.1, 23);
check('update yields current item', Boolean(cur && cur.title), cur?.title);
check('prefs persisted', JSON.parse(store.get('skidz.radio.v1')).station === 'pairate');
check('voice toggle', radio.toggleVoice() === false && radio.toggleVoice() === true);
// Draw no-throw with stub ctx.
const stub = { save(){}, restore(){}, fillRect(){}, fillText(){}, measureText: t => ({ width: t.length * 7 }), set font(v){}, set fillStyle(v){}, set textAlign(v){} };
let drew = true; try { radio.draw(stub, 800, 600, 0, 23.5); } catch { drew = false; }
check('draw no-throw', drew);

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
