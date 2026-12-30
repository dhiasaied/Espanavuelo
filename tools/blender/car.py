# The train car round the girl of the shot `eyes` (girl.py), out of focus: seats, lamps, what goes by outside, her grandmother asleep and grown-ups who see nothing but their phones.
#   import car; car.interior(stage)   car.iaia(scene)   car.commuters(scene)
# People: the Microsoft Rocketbox avatars (MIT) in work/faces-lab/src/rbx. Lengths are decimetres as in girl.py: x to her left as the picture shows it, -y towards the lens, z up.
import bmesh, bpy, glob, math, os, sys, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../..')); PEOPLE = os.path.join(ROOT, 'work/faces-lab/src/rbx')
sys.path.insert(0, HERE); import girl as G
Tree, plain = G.Tree, G.plain
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
EYE = np.array([0, -.87, 11.57]); PANE = -3.2  # her eyes; the wall of the car on this side

# ---------- people: the avatars taken apart into numbers and moved here
def rot(ax, a): return np.array(Matrix.Rotation(a, 3, Vector(ax)))
class Avatar:
    """V points at rest, keys what each shape key adds, W a column of weights for every bone, at the joints; skins copies parts of the mesh with their pictures."""
    def __init__(s, sc, fbx):
        had = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=fbx, use_anim=False); new = [o for o in bpy.data.objects if o not in had]; s.sc, s.o, arm = sc, next(o for o in new if o.type == 'MESH'), next(o for o in new if o.type == 'ARMATURE'); me = s.o.data; n = len(me.vertices); M = np.array(s.o.matrix_world); B = np.array(arm.matrix_world)
        def co(d): q = np.empty(n * 3, np.float32); d.foreach_get('co', q); return (q.reshape(-1, 3).astype(float) @ M[:3, :3].T + M[:3, 3]) * 10
        K = me.shape_keys.key_blocks; s.V = co(K[0].data); s.keys = {k.name.split('_', 2)[2]: co(k.data) - s.V for k in K if k.name.startswith('AK_')}; s.bones = [b.name.replace('Bip01 ', '') for b in arm.data.bones]; s.up = {b.name.replace('Bip01 ', ''): b.parent and b.parent.name.replace('Bip01 ', '') for b in arm.data.bones}; s.at = {b.name.replace('Bip01 ', ''): (B @ np.array([*b.head_local, 1]))[:3] * 10 for b in arm.data.bones}; s.W = np.zeros((n, len(s.bones))); name = [g.name.replace('Bip01 ', '') for g in s.o.vertex_groups]
        for v in me.vertices:
            for g in v.groups: s.W[v.index, s.bones.index(name[g.group])] = g.weight
        s.o.shape_key_clear(); s.o.modifiers.clear(); s.o.parent = None; s.o.matrix_world = Matrix(); me.vertices.foreach_set('co', s.V.astype(np.float32).ravel()); me.attributes.new('id', 'INT', 'POINT').data.foreach_set('value', np.arange(n, dtype=np.int32)); bpy.data.objects.remove(arm); s.o.hide_render = True; s.mats = [m.name for m in me.materials]
    def part(s, name, want, mats):
        """The faces whose points and material are wanted, as an object of its own; returns it and the numbers of its points."""
        me = s.o.data.copy(); me.name = name; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not want(f.material_index, [v.index for v in f.verts])], context='FACES'); bmesh.ops.join_triangles(bm, faces=bm.faces[:], cmp_seam=False, cmp_sharp=False, cmp_uvs=True, cmp_vcols=False, cmp_materials=True, angle_face_threshold=.7, angle_shape_threshold=.8); [setattr(f, 'smooth', True) for f in bm.faces]; bm.to_mesh(me); bm.free(); [me.materials.__setitem__(k, mats[min(k, len(mats) - 1)]) for k in range(len(me.materials))]; o = bpy.data.objects.new(name, me); s.sc.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 2; i = np.empty(len(me.vertices), np.int32); me.attributes['id'].data.foreach_get('value', i); return o, i
    def faces(s, part):
        """Corners of the triangles of one material, the last one twice."""
        m = next(i for i, n in enumerate(s.mats) if part in n); return np.array([[*f.vertices, f.vertices[2]] for f in s.o.data.polygons if f.material_index == m])
    def teeth(s):
        """Points of teeth, gums and tongue: the pieces of the mesh that hang at nothing else and lie behind the lips."""
        up = np.arange(len(s.V)); E = np.array([e.vertices[:] for e in s.o.data.edges])
        while True:
            low = np.minimum(up[E[:, 0]], up[E[:, 1]]); new = up.copy(); np.minimum.at(new, E[:, 0], low); np.minimum.at(new, E[:, 1], low); new = new[new]
            if (new == up).all(): break
            up = new
        e, out = (s.at['LEye'] + s.at['REye']) / 2, np.zeros(len(s.V), bool)
        for k in np.unique(up): m = up == k; c = s.V[m].mean(0) - e; out |= m & (m.sum() < 900 and -1.1 < c[2] < -.35 and abs(c[0]) < .35)
        return out
    def hair(s, line):
        """1 where the head carries hair: above a line that starts so far over the brow and falls towards the ears; ears and mouth stay free."""
        e = s.at['MMiddleEyebrow']; x, y, z = np.abs(s.V[:, 0]), s.V[:, 1] - e[1], s.V[:, 2] - e[2]; head = s.W[:, s.bones.index('Head')] > .3; wide = x[head & (z > .35)].max(); return ss(line - .10, line + .06, z + 1.05 * np.clip(y - .18, 0, .85)) * np.maximum(ss(-.35, -.2, z), ss(1.25, 1.4, y)) * (1 - ss(.86, .92, x / wide) * ss(.50, .40, z)) * head
    def shaped(s, **k): return s.V + sum(s.keys[n] * w for n, w in k.items() if w)
    def frames(s, turns):
        """Where every bone goes when the named ones turn about their joints (in the axes of the rest)."""
        M = {}
        for b in s.bones: T = np.eye(4); R = turns.get(b); T = T if R is None else np.block([[R, (s.at[b] - R @ s.at[b])[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]); M[b] = M[s.up[b]] @ T if s.up[b] else T
        return M
    def posed(s, P, M): A_ = np.stack([M[b] for b in s.bones]); return np.einsum('vb,bij,vj->vi', s.W, A_[:, :3, :3], P) + s.W @ A_[:, :3, 3]
    def lids(s, side, gaze, M):
        """Yaw and pitch of an eye for a point, seen from its own centre inside the turned head."""
        c = s.at[side + 'Eye']; Q = np.linalg.inv(M['Head']); g = (Q @ np.array([*gaze, 1]))[:3] - c; y, p = G.angles(g); return float(np.clip(y, -32, 32)), float(np.clip(p, -26, 24))
def skinmat(name, folder, part, grey=None, dye=None, lids=False):
    """The avatar's own pictures; grey turns the dark hair white, dye the clothes, lids: closed lids are solid, or red light would get lost in their thin shell and leave them blue."""
    f = lambda k: next(iter(glob.glob(f'{folder}/*{part}_{k}.tga')), None); T = Tree(name); im = T.n('TexImage', image=bpy.data.images.load(f('color')), interpolation='Cubic'); c = im.outputs['Color']; lum = T.n('RGBToBW', {0: c}).outputs[0]; kw = {}
    if grey: m = T.math('MULTIPLY', T.range(lum, .22, .09), T.attr('hair')); c = T.mix(m, c, T.mix(T.range(lum, .004, .10), (.10, .095, .088), (.36, .35, .33))); c = T.mix(T.math('MULTIPLY', T.attr('lid'), T.range(lum, .38, .22)), c, (.42, .235, .160))
    if dye: c = T.mix(T.attr('cloth'), c, T.mix(T.math('POWER', lum, .8), tuple(v * .12 for v in dye), dye))
    if part.endswith('head') or part == 'cf001_body': c = T.mix(1., c, (.94, 1., 1.10), 'MULTIPLY')
    if f('normal'): nm = T.n('TexImage', image=bpy.data.images.load(f('normal')), interpolation='Cubic'); nm.image.colorspace_settings.name = 'Non-Color'; kw['Normal'] = T.n('NormalMap', {'Color': nm.outputs[0], 'Strength': .9}).outputs[0]
    if part == 'opacity': kw['Alpha'] = im.outputs['Alpha']
    return T.end(T.n('BsdfPrincipled', {'Base Color': c, 'Roughness': .52, 'Subsurface Weight': 0. if grey or 'head' not in part else T.math('SUBTRACT', 1., T.attr('lid')) if lids else 1., 'Subsurface Radius': (1, .35, .2), 'Subsurface Scale': .035, 'Specular IOR Level': .4, **kw}).outputs[0])

def combed(P, Q, mask, knot, mid, n, L, lift, wave, seed):
    """Strands from the masked part of a head, combed over the skull to a knot; P and Q the head at rest, L the length."""
    g = np.random.default_rng(seed); bv = BVHTree.FromPolygons(P.tolist(), Q.tolist()); tri = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); w = mask[tri].mean(1); tri = tri[w > .25]; w = w[w > .25]; ar = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1) * w
    def roots(m): k = g.choice(len(tri), m, p=ar / ar.sum()); u, v = g.random((2, m)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; a, b, c = (P[tri[k, i]] for i in range(3)); return a + (b - a) * u[:, None] + (c - a) * v[:, None]
    STEPS, R, out = 24, roots(1100), []
    for q in R:
        pts = [q.copy()]; full = np.linalg.norm(knot - q) * 1.22; l = min(L, full); up = lift * (.45 + 1.1 * g.random()); ph = q[0] * 5 + q[2] * 3; last = None; q = q.copy()
        for k in range(1, STEPS):
            t = k / (STEPS - 1); h = np.array(bv.find_nearest(Vector(q))[0]); o = unit(h - mid); d = unit(knot - q); d = d - o * np.dot(d, o) * (1 - t ** 3); e = np.cross(o, d); d = unit(unit(d) + unit(e) * wave * math.sin(9 * t + ph)); d = d if last is None else unit(last * .5 + d * .5); last = d; q = q + d * l / (STEPS - 1); h = np.array(bv.find_nearest(Vector(q))[0]); o = unit(h - mid); q = q if np.linalg.norm(q - knot) < .30 else h + o * (.018 + up * math.sin(math.pi * min(1., t * 1.1 + .02)) ** .6); pts.append(q.copy())
        out.append(pts)
    out, C = np.array(out), roots(n); near = np.concatenate([np.argmin(((c[:, None] - R[None]) ** 2).sum(-1), 1) for c in np.array_split(C, 1 + n // 1000)]); t = np.linspace(0, 1, STEPS)[None, :, None]; lead = np.argmin(((R[:, None] - R[None, ::9]) ** 2).sum(-1), 1) * 9; bend = np.sin(np.pi * t); return out[near] * (1 - .55 * bend) + out[lead[near]] * .55 * bend + (C - R[near])[:, None] * (1 - .72 * t) + g.normal(0, .016, (n, 1, 3)) * t + (g.normal(0, .20, (n, 1, 3)) + unit(C - mid)[:, None] * .12) * t ** 1.5 * (g.random((n, 1, 1)) < .09)

# ---------- the grandmother asleep
def iaia(sc):
    F = PEOPLE + '/adult/Female_Adult_02'; av = Avatar(sc, F + '/p.fbx'); hair = av.hair(.46); hands = ss(.3, .6, sum(av.W[:, k] for k, b in enumerate(av.bones) if 'Hand' in b or 'Finger' in b or b in ('Neck', 'Head'))); M = [skinmat('iaia_' + k, F, k, **kw) for k, kw in (('body', dict(dye=(.115, .026, .125))), ('head', dict(grey=True)), ('opacity', dict(grey=True)))]
    lid = np.linalg.norm(av.keys['EyeBlinkLeft'] + av.keys['EyeBlinkRight'], axis=1); lid = lid / np.quantile(lid[lid > 0], .98); lid = ss(.05, .22, lid); mouth = av.teeth(); o, i = av.part('iaia', lambda m, v: av.V[v][:, 2].min() > av.at['Spine'][2] and not mouth[v].any(), M); [o.data.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v[i].astype(np.float32)) for k, v in (('hair', hair), ('cloth', 1 - hands), ('lid', lid))]; T = av.frames({'Neck': G.turned(3, -19, 17), 'Head': G.turned(5, -19, 23), 'L UpperArm': rot((0, 1, 0), .62), 'R UpperArm': rot((0, 1, 0), -.62)}); P = av.posed(av.shaped(EyeBlinkLeft=1, EyeBlinkRight=1, JawOpen=.24, BrowInnerUp=.35, MouthFrownLeft=.10, MouthFrownRight=.10), T); eye = (av.at['LEye'] + av.at['REye']) / 2; K = 1.10; put = lambda P: (P - eye) @ rot((0, 0, 1), math.radians(-10)).T * K + IAIA; G.moveto(o, put(P)[i]); st = G.Stage(sc, 'iaiahair'); Q, head = av.faces('head'), av.at['Head'] + [0, .15, .75]; knot = av.at['Head'] + [0, 1.25, 1.15]; H = combed(av.V, Q, hair, knot, head, 15000, 2.6, .24, .62, 3); g = np.random.default_rng(5); b = g.normal(0, 1, (5000, 3)); b /= np.linalg.norm(b, axis=1, keepdims=True); e = np.cross(b, [.4, .2, 1]); e /= np.linalg.norm(e, axis=1, keepdims=True); w = np.linspace(-1., 1., 12)[None, :, None]; bun = knot + [0, .12, .02] + (b[:, None] * np.cos(w) + e[:, None] * np.sin(w)) * (.30 + .06 * g.random((5000, 1, 1))) * [1.1, .8, 1.]; grey = G.hairmat('iaiahair', rough=.40, dark=(.13, .125, .115), light=(.80, .78, .74)); turn = lambda X: put((np.c_[X.reshape(-1, 3), np.ones(X.size // 3)] @ T['Head'].T)[:, :3]).reshape(X.shape); st.curves('iaiahair', turn(H), .0024, grey, tip=.4); st.curves('iaiabun', turn(bun), .0045, grey, tip=.6)
IAIA = np.array([4.35, 4.2, 12.05])  # where her eyes would be if she held her head up

# ---------- grown-ups with phones
def between(a, b):
    """The smallest turn that brings direction a to direction b."""
    return np.array(Vector(unit(a)).rotation_difference(Vector(unit(b))).to_matrix())
def reach(av, side, hand, elbow):
    """Turns of upper arm and forearm that bring the wrist to `hand`; the elbow points towards `elbow`."""
    a, b, c = (av.at[f'{side} {n}'] for n in ('UpperArm', 'Forearm', 'Hand')); u, f = np.linalg.norm(b - a), np.linalg.norm(c - b); d = hand - a; l = min(np.linalg.norm(d), (u + f) * .995); d = unit(d); k = (u * u + l * l - f * f) / (2 * l); out = elbow - a; out = unit(out - d * np.dot(out, d)); e = a + d * k + out * math.sqrt(max(0, u * u - k * k)); up = between(b - a, e - a); return {f'{side} UpperArm': up, f'{side} Forearm': up.T @ between(c - b, a + d * l - e)}
def grip(av, side, arm, fingers, palm):
    """Turns of a hand at the end of an arm (what reach() gave) so that its fingers point one way and its palm faces another, closed round something flat."""
    at = lambda n: av.at[f'{side} {n}']; frame = lambda f, p: np.stack([(f := unit(f)), (p := unit(p - f * np.dot(p, f))), np.cross(f, p)], 1); f0 = at('Finger2') - at('Hand'); p0 = np.cross(at('Finger1') - at('Hand'), at('Finger4') - at('Hand')) * (-1 if side == 'L' else 1); W = arm[f'{side} UpperArm'] @ arm[f'{side} Forearm']; bend = unit(np.cross(unit(f0), unit(p0))); out = {f'{side} Hand': W.T @ frame(np.asarray(fingers, float), np.asarray(palm, float)) @ frame(f0, p0).T}
    for f in range(1, 5): out.update({f'{side} Finger{f}': rot(bend, .25), f'{side} Finger{f}1': rot(bend, .95), f'{side} Finger{f}2': rot(bend, .55)})
    return out
def commuter(sc, st, name, who, at, yaw=0., nod=26., glance=0., hold=(-.35, -2.45, -3.70), shine=26., more={}):
    """Somebody bent over a phone. at: where the eyes would be with the head up; yaw: to the left of the picture; hold: the phone from the eyes; shine: how much its light falls on the face."""
    F = f'{PEOPLE}/adult/{who}'; av = Avatar(sc, F + '/p.fbx'); mouth = av.teeth(); M = [skinmat(f'{name}_{k}', F, k, lids=k == 'head') for k in ('body', 'head', 'opacity')]; lid = np.linalg.norm(av.keys['EyeBlinkLeft'] + av.keys['EyeBlinkRight'], axis=1); lid = ss(.10, .32, lid / np.quantile(lid[lid > 0], .98)); mats = [next((M[i] for i, k in enumerate(('body', 'head', 'opacity')) if k in m), M[0]) for m in av.mats]
    o, i = av.part(name, lambda m, v: av.V[v][:, 2].min() > av.at['Pelvis'][2] - 1.5 and not mouth[v].any(), mats); o.data.attributes.new('lid', 'FLOAT', 'POINT').data.foreach_set('value', lid[i].astype(np.float32)); eye = (av.at['LEye'] + av.at['REye']) / 2; hand = eye + np.array(hold); up, face = unit([.18, -.10, 1.]), unit([.05, 1., .30]); phone = hand + up * .98 + face * .30; arm = reach(av, 'R', hand, eye + np.array([-3.2, .6, -5.4])); T = {'Neck': G.turned(glance * .4, -nod * .42), 'Head': G.turned(glance * .6, -nod * .58), 'L UpperArm': rot((0, 1, 0), .62), **arm, **grip(av, 'R', arm, up, face)}
    P = av.posed(av.shaped(EyeBlinkLeft=.94, EyeBlinkRight=.94, **more), av.frames(T)); R = rot((0, 0, 1), -math.radians(yaw)); put = lambda P: (np.asarray(P, float) - eye) @ R.T + at; G.moveto(o, put(P)[i])
    look = unit(eye + [0, -.3, -.9] - phone); x = unit(np.cross([0, 0, 1.], look)); y = np.cross(look, x); corner = lambda a, b, c: put(phone + x * a + y * b + look * c); B = lambda w, h, z0, z1: [corner(a, b, c) for c in (z0, z1) for a, b in ((-w, -h), (w, -h), (w, h), (-w, h))]; Q = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    st.mesh(name + 'phone', np.array(B(.37, .76, -.05, .03)), Q, plain(name + 'case', (.012, .013, .016), .35), smooth=False); st.mesh(name + 'screen', np.array(B(.335, .70, .03, .034)), Q, glow(name + 'glass', (.62, .80, 1.), 7.), smooth=False)
    l = G.area(sc, name + 'light', put(phone + look * .12), (.7, 1.4), shine, (.66, .82, 1.), put(eye + [0, -.3, -1.2])); l.visible_glossy = False
def commuters(sc):
    """One beside her in the next row, three across the aisle."""
    st = G.Stage(sc, 'phones'); commuter(sc, st, 'clerk', 'Business_Male_02', np.array([-3.75, 4.4, 12.85]), yaw=-16, nod=24, glance=-4, shine=15)
    commuter(sc, st, 'student', 'Female_Adult_11', np.array([4.6, 16.6, 12.6]), yaw=10, nod=28, shine=34); commuter(sc, st, 'teacher', 'Male_Adult_08', np.array([-3.9, 16.2, 12.0]), yaw=-4, nod=24, shine=34); commuter(sc, st, 'nurse', 'Female_Adult_09', np.array([11.2, 15.4, 12.6]), yaw=12, nod=28, shine=34)

# ---------- the car
def box(st, name, lo, hi, mat, soft_=0.):
    lo, hi = np.array(lo, float), np.array(hi, float); V = np.array([[lo[0] if i & 1 == 0 else hi[0], lo[1] if i & 2 == 0 else hi[1], lo[2] if i & 4 == 0 else hi[2]] for i in range(8)]); o = st.mesh(name, V, [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]], mat, smooth=soft_ > 0)
    if soft_: m = o.modifiers.new('b', 'BEVEL'); m.width = soft_; m.segments = 5
    return o
def glow(name, col, k): T = Tree(name); return T.end(T.n('Emission', {'Color': (*col, 1), 'Strength': k}).outputs[0])
def tiles(name, k, sx, sz, dim=.35):
    """The yellow panels of the line: large plates with dark joints, lit from above."""
    T = Tree(name); sp = T.n('SeparateXYZ', {0: T.n('TexCoord').outputs['Object']}); jo = lambda v, s, w: T.range(T.math('ABSOLUTE', T.math('SUBTRACT', T.math('FRACT', T.math('DIVIDE', v, s)), .5)), .5 - w, .5 - w * .5); j = T.math('MAXIMUM', jo(sp.outputs[0], sx, .035), jo(sp.outputs[2], sz, .05)); n = T.n('TexNoise', {'Vector': T.n('CombineXYZ', {0: T.math('MULTIPLY', sp.outputs[0], .13), 1: 0., 2: T.math('MULTIPLY', sp.outputs[2], .3)}).outputs[0], 'Scale': 1.}).outputs['Fac']; c = T.mix(T.range(n, .3, .7), (.86, .38, .030), (1., .52, .055)); c = T.mix(j, c, (.10, .05, .01)); return T.end(T.n('Emission', {'Color': c, 'Strength': T.math('MULTIPLY', T.range(sp.outputs[2], 3., 17., dim, 1.), k)}).outputs[0])
def interior(st):
    """The inside of the car, all of it out of focus. Returns what stands outside its far windows."""
    Z, out = EYE[2], []; blue = plain('seat', (.012, .034, .17), .42); cream = plain('cream', (.20, .17, .135), .5); dark = plain('dark', (.02, .018, .017), .5); steel = plain('steel', (.65, .60, .52), .22, Metallic=1.); lamp = glow('tube', (1., .84, .62), 5)
    for x, y in ((-5., 2.55), (-.2, 2.55), (4.8, 6.6), (9.6, 6.6)): box(st, 'back', (x - 2.2, y + .3, Z - 9), (x + 2.2, y + .75, Z - 1.25), blue, .2)
    for x in (-9., -4.4, .2, 4.8, 9.4, 14.): box(st, 'far', (x - 2.1, 18.2, Z - 9), (x + 2.1, 18.8, Z - 1.6), blue, .2)
    box(st, 'floor', (-60, PANE + .3, Z - 13), (60, 24, Z - 12.6), dark); box(st, 'lowwall', (-60, 20, Z - 12), (60, 21, Z - 2.6), cream); box(st, 'highwall', (-60, 20, Z + 5.6), (60, 21, Z + 10), cream); box(st, 'roof', (-60, PANE + .3, Z + 9.6), (60, 21, Z + 10), cream); box(st, 'line', (-60, 19.9, Z + 6.3), (60, 19.98, Z + 7.2), glow('line', (1., .62, .05), .8))
    for x in range(-53, 60, 16): box(st, 'post', (x - 1.3, 20, Z - 3), (x + 1.3, 21, Z + 6), cream, .3)
    for y, z in ((6.5, 9.2), (14.5, 9.2)):
        for x in range(-42, 60, 14): box(st, 'lamp', (x - 5.2, y - .5, Z + z), (x + 5.2, y + .5, Z + z + .2), lamp)
    for x, y in ((-3.9, 9.), (7.6, 8.2), (15., 9.)): box(st, 'pole', (x - .17, y - .17, Z - 12), (x + .17, y + .17, Z + 9), steel, .15)
    box(st, 'bar', (-60, 8.0, Z + 6.0), (60, 8.3, Z + 6.3), steel, .12); o = box(st, 'wall', (-300, 40, 0), (300, 40.5, 30), tiles('wall', .05, 9., 6., .35)); out.append(o); mos = box(st, 'band', (-300, 39.8, Z + 1.6), (300, 39.9, Z + 3.0), glow('band', (.62, .60, .52), .06)); out.append(mos)
    for x in range(-214, 200, 31): o = box(st, 'lampfar', (x - 3.4, 36, Z + 4.5), (x + 3.4, 36.5, Z + 4.9), glow('tubefar', (1., .80, .52), 6)); out.append(o)
    return out
def ball(st, at, r, mat):
    n, m = 16, 28; a, b = np.linspace(0, math.pi, n + 1), np.arange(m) / m * 2 * math.pi; V = np.stack([np.outer(np.sin(a), np.cos(b)), np.outer(np.sin(a), np.sin(b)), np.outer(np.cos(a), np.ones(m))], -1).reshape(-1, 3) * r + at; i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); v = lambda i, j: i * m + j % m; return st.mesh('ball', V, np.stack([v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], -1).reshape(-1, 4), mat)
