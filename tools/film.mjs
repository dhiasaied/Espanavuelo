// Films the shots in src/film/shots inside the real game, frame by frame, always the same.
//   node tools/film.mjs all                         soundtrack and final film in one go
//   node tools/film.mjs preview [ids] [--jobs 3]     960x540, 15 fps, no motion blur, with sound -> work/film/preview.mp4 and work/film/sheet.png
//   node tools/film.mjs final [ids] [--subs 12]      3840x2160 (--hd: 1920x1080), 60 fps, motion blur, with sound   -> work/film/film.mp4 (finished shots are kept; --force does them again)
//   node tools/film.mjs still "id@1.5" ... [--final] one picture each -> work/film/stills/ (--set '{"ev":.4}' tries other values)      node tools/film.mjs look name "x,y,z>x,y,z@mm" ... [--time gold] [--rain]   scouting
//   node tools/film.mjs check [ids]                  walls, near misses, empty streets            node tools/film.mjs join [final]   put finished shots and sound together again
//   node tools/film.mjs plates <parts>             pictures that a shot with set: 'plates' lays together, 1920x1080, 60 a second -> work/plates/<part>/0001.png ... (--fps 30: every second one)
//   CUT=norrsken node tools/film.mjs ...            the same for the second film: src/film/norrsken, table tools/norrsken.cut.json, everything in work/film/norrsken
//   node tools/film.mjs plan [final|preview]        which shots would be filmed now; a shot named by hand is always filmed again
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import crypto from 'node:crypto'; import { spawn, execFileSync } from 'node:child_process'; import { open } from './chrome.mjs'; import { serve, ROOT } from './serve.mjs'; import sharp from 'sharp';
const A = process.argv.slice(2), cmd = A.shift() || 'preview', opt = (k, d) => { const i = A.indexOf('--' + k); if (i < 0) return d; const v = A[i + 1]; if (v === undefined || v.startsWith('--')) { A.splice(i, 1); return true; } A.splice(i, 2); return v; };
const flag = k => { const i = A.indexOf('--' + k); if (i >= 0) A.splice(i, 1); return i >= 0; }, force = flag('force'), hq = flag('final'), rain = flag('rain'), standin = flag('standin'), hd = flag('hd'), jobs = +opt('jobs', process.env.CUT === 'norrsken' ? 1 : 3), subs = +opt('subs', 0), ss = +opt('ss', 0), fpsO = +opt('fps', 0), timeO = opt('time', 'gold'), azO = opt('sun', ''), take = +opt('take', 0), size = opt('size', ''), over = JSON.parse(opt('set', '{}'));
const FINAL = { w: hd ? 1920 : 3840, h: hd ? 1080 : 2160, fps: fpsO || 60, subs: subs || 12, ss: ss || (hd ? 1.25 : 1), msaa: 4 }, DRAFT = { w: 960, h: 540, fps: fpsO || 15, subs: subs || 1, ss: ss || 1.5, msaa: 4, dof: false }; if (size) [FINAL.w, FINAL.h] = [DRAFT.w, DRAFT.h] = size.split('x').map(Number);
const { SHOTS, PARTS, BEAT, LENGTH, CUT, PAGES } = await import(path.join(ROOT, 'src/film/which.js')), DIR = path.join(ROOT, 'work/film', CUT); fs.mkdirSync(DIR, { recursive: true });

