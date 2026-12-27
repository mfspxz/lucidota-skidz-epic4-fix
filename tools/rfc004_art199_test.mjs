// RFC-004 ART-199 — The Argyll (way 299783925).
//
// The way: 6 raw points, 5 distinct nodes; bounds
// 753.94 x 1265.32 game px; distinct-node centroid
// (147431.11, 137824.91); 474.1 m from the Main x Hastings
// anchor (162586, 137111) at 32 px/m; polygon area
// 548.0 m2. The 183rd named polygon dressed. Stored name
// exactly "The Argyll" — the building's own name: the
// Argyll Hotel, 106 W Hastings St (City Council minutes,
// 2012-02-28, item 10, read in full: a $235,000 grant to
// Atira Women's Resource Society "towards the renovations
// and reopening of the 47 room Argyll Hotel at 106 West
// Hastings Street", Lot 21 and the east 24.5 feet of
// Lot 20, Block 28, DL 541, subject to Atira's lease; a
// City report of 2022 calls it "the Argyll Building").
// The registers name the place by ADDRESS only: CRHP
// 8625 "106 West Hastings Street" (Other Name(s): n/a)
// and the City dataset's name field is N/A — the address
// is carried beside the building's own name, never
// substituted for it. OSM way v8 (fetched live):
// building=commercial, building:levels=3,
// building:material=brick, roof:shape=flat, start_date
// 1905, architect "John Edmeston Parr;Thomas Arthur
// Fee", architect:wikidata Q17111731 — verified against
// Wikidata: the entity is the FIRM "Parr and Fee", not
// an individual, consistent with the register. Built
// 1904-1905 by architects Parr and Fee for the Thompson
// Brothers (CRHP Statement of Significance, read in
// full); first occupant Charley Dunn & Company, tailors;
// Bismarck Café from 1907; Black and White Hat Store
// 1916-1935; Owl Drugs for sixty years; now stores and
// rental apartments above (CRHP) and the 47-room Argyll
// Hotel SRO under Atira's lease (Council, 2012).
//
// Heritage — LISTED on the Vancouver Heritage Register,
// NOT designated, proven leg by leg at its true level.
// City of Vancouver heritage-sites dataset RUN LIVE
// (2,495 records / 2,495 unique ids, sha256 4e7af0ab...;
// affine fit from the way's own OSM nodes to game px,
// max residual 0.062 px): exactly ONE record inside the
// way — id 2305, 106 W HASTINGS ST, building name N/A,
// evaluationgroup B, EVERY designation flag No
// (municipal/provincial/HRA/interior/landscape/
// conservation-area/covenant/federal), status Active.
// A full-dataset name search for "Argyll" returns
// nothing. The nearest other records sit OUTSIDE the
// way and are fenced (id 2330, 108-110 W Hastings, 3.7 m
// out; id 2307, 112 W Hastings, 11.5 m out). CRHP 8625:
// Formally Recognized 1994/11/21, Listed on the Canadian
// Register 2008/01/24, source City of Vancouver Heritage
// Conservation Program; the estate's cached list
// (Wikipedia wikitext fetched live, sha256 11d02d24...,
// verified via the Lipsett Building entry idm 2525)
// carries the place as an HPC row, idm 8625, named by
// address, image = this building's Commons photograph.
// VHF Heritage Site Finder carries the address with the
// same City text. The two legs are carried exactly:
// CRHP records formal recognition (1994) while the
// dataset's designation flags are ALL No — recognition
// here is register listing (evaluation B), and NO
// designation instrument appears in any source read;
// the status is stated as listing, never promoted to
// designation. The building's SRO-hotel use is a
// housing fact, stated as exactly that.
//
// Photographs: Commons holds two frames of THIS
// building, both SHA-1-verified and judged sequentially
// on PIL crops (EXIF orientation applied — the 2022
// frame is stored rotated, orientation 6): (1)
// File:106 West Hastings Vancouver.jpg (Mpeel,
// 2022-05-15, GPS at the NE corner looking SW; the
// register's own list image) — the corner view: the
// Hastings (north) facade with 6 bays per upper floor
// plus the chamfered corner bay returning to Abbott St,
// and the Abbott (east) elevation's north portion; (2)
// File:106 W Hastings.jpg (2015) — the Hastings facade
// straight on. Both ground the drawn elevation: the
// north (Hastings) facade — three storeys, painted buff
// brick, plain dark cornice band (the dentilled cornice
// is character-defining per CRHP), stone string courses
// between floors, six bays of tall narrow one-over-one
// double-hung sash windows with dark frames on each
// upper floor, and a dark plate-glass retail storefront
// ground floor with a transom band. The grey rusticated
// stone building at the frames' west edge is the
// NEIGHBOUR (108-110 W Hastings) — fenced; the Dominion
// Building's cupola behind the roofline is a neighbour
// landmark — fenced. The Abbott elevation is only
// partially photographed (its north portion) and is NOT
// drawn. Signs: NO permanent building lettering is
// documented in any source read and none is
// glyph-legible in either photograph — the only
// lettering present is tenant dressing (PRADO, BOBA RUN
// storefront signs; FOR LEASE posters), recorded, not
// transcribed; the portrait carries NO text.
//
// Portrait: master-b of four generated (4 calls, 4
// landed, 0 failures), ACCEPTED CLEAN — three storeys,
// six bays, buff brick, dentil cornice, string courses,
// tall one-over-one sashes, continuous plate-glass
// storefront with transom band, exactly ONE lit window
// (second floor, third bay), no text. Master-a REJECTED
// (eight bays against the photographed six), master-c
// REJECTED (eight bays; amber glow bleed onto the wall
// around the lit window), master-d REJECTED (squat
// paired fenestration against the photographed tall
// sashes; storefront broken into four pier-divided
// shopfronts against the photographed continuous
// storefront system). NO corrections. Disclosed
// variations: the master's windows carry flat lintel
// bands where the photograph's heads read as one
// continuous dark band; the photographed chamfered
// corner bay is not dealt (flat elevation of the
// principal face only); the ground-floor door position
// inside the storefront band is the master's. Build:
// MASK-BASED against the master's own plum (64,37,66)
// at sum-dist >40 (content bbox stable x 107..1240,
// y 120..1692 at thresholds 30/40/50/60), background set
// to family plum exactly; content 1134x1573 scaled
// uniformly 1.3299 to 1508x2092, centred at (0, 253) on
// the 1508x2599 canvas — a placement variant, stated
// plainly. Pockets 10,856 components / 26,559 px
// ring-median restored (texture scale — the ink
// hatching's enclosed gaps). Census on the shipped
// asset: painted 78.2% (placement shape, stated — not
// the family's painted-share floor), pale mass
// 1,153,662 px, dark glass 1,694,108 px (dark counted
// among painted pixels, the suite convention). The lit
// invariant is FIELD-scoped to the lit window (field
// x 560..720, y 1280..1720; the window's dealt-amber
// components, 5,337 + 4,195 + 3,308 + 2,554 + 181 px,
// are split by its own sash cross): dealt-amber 17,905
// in / 25,544 out as buff-brick speckle (6,833
// components outside, the largest 76 px — the suite's
// component threshold is set at >=100 px, above the
// measured speckle and >25x below the lit window's own
// components, reason stated); tight-amber 1,647 in /
// 0 out. Leak ZERO, full canvas unscoped.

