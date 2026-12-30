/** Bench for src/people/head/motion.js: whole people of the Microsoft Rocketbox library (MIT) moved by it alone, at the table of the interviews, in their light and film. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildRoom, SEAT, TABLE } from '/src/play/interview/room.js';
import { Film } from '/src/play/interview/camera.js';
import { addClips, embody, HAND_BONES } from '/src/people/head/motion.js';
import { drive } from '/src/people/head/drive.js';
import { head } from '/src/people/head/mesh.js';

/** The chairs of the room stand so far back that hands would hang before the table's edge. */
const FORWARD = .16;
const PATH = '/work/faces-lab/out/motion/', WHO = { mathilda: 'Female_Adult_05', hilario: 'Medical_Male_01' };
const A = new THREE.Matrix4(), B = new THREE.Matrix4(), V = new THREE.Vector3();
const bone = (M, i, out) => { const o = i * 12; return out.set(M[o], M[o + 1], M[o + 2], M[o + 3], M[o + 4], M[o + 5], M[o + 6], M[o + 7], M[o + 8], M[o + 9], M[o + 10], M[o + 11], 0, 0, 0, 1); };
const picture = async (url, color) => { const t = await new THREE.TextureLoader().loadAsync(url); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };

/** Light that goes a little way under the skin: farther in red. */
const SOFT = THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color; { float wl = dot(geometryNormal, directLight.direction); vec3 wr = vec3(.30, .14, .10); reflectedLight.directDiffuse += directLight.color * max(vec3(0.), (wl + wr) / (1. + wr) - dotNL) * vec3(.85, .62, .55) * BRDF_Lambert(material.diffuseColor); }');
function skin(map, normalMap, shine) {
  const m = new THREE.MeshPhysicalMaterial({ map, normalMap, roughnessMap: shine, roughness: 1, ior: 1.4 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float inside; varying float vInside;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInside = inside;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vInside; float gInside = 0.;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * .75, gInside);\n#include <opaque_fragment>').replace('#include <roughnessmap_fragment>', 'float shine = texture2D(roughnessMap, vRoughnessMapUv).g, roughnessFactor = mix(.66, .36, smoothstep(.05, .55, shine)); float scalp = 1. - smoothstep(.05, .16, dot(diffuseColor.rgb, vec3(.3, .6, .1))); roughnessFactor = mix(roughnessFactor, .95, scalp); diffuseColor.rgb *= mix(1., .55, scalp); gInside = step(.5, vInside) * (1. - smoothstep(.10, .22, dot(diffuseColor.rgb, vec3(.3, .6, .1)))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.21, .065, .055), gInside); roughnessFactor = mix(roughnessFactor, 1., gInside);').replace('#include <lights_physical_pars_fragment>', SOFT);
  };
  return m;
}
function eye(map) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: .4, clearcoat: 1, clearcoatRoughness: .04 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float shade; varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vShade * .92;');
  };
  return m;
}
/** Cards of hair and lashes: a solid pass where they are dense, then a soft one for their ends. */
function hair(map, soft) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .6, side: THREE.DoubleSide, alphaTest: soft ? .02 : .82, transparent: soft, depthWrite: !soft });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * .9 + (reflectedLight.directSpecular * .30 + reflectedLight.indirectSpecular * .06) * smoothstep(.5, 1., diffuseColor.a);\n#include <opaque_fragment>'); };
  return m;
}

