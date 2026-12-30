import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';

const revision = '5d5c84bbaf19fbdf64c617073a719e97082f6202';
const dataset = 'gvecchio/MatSynth';
const catalogue = path.join(import.meta.dirname, 'matsynth.json');
const cache = path.resolve(import.meta.dirname, '../../work/art/scans/matsynth', revision);
const columns = { colour: 'basecolor', normal: 'normal', rough: 'roughness', metal: 'metallic', height: 'height' };

function query(cwd, sql) {
  const result = execFileSync('duckdb', ['-batch', '-bail', '-json', ':memory:', `SET threads=1; ${sql}`], { cwd, encoding: 'utf8' });
  return result.trim() ? JSON.parse(result) : [];
}

/** Reads only the metadata and the requested column chunks into a temporary sparse Parquet file. */
async function withShard(file, read) {
  if (!/^(test|train)-\d{5}-of-\d{5}\.parquet$/.test(file)) throw new Error(`Unknown MatSynth shard: ${file}`);
  fs.mkdirSync(cache, { recursive: true });
  const dir = fs.mkdtempSync(path.join(cache, 'shard-')), target = path.join(dir, 'source.parquet');
  fs.closeSync(fs.openSync(target, 'wx'));
  async function range(start, length) {
    const end = start + length - 1;
    const r = await fetch(`https://huggingface.co/datasets/${dataset}/resolve/${revision}/data/${file}`, {
      headers: { Range: `bytes=${start}-${end}` }, signal: AbortSignal.timeout(240000),
    });
    const size = Number(r.headers.get('content-range')?.split('/')[1]);
    if (r.status !== 206 || r.headers.get('content-range') !== `bytes ${start}-${end}/${size}`) {
      await r.body?.cancel(); throw new Error(`Cannot read ${file} bytes ${start}-${end}: HTTP ${r.status}`);
    }
    await pipeline(r.body, fs.createWriteStream(target, { flags: 'r+', start }));
    return size;
  }
  try {
    const edge = 32768, size = await range(0, edge);
    await range(size - edge, edge);
    return await read(dir, range);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

async function index() {
  const r = await fetch(`https://huggingface.co/api/datasets/${dataset}/tree/${revision}/data?limit=1000`);
  if (!r.ok) throw new Error(`Cannot list ${dataset}: HTTP ${r.status}`);
  const files = (await r.json()).map(f => path.basename(f.path));
  const rows = [];
  async function worker() {
    while (files.length) {
      const file = files.pop();
      const entries = await withShard(file, dir => query(dir, `
        SELECT name AS id, metadata.name AS name, metadata.license AS licence, metadata.source AS source,
               metadata.category AS category, metadata.tags AS tags, metadata.link AS url,
               CASE WHEN isfinite(metadata.physical_size) THEN metadata.physical_size END AS cm
        FROM 'source.parquet' WHERE metadata.license = 'CC0'`));
      for (const entry of entries) rows.push({ ...entry, file });
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  if (rows.length !== 3454 || new Set(rows.map(r => r.id)).size !== rows.length) throw new Error('Incomplete MatSynth CC0 index');
  rows.sort((a, b) => a.id < b.id ? -1 : 1);
  fs.writeFileSync(catalogue, '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n');
  console.log(`${rows.length} CC0 materials in ${catalogue}`);
}

const entries = () => JSON.parse(fs.readFileSync(catalogue, 'utf8'));

/** Resolves a CC0 id to cached PNGs. The first bake downloads the required columns of its pinned shard. */
export async function matsynth(id, surface) {
  const entry = entries().find(row => row.id === id && row.licence === 'CC0');
  if (!entry || !/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error(`Not in the MatSynth CC0 catalogue: ${id}`);
  const dir = path.join(cache, id), maps = new Set(surface.maps);
  if (maps.delete('orm')) { maps.add('rough'); if (surface.metalness) maps.add('metal'); }
  if (maps.delete('relief')) { maps.add('normal'); maps.add('height'); }
  const paths = Object.fromEntries([...maps].map(k => [k, path.join(dir, `${k}.png`)]));
  const missing = [...maps].filter(k => !fs.existsSync(paths[k]));
  if (missing.length) await withShard(entry.file, async (tmp, range) => {
    const rows = query(tmp, `SELECT name FROM 'source.parquet' WHERE name = '${id}' AND metadata.license = 'CC0'`);
    if (rows.length !== 1) throw new Error(`Expected one CC0 material for ${id} in ${entry.file}`);
    const chunks = query(tmp, `SELECT path_in_schema, coalesce(dictionary_page_offset, data_page_offset) AS start, total_compressed_size AS bytes FROM parquet_metadata('source.parquet')`);
    fs.mkdirSync(dir, { recursive: true });
    for (const map of missing) {
      const column = columns[map], chunk = chunks.find(c => c.path_in_schema === `${column}, bytes`);
      if (!chunk) throw new Error(`No ${map} in ${entry.file}`);
      await range(chunk.start, chunk.bytes);
      query(tmp, `COPY (SELECT ${column}.bytes FROM 'source.parquet' WHERE name = '${id}' AND metadata.license = 'CC0') TO '${map}.png' (FORMAT BLOB)`);
      fs.renameSync(path.join(tmp, `${map}.png`), paths[map]);
    }
  });
  return paths;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [action, ...terms] = process.argv.slice(2);
  if (action === 'index') await index();
  else if (action === 'find') {
    for (const row of entries()) {
      const text = [row.id, row.name, row.category, row.source, ...row.tags].join(' ').toLowerCase();
      if (terms.every(t => text.includes(t.toLowerCase()))) console.log(row.id, row.category, row.source, row.cm ? `${row.cm} cm` : '');
    }
  } else throw new Error('Use index or find [terms ...]');
}
