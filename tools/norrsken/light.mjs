import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
const shared = (T, n) => new T(new SharedArrayBuffer(n * T.BYTES_PER_ELEMENT));
/** The sky as it stands over beach and city at noon, along a direction. Below the horizon: sand, sea and paving. */
const sky = y => (y > 0 ? [1.18 - 0.5 * y, 1.2 - 0.3 * y, 1.2 + 0.02 * y] : [0.46, 0.43, 0.38]);

/**
 * tris: { pos (9 numbers a triangle), color (3 linear a triangle), at (6: place in the light map of its corners, in dots, below 0 for none), sheet: which light map }
 * dots: { pos, nor } three numbers each, sheets: [{ first, w, h, index }] index: number of the dot at each place or -1. probes: { pos }. lamps as Bag.lamp makes them. rays: how many a dot sends out, passes: how often the light is thrown on. kept: { day, lamp } three numbers a dot and { pday, plamp } eighteen a point from an earlier bake, and { fixed, still } which dots and which points in the air stay as they were; only the others are worked out.
 * Gives { day, lamp } three numbers a dot and { pday, plamp, blind } six directions a probe.
 */
export async function shine({ tris, dots, sheets, probes, lamps, grids, rays = 64, passes = 3, kept = null, say = () => {} }) {
  const n = dots.pos.length / 3,
    m = probes.pos.length / 3,
    S = {
      pos: shared(Float32Array, tris.pos.length),
      color: shared(Float32Array, tris.color.length),
      at: shared(Float32Array, tris.at.length),
      sheet: shared(Int8Array, tris.sheet.length),
      dpos: shared(Float32Array, n * 3),
      dnor: shared(Float32Array, n * 3),
      ppos: shared(Float32Array, m * 3),
      day: [shared(Float32Array, n * 3), shared(Float32Array, n * 3)],
      lamp: [shared(Float32Array, n * 3), shared(Float32Array, n * 3)],
      pday: [shared(Float32Array, m * 18), shared(Float32Array, m * 18)],
      plamp: [shared(Float32Array, m * 18), shared(Float32Array, m * 18)],
      blind: shared(Uint8Array, m),
      direct: shared(Float32Array, n * 3),
      pdirect: shared(Float32Array, m * 18),
      next: shared(Int32Array, 1),
      fixed: shared(Uint8Array, n + m),
    };
  S.pos.set(tris.pos);
  S.color.set(tris.color);
  S.at.set(tris.at);
  S.sheet.set(tris.sheet);
  S.dpos.set(dots.pos);
  S.dnor.set(dots.nor);
  S.ppos.set(probes.pos);
  if (kept) {
    S.fixed.set(kept.fixed);
    S.fixed.set(kept.still, n);
    for (const k of [0, 1]) {
      S.day[k].set(kept.day);
      S.lamp[k].set(kept.lamp);
      S.pday[k].set(kept.pday);
      S.plamp[k].set(kept.plamp);
    }
  }
  const maps = sheets.map(q => {
    const a = shared(Int32Array, q.index.length);
    a.set(q.index);
    return { w: q.w, h: q.h, index: a };
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(S.pos, 3));
  const t0 = Date.now(),
    bvh = new MeshBVH(g, { targetLeafTris: 8, indirect: true, useSharedArrayBuffer: true }),
    tree = MeshBVH.serialize(bvh, { cloneBuffers: false });
  say(`${tris.sheet.length} faces sorted in ${Date.now() - t0} ms, ${n} dots, ${m} points in the air, ${lamps.length} lamps`);
  const W = Array.from(
    { length: Math.max(1, Math.min(14, os.cpus().length - 3)) },
    () => new Worker(new URL(import.meta.url), { workerData: { S, maps, tree, lamps, grids, rays, n, m } })
  );
  for (let pass = 0; pass < passes; pass++) {
    const t = Date.now();
    Atomics.store(S.next, 0, 0);
    await Promise.all(
      W.map(
        w =>
          new Promise((ok, no) => {
            w.once('message', ok);
            w.once('error', no);
            w.postMessage(pass);
          })
      )
    );
    say(`round ${pass + 1} of ${passes}: ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
  for (const w of W) w.terminate();
  const e = (passes - 1) & 1;
  return { day: S.day[e], lamp: S.lamp[e], pday: S.pday[e], plamp: S.plamp[e], blind: S.blind };
}

if (!isMainThread) {
  const { S, maps, tree, lamps, grids, rays, n, m } = workerData,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(S.pos, 3));
  const bvh = MeshBVH.deserialize(tree, g, { setIndex: false }),
    ray = new THREE.Ray(),
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    C = new THREE.Vector3(),
    bary = new THREE.Vector3(),
    RUN = 256,
    AXES = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
  let seed = 1;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const CELL = 3,
    near = new Map();
  lamps.forEach((l, i) => {
    const R = l.reach || 6.5;
    for (let x = Math.floor((l.x - R) / CELL); x <= (l.x + R) / CELL; x++)
      for (let z = Math.floor((l.z - R) / CELL); z <= (l.z + R) / CELL; z++) {
        const k = x + ',' + z;
        if (!near.has(k)) near.set(k, []);
        near.get(k).push(i);
      }
  });
  const out = new Float32Array(6),
    hitOf = (x, y, z, dx, dy, dz, far = Infinity) => {
      ray.origin.set(x, y, z);
      ray.direction.set(dx, dy, dz);
      return bvh.raycastFirst(ray, THREE.DoubleSide, 0, far);
    };
  /** Light of the lamps on a point with normal N; into out[3..5]. */
  const lit = (x, y, z, N, add) => {
    for (const i of near.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) {
      const l = lamps[i],
        R = l.reach || 6.5,
        k = l.kind === 'area' ? 2 : 1;
      for (let j = 0; j < k; j++) {
        const lx = l.x + (l.w ? (rnd() - 0.5) * l.w : (rnd() - 0.5) * l.r),
          lz = l.z + (l.d ? (rnd() - 0.5) * l.d : (rnd() - 0.5) * l.r),
          ly = l.y,
          dx = lx - x,
          dy = ly - y,
          dz = lz - z,
          d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > R * R) continue;
        const d = Math.sqrt(d2),
          ux = dx / d,
          uy = dy / d,
          uz = dz / d;
        let f = l.kind === 'ball' ? 0.5 : l.kind === 'spot' ? Math.max(0, (uy - 0.25) / 0.75) ** 1.4 : l.kind === 'beam' ? 3.2 * Math.max(0, (uy - 0.8) / 0.2) ** 1.3 : l.kind === 'up' ? Math.max(0, -uy) : Math.max(0, uy);
        if (f <= 0) continue;
        const e = (((l.power / k) * f) / (d2 + 0.05)) * (1 - (d2 / (R * R)) ** 2);
        if (e < 2e-4) continue;
        add(ux, uy, uz, e, l, d);
      }
    }
  };
  const dark = (x, y, z, ux, uy, uz, d) => {
    const h = hitOf(x, y, z, ux, uy, uz, d - 0.09);
    return !!h;
  };
  /** What a face throws back at the point it was hit, from the round before; into out. */
  const back = (h, day, lamp, pday, plamp) => {
    const f = h.faceIndex,
      a = S.sheet[f],
      c = f * 3;
    let u = -1;
    if (a >= 0) {
      const p = f * 9;
      A.fromArray(S.pos, p);
      B.fromArray(S.pos, p + 3);
      C.fromArray(S.pos, p + 6);
      THREE.Triangle.getBarycoord(h.point, A, B, C, bary);
      const q = f * 6,
        M = maps[a],
        X = Math.min(M.w - 1, Math.max(0, Math.floor(S.at[q] * bary.x + S.at[q + 2] * bary.y + S.at[q + 4] * bary.z))),
        Y = Math.min(M.h - 1, Math.max(0, Math.floor(S.at[q + 1] * bary.x + S.at[q + 3] * bary.y + S.at[q + 5] * bary.z)));
      u = M.index[Y * M.w + X];
    }
    if (u >= 0)
      for (let i = 0; i < 3; i++) {
        out[i] += day[u * 3 + i] * S.color[c + i];
        out[3 + i] += lamp[u * 3 + i] * S.color[c + i];
      }
    else {
      const p = probeNear(h.point);
      if (p >= 0)
        for (let i = 0; i < 3; i++) {
          let s = 0,
            t = 0;
          for (let k = 0; k < 6; k++) {
            s += pday[p * 18 + k * 3 + i];
            t += plamp[p * 18 + k * 3 + i];
          }
          out[i] += (s / 6) * S.color[c + i];
          out[3 + i] += (t / 6) * S.color[c + i];
        }
    }
  };
  const probeNear = p => {
    for (const G of grids) {
      if (p.y < G.low || p.y > G.high) continue;
      const i = Math.round((p.x - G.x0) / G.dx),
        j = Math.round((p.z - G.z0) / G.dz);
      if (i < 0 || j < 0 || i >= G.nx || j >= G.nz) return -1;
      let k = 0,
        b = 1e9;
      G.ys.forEach((y, q) => {
        const d = Math.abs(y - p.y);
        if (d < b) {
          b = d;
          k = q;
        }
      });
      return G.first + (k * G.nz + j) * G.nx + i;
    }
    return -1;
  };
  parentPort.on('message', pass => {
    const e = pass & 1,
      day = S.day[1 - e],
      lamp = S.lamp[1 - e],
      pd = S.pday[1 - e],
      pl = S.plamp[1 - e],
      D = S.day[e],
      M = S.lamp[e],
      PD = S.pday[e],
      PL = S.plamp[e];
    for (;;) {
      const from = Atomics.add(S.next, 0, RUN);
      if (from >= n + m) break;
      for (let i = from; i < Math.min(from + RUN, n + m); i++) {
        if (S.fixed[i]) continue;
        seed = Math.imul(i + 1, 0x9e3779b1) ^ (pass * 7919);
        if (i < n) {
          const o = i * 3,
            N = [S.dnor[o], S.dnor[o + 1], S.dnor[o + 2]],
            x = S.dpos[o] + N[0] * 0.012,
            y = S.dpos[o + 1] + N[1] * 0.012,
            z = S.dpos[o + 2] + N[2] * 0.012,
            t = Math.abs(N[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
            ax = t[1] * N[2] - t[2] * N[1],
            ay = t[2] * N[0] - t[0] * N[2],
            az = t[0] * N[1] - t[1] * N[0],
            al = Math.hypot(ax, ay, az),
            X = [ax / al, ay / al, az / al],
            Y = [N[1] * X[2] - N[2] * X[1], N[2] * X[0] - N[0] * X[2], N[0] * X[1] - N[1] * X[0]],
            turn = rnd(),
            off = rnd();
          out.fill(0);
          for (let r = 0; r < rays; r++) {
            const u = (r + off) / rays,
              a = (r * 0.61803398875 + turn) * Math.PI * 2,
              s = Math.sqrt(u),
              c = Math.sqrt(1 - u),
              p = Math.cos(a) * s,
              q = Math.sin(a) * s,
              dx = X[0] * p + Y[0] * q + N[0] * c,
              dy = X[1] * p + Y[1] * q + N[1] * c,
              dz = X[2] * p + Y[2] * q + N[2] * c,
              h = hitOf(x, y, z, dx, dy, dz);
            if (!h) {
              const k = sky(dy);
              out[0] += k[0];
              out[1] += k[1];
              out[2] += k[2];
            } else if (pass) back(h, day, lamp, pd, pl);
          }
          for (let k = 0; k < 6; k++) out[k] /= rays;
          if (!pass)
            lit(x, y, z, N, (ux, uy, uz, w, l, d) => {
              const c = ux * N[0] + uy * N[1] + uz * N[2];
              if (c <= 0.001 || w * c < 4e-4 || dark(x, y, z, ux, uy, uz, d)) return;
              for (let v = 0; v < 3; v++) S.direct[o + v] += w * c * l.color[v];
            });
          for (let v = 0; v < 3; v++) {
            D[o + v] = out[v];
            M[o + v] = out[3 + v] + S.direct[o + v];
          }
        } else {
          const p = i - n,
            o = p * 3,
            x = S.ppos[o],
            y = S.ppos[o + 1],
            z = S.ppos[o + 2],
            K = rays * 3,
            turn = rnd(),
            sd = new Float32Array(18),
            sl = new Float32Array(18),
            sw = new Float32Array(6);
          let inside = 0;
          for (let r = 0; r < K; r++) {
            const dy = 1 - (2 * (r + 0.5)) / K,
              s = Math.sqrt(1 - dy * dy),
              a = (r * 0.61803398875 + turn) * Math.PI * 2,
              dx = Math.cos(a) * s,
              dz = Math.sin(a) * s,
              h = hitOf(x, y, z, dx, dy, dz);
            out.fill(0);
            if (!h) {
              const k = sky(dy);
              out[0] = k[0];
              out[1] = k[1];
              out[2] = k[2];
            } else {
              if (h.distance < 0.07) inside++;
              if (pass) back(h, day, lamp, pd, pl);
            }
            AXES.forEach((q, k) => {
              const c = q[0] * dx + q[1] * dy + q[2] * dz;
              if (c <= 0) return;
              sw[k] += c;
              for (let v = 0; v < 3; v++) {
                sd[k * 3 + v] += out[v] * c;
                sl[k * 3 + v] += out[3 + v] * c;
              }
            });
          }
          for (let k = 0; k < 6; k++)
            for (let v = 0; v < 3; v++) {
              sd[k * 3 + v] /= sw[k];
              sl[k * 3 + v] /= sw[k];
            }
          if (!pass)
            lit(x, y, z, null, (ux, uy, uz, w, l, d) => {
              if (dark(x, y, z, ux, uy, uz, d)) return;
              AXES.forEach((q, k) => {
                const c = q[0] * ux + q[1] * uy + q[2] * uz;
                if (c > 0) for (let v = 0; v < 3; v++) S.pdirect[p * 18 + k * 3 + v] += w * c * l.color[v];
              });
            });
          for (let k = 0; k < 18; k++) sl[k] += S.pdirect[p * 18 + k];
          PD.set(sd, p * 18);
          PL.set(sl, p * 18);
          S.blind[p] = inside > K * 0.12 ? 1 : 0;
        }
      }
    }
    parentPort.postMessage(pass);
  });
}