/** One person: points at rest with hanging arms, movements of the face as differences, bones from motion.js. */
export class Person extends THREE.Group {
  async load(id) {
    const who = WHO[id], info = this.info = await (await fetch(PATH + who + '.json')).json(), raw = await (await fetch(PATH + who + '.bin')).arrayBuffer(), n = info.points;
    let at = 0;
    const take = (Type, count) => { const a = new Type(raw, at, count); at += a.byteLength; return a; };
    this.rest = take(Float32Array, n * 3);
    const uv = take(Float32Array, n * 2);
    this.bones = take(Uint8Array, n * 4); this.weights = take(Float32Array, n * 4); this.own = take(Uint32Array, n); this.ball = take(Float32Array, n);
    const parts = info.triangles.map(count => take(Uint32Array, count));
    this.shapes = {};
    for (const name of info.shapes) { const d = take(Float32Array, n * 3), where = []; for (let i = 0; i < n; i++) if (Math.abs(d[i * 3]) + Math.abs(d[i * 3 + 1]) + Math.abs(d[i * 3 + 2]) > 4e-5) where.push(i); this.shapes[name] = { at: where, d }; }
    this.triangles = parts;
    this.M = new Float32Array(HAND_BONES * 12);
    this.joints = info.hands;
    const middle = k => [0, 1].map(q => [0, 1, 2].map(i => info.hands[k].fingers.reduce((s, f) => s + f[q][i], 0) / 4));
    this.body = { J: info.J, H: info.H, eyes: info.eyes, fing: [0, 1].map(k => [...middle(k), info.hands[k].axis]) };
    this.mid = info.eyes[0].map((v, k) => (v + info.eyes[1][k]) / 2);
    const [headColor, headNormal, headShine, bodyColor, bodyNormal, cards] = await Promise.all([['head_color', 1], ['head_normal'], ['head_specular'], ['body_color', 1], ['body_normal'], ['opacity_color', 1]].map(([k, c]) => picture(`${PATH}${who}_${k}.png`, c)));
    this.position3 = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.normal3 = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    const shade = new Float32Array(n).fill(1), isBall = t => this.ball[t] > .5, head = [], balls = [];
    for (let i = 0; i < parts[1].length; i += 3) (isBall(parts[1][i]) ? balls : head).push(parts[1][i], parts[1][i + 1], parts[1][i + 2]);
    this.shade = new THREE.BufferAttribute(shade, 1);
    const eyeLine = this.mid[1], mouth = i => Math.abs(this.rest[i * 3]) < .032 && this.rest[i * 3 + 1] < eyeLine - .045 && this.rest[i * 3 + 1] > eyeLine - .095, front = Math.min(...head.filter(mouth).map(i => this.rest[i * 3 + 2])), inside = Float32Array.from({ length: n }, (_, i) => mouth(i) && this.rest[i * 3 + 2] > front + .005 + 5 * this.rest[i * 3] ** 2 ? 1 : 0);
    for (const [name, index, material] of [['body', parts[0], new THREE.MeshStandardMaterial({ map: bodyColor, normalMap: bodyNormal, roughness: .82 })], ['skin', head, skin(headColor, headNormal, headShine)], ['eyes', balls, eye(headColor)], ['hair', parts[2], hair(cards, false)], ['ends', parts[2], hair(cards, true)]]) {
      const g = new THREE.BufferGeometry();
      g.setIndex(new THREE.BufferAttribute(Uint32Array.from(index), 1)); g.setAttribute('position', this.position3); g.setAttribute('normal', this.normal3); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('shade', this.shade); g.setAttribute('inside', new THREE.BufferAttribute(inside, 1));
      const m = new THREE.Mesh(g, material);
      m.name = name; m.frustumCulled = false; m.castShadow = name !== 'eyes' && name !== 'ends'; m.receiveShadow = true;
      this.add(m);
    }
    const pen = this.pen = new THREE.Mesh(new THREE.CylinderGeometry(.0036, .0030, .138, 10), new THREE.MeshStandardMaterial({ color: 0x1d2a44, roughness: .35 }));
    pen.matrixAutoUpdate = false; pen.castShadow = true; pen.frustumCulled = false;
    this.add(pen);
    return this;
  }

