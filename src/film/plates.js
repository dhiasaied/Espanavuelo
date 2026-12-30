// Stage for shots laid out of finished pictures: work/plates/<src>/0001.png, 0002.png ... , sixty a second, any size of 16:9.
// They pass through the film's own finish (grain, fade, words, final size) and keep their colours. A shot names it with set: 'plates' and
//   play: { slant, line, plates: [{ src, from, mask, pan, over, text }, ...] }     later plates lie over earlier ones
//   from   number of the picture shown at second 0 of the shot (1)          mask   [left, right] borders at half height, 0 to 1 across the picture; without it the whole picture
//   pan    [right, down, zoom] of the picture inside its mask, in picture widths (0, 0, 1)       over   a second folder, white where this plate also covers its own borders and all plates before it
//   text   { say, at: [across, down], size, k }: a word on this plate, its middle in picture widths and heights, k: how much of it is there
//   slant  how far the borders lean, in picture widths from foot to head (0)      line   width of the white line on the borders, in picture widths (0)
// mask and pan may be plain values, tracks [[t, value], ...] or functions of the shot's second. A picture that is missing is replaced by the nearest one that is there.
import * as THREE from 'three';
import { based } from '../land.js';
import { track } from './track.js';

const FAR = 600, value = q => typeof q === 'function' ? q : track(q);
const VS = 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

/** The pictures of one folder: finds, loads and forgets them. */
class Roll {
  constructor(src, renderer) { this.src = src; this.r = renderer; this.tex = new Map(); this.there = new Map(); }
  /** Picture n, or null where there is none. Not read as a Blob: the browser keeps only some 2 GB of those and refuses all after them, which is less than one shot in 4K takes. */
  async picture(n) {
    if (n < 1 || this.there.get(n) === false) return null; const r = await fetch(`./work/plates/${this.src}/${String(n).padStart(4, '0')}.png`), ok = r.ok && /^image/.test(r.headers.get('content-type') || ''); this.there.set(n, ok); if (!ok) return null;
    const plain = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, file = new ImageDecoder({ data: await r.arrayBuffer(), type: 'image/png', ...plain }), { image } = await file.decode(), b = await createImageBitmap(image, plain); image.close(); file.close(); return b;
  }
  /** Loads the picture for number n, or its nearest neighbour, unless it is here already. */
  async load(n) {
    if (this.tex.has(n)) return; let b = null; for (let d = 0; d < FAR && !b; d++) b = await this.picture(n - d) || (d ? await this.picture(n + d) : null); if (!b) throw new Error(`film: no pictures in work/plates/${this.src}; film them with node tools/film.mjs plates ${this.src}`);
    const t = new THREE.Texture(b); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; this.r.initTexture(t); if (this.tex.has(n)) return this.free(n, t, false); this.tex.set(n, t);
  }
  /** Forgets every picture that is not in the list. */
  keep(list) { for (const [k, t] of [...this.tex]) if (!list.has(k)) this.free(k, t); }
  free(k, t, out = true) { t.image.close(); t.dispose(); if (out) this.tex.delete(k); }
  at(n) { const t = this.tex.get(n); if (!t) throw new Error(`film: picture ${n} of ${this.src} is not ready`); return t; }
  clear() { for (const [k, t] of [...this.tex]) this.free(k, t); }
}

/** Shows nothing but the lead, a pigeon, all white on black. */
export function matte(L) {
  const o = new THREE.Object3D(), root = L.film.lead.m.root, dressed = [], white = based(new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3), side: THREE.DoubleSide, fog: false })); root.traverse(m => { if (m.material) { dressed.push([m, m.material]); m.material = white; } });
  const was = L.scene.onBeforeRender, sky = L.scene.background; let hid = []; L.scene.background = null; L.scene.onBeforeRender = () => { hid = L.scene.children.filter(c => c !== root && c.visible); for (const c of hid) c.visible = false; }; L.scene.onAfterRender = () => { for (const c of hid) c.visible = true; hid = []; };
  o.dispose = () => { L.scene.onBeforeRender = was; L.scene.onAfterRender = () => {}; L.scene.background = sky; for (const [m, q] of dressed) m.material = q; white.dispose(); }; return o;
}

