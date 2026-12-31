// GIS BASE MAP (2026-12-31, Zack: "actual GIS maps we made, use them").
// Real OSM geometry from the estate extract (data/osm-dtes-core-raw.json,
// baked by tools/build_gis_base.py into gis-data.js) drawn as the ground
// plane: parking/leisure polygons, then road ribbons by class at real
// metre widths — diagonal Gastown grid, alleys, footways, cycleways and
// all — under the dealt gameplay streets/buildings. Spatial buckets
// (256 m) built once; per-frame work is culled strokes only.
import { GIS_WAYS, GIS_POLYS, GIS_META } from './gis-data.js';

// class -> [widthM, casing, fill]
export const GIS_CLASSES = [
  [14, '#14181c', '#2b3238'], // 0 primary
  [12, '#14181c', '#2e353c'], // 1 secondary
  [10, '#161a1e', '#31383f'], // 2 tertiary
  [8, '#171b1f', '#343b42'],  // 3 residential/unclassified
  [5, '#1a1e22', '#3a4046'],  // 4 service/construction (alleys)
  [6, '#20242a', '#4a4f52'],  // 5 pedestrian
  [2, null, 'rgba(190,196,190,0.55)'], // 6 footway
  [2.5, null, 'rgba(64,160,110,0.65)'], // 7 cycleway
  [1.6, null, 'rgba(170,160,140,0.5)'], // 8 path/steps/corridor
];
const CELL_M = 256;
const buckets = new Map();
let built = false;

function bbox(flat) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < flat.length; i += 2) {
    if (flat[i] < x0) x0 = flat[i];
    if (flat[i] > x1) x1 = flat[i];
    if (flat[i + 1] < y0) y0 = flat[i + 1];
    if (flat[i + 1] > y1) y1 = flat[i + 1];
  }
  return [x0, y0, x1, y1];
}

function build() {
  built = true;
  const add = (item) => {
    const [x0, y0, x1, y1] = item.bb;
    for (let cx = Math.floor(x0 / CELL_M); cx <= Math.floor(x1 / CELL_M); cx += 1) {
      for (let cy = Math.floor(y0 / CELL_M); cy <= Math.floor(y1 / CELL_M); cy += 1) {
        const k = `${cx},${cy}`;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(item);
      }
    }
  };
  for (const [kind, flat] of GIS_POLYS) add({ poly: kind, flat, bb: bbox(flat) });
  // minor first so majors paint over
  const sorted = [...GIS_WAYS].sort((a, b) => b[0] - a[0]);
  for (const [cls, nameIdx, flat] of sorted) add({ cls, nameIdx, flat, bb: bbox(flat) });
}

export function gisStats() {
  return { ...GIS_META, buckets: buckets.size, built };
}

// Items intersecting a world-px view, deduped. Exported for tests.
export function gisVisible(view, pixelsPerMeter) {
  if (!built) build();
  const x0 = view.x / pixelsPerMeter, y0 = view.y / pixelsPerMeter;
  const x1 = (view.x + view.width) / pixelsPerMeter;
  const y1 = (view.y + view.height) / pixelsPerMeter;
  const seen = new Set();
  const out = [];
  for (let cx = Math.floor(x0 / CELL_M); cx <= Math.floor(x1 / CELL_M); cx += 1) {
    for (let cy = Math.floor(y0 / CELL_M); cy <= Math.floor(y1 / CELL_M); cy += 1) {
      for (const item of buckets.get(`${cx},${cy}`) || []) {
        if (seen.has(item)) continue;
        seen.add(item);
        const [bx0, by0, bx1, by1] = item.bb;
        if (bx1 >= x0 && bx0 <= x1 && by1 >= y0 && by0 <= y1) out.push(item);
      }
    }
  }
  return out;
}

function trace(ctx, flat, ppm) {
  ctx.beginPath();
  ctx.moveTo(flat[0] * ppm, flat[1] * ppm);
  for (let i = 2; i < flat.length; i += 2) ctx.lineTo(flat[i] * ppm, flat[i + 1] * ppm);
}

// Draw inside map.js world transform (world px coordinates).
export function drawGISGround(ctx, view, pixelsPerMeter) {
  const items = gisVisible(view, pixelsPerMeter);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const item of items) {
    if (item.poly === undefined) continue;
    trace(ctx, item.flat, pixelsPerMeter);
    ctx.closePath();
    ctx.fillStyle = item.poly === 0 ? '#272c31' : '#24402e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,225,210,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const pass of [0, 1]) { // 0 casing, 1 fill
    for (const item of items) {
      if (item.cls === undefined) continue;
      const [widthM, casing, fill] = GIS_CLASSES[item.cls];
      const style = pass === 0 ? casing : fill;
      if (!style) continue;
      trace(ctx, item.flat, pixelsPerMeter);
      ctx.strokeStyle = style;
      ctx.lineWidth = Math.max(1.5, (widthM + (pass === 0 ? 1.6 : 0)) * pixelsPerMeter);
      ctx.stroke();
    }
  }
  ctx.restore();
  return items.length;
}

// Full-map screen: stroke every way through a metres->panel projector.
export function drawGISPanel(ctx, project, scalePxPerM) {
  if (!built) build();
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const sorted = [...GIS_WAYS].sort((a, b) => b[0] - a[0]);
  for (const [cls, , flat] of sorted) {
    const [widthM, , fill] = GIS_CLASSES[cls];
    ctx.beginPath();
    for (let i = 0; i < flat.length; i += 2) {
      const p = project(flat[i], flat[i + 1]);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = cls <= 3 ? '#8b93a3' : fill;
    ctx.lineWidth = Math.max(0.6, widthM * scalePxPerM);
    ctx.stroke();
  }
  ctx.restore();
  return sorted.length;
}