import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DTES_BUILDINGS } from '../client/js/dtes-geometry.js';
import { BUILDING_ART, buildingArtKey } from '../client/js/building-art.js';
import { decodePNG } from './png_codec.mjs';

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failures = 0;
function check(name, ok, detail = '') {
  if (ok) { console.log(`PASS ${name}`); }
  else { failures += 1; console.log(`FAIL ${name} ${detail}`); }
}

const byId = new Map(DTES_BUILDINGS.map(b => [Number(b.id), b]));
const src = byId.get(299783925);
check('way 299783925 exists in the shipped geometry', Boolean(src));
check('stored name is exactly "The Argyll"', src && src.name === 'The Argyll', src && src.name);
check('polygon has 6 raw points and exactly 5 distinct nodes',
  src && src.points.length === 6 && new Set(src.points.map(p => p.join(','))).size === 5,
  src && `${src.points.length}/${new Set(src.points.map(p => p.join(','))).size}`);
const xs0 = src.points.map(p => p[0]), ys0 = src.points.map(p => p[1]);
const bw0 = Math.max(...xs0) - Math.min(...xs0), bh0 = Math.max(...ys0) - Math.min(...ys0);
check('footprint bounds are 753.94 x 1265.32 game px (±0.5)',
  Math.abs(bw0 - 753.94) <= 0.5 && Math.abs(bh0 - 1265.32) <= 0.5, `${bw0.toFixed(2)}x${bh0.toFixed(2)}`);