  /** A pen between the first finger and the thumb of the right hand. */
  hold() {
    const { M } = this, tip = this.joints[1].fingers[0][1], o = (30 + 8 + 1) * 12, at = p => [0, 1, 2].map(r => M[o + r * 4] * p[0] + M[o + r * 4 + 1] * p[1] + M[o + r * 4 + 2] * p[2] + M[o + r * 4 + 3]), a = new THREE.Vector3(...at([tip[0] - .014, tip[1] - .026, tip[2] - .002])), b = new THREE.Vector3(...at([tip[0] - .012, tip[1] + .055, tip[2] - .036])), way = b.clone().sub(a).normalize();
    this.pen.matrix.compose(a.clone().addScaledVector(way, .052), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way), new THREE.Vector3(1, 1, 1));
    this.pen.matrixWorldNeedsUpdate = true;
  }

  /** actor: of motion.js; t: seconds. raw: weights that go to the mesh as they are. */
  show(actor, t, { seat = SEAT.h, table = TABLE.h, seed = 1, raw = null } = {}) {
    const now = actor.at(t), M = this.M;
    embody(this.body, this.joints, now.pose, M, { t, seat, table, seed });
    const seen = actor.see(now, M);
    this.wear(raw || seen.face, seen.eyes);
    this.pen.visible = now.holds === 'pen';
    if (this.pen.visible) this.hold();
    return { now, seen };
  }

  wear(face, eyes) {
    const { rest, bones, weights, shapes, M, position3, normal3, own } = this, n = rest.length / 3, q = Float32Array.from(rest), out = position3.array, N = normal3.array;
    for (const name in face) { const w = face[name], s = shapes[name]; if (!s || Math.abs(w) < .002) continue; for (const i of s.at) { q[i * 3] += s.d[i * 3] * w; q[i * 3 + 1] += s.d[i * 3 + 1] * w; q[i * 3 + 2] += s.d[i * 3 + 2] * w; } }
    const S = Array.from({ length: HAND_BONES }, (_, i) => M.subarray(i * 12, i * 12 + 12));
    eyes.forEach((e, k) => { const c = this.body.eyes[k]; bone(M, 5, A).multiply(B.makeTranslation(...c)).multiply(B.makeRotationFromEuler(new THREE.Euler(e.pitch, -e.yaw, 0, 'YXZ'))).multiply(B.makeTranslation(-c[0], -c[1], -c[2])); const m = A.elements; S[28 + k] = [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14]]; });
    for (let i = 0; i < n; i++) { const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2]; let a = 0, b = 0, c = 0; for (let k = 0; k < 4; k++) { const w = weights[i * 4 + k]; if (!w) continue; const m = S[bones[i * 4 + k]]; a += w * (m[0] * x + m[1] * y + m[2] * z + m[3]); b += w * (m[4] * x + m[5] * y + m[6] * z + m[7]); c += w * (m[8] * x + m[9] * y + m[10] * z + m[11]); } out[i * 3] = a; out[i * 3 + 1] = b; out[i * 3 + 2] = c; }
    const sum = this.sum ||= new Float32Array(this.info.own * 3);
    sum.fill(0);
    for (const I of this.triangles) for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = out[b] - out[a], uy = out[b + 1] - out[a + 1], uz = out[b + 2] - out[a + 2], vx = out[c] - out[a], vy = out[c + 1] - out[a + 1], vz = out[c + 2] - out[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let k = 0; k < 3; k++) { const o = own[I[i + k]] * 3; sum[o] += x; sum[o + 1] += y; sum[o + 2] += z; } }
    for (let i = 0; i < n; i++) { const o = own[i] * 3, l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]) || 1; N[i * 3] = sum[o] / l; N[i * 3 + 1] = sum[o + 1] / l; N[i * 3 + 2] = sum[o + 2] / l; }
    const up = [0, 4, 8].map(r => M[5 * 12 + r + 1]);
    for (let i = 0; i < n; i++) if (this.ball[i] > .5) { const c = this.body.eyes[rest[i * 3] < 0 ? 0 : 1], m = S[5], cx = m[0] * c[0] + m[1] * c[1] + m[2] * c[2] + m[3], cy = m[4] * c[0] + m[5] * c[1] + m[6] * c[2] + m[7], cz = m[8] * c[0] + m[9] * c[1] + m[10] * c[2] + m[11], h = (out[i * 3] - cx) * up[0] + (out[i * 3 + 1] - cy) * up[1] + (out[i * 3 + 2] - cz) * up[2]; this.shade.array[i] = 1 - .55 * Math.min(1, Math.max(0, (h - .0005) / .007)); }
    position3.needsUpdate = normal3.needsUpdate = this.shade.needsUpdate = true;
  }

  /** The middle between the eyes in the world now. */
  eyesAt(v = new THREE.Vector3()) { return v.set(...this.mid).applyMatrix4(bone(this.M, 5, A)).applyMatrix4(this.matrixWorld); }
  /** A point of the world in the space of this person, as motion.js wants it. */
  toOwn(point) { return this.worldToLocal(new THREE.Vector3(...point)).toArray(); }
}

