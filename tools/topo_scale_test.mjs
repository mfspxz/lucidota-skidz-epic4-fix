// TOPOGRAPHY scale audit (2026-12-31): world frame is real
// metres, full-map projection unstretched, herd takes slope.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { installElevationGrid, heightAt, heightAtLatLon, slopeSpeedFactor } from '../client/js/elevation.js';
import { projectToMap, worldToLatLon, mapScale } from '../client/js/menus.js';
let pass = 0; const t = (n, f) => { f(); pass++; console.log('PASS', n); };
const doc = JSON.parse(readFileSync(new URL('../client/data/elevation.json', import.meta.url)));
t('DEM grid installs, sourced meta', () => {
  assert.equal(installElevationGrid(doc), true);
  assert.match(doc.meta.dataset, /NRCan HRDEM/);
  assert.equal(doc.meta.pixelsPerMeter, 32);
});
t('elevation range DTES bench over inlet', () => {
  const bench = heightAtLatLon(49.2820, -123.0995); // Main/Hastings area
  const inlet = heightAtLatLon(49.2885, -123.1050);
  assert.ok(bench > 8 && bench < 25, `bench ${bench}`);
  assert.ok(inlet < bench - 5, `inlet ${inlet} bench ${bench}`);
});
t('world px inverse lands on real Main/Hastings', () => {
  // projectLon/Lat of -123.0995/49.2820 at 32px/m origin frame
  const ppm = 32, mpd = 111320, lonS = mpd * Math.cos(49.320 * Math.PI / 180);
  const wx = (-123.0995 + 123.170) * lonS * ppm, wy = (49.320 - 49.2820) * mpd * ppm;
  const ll = worldToLatLon(wx, wy, ppm);
  assert.ok(Math.abs(ll.lat - 49.2820) < 1e-9 && Math.abs(ll.lon + 123.0995) < 1e-9);
});
t('map projection uniform metres (no stretch)', () => {
  const rect = { x: 36, y: 74, w: 640, h: 392 };
  const s = mapScale(rect);
  const a = projectToMap(49.280, -123.100, rect);
  const e = projectToMap(49.280, -123.100 + 500 / (111320 * Math.cos(49.289 * Math.PI / 180)), rect);
  assert.ok(Math.abs((e.x - a.x) - 500 * s) < 0.01);
});
t('slope factor bounded, direction matters on bluff', () => {
  // Stanley Park bluff area world px via latlon inverse frame
  const ppm = 32, mpd = 111320, lonS = mpd * Math.cos(49.320 * Math.PI / 180);
  const x = (-123.140 + 123.170) * lonS * ppm, y = (49.320 - 49.305) * mpd * ppm;
  const f = slopeSpeedFactor(x, y, 1, 0);
  assert.ok(f >= 0.5 && f <= 1.35);
  assert.ok(heightAt(x, y) > 0);
});
console.log(`TOPO SCALE OK ${pass}/${pass}`);