const distinctPts = [...new Map(src.points.map(p => [p.join(','), p])).values()];
const ccx = distinctPts.reduce((s, p) => s + p[0], 0) / distinctPts.length;
const ccy = distinctPts.reduce((s, p) => s + p[1], 0) / distinctPts.length;
check('distinct-node centroid is (147431.11, 137824.91) (±1)',
  Math.abs(ccx - 147431.11) <= 1 && Math.abs(ccy - 137824.91) <= 1, `${ccx.toFixed(2)},${ccy.toFixed(2)}`);
const anchorM = Math.hypot(ccx - 162586, ccy - 137111) / 32;
check('anchor distance is 474.1 m (±1)', Math.abs(anchorM - 474.1) <= 1, anchorM.toFixed(1));
check('registry maps 299783925 to the-argyll', BUILDING_ART.get(299783925) === 'the-argyll');
check('registry now holds 186 footprints', BUILDING_ART.size === 186, `${BUILDING_ART.size}`);

const named = DTES_BUILDINGS.filter(b => b.name);
const dressedNamed = named.filter(b => BUILDING_ART.has(Number(b.id)));
check('audit: exactly 183 of 353 named polygons dressed', named.length === 353 && dressedNamed.length === 183,
  `${dressedNamed.length}/${named.length}`);
check('Des Brisay Block (136570551) is not dressed',
  buildingArtKey(byId.get(136570551)) === null);
check('buildingArtKey stays null for an unregistered building', buildingArtKey({ id: 136570551 }) === null);
check('sibling Gastown Hotel (136570540) entry intact', BUILDING_ART.get(136570540) === 'gastown-hotel');
check('sibling Mavis McMullen Place Downtown (297968283) entry intact', BUILDING_ART.get(297968283) === 'mavis-mcmullen-place-downtown');
check('sibling Woodward\'s pedestrian bridge (363413673) entry intact', BUILDING_ART.get(363413673) === 'woodwards-pedestrian-bridge');

const file = path.join(repoRoot, 'client', 'assets', 'buildings', 'the-argyll.png');
check('asset the-argyll.png exists', existsSync(file));
const raw = readFileSync(file);
check('asset sha256 matches the ART-199 receipt',
  createHash('sha256').update(raw).digest('hex') === '23803ed694b50903c72ae578c3151c31c399610f64877560d96d2cbabda7a7ce');
check('asset has a PNG signature',
  raw.length > 8 && raw[0] === 0x89 && raw[1] === 0x50 && raw[2] === 0x4e && raw[3] === 0x47);

const { width, height, data: pixels } = decodePNG(raw);
const xs = src.points.map(p => p[0]), ys = src.points.map(p => p[1]);
const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
function heightPx(idStr) {
  let h = 2166136261;
  for (const ch of idStr) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return 18 + (h % 5) * 8 + 8;
}
check('heightPx follows the ID-based formula (34)', heightPx('299783925') === 34, `${heightPx('299783925')}`);
check('asset is exactly 2x the draw rect',
  width === Math.round(2 * bw) && height === Math.round(2 * (bh + heightPx('299783925'))),
  `${width}x${height} vs ${Math.round(2 * bw)}x${Math.round(2 * (bh + 34))}`);

const total = width * height;
const dist = (i, r, g, b) => Math.max(Math.abs(pixels[i] - r), Math.abs(pixels[i + 1] - g), Math.abs(pixels[i + 2] - b));
let painted = 0, pale = 0, dark = 0;
let ambIn = 0, tightIn = 0, tightOut = 0;
const ambOutMask = new Uint8Array(total);
let cMinX = 1e9, cMaxX = -1, cMinY = 1e9, cMaxY = -1;
for (let p = 0, i = 0; p < total; p += 1, i += 4) {
  const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
  const x = p % width, y = Math.floor(p / width);
  const isPlum = dist(i, 89, 25, 91) <= 12;
  if (!isPlum) {
    painted += 1;
    if (x < cMinX) cMinX = x; if (x > cMaxX) cMaxX = x;
    if (y < cMinY) cMinY = y; if (y > cMaxY) cMaxY = y;
    if (r + g + b < 300) dark += 1;
  }
  if (r + g + b > 380) pale += 1;
  const inField = x >= 560 && x <= 720 && y >= 1280 && y <= 1720;
  if (r > 150 && g > 70 && g < 190 && b < 110 && r - b > 60) {
    if (inField) ambIn += 1; else ambOutMask[p] = 1;
  }
  if (r > 170 && g > 100 && g < 175 && b < 80 && r - b > 100) {
    if (inField) tightIn += 1; else tightOut += 1;
  }
}
check('painted share is at least 75% (measured 78.2% — placement variant, content centred vertically)',
  painted / total >= 0.75, `${(100 * painted / total).toFixed(1)}%`);