// Several frames are on their way at once and may overtake each other, so each carries its number and they are written strictly in turn.
/** On a busy machine a browser may not come up in time: try again. */
async function stage() { for (let i = 0; ; i++) try { return await rig(); } catch (e) { if (i > 1) throw e; console.log('browser did not start, again:', e.message.slice(0, 80)); } }
/** A private browser with the game in it, film mode on, and a way to send raw frames back here. */
async function rig() {
  const s = await serve(), sinks = new Map(); let id = 0; const back = http.createServer((q, r) => { const [k, i] = q.url.slice(1).split('/'), S = sinks.get(k); const b = []; q.on('data', d => b.push(d)); q.on('end', async () => { try { await S?.put(+i, Buffer.concat(b)); } catch (e) { console.log('frame lost', e.message); } r.writeHead(200, { 'access-control-allow-origin': '*' }); r.end(); }); }); await new Promise(ok => back.listen(0, '127.0.0.1', ok));
  const b = await open('about:blank', { w: 1280, h: 720 }); await b.c.addInitScript(() => { let s = 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }); b.p.setDefaultTimeout(600000); try { await b.p.goto(`http://127.0.0.1:${s.port}/index.html?film=render${CUT && '&cut=' + CUT}${standin ? '&standin' : ''}`); await b.p.waitForFunction(() => window.FILM || document.querySelector('.err'), null, { timeout: 240000 }); } catch (e) { await b.close(); s.close(); back.close(); throw e; } await b.p.waitForLoadState('networkidle').catch(() => {}); await b.p.waitForTimeout(600);
  const port = back.address().port; return { ...b, sink(f) { const k = String(++id); let next = 0; const early = new Map(); sinks.set(k, { put: (i, b) => new Promise((ok, no) => { early.set(i, [b, ok, no]); if (i === next) (async () => { for (let e; (e = early.get(next)); ) { early.delete(next); try { await f(e[0]); e[1](); } catch (x) { e[2](x); } next++; } })(); }) }); return `http://127.0.0.1:${port}/${k}`; }, close: async () => { await b.close(); s.close(); back.close(); } };
}
const ff = (args, name) => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['pipe', 'inherit', 'inherit'] }); p.done = new Promise((ok, no) => p.on('close', c => c ? no(new Error('ffmpeg ' + name + ' ' + c)) : ok())); p.stdin.on('error', () => {}); return p; };
const run = (g, f, arg) => g.p.evaluate(f, arg);
/** Draws frames of a shot and hands each to `sink` as raw pixels, bottom row first. */
const roll = (g, url, o, list) => run(g, async ([url, o, list]) => { const F = window.FILM, buf = new Uint8Array(o.w * o.h * 4), g = F.L.renderer.getContext(), wait = []; let sent = 0, near = [99, 99, 0, 0, 1e9, 99]; for (const f of list) { await F.set?.ready?.(f / o.fps, o.fps); F.draw(f, o); F.print.read(buf); if (wait.length > 2) await wait.shift(); wait.push(fetch(url + '/' + sent++, { method: 'POST', mode: 'no-cors', body: buf.slice() })); const q = F.near(); near = [Math.min(near[0], q.car ?? 99), Math.min(near[1], q.cam ?? 99), near[2] + q.cars / list.length, near[3] + q.people / list.length]; } await Promise.all(wait); return { car: +near[0].toFixed(1), cam: +near[1].toFixed(1), cars: Math.round(near[2]), people: Math.round(near[3]) }; }, [url, o, list]);
const png = (b, o, out) => sharp(b, { raw: { width: o.w, height: o.h, channels: 4 } }).flip().removeAlpha().png({ compressionLevel: 5 }).toFile(out);
// A shot is finished only while everything that can be seen in it is unchanged: the whole game's code, its data files, and this shot's own page. Other shots' pages do not count.
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const world = () => { const h = crypto.createHash('md5'); if (CUT) h.update(fs.readFileSync(path.join(ROOT, `tools/${CUT}.cut.json`))); for (const f of walk('src')) if (/\.js(on)?$/.test(f) && !f.startsWith('src/film/shots/') && (CUT === 'norrsken' || !f.startsWith('src/film/norrsken/')) && !f.startsWith('src/credits/')) h.update(f).update(fs.readFileSync(path.join(ROOT, f))); for (const f of walk('public/data')) { const q = fs.statSync(path.join(ROOT, f)); h.update(`${f} ${q.size} ${Math.round(q.mtimeMs)}`); } return h.digest('hex'); }, WORLD = world();
/** Changes whenever the pictures of a part are made again. */
const age = src => { const d = path.join(ROOT, 'work/plates', src); return fs.existsSync(d) ? fs.readdirSync(d).reduce((a, f) => a + fs.statSync(path.join(d, f)).mtimeMs, 0) : 0; };
const stampOf = (s, o) => crypto.createHash('md5').update(JSON.stringify([o, WORLD, s.beats, s.at, (s.play?.plates || []).flatMap(q => [q.src, q.over]).filter(Boolean).map(age)])).update(fs.readFileSync(path.join(ROOT, `${PAGES}/${s.file}.js`))).digest('hex');
function current(s, o, kind) {
  const file = path.join(DIR, kind, s.id + '.mkv'), stamp = file + '.txt';
  if (!fs.existsSync(file) || !fs.existsSync(stamp)) return false;
  const stat = fs.statSync(file);
  return stat.size > 0 && stat.mtimeMs <= fs.statSync(stamp).mtimeMs && fs.readFileSync(stamp, 'utf8') === stampOf(s, o);
}
const stale = (s, o, kind) => force || !current(s, o, kind);

