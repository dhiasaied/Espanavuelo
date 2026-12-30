import { spawnSync } from 'node:child_process';
import { unproject } from '../src/city.js';
import { meta, shafts } from '../src/models/xemeneies.js';
import { roofs } from './surveyed-roofs.mjs';

const sites = roofs.map(([x, z, , h, inside = [x, z]]) => [...unproject(...inside), h]);
sites.push([...meta.at, shafts[1][2]], [41.37863, 2.16205, 26.4]);

function buildingHeights(lon, lat) {
  const args = ['tilesets', 'query', 'mapbox.mapbox-streets-v8', lon, lat, '--layers', 'building', '--geometry', 'polygon', '--limit', '10'];
  const result = spawnSync('mapbox', args, { encoding: 'utf8', timeout: 20000 });
  if (result.error) throw new Error(`Mapbox CLI: ${result.error.code}. Check the installation and connection.`);
  if (result.status !== 0) {
    const login = /auth login/i.test(result.stderr + result.stdout);
    throw new Error(login ? 'Run mapbox auth login in this shell, then retry.' : 'Tilequery failed. Check mapbox auth whoami --verify and tileset access.');
  }
  let response;
  try { response = JSON.parse(result.stdout); } catch { throw new Error('Expected JSON from Mapbox CLI 2.2.'); }
  if (!Array.isArray(response?.features)) throw new Error('Expected a Tilequery feature collection.');
  const heights = new Set();
  for (const { properties } of response.features) {
    if (String(properties.extrude) !== 'false' && Number.isFinite(properties.height)) heights.add(properties.height);
  }
  return [...heights].sort((a, b) => a - b);
}

console.log('Latitude   Longitude   Españavuelo (m)   Mapbox Streets (m)   Gap (Mapbox − Españavuelo)');
for (const [lat, lon, height] of sites) {
  const x = lon.toFixed(7), y = lat.toFixed(7);
  try {
    const values = buildingHeights(x, y);
    const gap = values.length === 1 ? (values[0] - height).toFixed(1) : 'not comparable';
    console.log(`${y} ${x}   ${height.toFixed(1).padEnd(11)} ${(values.join(', ') || 'no height').padEnd(20)} ${gap}`);
  } catch (error) {
    console.error(`Mapbox Streets at ${y}, ${x}: ${error.message}`);
    process.exitCode = 1;
    break;
  }
}
