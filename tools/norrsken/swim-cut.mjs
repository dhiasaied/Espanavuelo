const clamp = t => Math.max(0, Math.min(1, t));
const curve = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + t * (b - a);

function bottoms(x, y, z, cut) {
  const back = curve(-.04, .065, z), side = curve(.012, .166, x);
  const rise = .91 + .066 * side + back * (1 - side) * .035;
  if (cut === 'brief') {
    const leg = mix(.804 + .097 * curve(.02, .158, x), .793 + .087 * curve(.023, .16, x), back);
    return Math.min(.915 + .025 * side + .013 * back - y, y - leg);
  }
  if (cut === 'square' || cut === 'trunks') {
    const hem = cut === 'square' ? .763 + .012 * side : .685 + .016 * side;
    return Math.min(.94 + .011 * side + .01 * back - y, y - hem);
  }
  const front = .795 + .162 * curve(.008, .142, x);
  if (cut === 'triangle') {
    const rear = .791 + .101 * curve(.01, .025, x) + .065 * curve(.025, .098, x);
    return Math.min(rise - y, y - Math.min(rise - .015, mix(front, rear, back)));
  }
  const cheek = cut === 'bandeau';
  const rear = .792 + (cheek ? .147 : .116) * curve(cheek ? .015 : .044, .16, x);
  const leg = cheek ? .795 + .145 * side : .79 + .129 * curve(.026, .159, x);
  return Math.min(rise - y, y - mix(leg, rear, back));
}

function top(x, y, z, cut) {
  const back = curve(.014, .08, z);
  if (cut === 'bandeau') {
    const centre = 1 - curve(0, .057, x);
    const width = mix(.051 - .025 * centre, .023, back);
    return width - Math.abs(y - mix(1.258, 1.235, back));
  }
  if (cut === 'triangle') {
    const band = .008 - Math.abs(y - 1.212);
    const inner = x - .006 - .074 * curve(1.212, 1.368, y);
    const outer = .153 - .062 * curve(1.232, 1.366, y) - x;
    const cup = Math.min(inner, outer, 1.367 - y, y - 1.208, .036 - z);
    const strap = .006 - Math.abs(x - .085 - .013 * curve(1.334, 1.434, y));
    return Math.max(band, cup, Math.min(strap, y - mix(1.337, 1.21, back), 1.484 - y));
  }
  const neck = mix(1.245 + .105 * curve(.008, .099, x), 1.214 + .059 * curve(.045, .116, x), back);
  const outside = 1.36 - .123 * curve(.11, .16, x);
  const strap = .01 - Math.abs(x - .101 - .006 * curve(1.313, 1.44, y));
  return Math.min(y - 1.19, Math.max(Math.min(neck, outside) - y, strap), 1.484 - y);
}

function pattern(p, arm, male, cut) {
  const x = Math.abs(p.x), { y, z } = p;
  if (y < 1.08) return Math.min(bottoms(x, y, z, cut), .214 - x);
  return male ? -1 : Math.min(top(x, y, z, cut), (.46 - arm) * .12);
}

function between(a, b, t) {
  const weights = new Map(a[1].map(([i, w]) => [i, w * (1 - t)]));
  for (const [i, w] of b[1]) weights.set(i, (weights.get(i) ?? 0) + w * t);
  const use = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4), total = use.reduce((v, w) => v + w[1], 0);
  return [a[0].clone().lerp(b[0], t), use.map(([i, w]) => [i, w / total]), mix(a[2], b[2], t), mix(a[3], b[3], t)];
}