async function verifyShot(g, id) {
  const result = await run(g, () => {
    const renderer = FILM.L.renderer, gl = renderer.getContext(), programs = renderer.info.programs;
    if (gl.isContextLost()) throw new Error('Lost WebGL context');
    const failed = programs.filter(q => !gl.getProgramParameter(q.program, gl.LINK_STATUS));
    return { programs: programs.length, failed: failed.map(q => gl.getProgramInfoLog(q.program)), check: FILM.check() };
  });
  console.log(`${id}: ${result.programs} programs, ${result.failed.length} failed links, ${g.errors.length} page errors, check ${JSON.stringify(result.check)}`);
  if (!result.programs || result.failed.length || g.errors.length) throw new Error([...result.failed, ...g.errors].join('\n') || 'No programs linked');
}

async function doorOverlap(g, o, total) {
  const { toOwn } = await import('../src/norrsken/entrance.js');
  const zoom = SHOTS.find(s => s.id === 'zoom'), flight = zoom.cam.keys.at(-1);
  const local = ([x, y, z]) => {
    const [a, b] = toOwn(x, z);
    return [a, y - .16, b];
  };
  const count = Math.round(o.fps * .15), frames = [], keys = [];
  for (let i = -count; i <= 0; i++) {
    const t = (total + i) / o.fps;
    keys.push({ t: i / o.fps, p: local(flight.p(t)), look: local(flight.look(t)), mm: flight.mm });
  }
  await run(g, keys => {
    const door = FILM.shot('door');
    return FILM.stage({ ...door, cam: { ...door.cam, keys, hand: .02 } });
  }, keys);
  await roll(g, g.sink(b => { frames.push(b); }), o, keys.slice(0, -1).map((_, i) => i - count));
  await verifyShot(g, 'door overlap');
  if (frames.length !== count || frames.some(b => b.length !== o.w * o.h * 4)) throw new Error('Incomplete door overlap');
  let frame = 0;
  return b => {
    const i = frame++ - (total - count);
    if (i < 0) return b;
    const room = frames[i], t = (i + 1) / (count + 1), alpha = t * t * (3 - 2 * t);
    for (let j = 0; j < b.length; j++) b[j] = Math.round(b[j] + alpha * (room[j] - b[j]));
    return b;
  };
}