check('pale mass (buff brick walls) >= 1,100,000 px (measured 1,153,662)', pale >= 1100000, `${pale}`);
check('dark glass mass >= 1,600,000 px (measured 1,694,108)', dark >= 1600000, `${dark}`);
check('content bbox spans the canvas width with plum bands above and below (x 0..1507, y 253..2344, ±3)',
  cMinX === 0 && Math.abs(cMaxX - 1507) <= 3 && Math.abs(cMinY - 253) <= 3 && Math.abs(cMaxY - 2344) <= 3,
  `x ${cMinX}..${cMaxX}, y ${cMinY}..${cMaxY}`);
check('dealt-amber count in the lit field >= 15,000 px (measured 17,905 — the one lit window)', ambIn >= 15000, `${ambIn}`);
check('tight-amber exists only inside the lit field (measured 1,647 in / 0 out)',
  tightIn >= 1000 && tightOut === 0, `in ${tightIn} out ${tightOut}`);

function bigComponents(mask, minSize) {
  const seen = new Uint8Array(total);
  let count = 0;
  const stack = [];
  for (let s = 0; s < total; s += 1) {
    if (!mask[s] || seen[s]) continue;
    let size = 0;
    stack.push(s); seen[s] = 1;
    while (stack.length) {
      const c = stack.pop(); size += 1;
      const cx = c % width, cy = Math.floor(c / width);
      if (cx > 0 && mask[c - 1] && !seen[c - 1]) { seen[c - 1] = 1; stack.push(c - 1); }
      if (cx < width - 1 && mask[c + 1] && !seen[c + 1]) { seen[c + 1] = 1; stack.push(c + 1); }
      if (cy > 0 && mask[c - width] && !seen[c - width]) { seen[c - width] = 1; stack.push(c - width); }
      if (cy < height - 1 && mask[c + width] && !seen[c + width]) { seen[c + width] = 1; stack.push(c + width); }
    }
    if (size >= minSize) count += 1;
  }
  return count;
}
// Out-of-field dealt-amber is buff-brick speckle: 6,833
// components, the largest measured at 76 px. The lit
// window's own components run 2,554-5,337 px, so the
// component check is set at >=100 px — above the
// measured speckle, >25x below the lit fabric (the
// ART-197 threshold-with-reason shape).
check('dealt-amber components >= 100 px outside the lit field: ZERO', bigComponents(ambOutMask, 100) === 0);

// enclosed-plum leak on the FULL canvas, UNSCOPED: every
// plum component must touch the canvas border.
const plumMask = new Uint8Array(total);
for (let p = 0, i = 0; p < total; p += 1, i += 4) {
  plumMask[p] = dist(i, 89, 25, 91) <= 12 ? 1 : 0;
}
const pseen = new Uint8Array(total);
let leak = 0;
const pstack = [];
for (let s = 0; s < total; s += 1) {
  if (!plumMask[s] || pseen[s]) continue;
  let touches = false, size = 0;
  pstack.push(s); pseen[s] = 1;
  while (pstack.length) {
    const c = pstack.pop(); size += 1;
    const cx = c % width, cy = Math.floor(c / width);
    if (cx === 0 || cy === 0 || cx === width - 1 || cy === height - 1) touches = true;
    if (cx > 0 && plumMask[c - 1] && !pseen[c - 1]) { pseen[c - 1] = 1; pstack.push(c - 1); }
    if (cx < width - 1 && plumMask[c + 1] && !pseen[c + 1]) { pseen[c + 1] = 1; pstack.push(c + 1); }
    if (cy > 0 && plumMask[c - width] && !pseen[c - width]) { pseen[c - width] = 1; pstack.push(c - width); }
    if (cy < height - 1 && plumMask[c + width] && !pseen[c + width]) { pseen[c + width] = 1; pstack.push(c + width); }
  }
  if (!touches) leak += size;
}
check('enclosed-plum leak is ZERO on the full canvas (unscoped)', leak === 0, `${leak}`);

let missingAssets = 0;
for (const key of BUILDING_ART.values()) {
  if (!existsSync(path.join(repoRoot, 'client', 'assets', 'buildings', `${key}.png`))) missingAssets += 1;
}
check('every registry asset exists on disk', missingAssets === 0, `${missingAssets}`);

console.log(failures === 0 ? 'ART-199 OK' : `ART-199: ${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