/** Cut once in bind space. Each triangle becomes skin or cloth, never a layer under another surface. */
export function tailor(samples, faces, male, cut, add, indices) {
  const distance = ([p, , arm]) => pattern(p, arm, male, cut);
  const midpoints = new Map(), cuts = new Map(), skin = new Map(), fabric = new Map();
  const panel = [], seams = new Set(), neighbors = new Map();
  function split(i, j, middle) {
    if (i > j) return split(j, i, middle);
    const cache = middle ? midpoints : cuts, key = i * 65536 + j;
    if (cache.has(key)) return cache.get(key);
    const a = samples[i], b = samples[j];
    let t = .5;
    if (!middle) {
      let low = 0, high = 1;
      for (let k = 0; k < 12; k++) {
        if ((distance(between(a, b, t)) > 0) === (distance(a) > 0)) low = t; else high = t;
        t = (low + high) / 2;
      }
    }
    const n = samples.push(between(a, b, t)) - 1;
    if (!middle) seams.add(n);
    cache.set(key, n);
    return n;
  }
  function body(i) {
    if (skin.has(i)) return skin.get(i);
    const [p, weights, arm, light] = samples[i];
    if (pattern(p, arm, male, cut) > .0001) throw Error(`Skin under swimwear at ${p.toArray()}`);
    const v = add(p, weights, 0, Math.round(light));
    skin.set(i, v);
    return v;
  }
  function sew(verts, cloth) {
    for (let i = 2; i < verts.length; i++) {
      const tri = [verts[0], verts[i - 1], verts[i]];
      if (!cloth) indices.push(...tri.map(body));
      else {
        for (const v of tri) {
          if (!neighbors.has(v)) neighbors.set(v, new Set());
          for (const u of tri) if (u !== v) neighbors.get(v).add(u);
        }
        panel.push(tri);
      }
    }
  }
  function clip(tri) {
    const sides = [[], []];
    for (let k = 0; k < 3; k++) {
      const i = tri[k], j = tri[(k + 1) % 3], front = distance(samples[i]) > 0;
      sides[+front].push(i);
      if (front === (distance(samples[j]) > 0)) continue;
      const v = split(i, j, false);
      sides[0].push(v);
      sides[1].push(v);
    }
    sew(sides[0], false);
    sew(sides[1], true);
  }
  function midpoint(i, j) {
    const p = samples[i][0], q = samples[j][0], y = (p.y + q.y) / 2;
    if (y < .652 || y > (male ? 1.02 : 1.5) || Math.abs(p.x + q.x) > .43) return;
    const d = p.distanceTo(q);
    if (d < (cut === 'triangle' ? .009 : .014)) return;
    if (Math.min(Math.abs(distance(samples[i])), Math.abs(distance(samples[j]))) < d) return split(i, j, true);
  }
  for (let pass = 0; pass < 5; pass++) {
    const next = [];
    for (let [a, b, c] of faces) {
      let ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
      if (!ab && !bc && !ca) next.push([a, b, c]);
      else if (ab && bc && ca) next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
      else {
        if (!ab || ca) {
          if (bc && !ab) [a, b, c, ab, bc] = [b, c, a, bc, ca];
          else [a, b, c, ab, bc] = [c, a, b, ca, ab];
        }
        next.push([a, ab, c]);
        if (bc) next.push([ab, b, bc], [ab, bc, c]);
        else next.push([ab, b, c]);
      }
    }
    faces = next;
  }
  for (const face of faces) clip(face);
  const material = new Map();
  for (const i of neighbors.keys()) material.set(i, samples[i][0].clone());
  for (let pass = 0; pass < 5; pass++) {
    const next = new Map();
    for (const [i, adjacent] of neighbors) {
      if (seams.has(i)) continue;
      const p = material.get(i), mean = p.clone().setScalar(0);
      for (const j of adjacent) mean.add(material.get(j));
      next.set(i, mean.multiplyScalar(1 / adjacent.size).lerp(p, .48));
    }
    for (const [i, p] of next) material.set(i, p);
  }
  for (const [i, p] of material) {
    const [source, weights] = samples[i], t = seams.has(i) ? 0 : curve(0, .014, distance(samples[i]));
    const ease = cut === 'trunks' ? .007 : .003;
    p.x += ease * t * Math.sign(p.x) * curve(.05, .16, Math.abs(p.x));
    p.z += (ease + .002) * t * Math.tanh((p.z - .016) * 28);
    if (male) {
      const front = curve(.095, .023, Math.abs(p.x)) * curve(-.018, -.086, p.z) * t;
      p.z = mix(p.z, -.107 + .013 * curve(.84, .93, p.y), front * .68);
    }
    const edge = Math.min(.03, Math.max(0, distance(samples[i])));
    fabric.set(i, add(p, weights, male ? 3 : source.y > 1.08 ? 1 : 2, Math.round(245 - 22 * (1 - t)), edge));
  }
  for (const tri of panel) indices.push(...tri.map(i => fabric.get(i)));
}