async function shoot(o, kind, ids) {
  const failures = [];
  const dir = path.join(DIR, kind); fs.mkdirSync(dir, { recursive: true }); const todo = SHOTS.filter(s => !ids.length || ids.includes(s.id)).filter(s => ids.length || stale(s, o, kind)).sort((a, b) => b.beats * (b.cost || 1) - a.beats * (a.cost || 1)); if (!todo.length) return; const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(jobs, 3, todo.length) }, async (_, w) => { await new Promise(r => setTimeout(r, w * 700)); let g = await stage(); for (let s; (s = todo.shift());) { const t = Date.now(), f = path.join(dir, s.id + '.mkv'), n = Math.round(s.beats * BEAT * o.fps); try {
    const blend = CUT === 'norrsken' && s.id === 'zoom' ? await doorOverlap(g, o, n) : null;
    if (blend) { await g.close(); g = await stage(); }
    await run(g, id => FILM.stage(id), s.id); const enc = ff(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${o.w}x${o.h}`, '-r', String(o.fps), '-i', '-', '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', kind === 'final' ? '6' : '14', '-pix_fmt', kind === 'final' ? 'yuv444p10le' : 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', f + '.part.mkv'], s.id), url = g.sink(b => enc.stdin.write(blend ? blend(b) : b) ? null : new Promise(r => enc.stdin.once('drain', r))); const staged = Date.now() - t; const [info] = await Promise.all([roll(g, url, o, Array.from({ length: n }, (_, i) => i)).finally(() => enc.stdin.end()), enc.done]); if (kind === 'final' || CUT) await verifyShot(g, s.id); fs.renameSync(f + '.part.mkv', f); fs.writeFileSync(f + '.txt', stampOf(s, o)); console.log(`${s.id.padEnd(12)} ${n} frames, stage ${(staged / 1000).toFixed(1)}s, ${((Date.now() - t - staged) / n).toFixed(0)} ms a frame  nearest car to lead ${info.car} m, anything to camera ${info.cam} m, about ${info.cars} vehicles and ${info.people} people`); } catch (e) { failures.push(s.id); console.log(s.id, 'FAILED', e.message.slice(0, 600)); } if ((kind === 'final' || CUT) && todo.length) { await g.close(); g = await stage(); } } if (g.errors.length) console.log('page:', [...new Set(g.errors)].slice(0, 5)); await g.close(); }));
  if (failures.length) throw new Error(`Not joining failed shots: ${failures.join(', ')}`);
  console.log(`shots done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
/** Films parts of shots into numbered pictures, without grain: the shot that shows them adds it. */
async function parts(ids) {
  const o = { ...FINAL, w: 1920, h: 1080, ss: ss || 1.25 }; if (size) [o.w, o.h] = size.split('x').map(Number); const todo = ids.map(id => PARTS.find(s => s.id === id) || console.log('no part', id)).filter(Boolean);
  await Promise.all(Array.from({ length: Math.min(jobs, 3, todo.length) }, async (_, w) => { await new Promise(r => setTimeout(r, w * 700)); const g = await stage(); for (let s; (s = todo.shift());) { const t0 = Date.now(), dir = path.join(ROOT, 'work/plates', s.id), n = Math.round(s.beats * BEAT * o.fps); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (/^\d{4}\.png$/.test(f)) fs.unlinkSync(path.join(dir, f)); let i = 0; try { await run(g, id => FILM.stage({ ...FILM.shot(id), grain: 0 }), s.id); await roll(g, g.sink(b => png(b, o, path.join(dir, String(Math.round(i++ * 60 / o.fps) + 1).padStart(4, '0') + '.png'))), o, Array.from({ length: n }, (_, k) => k)); console.log(`${s.id.padEnd(18)} ${n} pictures in ${((Date.now() - t0) / 1000).toFixed(0)} s`); } catch (e) { console.log(s.id, 'FAILED', e.message.slice(0, 600)); } } if (g.errors.length) console.log('page:', [...new Set(g.errors)].slice(0, 5)); await g.close(); }));
}
/** All shots in one film, or, with ids, only those: preview-leap-wish.mp4. */
function join(kind, ids = []) {
  const dir = path.join(DIR, kind), wav = path.join(DIR, 'score.wav');
  const L = SHOTS.filter(s => !ids.length || ids.includes(s.id));
  const unknown = ids.filter(id => !L.some(s => s.id === id));
  if (unknown.length) throw new Error(`Unknown shots: ${unknown.join(', ')}`);
  if (CUT === 'norrsken') {
    if (kind !== 'final' && kind !== 'preview') throw new Error('Choose preview or final.');
    if (world() !== WORLD) throw new Error('Film inputs changed during rendering. Run the same command again.');
    const mismatches = L.filter(s => !current(s, kind === 'final' ? FINAL : DRAFT, kind));
    if (mismatches.length) throw new Error(`Missing or stale ${kind} shots: ${mismatches.map(s => s.id).join(', ')}. Use the same render options or render again.`);
    if (!ids.length) execFileSync('python3', [path.join(ROOT, 'tools/film/mix.py'), wav], { stdio: 'inherit' });
  } else {
    const missing = L.filter(s => !fs.existsSync(path.join(dir, s.id + '.mkv')));
    if (missing.length) { console.log('not joined, still to film:', missing.map(s => s.id).join(' ')); return null; }
  }
  const list = path.join(dir, 'list.txt'); fs.writeFileSync(list, L.map(s => `file '${path.join(dir, s.id + '.mkv')}'`).join('\n')); const out = path.join(DIR, (kind === 'final' ? 'film' : 'preview') + (ids.length ? '-' + [...new Set([L[0].id, L.at(-1).id])].join('-') : '') + '.mp4'), snd = !ids.length && fs.existsSync(wav); if (!snd && !ids.length) console.log(`no sound: run ${CUT === 'norrsken' ? 'tools/score3.py' : 'tools/score2.py'} and finish every shot`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(snd ? ['-i', wav] : []), '-c:v', 'libx264', '-preset', kind === 'final' ? 'slow' : 'medium', '-crf', kind === 'final' ? '15' : '18', '-vf', 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', ...(snd ? ['-c:a', 'aac', '-b:a', '320k'] : []), '-t', String(L.reduce((a, s) => a + s.beats * BEAT, 0)), '-movflags', '+faststart', out], { stdio: 'inherit' }); console.log(path.relative(ROOT, out)); return out;
}
/** One frame a second (or `n` a second), numbered by its time, for looking at the whole film at once. */
export function sheet(file, out, n = 1, cols = 6, from = 0, len = 0) { const w = 480; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...(from ? ['-ss', String(from)] : []), ...(len ? ['-t', String(len)] : []), '-i', file, '-vf', `fps=${n},scale=${w}:-1,tile=${cols}x${Math.ceil((len || +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString()) * n / cols)}:padding=4`, '-frames:v', '1', '-update', '1', out], { stdio: 'inherit' }); console.log(path.relative(ROOT, out)); }

if (cmd === 'all') { execFileSync('uv', ['run', '--with', 'numpy,scipy,numba,pillow', ...({ norrsken: ['tools/score3.py'], making: ['tools/film/making_score.py', 'work/film/making/score.wav'] }[CUT] || ['tools/score2.py'])], { cwd: ROOT, stdio: 'inherit' }); await shoot(FINAL, 'final', A); join('final'); }
else if (cmd === 'preview' || cmd === 'final') { const o = cmd === 'final' ? FINAL : DRAFT; await shoot(o, cmd, A); const f = join(cmd, A); if (f && cmd === 'preview' && !A.length) sheet(f, path.join(DIR, 'sheet.png')); }
else if (cmd === 'plates') await parts(A);
else if (cmd === 'plan') { const k = A[0] || 'final'; console.log('still to film for the', k + ':', SHOTS.filter(s => stale(s, k === 'final' ? FINAL : DRAFT, k)).map(s => s.id).join(' ') || 'nothing'); }
else if (cmd === 'join') join(A[0] || 'preview', A.slice(1));
else if (cmd === 'sheet') { const [id, n = '5', cols = '6'] = A; if (!id) sheet(path.join(DIR, 'preview.mp4'), path.join(DIR, 'sheet.png')); else sheet(fs.existsSync(id) ? id : path.join(DIR, 'preview', id + '.mkv'), path.join(DIR, `sheet-${path.basename(id).replace(/\.\w+$/, '')}.png`), +n, +cols); }
else if (cmd === 'still' || cmd === 'look') {
  const dir = path.join(DIR, 'stills'); fs.mkdirSync(dir, { recursive: true }); const o = hq ? FINAL : { ...DRAFT, w: size ? DRAFT.w : 1280, h: size ? DRAFT.h : 720 }, name = cmd === 'look' ? A.shift() : '', g = await stage(), made = []; let i = 0; for (const a of A) { let s, t = 0, out; if (cmd === 'look') { const [p, q, mm] = a.split(/[>@]/), N = v => v.split(',').map(Number); s = { id: 'look', beats: 5, at: 0, take: take || 1, time: [[0, timeO]], sun: azO ? { az: +azO.split(',')[0], el: +azO.split(',')[1] } : undefined, wet: rain ? 1 : 0, cam: { keys: [{ t: 0, p: N(p), look: N(q), mm: +(mm || 35) }], hand: 0, outside: 1 } }; out = `${name}${i++}`; } else { const [id, T] = a.split('@'); s = id; t = +(T || 0); out = `${id}-${t}`; }
    try { if (g.last !== s) g.about = await run(g, ([s, o]) => FILM.stage(typeof s === 'string' && Object.keys(o).length ? { ...FILM.shot(s), ...o } : s), [s, over]); g.last = s; const f = path.join(dir, out + '.png'); let done; const got = new Promise(r => done = r), url = g.sink(async b => { await png(b, o, f); done(); }), info = await roll(g, url, o, [Math.round(t * o.fps)]); await got; made.push(f); console.log(path.relative(ROOT, f), JSON.stringify(info), `${g.about?.cells} cells in ${((g.about?.ms || 0) / 1000).toFixed(1)} s, ${g.about?.near?.length} landmarks`); } catch (e) { console.log(out, 'FAILED', e.message.slice(0, 900)); } } if (g.errors.length) console.log('page:', [...new Set(g.errors)].slice(0, 6)); await g.close(); if (made.length > 1) { const c = Math.min(3, Math.ceil(Math.sqrt(made.length))); execFileSync('node', ['tools/grid.mjs', path.join(dir, `_${name || 'shots'}.png`), String(c), String(c > 2 ? 640 : 960), ...made], { cwd: ROOT }); }
} else if (cmd === 'check') { const g = await stage(); for (const s of SHOTS.filter(s => !A.length || A.includes(s.id))) { await run(g, id => FILM.stage(id), s.id); console.log(s.id.padEnd(12), JSON.stringify(await run(g, () => FILM.check()))); } if (g.errors.length) console.log('page:', [...new Set(g.errors)].slice(0, 6)); await g.close(); }
else console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 8).join('\n'));
console.log(`film ${LENGTH.toFixed(1)} s, ${SHOTS.length} shots`); process.exit(0);
