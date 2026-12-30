import * as THREE from 'three';
import { smooth } from './track.js';

/** Steam over a cup, for a shot's `build` in a stage: one soft sheet that always turns to the lens and is drawn by the second of the shot, so it is the same in every sliver. at: t -> the middle of the cup's rim; high, wide: metres; k: how thick, a number or a function of the second. */
export const steam = ({ at, high = 0.17, wide = 0.1, k = 0.5, color = 0xfff4e6 }) => async ({ scene }) => {
  const u = { t: { value: 0 }, k: { value: 0 }, foot: { value: new THREE.Vector3() }, size: { value: new THREE.Vector2(wide, high) }, c: { value: new THREE.Color(color) }, drift: { value: new THREE.Vector2() } },
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 1, 12).translate(0, 0.5, 0),
      new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        vertexShader: `uniform vec3 foot; uniform vec2 size, drift; varying vec2 q; void main() { q = uv; vec3 to = normalize(vec3(cameraPosition.x - foot.x, 0., cameraPosition.z - foot.z)), side = vec3(to.z, 0., -to.x); vec3 p = foot + side * position.x * size.x * (.62 + .75 * uv.y) + vec3(0., position.y * size.y, 0.) + to * .012; p.xz += drift * uv.y * uv.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
        fragmentShader: `uniform float t, k; uniform vec3 c; varying vec2 q;
          float h(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
          float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
          void main() { float bend = (n(vec2(q.y * 2.6 - t * 1.1, 3.)) - .5) * .55 * q.y, x = (q.x - .5 + bend) * 2.; vec2 p = vec2(x * 2.1, q.y * 2.4 - t * 1.25);
            float a = n(p + n(p * 1.7 + 4.) * .9) * .65 + n(p * 2.3 + 9.) * .35; a = smoothstep(.38, .82, a) * exp(-x * x * 3.2) * smoothstep(0., .08, q.y) * pow(max(1. - q.y, .001), 1.3); a *= 1. - smoothstep(.7, 1., abs(q.x - .5) * 2.); gl_FragColor = vec4(c, a * k); }`,
      })
    );
  m.frustumCulled = false;
  m.renderOrder = 8;
  scene.add(m);
  const much = typeof k === 'function' ? k : () => k,
    was = new THREE.Vector3();
  return {
    tick(t) {
      u.t.value = t + 7;
      u.k.value = much(t);
      u.foot.value.set(...at(t));
      was.set(...at(t - 0.12));
      u.drift.value.set(was.x - u.foot.value.x, was.z - u.foot.value.z);
      m.visible = u.k.value > 0.005;
    },
    free() {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
    },
  };
};

/** Film lamps for faces in a stage, seen by people and things but not by the baked house: list: [{ at, to: [x, y, z], k: how strong, color, angle: radians, soft, from, until: seconds }, ...]. */
export const lamps = list => async ({ scene }) => {
  const L = list.map(o => {
    const s = new THREE.SpotLight(o.color ?? 0xffead2, 0, 0, o.angle ?? 0.5, o.soft ?? 1, 2);
    s.position.set(...o.at);
    s.target.position.set(...o.to);
    scene.add(s, s.target);
    return { o, s };
  });
  return {
    tick(t) { for (const { o, s } of L) s.intensity = o.k * smooth((t - (o.from ?? -9)) / 1e-3) * (t < (o.until ?? 1e9) ? 1 : 0); },
    free() { for (const { s } of L) { s.target.removeFromParent(); s.removeFromParent(); s.dispose(); } },
  };
};