/** The same person as the game will show: head, body, eyes and hair of mesh.js, moved through drive.js. */
export class Real extends THREE.Group {
  async load(id, renderer) {
    const h = this.h = head(id, { renderer });
    await h.ready;
    this.add(h.root);
    this.driven = drive(h);
    this.body = { eyes: this.driven.score.eyes };
    this.info = { gaps: this.driven.score.gaps, shapes: Object.keys(h.S.moves) };
    return this;
  }
  show(actor, t, { seat = SEAT.h, table = TABLE.h, seed = 1 } = {}) { this.updateMatrixWorld(true); return this.driven.show(actor, t, { seat, table, seed }); }
  eyesAt(v = new THREE.Vector3()) { return this.h.middle(v); }
  toOwn(point) { return this.driven.toOwn(point); }
}

export class Bench {
  constructor() {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }), scene = this.scene = new THREE.Scene();
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; document.body.append(r.domElement);
    const maker = new THREE.PMREMGenerator(r);
    scene.environment = maker.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .32; scene.background = new THREE.Color(0xb9c9d6);
    const room = this.room = buildRoom('loft', { name: 'Factorial', color: '#e5133f', people: 2 }), k = room.key;
    scene.add(room.g);
    k.castShadow = true; k.angle = .55; k.intensity = 15; k.shadow.mapSize.set(2048, 2048); k.shadow.camera.near = .4; k.shadow.camera.far = 6; k.shadow.bias = -.0004; k.shadow.normalBias = .003; k.shadow.radius = 5;
    k.position.set(-1.75, 2.35, .30); room.rim.position.set(1.6, 2.2, -2.3); room.rim.intensity = 7; room.hemi.intensity = .62;
    this.aim(0);
    this.camera = new THREE.PerspectiveCamera(24, 1, .05, 100); this.film = new Film(r); this.people = {}; this.ready = fetch('/public/data/heads/gestures.json').then(r => r.json()).then(addClips);
  }

  aim(x) { for (const l of [this.room.key, this.room.rim]) l.target.position.set(x, 1.18, -.95); }

  /** seat: 'a' or 'b' of the interview table. */
  async person(id, seat = id === 'hilario' ? 'b' : 'a') {
    if (!this.people[id]) { const p = this.people[id] = await (this.plain ? new Person() : new Real()).load(id, this.renderer); this.scene.add(p); }
    const p = this.people[id], [x, z, turn] = SEAT[seat];
    p.position.set(x, 0, z + FORWARD); p.rotation.y = -turn * Math.PI / 180; p.updateMatrixWorld(true); p.visible = true;
    return p;
  }

  /** camera { from, to } in metres of the world. */
  draw({ from, to, fov = 24 }, w, h, focus) {
    const c = this.camera, r = this.renderer;
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; r.setPixelRatio(1); r.setSize(w, h, false); this.film.size(w, h); }
    c.fov = fov; c.aspect = w / h; c.position.set(...from); c.lookAt(...to); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.film.draw(this.scene, c, focus ?? V.set(...from).distanceTo(new THREE.Vector3(...to)), .8, 0);
    return r.domElement;
  }
}
export { SEAT, TABLE };