export async function plates(L, S) {
  const { slant = 0, line = 0, plates: list } = S.play, v = n => ({ value: n }), rolls = new Map(), roll = src => rolls.get(src) || rolls.set(src, new Roll(src, L.renderer)).get(src);
  const P = list.map(q => ({ ...q, first: q.from ?? 1, mask: q.mask ? value(q.mask) : () => [-9, 9], pan: value(q.pan ?? [0, 0, 1]), roll: roll(q.src), cover: q.over && roll(q.over), say: q.text && { ...q.text, at: value(q.text.at), k: value(q.text.k ?? 1) } })); if (P.some(p => p.say)) await document.fonts.load('600 40px Cabin');
  const lay = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { t: v(null), m: v(null), on: v(0), size: v(new THREE.Vector2()), res: v(new THREE.Vector2()), mask: v(new THREE.Vector4()), pan: v(new THREE.Vector3()), slant: v(0), line: v(0) }, vertexShader: VS,
    fragmentShader: `varying vec2 u; uniform sampler2D t, m; uniform float on, slant, line; uniform vec2 size, res; uniform vec4 mask; uniform vec3 pan;
      vec3 cubic(sampler2D s, vec2 q) { vec2 p = q * size, c = floor(p - .5) + .5, f = p - c, a = f * (-.5 + f * (1. - .5 * f)), b = 1. + f * f * (-2.5 + 1.5 * f), d = f * (.5 + f * (2. - 1.5 * f)), e = f * f * (-.5 + .5 * f), g = b + d; vec2 x = (c - 1.) / size, y = (c + d / g) / size, z = (c + 2.) / size;
        return texture2D(s, vec2(x.x, x.y)).rgb * a.x * a.y + texture2D(s, vec2(y.x, x.y)).rgb * g.x * a.y + texture2D(s, vec2(z.x, x.y)).rgb * e.x * a.y + texture2D(s, vec2(x.x, y.y)).rgb * a.x * g.y + texture2D(s, vec2(y.x, y.y)).rgb * g.x * g.y + texture2D(s, vec2(z.x, y.y)).rgb * e.x * g.y + texture2D(s, vec2(x.x, z.y)).rgb * a.x * e.y + texture2D(s, vec2(y.x, z.y)).rgb * g.x * e.y + texture2D(s, vec2(z.x, z.y)).rgb * e.x * e.y; }
      void main() { vec2 p = vec2(u.x, 1. - u.y); float k = 1. / sqrt(1. + slant * slant * res.x * res.x / (res.y * res.y)), x = u.x - slant * (u.y - .5), l = (x - mask.x) * k * res.x, r = (mask.y - x) * k * res.x, d = min(min(l, r), min(p.y - mask.z, mask.w - p.y) * res.y), h = line * res.x * .5;
        vec2 q = (p - .5 - vec2(pan.x, pan.y * res.x / res.y)) / pan.z + .5; vec3 c = clamp(cubic(t, q), 0., 1.); float a = clamp(d + h + .5, 0., 1.); if (h > 0.) c = mix(vec3(1.), c, clamp(d - h + .5, 0., 1.));
        if (on > .5) { float w = smoothstep(.12, .88, texture2D(m, q).g); c = mix(c, clamp(cubic(t, q), 0., 1.), w); a = max(a, w); } gl_FragColor = vec4(c, a); }` });
  const word = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: v(null), at: v(new THREE.Vector2()), size: v(new THREE.Vector2()), k: v(1) }, vertexShader: VS, fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 at, size; uniform float k; void main() { vec2 q = (vec2(u.x, 1. - u.y) - at) / size + .5; if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) discard; gl_FragColor = texture2D(t, vec2(q.x, 1. - q.y)) * k; }` }); let set = 0;
  /** The words are written once for every size of picture, as sharp as that is. */
  const write = w => { if (set === w) return; set = w; for (const { say: s } of P) if (s) { s.tex?.dispose(); const c = document.createElement('canvas'), g = c.getContext('2d'), f = Math.round((s.size ?? .026) * w); c.width = f * 6; c.height = f * 2; g.font = `600 ${f}px Cabin, sans-serif`; g.letterSpacing = `${f * .06}px`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(4, 7, 20, .75)'; g.shadowBlur = f * .35; g.fillStyle = '#fff6e2'; g.fillText(s.say, c.width / 2, c.height / 2); s.tex = new THREE.CanvasTexture(c); s.tex.colorSpace = THREE.NoColorSpace; s.tex.premultiplyAlpha = true; s.tex.generateMipmaps = false; s.tex.minFilter = THREE.LinearFilter; s.wide = c.width / w; s.high = c.height / w; } };
  // the finish bends light into a picture; here a finished picture is bent back into light, with the grain of the film on it
  const light = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { t: v(null), k: v(1), f: v(0), grain: v(1) }, vertexShader: VS,
    fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float k, f, grain; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33 + f * .137); return fract((q.x + q.y) * q.z); }
      void main() { vec3 c = texture2D(t, u).rgb; c += (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 17.3) - 1.) * .011 * grain * (.45 + .55 * (1. - dot(c, vec3(.27, .62, .11)))); c = pow(clamp(c, 0., 1.), vec3(2.2)); gl_FragColor = vec4(c / (1.09 - c) * k, k); }` });
  const look = L.film.print.out.uniforms.look, was = look.value; look.value = 0; let rt = null;
  const seen = t => P.map(q => ({ q, mask: q.mask(t), pan: q.pan(t) })).filter(({ mask: [l, r, top = -1, bottom = 2] }) => { const s = Math.abs(slant) / 2 + line; return r > l && r > -s && l < 1 + s && bottom > top && bottom > -s && top < 1 + s; }), number = (q, t) => q.first + Math.round(t * 60);
  return {
    /** Everything that second t shows is in memory when this is done; the pictures after it are fetched early. */
    async ready(t, fps = 60) {
      const need = u => { const W = new Map(); for (const a of [0, .25, .5]) for (const { q } of seen(u + a / fps)) for (const r of [q.roll, q.cover]) if (r) W.set(r, (W.get(r) || new Set()).add(number(q, u))); return W; }, now = need(t), next = t + 1 / fps < S.beats * .6 ? need(t + 1 / fps) : new Map(), load = W => Promise.all([...W].flatMap(([r, L]) => [...L].map(n => r.load(n))));
      await this.next; await load(now); for (const r of rolls.values()) r.keep(new Set([...(now.get(r) || []), ...(next.get(r) || [])])); this.next = load(next).catch(() => {});
    },
    /** One frame, summed in light from slivers of time: many while a border moves, else one. */
    shoot(print, n, moment, t, { f, grain }) {
      const { r, w, h } = print, auto = r.autoClear, lie = u => JSON.stringify(seen(u).map(s => [s.mask, s.pan, s.q.say?.at(u), s.q.say?.k(u)])); if (n > 1) n = lie(moment(0)) === lie(moment(1)) ? 1 : 48; /* a fast white line would fall apart into a dozen lines */ if (rt?.width !== w || rt.height !== h) { rt?.dispose(); rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); } r.autoClear = false; print.fineOn = false;
      for (let i = 0; i < n; i++) {
        print.set0(rt); r.setClearColor(0, 1); r.clear(); const o = lay.uniforms; o.res.value.set(w, h); o.slant.value = slant; o.line.value = line;
        for (const { q, mask, pan } of seen(moment(n === 1 ? 0 : (i + .5) / n))) { const p = q.roll.at(number(q, t)); o.t.value = p; o.size.value.set(p.image.width, p.image.height); o.on.value = q.cover ? 1 : 0; o.m.value = q.cover ? q.cover.at(number(q, t)) : p; o.mask.value.set(mask[0], mask[1], mask[2] ?? -1, mask[3] ?? 2); o.pan.value.fromArray(pan); print.draw(lay, rt); }
        for (const { q } of seen(moment(n === 1 ? 0 : (i + .5) / n))) if (q.say) { const u = moment(n === 1 ? 0 : (i + .5) / n), e = word.uniforms, k = q.say.k(u); if (k > 0) { write(w); e.t.value = q.say.tex; e.at.value.fromArray(q.say.at(u)); e.size.value.set(q.say.wide, q.say.high * w / h); e.k.value = k; print.draw(word, rt); } }
        if (i === 0) { print.set0(print.acc); r.setClearColor(0, 0); r.clear(); } const e = light.uniforms; e.t.value = rt.texture; e.k.value = 1 / n; e.f.value = f % 1009; e.grain.value = grain; print.draw(light, print.acc);
      } r.autoClear = auto;
    },
    arrange() {}, dispose() { look.value = was; for (const r of rolls.values()) r.clear(); for (const { say } of P) say?.tex?.dispose(); rt?.dispose(); lay.dispose(); word.dispose(); light.dispose(); },
  };
}
