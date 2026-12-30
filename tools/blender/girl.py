# The girl of the metro in Cycles, a real child's head with strands for hair, scarf and coat from girl_export.mjs: she looks, blinks, smiles, breathes. Scene units are decimetres: x to the right of the picture, y away from the lens, z up; she faces -y.
#
#   import girl                                     tools/blender on sys.path
#   G = girl.girl(scene, pose_at, data='work/blender')   builds her in the scene, about 10 s; her clothes stay, her head turns on the neck
#   G.at(t)                                         before each frame: puts her into pose_at(t)
#   G.look(point, share=2/3) -> (yaw, pitch)        how far the head goes for a look at a point; the eyes do the rest by themselves
#   G.eyes, G.neck, G.top                           centres of both eyes, the pivot of the head, the crown, at rest
#   pose_at(t) returns a dict; what is left out rests:
#     turn   (yaw, pitch, roll) of the head in degrees: yaw + to the left of the picture, pitch + up, roll + crown to the left
#     gaze   the point both eyes look at (scene units, 15 to 25 is a person standing there); None: straight on
#     blink  0 open, 1 shut;  brows 0..1 up;  smile 0..1;  jaw 0..1 (.1 parts the lips);  breath 0..1 chest full;  pupil .25 to .55 of the iris
#   G.front()                                       the point between her eyes, just before the lids, as the head stands now: focus there
#   girl.tell(G) prints yaw and pitch of each eye in the head, and the angle between both.
#
#     more   any other of her movements by name, {'MouthPucker': .4}
#   girl.glint(scene, G) puts the small window with the man into her eyes; girl.blind(lamp, things) keeps a lamp off things.
#
#   Blender -b -P tools/blender/girl.py -- still out.png [--size 1920x1080] [--samples 256] [--crop x0,y0,x1,y1] [--clay]     one picture of her, to look at
#   Blender -b -P tools/blender/girl.py -- eyes folder [--size 1920x1080] [--samples 128] [--frames 1-216/2,2-216/2]        the shot `eyes`; frames already there are left alone
#   Her head is Female_Child_01 of the Microsoft Rocketbox avatar library (MIT), fetched into work/faces-lab/src/rbx/child.
import bpy, json, math, os, sys, time, numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
DATA = os.environ.get('GIRL_DATA') or (os.path.dirname(os.path.abspath(__file__)) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'girl.json')) else os.path.join(ROOT, 'work/blender'))
RAD = math.pi / 180; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); bell = lambda v, w: np.exp(-(v / w) ** 2)
CHILD = next((p for p in (os.path.join(ROOT, 'work/faces-lab/src/rbx/child'), os.path.join(ROOT, 'faces-lab/src/rbx/child')) if os.path.exists(p)), '')  # Female_Child_01 of the Microsoft Rocketbox avatar library, MIT
LAG = .13  # seconds by which her plaits follow the head
VERGE, SIDE, UP, DOWN = 6, 30, 24, 30  # the same limits as src/people/gaze.js
def world(P): P = np.asarray(P, np.float64); return np.stack([-P[..., 0], P[..., 2], P[..., 1]], -1) * 10
def turned(yaw, pitch, roll=0): return np.array(Euler((0, 0, -yaw * RAD)).to_matrix() @ Euler((-pitch * RAD, 0, 0)).to_matrix() @ Euler((0, roll * RAD, 0)).to_matrix())
def angles(d): return math.atan2(-d[0], -d[1]) / RAD, math.atan2(d[2], math.hypot(d[0], d[1])) / RAD
def direction(yaw, pitch): return np.array([-math.sin(yaw * RAD) * math.cos(pitch * RAD), -math.cos(yaw * RAD) * math.cos(pitch * RAD), math.sin(pitch * RAD)])

# ---------- meshes and strands
class Stage:
    """Puts things into one scene under one empty, so that she can be moved as a whole."""
    def __init__(s, sc, name='girl'): s.sc = sc; s.root = bpy.data.objects.new(name, None); sc.collection.objects.link(s.root)
    def link(s, o): s.sc.collection.objects.link(o); o.parent = s.root; return o
    def mesh(s, name, P, faces, mat, smooth=True, uv=None, attrs={}):
        me = bpy.data.meshes.new(name); faces = np.asarray(faces); n, k = faces.shape; me.vertices.add(len(P)); me.vertices.foreach_set('co', np.asarray(P, np.float32).ravel()); me.loops.add(n * k); me.loops.foreach_set('vertex_index', faces.ravel().astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n, dtype=np.int32) * k); me.update(calc_edges=True)
        if uv is not None: me.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
        for a, v in attrs.items():
            v = np.asarray(v, np.float32)
            if v.ndim == 1: me.attributes.new(a, 'FLOAT', 'POINT').data.foreach_set('value', v)
            else: me.attributes.new(a, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', v.ravel())
        me.polygons.foreach_set('use_smooth', np.full(n, smooth)); me.validate(); me.materials.append(mat); return s.link(bpy.data.objects.new(name, me))
    def take(s, me, mat, attrs):
        for a, v in attrs.items(): v = np.asarray(v, np.float32); one = v.ndim == 1; me.attributes.new(a, 'FLOAT' if one else 'FLOAT_VECTOR', 'POINT').data.foreach_set('value' if one else 'vector', v.ravel())
        me.materials.append(mat); return s.link(bpy.data.objects.new(me.name, me))
    def curves(s, name, P, rad, mat, tip=.15, own=None, dye=None, root=1.):
        """P: strands x points x 3; rad: half thickness, a number or one for each strand; tip and root: how much of it is there at either end."""
        n, k, _ = P.shape; cu = bpy.data.hair_curves.new(name); cu.add_curves([k] * n); cu.position_data.foreach_set('vector', P.astype(np.float32).ravel()); r = np.broadcast_to(np.asarray(rad, np.float64).reshape(-1, 1), (n, 1)) * ((1 - (1 - tip) * np.linspace(0, 1, k) ** 2.2) * (root + (1 - root) * ss(0, .16, np.linspace(0, 1, k))))[None]; at = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', r.astype(np.float32).ravel())
        cu.attributes.new('own', 'FLOAT', 'CURVE').data.foreach_set('value', (np.random.default_rng(len(name) + n).random(n) if own is None else own).astype(np.float32))
        if dye is not None: cu.attributes.new('dye', 'FLOAT_COLOR', 'CURVE').data.foreach_set('color', np.c_[dye, np.ones(n)].astype(np.float32).ravel())
        cu.materials.append(mat); return s.link(bpy.data.objects.new(name, cu))
def moveto(o, P):
    if o.type == 'MESH': o.data.vertices.foreach_set('co', P.astype(np.float32).ravel()); o.data.update()
    else: o.data.position_data.foreach_set('vector', P.astype(np.float32).ravel()); o.data.update_tag()
def smooth_curves(P, k):
    """Catmull-Rom through the points."""
    n = P.shape[1]; t = np.linspace(0, n - 1, k); i = np.clip(t.astype(int), 0, n - 2); f = (t - i)[None, :, None]; g = lambda j: P[:, np.clip(j, 0, n - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def fuzz(P, F, n, L, curl, seed):
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; nn = np.cross(e1, e2); a = np.linalg.norm(nn, axis=1); nn /= a[:, None] + 1e-12; g = np.random.default_rng(seed); k = g.choice(len(F), n, p=a / a.sum()); u, v = g.random((2, n)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; q = P[F[k, 0]] + e1[k] * u[:, None] + e2[k] * v[:, None]; d = nn[k] * .5 + g.normal(0, .8, (n, 3)); pts = [q - nn[k] * .01]; l = (L * (.4 + .9 * g.random(n)))[:, None]
    for _ in range(6): d = d / np.linalg.norm(d, axis=1, keepdims=True); pts.append(pts[-1] + d * l / 6); d = d + g.normal(0, curl, (n, 3)) + nn[k] * .10
    return np.stack(pts, 1)

# ---------- materials
class Tree:
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s, kind, inp={}, **kw):
        o = s.t.nodes.new('ShaderNode' + kind)
        for k, v in kw.items(): setattr(o, k, v)
        for k, v in inp.items():
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, o.inputs[k])
            else: o.inputs[k].default_value = v
        return o
    def math(s, op, a, b=0., c=None, clamp=False):
        o = s.t.nodes.new('ShaderNodeMath'); o.operation = op; o.use_clamp = clamp
        for i, v in enumerate([a, b] + ([c] if c is not None else [])):
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, o.inputs[i])
            else: o.inputs[i].default_value = v
        return o.outputs[0]
    def range(s, v, a, b, c=0., d=1.): return s.n('MapRange', {0: v, 1: a, 2: b, 3: c, 4: d}, interpolation_type='SMOOTHSTEP').outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        o = s.t.nodes.new('ShaderNodeMix'); o.data_type = 'RGBA'; o.blend_type = mode; o.clamp_factor = True
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, o.inputs[i])
            else: o.inputs[i].default_value = v if i == 0 or len(v) == 4 else (*v, 1)
        return o.outputs[2]
    def attr(s, name, out='Fac', kind='GEOMETRY'): return s.n('Attribute', attribute_name=name, attribute_type=kind).outputs[out]
    def end(s, sh, disp=None):
        s.t.links.new(sh, s.out.inputs['Surface'])
        if disp is not None: s.t.links.new(disp, s.out.inputs['Displacement'])
        return s.m
def skin(folder):
    """Her own skin picture, untouched but for the strip of the upper lid with its painted lashes: when it stretches, it takes the skin just above. Light goes a little way in, and pores finer than the picture stand on it."""
    t = Tree('skin'); pic = lambda n, sp: t.n('TexImage', image=picture(f'{folder}/cf001_head_{n}.tga', sp), interpolation='Cubic').outputs['Color']; ob = t.attr('rest', 'Vector'); hairy = t.attr('hairy'); N = lambda sc, d=3, r=.55: t.n('TexNoise', {'Vector': ob, 'Scale': sc, 'Detail': d, 'Roughness': r}).outputs['Fac']; c = pic('color', 'sRGB'); down = t.t.nodes.new('ShaderNodeValue'); down.name = 'down'; strip = t.math('MULTIPLY', t.attr('strip'), t.range(down.outputs[0], .12, .55)); above = t.n('VectorMath', {0: t.n('UVMap', uv_map='uv').outputs[0], 1: (0., .0125, 0.)}, operation='ADD').outputs[0]; c = t.mix(strip, c, t.n('TexImage', {'Vector': above}, image=picture(folder + '/cf001_head_color.tga', 'sRGB'), interpolation='Cubic').outputs['Color']); fine = t.math('ADD', t.math('MULTIPLY', N(75, 4, .6), .6), t.math('MULTIPLY', N(210, 2), .4)); c = t.mix(1., c, t.mix(t.range(fine, .3, .7), (.93, .90, .89), (1.05, 1.065, 1.07)), 'MULTIPLY')
    at = t.n('SeparateXYZ', {0: t.n('UVMap', uv_map='uv').outputs[0]}); hole = t.math('MULTIPLY', t.range(t.math('ABSOLUTE', t.math('SUBTRACT', at.outputs[0], .498)), .046, .034), t.range(t.math('ABSOLUTE', t.math('SUBTRACT', at.outputs[1], .645)), .026, .016)); c = t.mix(hole, c, (.200, .070, .048), 'LIGHTEN')
    c = t.mix(t.math('MULTIPLY', t.range(hairy, .15, .8), .92), c, (.060, .030, .014))
    pit = t.range(t.n('TexVoronoi', {'Vector': ob, 'Scale': 125., 'Randomness': 1.}, feature='SMOOTH_F1').outputs['Distance'], .05, .42); hgt = t.math('MULTIPLY', t.math('ADD', t.math('MULTIPLY', pit, .55), t.math('MULTIPLY', N(48, 5, .65), .7)), t.math('SUBTRACT', 1., hairy)); b = t.n('Bump', {'Strength': .5, 'Distance': .0038, 'Height': hgt, 'Normal': t.n('NormalMap', {'Strength': t.math('SUBTRACT', .9, t.math('MULTIPLY', strip, .9)), 'Color': pic('normal', 'Non-Color')}, uv_map='uv').outputs[0]}).outputs['Normal']
    crease = t.t.nodes.new('ShaderNodeValue'); crease.name = 'crease'; side, v = t.math('ABSOLUTE', t.math('SUBTRACT', at.outputs[0], .5)), at.outputs[1]; off = t.math('SUBTRACT', v, .598); d = t.math('SUBTRACT', side, t.math('SUBTRACT', .0645, t.math('MULTIPLY', t.math('MULTIPLY', off, off), 7.))); ends = t.math('MULTIPLY', t.range(v, .570, .606), t.range(v, .664, .626)); fold = t.math('SUBTRACT', t.math('MULTIPLY', t.range(d, -.004, .012), t.range(d, .050, .012)), t.math('MULTIPLY', t.range(t.math('ABSOLUTE', d), .0085, 0.), .25))
    b = t.n('Bump', {'Strength': 1., 'Distance': .011, 'Height': t.math('MULTIPLY', t.math('MULTIPLY', fold, ends), crease.outputs[0]), 'Normal': b}).outputs['Normal']; wet = t.n('SeparateColor', {0: pic('specular', 'Non-Color')}).outputs[1]; rough = t.math('MAXIMUM', t.math('SUBTRACT', t.math('ADD', .52, t.math('MULTIPLY', N(28), .10)), t.math('MULTIPLY', wet, .5)), .40); p = t.n('BsdfPrincipled', {'Base Color': c, 'Roughness': t.math('ADD', rough, t.math('MULTIPLY', hairy, .25)), 'IOR': 1.42, 'Subsurface Weight': t.math('SUBTRACT', 1., t.math('MULTIPLY', hairy, .9)), 'Subsurface Radius': (1., .36, .20), 'Subsurface Scale': .026, 'Specular IOR Level': t.math('SUBTRACT', .5, t.math('MULTIPLY', hairy, .35)), 'Normal': b}); p.subsurface_method = 'RANDOM_WALK_SKIN'; p.inputs['Subsurface IOR'].default_value = 1.4; p.inputs['Subsurface Anisotropy'].default_value = .75; return t.end(p.outputs[0])
def mouthskin(folder):
    """Teeth, gums and tongue out of the head's own picture, as light as a mouth is when light comes in: the picture is nearly black there."""
    t = Tree('mouth'); uv = t.n('UVMap', uv_map='uv').outputs[0]; pic = t.n('TexImage', image=picture(folder + '/cf001_head_color.tga', 'sRGB'), interpolation='Cubic').outputs['Color']; grey = t.n('RGBToBW', {0: pic}).outputs[0]; at = t.n('SeparateXYZ', {0: uv}); far = t.n('VectorMath', {0: t.n('VectorMath', {0: uv, 1: (.068, .190, 0.)}, operation='SUBTRACT').outputs[0]}, operation='LENGTH').outputs['Value']; tooth = t.range(grey, .13, .24); tongue = t.math('MULTIPLY', t.range(far, .038, .030), t.math('SUBTRACT', 1., tooth))
    red = t.mix(t.range(grey, .004, .075), (.165, .030, .026), (.46, .135, .115)); red = t.mix(tongue, red, t.mix(t.range(grey, .01, .07), (.30, .085, .080), (.56, .215, .190))); white = t.mix(t.range(grey, .18, .52), (.58, .40, .28), (.93, .76, .62)); c = t.mix(tooth, red, white); ob = t.n('TexCoord').outputs['Object']; b = t.n('Bump', {'Strength': .35, 'Distance': .004, 'Height': t.n('TexNoise', {'Vector': ob, 'Scale': 60., 'Detail': 3}).outputs['Fac'], 'Normal': t.n('NormalMap', {'Strength': .8, 'Color': t.n('TexImage', image=picture(folder + '/cf001_head_normal.tga', 'Non-Color'), interpolation='Cubic').outputs['Color']}, uv_map='uv').outputs[0]}).outputs['Normal']
    p = t.n('BsdfPrincipled', {'Base Color': c, 'Roughness': t.mix(tooth, (.30, .30, .30), (.30, .30, .30)), 'IOR': 1.4, 'Subsurface Weight': .8, 'Subsurface Radius': (1., .45, .32), 'Subsurface Scale': .03, 'Normal': b, 'Emission Color': c, 'Emission Strength': t.math('SUBTRACT', .30, t.math('MULTIPLY', tooth, .24))}); return t.end(p.outputs[0])
def picture(f, space): i = bpy.data.images.load(f, check_existing=True); i.colorspace_settings.name = space; return i
def hairmat(name, rough=.32, dark=None, light=None):
    """Strands in one colour, or each in its own: the colour of the picture at its root."""
    t = Tree(name); c = t.mix(t.math('ADD', t.math('MULTIPLY', t.n('HairInfo').outputs['Intercept'], .45), t.math('MULTIPLY', t.attr('own'), .55)), dark, light) if dark else t.mix(1., t.attr('dye', 'Color'), t.mix(t.range(t.n('HairInfo').outputs['Intercept'], 0., .30), (.34, .32, .30), t.mix(t.n('HairInfo').outputs['Intercept'], (.92, .90, .88), (1.22, 1.20, 1.16))), 'MULTIPLY'); h = t.n('BsdfHairPrincipled', {'Color': c, 'Roughness': rough, 'Radial Roughness': .45, 'Coat': 0., 'Random Roughness': .25}); h.parametrization = 'COLOR'; return t.end(h.outputs[0])
def wool(name, a, b, trans=.35):
    t = Tree(name); c = t.mix(t.attr('own'), a, b); s = t.n('BsdfTranslucent', {'Color': c}); g = t.n('BsdfPrincipled', {'Base Color': c, 'Roughness': .7, 'Sheen Weight': .5}); return t.end(t.n('MixShader', {0: trans, 1: g.outputs[0], 2: s.outputs[0]}).outputs[0])
def plain(name, c, rough=.6, **kw): t = Tree(name); return t.end(t.n('BsdfPrincipled', {'Base Color': (*c, 1), 'Roughness': rough, **kw}).outputs[0])
def radius(t, ob): sep = t.n('SeparateXYZ', {0: ob}); return sep, t.n('VectorMath', {0: t.n('CombineXYZ', {0: sep.outputs[0], 1: 0., 2: sep.outputs[2]}).outputs[0]}, operation='LENGTH').outputs['Value']
def whitemat(edge, k=1.):
    """The ball: off-white with fine veins, towards the iris (edge, as part of the ball's radius) softly clear. k: how light it is."""
    w = Tree('white'); ob = w.n('TexCoord').outputs['Object']; sep, rad = radius(w, ob); vein = w.range(w.n('TexNoise', {'Vector': ob, 'Scale': 9., 'Detail': 8, 'Roughness': .62, 'Distortion': 2.2}).outputs['Fac'], .59, .70); c = w.mix(w.math('MULTIPLY', vein, w.range(rad, .55, .95, .04, .34)), (.540 * k, .462 * k, .400 * k), (.47 * k, .20 * k, .15 * k)); c = w.mix(w.range(rad, .58, .95, 0, .62), c, (.56, .26, .205)); c = w.mix(w.range(rad, edge * 1.30, edge * 1.02, 0, .42), c, (.40, .35, .32))
    c = w.mix(1., c, w.mix(w.attr('lit'), (.30, .19, .155), (1., 1., 1.)), 'MULTIPLY'); base = w.n('BsdfPrincipled', {'Base Color': c, 'Roughness': .22, 'IOR': 1.376, 'Subsurface Weight': .7, 'Subsurface Radius': (1, .6, .45), 'Subsurface Scale': .04, 'Coat Weight': .55, 'Coat Roughness': .06}); cor = w.n('MixShader', {0: w.n('Fresnel', {'IOR': 1.40}).outputs[0], 1: w.n('BsdfRefraction', {'IOR': 1.336, 'Roughness': 0.}).outputs[0], 2: w.n('BsdfGlossy', {'Roughness': .006}).outputs[0]})
    lp = w.n('LightPath'); clear = w.n('MixShader', {0: w.math('MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']), 1: cor.outputs[0], 2: w.n('BsdfTransparent').outputs[0]}); return w.end(w.n('MixShader', {0: w.math('MULTIPLY', w.range(rad, edge * 1.05, edge * .88), w.math('LESS_THAN', sep.outputs[1], 0.)), 1: base.outputs[0], 2: clear.outputs[0]}).outputs[0])
def irismat(edge, k=1.):
    """Hazel and green, threads towards a round black pupil, darker at the rim without a hard ring. k: how light it is."""
    i = Tree('iris'); sep, rad = radius(i, i.n('TexCoord').outputs['Object']); an = i.math('ARCTAN2', sep.outputs[2], sep.outputs[0]); q = i.math('DIVIDE', rad, edge); wide = i.t.nodes.new('ShaderNodeValue'); wide.name = 'pupil'; wide.outputs[0].default_value = .36; wide = wide.outputs[0]
    grow = i.n('MapRange', {0: q, 1: wide, 2: 1., 3: .36, 4: 1.}).outputs[0]; fib = lambda f, r, s: i.n('TexNoise', {'Vector': i.n('CombineXYZ', {0: i.math('MULTIPLY', i.math('COSINE', an), f), 1: i.math('MULTIPLY', i.math('SINE', an), f), 2: i.math('MULTIPLY', grow, r)}).outputs[0], 'Scale': s, 'Detail': 5, 'Distortion': .35}).outputs['Fac']; f = i.math('ADD', i.math('MULTIPLY', fib(4.2, .8, 4.2), .5), i.math('MULTIPLY', fib(9., 1.2, 5.2), .5))
    c = i.mix(i.range(f, .32, .68), (.052 * k, .026 * k, .010 * k), (.235 * k, .128 * k, .046 * k)); c = i.mix(i.math('MULTIPLY', i.range(grow, .80, .46), i.range(f, .34, .62, .20, .85)), c, (.330 * k, .170 * k, .050 * k)); c = i.mix(i.range(q, .66, .98, 0, .94), c, (.016, .015, .011)); c = i.mix(i.range(i.math('DIVIDE', q, wide), 1.10, .96), c, (.0015, .0012, .001))
    return i.end(i.n('BsdfPrincipled', {'Base Color': c, 'Roughness': .6, 'Specular IOR Level': .15, 'Normal': i.n('Bump', {'Strength': .4, 'Distance': .015, 'Height': f}).outputs[0]}).outputs[0]), i.t.nodes['pupil'].outputs[0]
def watermat():
    G = Tree('water'); g = G.n('BsdfPrincipled', {'Base Color': (1, 1, 1, 1), 'Roughness': .03, 'IOR': 1.336, 'Transmission Weight': 1.}); lp = G.n('LightPath'); return G.end(G.n('MixShader', {0: G.math('MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']), 1: g.outputs[0], 2: G.n('BsdfTransparent').outputs[0]}).outputs[0])

# ---------- the head: a child of the Microsoft Rocketbox library (MIT), her shape, skin picture and movements as they are
def younger(Q, half):
    """A few years less, for points measured from the middle of the eyes, which stand `half` to each side: larger eyes, a smaller nose, a shorter lower face, rounder cheeks and a small chin."""
    Q = np.array(Q, float); x, y, z = Q.T; face = 1 - ss(.35, .75, y)
    for sd in (1, -1): d = Q - [sd * half, -.08, 0]; Q += d * [1, .5, 1] * (.115 * bell(np.linalg.norm(d, axis=1), .27) * (y < .3))[:, None]
    d = Q - [0, -.17, -.20]; Q += -d * [.13, .22, .10] * bell(np.linalg.norm(Q - [0, -.36, -.24], axis=1), .17)[:, None]; Q[:, 2] += face * .085 * ss(-.28, -.92, z) * (1 - ss(-1.0, -1.5, z)); Q[:, 0] *= 1 + face * (.055 * bell(z + .36, .20) * ss(.18, .45, np.abs(x)) - .07 * bell(z + .86, .24)); slim = 1 - .13 * ss(-.98, -1.30, z); Q[:, 0] *= slim; Q[:, 1] = .82 + (Q[:, 1] - .82) * slim; return Q
PULL = dict(MouthCorner=(3.5, 8.8, 4.0), Upperlip=(2.0, 2.0, 1.0), Caninus=(1.8, 3.4, .2), MouthBottom=(2.6, 1.6, 1.0), Cheek=(1.8, 8.0, -4.6), Masseter=(1.0, 1.0, -.4), EyeBlinkBottom=(0, 1.6, -.6)); MIDDLE = dict(MUpperLip=(0, .4, .8), MBottomLip=(0, .6, .9))
def grin(P, hold):
    """A smile that comes from the corners of the mouth and lifts the cheeks, for each side: millimetres each bone of the mouth goes outwards, up and back, by how much it holds of each point. The cheeks swell towards the lids and fade out before them, so that the skin between folds softly."""
    out = {}
    for sd, name in ((1, 'Left'), (-1, 'Right')):
        D = np.zeros_like(P); half = np.clip(.5 + sd * P[:, 0] / .24, 0, 1)
        for k, d in [*((name[0] + k, d) for k, d in PULL.items()), *MIDDLE.items()]: D += np.outer(hold[k] * (half if k in MIDDLE else 1), np.array([sd * d[0], d[2], d[1]]) / 100)
        out['Grin' + name] = D + np.outer(np.exp(-((sd * P[:, 0] - .33) / .15) ** 2 - ((P[:, 2] + .235) / .115) ** 2) * (P[:, 1] < .15), (0, -.030, .046))
    return out
class Head:
    """Points in decimetres of the scene, the middle of the eyes at `to`; movements by the names of her AK_ keys, such as JawOpen."""
    def __init__(s, sc, folder, to):
        old = set(bpy.data.objects); bpy.context.window.scene = sc; bpy.ops.import_scene.fbx(filepath=folder + '/01.fbx'); new = [o for o in bpy.data.objects if o not in old]; o = next(o for o in new if o.type == 'MESH'); me = o.data; n = len(me.vertices); M = np.array(o.matrix_world)
        def read(k): v = np.zeros(n * 3, np.float32); k.data.foreach_get('co', v); return v.reshape(-1, 3).astype(float) @ M[:3, :3].T * 10
        keys = me.shape_keys.key_blocks; raw = read(keys[0]); T = np.array([list(p.vertices) for p in me.polygons]); mat = np.array([p.material_index for p in me.polygons]); uv = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2).astype(float); ball = (uv[:, :, 0].min(1) > .2) & (uv[:, :, 0].max(1) < .36) & (uv[:, :, 1].max(1) < .15) & (raw[T][:, :, 1].max(1) < -.2) & (raw[T][:, :, 2].min(1) > 13)
        name = {g.index: g.name.replace('Bip01 ', '') for g in o.vertex_groups}; hold = {k: np.zeros(n) for k in name.values()}
        for v in me.vertices:
            for g in v.groups: hold[name[g.group]][v.index] = g.weight
        caps = [np.unique(T[ball & (raw[T[:, 0], 0] * sd > 0)]) for sd in (1, -1)]; middle = lambda A: [np.array([(A[c, 0].min() + A[c, 0].max()) / 2, A[c, 1].max(), (A[c, 2].min() + A[c, 2].max()) / 2]) for c in caps]; mid = middle(raw); young = lambda A: younger(A - (mid[0] + mid[1]) / 2, abs(mid[0][0] - mid[1][0]) / 2); P = young(raw); s.moves = {k.name.split('_', 2)[2]: young(read(k)) - P for k in keys if k.name.startswith('AK_')}; mid = middle(P); s.moves.update(grin(P, hold))
        s.r = float(P[caps[0], 0].max() - P[caps[0], 0].min()) / 2; s.shift = np.asarray(to, float) - (mid[0] + mid[1]) / 2; s.to = np.asarray(to, float); s.P = P + s.shift; s.eyes = [m + s.shift for m in mid]; tail = (uv[:, :, 0].min(1) > .52) & (uv[:, :, 1].max(1) < .38); keep = (mat == 1) & ~ball & ~tail; s.T, s.UV = T[keep], uv[keep]; s.inner = (s.UV[:, :, 0].max(1) < .225) & (s.UV[:, :, 1].max(1) < .385); s.arch()
        s.mesh, s.mouth = s.skin_of(~s.inner, 'face'), s.skin_of(s.inner, 'mouth')
        for q in new: bpy.data.objects.remove(q)
        img = picture(folder + '/cf001_head_color.tga', 'sRGB'); s.size = img.size[0]; px = np.zeros(s.size ** 2 * 4, np.float32); img.pixels.foreach_get(px); s.px = px.reshape(s.size, s.size, 4)[:, :, :3]; s.red = s.blur(s.px[:, :, 0], 7); grey = s.blur(s.px.mean(2), 1); gy, gx = np.gradient(grey); a, b, c = s.blur(gx * gx, 6), s.blur(gx * gy, 6), s.blur(gy * gy, 6); s.lay = .5 * np.arctan2(2 * b, a - c) + math.pi / 2; e1, e2 = (s.P[s.T[:, i]] - s.P[s.T[:, 0]] for i in (1, 2)); d1, d2 = (s.UV[:, i] - s.UV[:, 0] for i in (1, 2)); det = (d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1])[:, None]; det = np.where(np.abs(det) < 1e-12, 1e-12, det); s.across, s.along = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det, (e2 * d1[:, :1] - e1 * d2[:, :1]) / det
    def skin_of(s, which, name):
        """The wanted triangles as a mesh; it keeps every point of the head, so that one list of places moves all of them."""
        import bmesh
        bm = bmesh.new(); vs = [bm.verts.new(p) for p in s.P]; lay = bm.loops.layers.uv.new('uv')
        for f, q in zip(s.T[which], s.UV[which]):
            g = bm.faces.new([vs[i] for i in f]); g.smooth = True
            for l, a in zip(g.loops, q): l[lay].uv = a
        bm.normal_update(); bmesh.ops.join_triangles(bm, faces=bm.faces[:], cmp_uvs=True, angle_face_threshold=.7, angle_shape_threshold=1.2); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return me
    def arch(s):
        """Her rows of teeth bend back too early: a rounder arch, so that they reach the corners of a smile. The tongue lies nearer to them. What lines the mouth goes along; its rim at the lips stays."""
        T, U = s.T[s.inner], s.UV[s.inner]; rim = np.intersect1d(T, s.T[~s.inner]); a, b = U[:, :, 0], U[:, :, 1]; row = (((a > .088) & (a < .136)) | ((a > .010) & (a < .050))) & (b > .112) & (b < .262); lick = np.hypot(a - .068, b - .190) < .036
        P, to = s.P, s.P - s.to; D = np.zeros_like(P); teeth, tongue = (np.setdiff1d(np.unique(T[m]), rim) for m in (row, lick)); tongue = np.setdiff1d(tongue, teeth); front = to[teeth, 1].min(); q = to[teeth]; D[teeth] = np.stack([q[:, 0] * .20 * ss(.04, .16, np.abs(q[:, 0])), -(q[:, 1] - front) * .42, 0 * q[:, 0]], 1); q = to[tongue]; D[tongue] = np.stack([0 * q[:, 0], -.095 * (1 - ss(.0, .25, q[:, 1])), .052 * (1 - ss(.05, .30, q[:, 1]))], 1)
        rest = np.setdiff1d(np.unique(T), np.concatenate([teeth, tongue, rim])); own = np.concatenate([teeth, tongue])
        for i in rest: d = np.linalg.norm(P[own] - P[i], axis=1); w = np.exp(-(d / .05) ** 2); D[i] = (w[:, None] * D[own]).sum(0) / max(w.sum(), 1.)
        s.P = P + D
    @staticmethod
    def blur(a, w):
        for _ in range(2):
            for ax in (0, 1): c = np.cumsum(np.pad(a, [(w + 1, w) if i == ax else (0, 0) for i in (0, 1)], 'edge'), ax, dtype=np.float64); a = (np.take(c, range(2 * w + 1, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - 2 * w - 1), ax)) / (2 * w + 1)
        return a
    def read(s, a, uv): i = np.clip((uv * s.size).astype(int), 0, s.size - 1); return a[i[..., 1], i[..., 0]]
    def hairy(s, uv):
        """1 where the picture shows hair, 0 on skin: hair is darker in red; eyes, nose, mouth and ears do not count."""
        x, y = np.abs(uv[..., 0] - .5), 1 - uv[..., 1]; h = 1 - ss(.674, .796, s.read(s.red, uv)); return h * (y < .43) * ~((x < .128) & (y > .232)) * ~((x > .20) & (x < .285) & (y > .305)) * ~((x < .23) & (y > .36))
    def flow(s, q, f):
        """The way the painted hair is combed at points q of the triangles f (either end may be the root)."""
        uv = np.einsum('ij,ijk->ik', np.clip(within(q, *(s.P[s.T[f, i]] for i in range(3))), 0, 1), s.UV[f]); a = s.read(s.lay, uv)[:, None]; d = np.cos(a) * s.across[f] + np.sin(a) * s.along[f]; return d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)
    def shape(s, w): return s.P + sum((v * s.moves[n] for n, v in w.items() if abs(v) > 1e-4), np.zeros_like(s.P))
class Bound:
    """Strands that grow from the skin: each keeps its triangle and goes with it."""
    def __init__(s, T, tri, bary, line): s.T, s.B, s.line = T[tri], bary, line; s.off = None
    def tie(s, P): s.off = s.line - np.einsum('ij,ijk->ik', s.B, P[s.T])[:, None]; return s
    def at(s, P): return np.einsum('ij,ijk->ik', s.B, P[s.T])[:, None] + s.off
def within(p, a, b, c):
    """Where points lie in their triangles."""
    u, v, w = b - a, c - a, p - a; d00, d01, d11, d20, d21 = (np.einsum('ij,ij->i', *z) for z in ((u, u), (u, v), (v, v), (w, u), (w, v))); den = d00 * d11 - d01 * d01 + 1e-15; y, z = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den; return np.stack([1 - y - z, y, z], 1)

# ---------- hair: a broken fringe over the brows, the rest parted at the side and combed over the ears into two plaits, all of it in locks, some of it loose by the evening
PLAIT, PERIOD, TASSEL = 1.24, .64, .38  # length of a plait, one full turn of its three ropes, the brush below its tie
BROWN = np.array([[.0150, .0055, .0021], [.052, .0190, .0062], [.200, .083, .0260]])  # dark, middle and sunlit strands
PART = lambda y: .10 - .11 * ss(.25, 1.15, y) + .010 * np.sin(y * 13)  # where the parting runs, seen from above
def shades(rng, clump, n):
    """Each strand its own brown; strands of one lock are near one another."""
    u = np.clip(.42 * rng.random(int(clump.max()) + 1)[clump] + .62 * rng.random(n) ** 1.4, 0, 1)[:, None] * 2; a, b, c = BROWN; return np.where(u < 1, a + (b - a) * u, b + (c - b) * (u - 1))
def resample(P, k, end=None):
    """k points at even steps along every line of P, up to its point number `end`."""
    out = np.zeros((len(P), k, 3))
    for i, p in enumerate(P): p = p[:None if end is None else end[i] + 1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; t = np.linspace(0, l[-1], k); out[i] = np.stack([np.interp(t, l, p[:, a]) for a in range(3)], -1)
    return out
def hair(H, rng, many):
    """-> strands x 28 points, half thickness at the root, colour. many: strands of the combed hair; everything else follows from it."""
    P, T, E, K = H.P, H.T, H.to, 28; q = P[np.unique(T)] - E; ear = (np.abs(q[:, 0]) > .66) & (q[:, 1] > .44) & (q[:, 1] < 1.14) & (q[:, 2] > -.46) & (q[:, 2] < .50); nose = (np.abs(q[:, 0]) < .42) & (q[:, 1] < .1) & (q[:, 2] < .10); q = q[~ear & ~nose & (q[:, 2] > -.85)]
    import bmesh
    bm = bmesh.new(); [bm.verts.new(p) for p in q]; bmesh.ops.convex_hull(bm, input=bm.verts[:]); hull = BVHTree.FromBMesh(bm); bm.free(); core = np.array([0, .72, .22])
    def on(p):
        """Nearest points of the smooth skull without ears, and the way out of it."""
        r = [hull.find_nearest(Vector(v)) for v in p]; h, n = np.array([v[0] for v in r]), np.array([v[1] for v in r]); return h, n * np.sign(np.einsum('ij,ij->i', n, h - core))[:, None]
    unit = lambda d: d / (np.linalg.norm(d, axis=-1, keepdims=True) + 1e-9); a, b, c = (P[T[:, i]] - E for i in range(3)); area = np.linalg.norm(np.cross(b - a, c - a), axis=1) * (H.UV[:, :, 1].min(1) > .52); wave = np.linspace(0, 1, K)[None, :, None]; bow_ = np.sin(np.pi * wave)
    def roots(n, want):
        L, got = [], 0
        while got < n: k = rng.choice(len(T), n * 2, p=area / area.sum()); u = rng.dirichlet((1, 1, 1), n * 2); p = np.einsum('ij,ijk->ik', u, P[T[k]]) - E; ok = rng.random(n * 2) < want(H.hairy(np.einsum('ij,ijk->ik', u, H.UV[k])), p); L.append(p[ok]); got += ok.sum()
        return np.concatenate(L)[:n]
    def lock(Z, line, wide, gather, high):
        """Draws strands to the middle line of their lock: near the skin they stand as they grew, further on they lie in a round bundle with air beside it."""
        d = Z - line; o = unit(line - core); up = np.einsum('ijk,ijk->ij', d, o)[..., None]; side = d - o * up; r = np.linalg.norm(side, axis=2, keepdims=True) / wide; return line + side * (1 - gather) + o * (up * (1 - .8 * gather) + high * np.clip(1 - r * r, -1, 1) * gather)
    before = lambda p: (p[:, 1] < .30 - .42 * np.abs(p[:, 0]) + rng.normal(0, .05, len(p))) & (p[:, 2] > .34) & (np.abs(p[:, 0]) < .58); out, thick, dye = [], [], []
    def keep(Z, r, colour): out.append(Z); thick.append(np.broadcast_to(r, len(Z))); dye.append(colour)
    for sd in (1, -1):  # the sides: away from the parting, down over the ear, into the tie
        tie = TIE * [sd, 1, 1]; want = lambda h, p: (h > .35) * ~before(p) * (np.sign(p[:, 0] - PART(p[:, 1])) == sd) * (np.abs(p[:, 0] - PART(p[:, 1])) > .010); G, n = 420, int(many * .5); base = roots(G, want); p, last, L, lift = base.copy(), None, [base.copy()], .030 + .085 * rng.random(G); sag = rng.normal(0, .16, G)
        for k in range(1, K):
            x = k / (K - 1); h, m = on(p); to = tie - p; far = np.linalg.norm(to, axis=1, keepdims=True); d = unit(to) * (.35 + .65 * x) + np.array([sd * .9, .15, -.10]) * (1 - ss(0, .45, x)) * (np.abs(p[:, :1]) < .55) + np.stack([0 * sag, -sag, -np.abs(sag)], -1) * math.sin(math.pi * x) * .7; d = unit(d - m * np.einsum('ij,ij->i', d, m)[:, None] * (1 - ss(.72, .95, x))); d = d if last is None else unit(d * .5 + last * .5); last = d; p = p + d * np.minimum(far, 1.12 * far / (K - k)); h, m = on(p); over = bell(np.linalg.norm((h - [sd * .74, .74, .06]) * [0, 1, .8], axis=1), .34) * .075; w = ss(.74, 1, x); p = p * w + (h + m * (.010 + (lift + over) * math.sin(math.pi * min(1, x * 1.15 + .02)) ** .55)[:, None]) * (1 - w); L.append(p.copy())
        guide = np.stack(L, 1); chief = rng.choice(G, 120, replace=False); q = roots(n, want); d = np.linalg.norm(q[:, None] - base[None], axis=2); k = np.argpartition(d, 3, axis=1)[:, :3]; w = 1 / (np.take_along_axis(d, k, 1) + .02) ** 2; w /= w.sum(1, keepdims=True); Z = np.einsum('ij,ijkl->ikl', w, guide[k]) + (q - np.einsum('ij,ijk->ik', w, base[k]))[:, None] * (1 - .60 * wave ** 1.6); mine = chief[np.argmin(d[:, chief] * (1 + .12 * rng.random((n, 120))), 1)]
        bend = (rng.normal(0, .022, (G, 1, 3)) * bow_ + .012 * np.sin(wave * (5 + 4 * rng.random((G, 1, 1))) + rng.random((G, 1, 3)) * 6.3) * bow_); Z = lock(Z, guide[mine], .060, .72 * ss(.02, .55, wave) * (1 - .4 * ss(.85, 1, wave)), .032) + bend[mine]; an, ra = rng.random(n) * 6.283, .078 * np.sqrt(rng.random(n)); Z += (np.stack([np.cos(an) * ra * .45, np.sin(an) * ra, 0 * an], -1) + tie - Z[:, -1])[:, None] * ss(.55, 1, wave); Z += (rng.normal(0, .008, (n, 1, 3)) + .006 * np.sin(wave * 9 * (1 + rng.random((n, 1, 1))) + rng.random((n, 1, 3)) * 6.3)) * bow_; keep(Z, .00052 + .00040 * rng.random(n), shades(rng, mine, n))
    # the fringe: locks of their own length and way, with the forehead between them
    G = 84; thin = np.arange(G) >= 60; x0 = np.r_[np.tile(np.linspace(-.50, .50, 20), 3) + rng.normal(0, .020, 60), rng.uniform(-.5, .5, 24)]; y0 = np.r_[np.repeat([.04, .20, .36], 20) + rng.normal(0, .03, 60), rng.uniform(.05, .3, 24)] - .30 * np.abs(x0)
    def crown(x, y):
        """The place on the head above x, y, further back if that would be a temple."""
        while y < .9 and ((h := hull.ray_cast(Vector((x, y, 3.)), Vector((0, 0, -1)))[0]) is None or h[2] < .50): y += .02
        return np.array(h)
    base = np.array([crown(x, y) for x, y in zip(x0, y0)]); foot = .27 + rng.normal(0, .065, G) + .05 * thin; swing = .16 + rng.normal(0, .24, G) + .3 * thin * rng.normal(0, 1, G); p, L, end = base.copy(), [base.copy()], np.zeros(G, int); d = np.stack([base[:, 0] * .30 + swing * .4, -np.ones(G), 0 * swing], -1)
    for k in range(1, 96):
        h, m = on(p); d = unit(d * .75 + np.stack([p[:, 0] * (.45 + 1.0 * ss(.25, .5, np.abs(p[:, 0]))) + swing, -.35 * np.ones(G), -.75 * np.ones(G)], -1) * .5); d = unit(d - m * np.einsum('ij,ij->i', d, m)[:, None]); live = p[:, 2] > foot - 1.15 * np.clip(np.abs(p[:, 0]) - .26, 0, .5); p = p + d * .024 * live[:, None]; end[live] = k; L.append(p.copy())
    guide = resample(np.stack(L, 1), K, np.maximum(end, 4)); high = np.where(thin, .060, .026) + .030 * rng.random(G) + .012 * np.r_[np.repeat([0, 1, 2], 20), np.ones(24)]
    for i in range(1, K): h, m = on(guide[:, i]); x = i / (K - 1); guide[:, i] = h + m * ((high * (1 - .35 * x) + .050 * math.sin(math.pi * min(1, x)) ** .8 * (1 - .4 * x)) * float(ss(0, .50, x)) + .004)[:, None]
    size = np.where(thin, rng.integers(5, 13, G), int(many * .0034)); mine = np.repeat(np.arange(G), size); n = len(mine); side = rng.uniform(-1, 1, n) * np.where(thin[mine], .012, .046); slip = rng.integers(0, 18, n); Z = guide[mine] + np.stack([side, 0 * side, 0 * side], -1)[:, None] * (1 - .82 * ss(.15, 1, wave)); Z = lock(Z, guide[mine], .046, .35 * ss(.1, .6, wave), .016) + rng.normal(0, .010, (n, 1, 3)) * wave + .008 * np.sin(wave * 7 + rng.random((n, 1, 3)) * 6.3) * wave; Z = np.stack([np.stack([np.interp(np.linspace(q / (K - 1), 1, K), np.linspace(0, 1, K), z[:, a]) for a in range(3)], -1) for z, q in zip(Z, slip)]); Z -= unit(Z - core) * (.020 + .045 * rng.random((n, 1, 1))) * (1 - ss(0, .34, wave)) ** 1.5; Z = resample(Z, K, np.maximum(3, ((1 - .34 * rng.random(n) ** 1.5) * (K - 1)).astype(int))); keep(Z, .00046 + .00034 * rng.random(n), shades(rng, mine, n) * 1.05)
    n = int(many * .42); q = roots(n, lambda h, p: (h > .30) * (p[:, 2] > -.2)); fore = ss(.10, -.10, q[:, 1] - .34 + .42 * np.abs(q[:, 0])); sd = np.sign(q[:, 0] - PART(q[:, 1])); p, _ = on(q); L = []; step = (.010 + .012 * rng.random(n))[:, None]; stray = rng.normal(0, .16, (n, 3))  # a flat layer below all of it, so that no skin shows between the locks
    for k in range(K): h, m = on(p); d = unit(TIE * np.stack([sd, 0 * sd + 1, 0 * sd + 1], -1) - h) * (1 - fore)[:, None] + np.stack([sd * .5 * (1 - fore) * (np.abs(h[:, 0]) < .4) + (h[:, 0] * .5 + .16) * fore, -fore, -.4 * fore], -1) + stray; d = unit(d - m * np.einsum('ij,ij->i', d, m)[:, None]); L.append(h + m * (.004 + .020 * math.sin(math.pi * (k + .5) / K))); p = h + d * step
    keep(np.stack(L, 1), .00050 + .00036 * rng.random(n), shades(rng, rng.integers(0, 60, n), n) * .72)
    def fall(q, way, length, curl, gather, lift):
        """Loose hair that hangs along the head: from q, `length` far, in a soft curve."""
        n = len(q); q, m = on(q); p, L = q.copy(), [q.copy()]; way = way + rng.normal(0, .09, (n, 3)); ph = rng.random() * 6.3
        for k in range(1, K): x = k / (K - 1); d = unit(way + np.array([curl * math.sin(ph + x * 4.6), .6 * curl * math.cos(ph + x * 3.7), -1.])); p = p + d * (length / (K - 1))[:, None]; h, m = on(p); p = p * .35 + .65 * (h + m * (.018 + lift * math.sin(math.pi * min(1, x * .85 + .05)))); L.append(p.copy())
        Z = np.stack(L, 1); return Z + (Z.mean(0) - Z) * gather * wave ** 1.2
    for sd in (1, -1):  # what slipped out: soft locks before the ears, thin ones at the nape
        for at, long, n in [((.53, .14, .46), .86, 30), ((.57, .24, .40), .74, 44), ((.60, .34, .32), .62, 34), ((.48, .08, .56), .66, 12), ((.62, .42, .26), .60, 16), ((.60, .98, -.44), .46, 22), ((.56, 1.06, -.40), .36, 16)]:
            n = max(4, int(n * many / 18000)); q = np.array(at) * [sd, 1, 1] + rng.normal(0, .030, (n, 3)) * [.5, 1, 1.2]; keep(fall(q, np.array([sd * .14, -.16, 0.]), long * (.75 + .3 * rng.random()) * (1 - .45 * rng.random(n) ** 1.4), .42, .42, .055), np.full(n, .00046), shades(rng, np.zeros(n, int), n) * 1.12)
    n = int(many * .030); q = roots(n, lambda h, p: bell(h - .40, .26) * (p[:, 2] > -.42) * (p[:, 1] < .75)); h, m = on(q); g = unit(np.stack([np.sign(q[:, 0]) * .3, .25 + 0 * q[:, 0], -.75 + 1.1 * (q[:, 2] > .3)], -1) + rng.normal(0, .35, (n, 3))); size = (.05 + .15 * rng.random(n) ** 1.6)[:, None, None]; keep(q[:, None] + size * (wave * g[:, None] + wave * m[:, None] * .45 - .30 * wave ** 2 * m[:, None] + .10 * np.sin(wave * 5 + rng.random((n, 1, 3)) * 6.3) * wave), np.full(n, .00030), shades(rng, np.zeros(n, int), n) * 1.3)  # short new hair along the edge
    A = np.concatenate(out[:3]); n = int(many * .075); i, k = rng.integers(0, len(A), n), rng.integers(3, 19, n); q = A[i, k]; t = unit(A[i, k + 2] - A[i, k - 2]); m = unit(q - core); g = unit(t * .9 + rng.normal(0, .32, (n, 3))); size = (.10 + .30 * rng.random(n) ** 1.7)[:, None, None]; rise = (.10 + .55 * rng.random(n) ** 2)[:, None, None]; keep(q[:, None] + size * (wave * g[:, None] + rise * wave * m[:, None] - .35 * rise * wave ** 2 * m[:, None] + .13 * np.sin(wave * 6 + rng.random((n, 1, 3)) * 6.3) * wave), .00030 + .00016 * rng.random(n), shades(rng, np.zeros(n, int), n) * 1.35)  # and what will not lie down
    bare = [((np.abs(Z[:, :, 0]) < .50) & (Z[:, :, 1] < .12) & (Z[:, :, 2] < .14)).any(1) for Z in out[-2:]]; out[-2:], thick[-2:], dye[-2:] = zip(*[(Z[~b], r[~b], c[~b]) for Z, r, c, b in zip(out[-2:], thick[-2:], dye[-2:], bare)]); return np.concatenate(out) + E, np.concatenate(thick), np.concatenate(dye)
TIE = np.array([.745, .86, -.42])  # where the plait on her left begins, from the middle of the eyes
class Plaits:
    """Two plaits of three ropes that start behind the ears and lie on the scarf; made anew for every turn of the head."""
    WAY = np.array([[.86, .66, -.70], [.98, .26, -.98], [1.04, -.16, -1.28], [1.04, -.42, -1.64], [1.01, -.58, -2.04], [.98, -.66, -2.60]]); DRAG = np.array([.78, .55, .40, .32, .28, .26])
    def __init__(s, st, rng, many, neck, eyes, scarf):
        s.neck, s.E = neck, eyes; q = scarf.reshape(-1, 3) - neck; az, r = np.arctan2(q[:, 0], -q[:, 1]), np.linalg.norm(q[:, :2], axis=1); s.z = np.arange(-2.6, 1.0, .08); s.wide = np.array([[r[m].max() if (m := (np.abs(q[:, 2] - z) < .09) & (np.abs(np.abs(az) - a) < .16)).any() else 0 for a in np.linspace(0, math.pi, 13)] for z in s.z])
        n, loose = int(many * .17), int(many * .045); one = n + loose; N = 2 * one; s.side = np.repeat((1, -1), one); s.free = np.tile(np.arange(one) >= n, 2); s.rope = rng.integers(0, 3, N); s.sub = rng.integers(0, 6, N); a = s.sub / 6 * 2 * math.pi + rng.normal(0, .3, N); an, ra = rng.random(N) * 6.283, np.sqrt(rng.random(N)) * .46; s.off = np.stack([np.cos(a) * .58 + np.cos(an) * ra, np.sin(a) * .58 + np.sin(an) * ra], -1); s.turn = rng.normal(.9, .5, N)
        s.k = 110; s.u = np.linspace(0, 1, s.k); long = 1 - .62 * rng.random(N) ** 1.5; s.a = np.where(s.free, rng.uniform(.04, PLAIT - .06, N), 0.); s.b = np.where(s.free, s.a + .10 + .24 * rng.random(N) ** 1.4, PLAIT + TASSEL * long); an = rng.random(N) * 6.283; s.out = np.stack([np.cos(an), np.sin(an)], -1) * (np.where(s.free, .035 + .085 * rng.random(N) ** 1.6, 0.))[:, None]; s.loose = rng.normal(0, .0065, (N, 2)); s.beat = rng.random((N, 2)) * 6.3; s.end = rng.normal(0, .030, (2, 7, 2)); s.tuft = rng.integers(0, 7, N); s.warp = rng.random((2, 3)) * 6.3
        clump = s.sub + 6 * s.rope + 18 * (s.side > 0); s.hair = st.curves('plaits', np.zeros((N, s.k, 3)), np.where(s.free, .00040, .00070 + .00055 * rng.random(N)), hairmat('plaits', .34), tip=.4, dye=shades(rng, clump, N) * np.where(s.free, 1.25, rng.choice([.45, .8, 1.15, 1.7], N))[:, None]); s.turns = 5; s.ties = st.curves('ties', np.zeros((4, 24 * s.turns, 3)), .0150, wool('tie', (.36, .165, .016), (.60, .32, .050), .15), tip=1.); s.nap = st.curves('tienap', np.zeros((2400, 5, 3)), .0007, wool('tienap', (.50, .26, .035), (.80, .50, .12), .4), tip=.4); s.nip = rng.integers(0, 4, 2400), rng.integers(4, 24 * s.turns - 4, 2400), rng.normal(0, 1, (2400, 3)), .012 + .030 * rng.random(2400) ** 1.5
    def line(s, sd, R, late, sink):
        """The middle of a plait: 200 points at even steps, and its two directions across, sideways and outwards."""
        start = R @ (TIE * [sd, 1, 1] + s.E - s.neck); W = s.WAY * [sd, 1, 1] + s.E - s.neck; W[:, 2] += sink * .8; az, r = np.arctan2(W[:, 0], -W[:, 1]), np.linalg.norm(W[:, :2], axis=1); az = az + late * RAD * s.DRAG; grid = np.linspace(0, math.pi, 13)
        for i in range(len(W)): u = float(np.clip((W[i, 2] - sink - s.z[0]) / .08, 0, len(s.z) - 1.001)); j = int(u); on = [np.interp(abs((az[i] + math.pi) % (2 * math.pi) - math.pi), grid, s.wide[q]) for q in (j, j + 1)]; r[i] = max(r[i], on[0] + (on[1] - on[0]) * (u - j) + .10)
        W = np.stack([np.sin(az) * r, -np.cos(az) * r, W[:, 2]], -1); C = resample(smooth_curves(np.concatenate([[start], W])[None], 160), 400)[0]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; t = np.linspace(0, PLAIT + TASSEL, 200); C = np.stack([np.interp(t, l, C[:, a]) for a in range(3)], -1); t = np.gradient(C, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = C * [1, 1, 0]; o = .45 * o / np.linalg.norm(o, axis=1, keepdims=True) + [0, -.8, .15]; L = np.cross(t, o); L /= np.linalg.norm(L, axis=1, keepdims=True); return C + s.neck, L, np.cross(L, t)
    def at(s, R, late, sink):
        out, ties = np.zeros((len(s.side), s.k, 3)), []
        for sd in (1, -1):
            C, L, D = s.line(sd, R, late, sink); m = s.side == sd; w = s.warp[int(sd > 0)]; l = s.a[m][:, None] + s.u[None] * (s.b - s.a)[m][:, None]; pick = lambda A, l=l: np.stack([np.interp(l, np.linspace(0, PLAIT + TASSEL, 200), A[:, a]) for a in range(3)], -1); th = 2 * math.pi * (l / PERIOD + s.rope[m][:, None] / 3) + .30 * np.sin(l * 4.3 + w[0]); bound = np.maximum(1 - ss(0, .11, l), ss(PLAIT - .09, PLAIT - .01, l)); down = np.clip(l / PLAIT, 0, 1); size = (1 - .30 * down) * (1 + .09 * np.sin(l * 7.1 + w[1] + 2.1 * s.rope[m][:, None])); brush = np.clip((l - PLAIT) / TASSEL, 0, 1); grip = .054 - .022 * down + .060 * brush ** .8
            a = s.turn[m][:, None] * l * 1.6; c, n = np.cos(a), np.sin(a); ox, oy = s.off[m][:, :1] * c - s.off[m][:, 1:] * n, s.off[m][:, :1] * n + s.off[m][:, 1:] * c; top = .5 + .5 * np.sin(2 * th); free = ss(0, 1, s.u)[None] ** 1.5; tuft = s.end[int(sd > 0)][s.tuft[m]]; close = 1 - .72 * brush ** 1.3
            x = (.073 * np.sin(th) * size) * (1 - bound) + ox * ((.066 + .014 * top) * size * (1 - bound) + grip * bound * close) + s.loose[m][:, :1] * np.sin(l * 9 + s.beat[m][:, :1]) * (1 + 2.5 * brush) + s.out[m][:, :1] * free + tuft[:, :1] * 1.7 * brush ** 1.2; y = (.038 * np.sin(2 * th) * size) * (1 - bound) + oy * ((.044 - .006 * top) * size * (1 - bound) + grip * .85 * bound * close) + s.loose[m][:, 1:] * np.sin(l * 7 + s.beat[m][:, 1:]) * (1 + 2.5 * brush) + s.out[m][:, 1:] * free + tuft[:, 1:] * brush ** 1.2; out[m] = pick(C) + pick(L) * x[..., None] + pick(D) * y[..., None]
            for l0, w0 in ((.012, .064), (PLAIT, .044)): a = np.linspace(0, 1, 24 * s.turns); b = a * s.turns * 2 * math.pi; l1 = l0 + (a - .5) * .060 + .008 * np.sin(b * .5 + l0); ties.append(pick(C, l1) + pick(L, l1) * (np.cos(b) * w0 * (1 + .10 * np.sin(b * .37)))[:, None] + pick(D, l1) * (np.sin(b) * w0 * .9 * (1 + .10 * np.cos(b * .29)))[:, None])
        ties = np.array(ties); moveto(s.hair, out); moveto(s.ties, ties); i, j, d, size = s.nip; root = ties[i, j]; way = root - ties[i].mean(1); d = way / np.linalg.norm(way, axis=1, keepdims=True) + d * .6; u = np.linspace(0, 1, 5)[None, :, None]; moveto(s.nap, root[:, None] + d[:, None] * size[:, None, None] * u + np.array([0, 0, -.4]) * size[:, None, None] * u * u)

# ---------- the girl
class Girl:
    def __init__(s, sc, pose_at, data, folder, clay=False, hairs=1., iris=1., white=1.):
        s.pose_at, s.stage, s.clay = pose_at, Stage(sc), clay; s.root = s.stage.root; st = s.stage; J = json.load(open(data + '/girl.json')); fa = lambda n, *k: np.fromfile(f'{data}/{n}.f', np.float32).reshape(*k).astype(np.float64); ia = lambda n, *k: np.fromfile(f'{data}/{n}.i', np.int32).reshape(*k); rng = np.random.default_rng(7); grey = plain('clay', (.55, .52, .49), .55)
        s.neck = world([0, J['neck'][1] + .006, J['neck'][2] + .004]); H = s.H = Head(sc, folder, (0, s.neck[1] - .86, s.neck[2] + 1.16)); s.eyes, s.r, s.turn = H.eyes, H.r * .985, None; s.top = float(H.P[np.unique(H.T), 2].max()); s.edge, s.bulge = .0690 / s.r, .036; P, T, E = H.P, H.T, H.to; tree = BVHTree.FromPolygons(P.tolist(), T.tolist()); near = np.zeros(len(P)); np.maximum.at(near, T, H.hairy(H.UV))
        s.skin = st.take(H.mesh, grey if clay else skin(folder), dict(rest=P, hairy=near, strip=ss(.002, .020, np.linalg.norm(H.moves['EyeBlinkLeft'] + H.moves['EyeBlinkRight'], axis=1) * (P[:, 2] > E[2] - .012)))); s.lowered, s.crease = (None, None) if clay else (s.skin.data.materials[0].node_tree.nodes[k].outputs[0] for k in ('down', 'crease')); s.mouth = st.take(H.mouth, grey if clay else mouthskin(folder), {})
        for o in (s.skin, s.mouth): m = o.modifiers.new('s', 'SUBSURF'); m.levels, m.render_levels = 1, 2
        s.over_ball = []
        for e in s.eyes: l = np.linalg.norm(P - e, axis=1); s.over_ball.append(T[(l[T].min(1) > H.r * .992) & (l[T].mean(1) < H.r * 2.1) & (P[T].mean(1)[:, 1] < e[1])])
        # eyes: a white ball with a clear window, the iris a shallow bowl behind it, whose rim turns back into the ball
        white, (iris, s.pupil) = whitemat(s.edge, white), irismat(s.edge, iris); s.balls = []; N, K = 220, 160; b = np.arange(K) / K * 2 * math.pi; v = lambda i, j: i * K + j % K; tube = lambda R, Y: np.stack([np.outer(R, np.cos(b)), np.outer(Y, np.ones(K)), np.outer(R, np.sin(b))], -1).reshape(-1, 3)
        def lathe(rows): ii, jj = np.meshgrid(np.arange(rows - 1), np.arange(K), indexing='ij'); return np.stack([v(ii, jj), v(ii, jj + 1), v(ii + 1, jj + 1), v(ii + 1, jj)], -1).reshape(-1, 4)
        a = np.linspace(0, 1, N + 1) ** 2 * math.pi; s.round = math.asin(s.edge) * 1.14; R = s.over(a); q, back = s.edge, math.sqrt(1 - s.edge ** 2); rr = np.concatenate([np.linspace(0, q * 1.13, 37), q * np.array([1.16, 1.19, 1.20])]); dep = np.concatenate([-back + .055 - .012 * np.linspace(0, 1, 37) ** 2, -back + np.array([.07, .18, .45])])
        s.round_ball = tube(np.sin(a), -np.cos(a))
        for k in (0, 1): X = [st.mesh(f'ball{k}', tube(np.sin(a) * R, -np.cos(a) * R), lathe(N + 1), grey if clay else white)]; X += [] if clay else [st.mesh(f'iris{k}', tube(rr, dep), lathe(40), iris)]; s.balls.append(X); X[0].data.attributes.new('lit', 'FLOAT', 'POINT')
        if not clay:
            # lashes stand along the edge of the lids; brow hairs lie on the painted brows, in their colour
            s.rows, line, thick = [], [], []
            for k, sd in enumerate((1, -1)):
                for way, n, long in ((1, 170, .068), (-1, 60, .032)):
                    x = np.sort(rng.random(n)) * 1.80 - .86; size = long * (.50 + .50 * ss(-.7, .45, x)) * (.7 + .45 * rng.random(n)); side = (.20 + .95 * x) * sd * .9 + rng.normal(0, .09, n); t = np.linspace(0, 1, 6)[None, :, None]; d0 = np.stack([side * .6, -np.ones(n), np.full(n, -.10 * way)], -1); d1 = np.stack([side, np.full(n, -.55), np.full(n, way * (.90 if way > 0 else .5))], -1); d0 /= np.linalg.norm(d0, axis=1, keepdims=True); d1 /= np.linalg.norm(d1, axis=1, keepdims=True); s.rows.append(s.rooted(k, way, x * sd, size[:, None, None] * (d0[:, None] * (t - .5 * t * t) * 1.1 + d1[:, None] * .75 * t * t))); thick.append(np.full(n, .00056 if way > 0 else .00030))
            s.lashes = st.curves('lashes', s.fringe(P), np.concatenate(thick), hairmat('lashes', .4, (.012, .006, .004), (.040, .020, .011)), tip=.10)
            f = rng.choice(len(T), 90000, p=(q := np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) * (np.abs(P[T].mean(1)[:, 2] - E[2] - .20) < .20) * (P[T].mean(1)[:, 1] < E[1] + .15)) / q.sum()); u = rng.dirichlet((1, 1, 1), 90000); uv = np.einsum('ij,ijk->ik', u, H.UV[f]); g = np.einsum('ij,ijk->ik', u, P[T[f]]); x, yy = np.abs(uv[:, 0] - .5), 1 - uv[:, 1]; fine = H.blur(H.px[:, :, 1], 2); dark = ss(.012, .055, H.read(H.blur(H.px[:, :, 1], 34) - fine, uv)) * (x > .020) * (x < .118) * (yy > .228) * (yy < .268 + .10 * np.clip(x - .075, 0, 1)); pick = np.where(rng.random(90000) < dark * .9)[0][:460]; f, u, g, uv, w = f[pick], u[pick], g[pick], uv[pick], np.clip((x[pick] - .024) / .085, 0, 1); n = len(pick); sd = np.sign(g[:, 0]); rise = np.clip(1 - w * 2.6, 0, 1); d = np.stack([sd * (1 - .5 * rise), .30 * w, .85 * rise + .22 - .55 * w], -1) + rng.normal(0, .10, (n, 3)); nn = np.cross(P[T[f, 1]] - P[T[f, 0]], P[T[f, 2]] - P[T[f, 0]]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); nn *= -np.sign(nn[:, 1:2]); d -= nn * np.einsum('ij,ij->i', d, nn)[:, None]; d /= np.linalg.norm(d, axis=1, keepdims=True); size = .058 * (.65 + .5 * rng.random(n)) * (1 - .25 * w); t = np.linspace(0, 1, 5)[None, :, None]; line = g[:, None] + size[:, None, None] * (d[:, None] * t + nn[:, None] * (.16 * t - .13 * t * t)); s.brow = Bound(T, f, u, line).tie(P); s.brows = st.curves('brows', line, .00020 + .00012 * rng.random(n), hairmat('brows', .42, (.040, .018, .008), (.120, .058, .026)), tip=.12)
            s.strands, thick, dye = hair(H, rng, int(18000 * hairs)); s.hair = st.curves('hair', s.strands, thick, hairmat('hair', .30), tip=.35, dye=dye, root=.25); tri = H.hairy(H.UV).max(1) < .02; q = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) * tri * (P[T].mean(1)[:, 1] < E[1] + .5) * (P[T].mean(1)[:, 2] > E[2] - 1.) * (H.UV[:, :, 1].min(1) > .5); n = 9000; f = rng.choice(len(T), n, p=q / q.sum()); u = rng.dirichlet((1, 1, 1), n); g = np.einsum('ij,ijk->ik', u, P[T[f]]); nn = np.cross(P[T[f, 1]] - P[T[f, 0]], P[T[f, 2]] - P[T[f, 0]]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); nn *= np.sign(np.einsum('ij,ij->i', nn, g - (E + [0, .7, 0])))[:, None]; l = (.005 + .008 * rng.random(n))[:, None]; dn = np.array([0, 0, -1.]) + rng.normal(0, .35, (n, 3)); line = np.stack([g, g + nn * l * .45 + dn * l * .25, g + nn * l * .65 + dn * l * .85], 1); s.fluff = Bound(T, f, u, line).tie(P); s.down = st.curves('down', line, .00016, hairmat('down', .5, (.72, .50, .34), (.82, .62, .44)), tip=.2); s.tears = st.mesh('tears', np.random.default_rng(1).random((800, 3)), [[e * 400 + i * 10 + j, e * 400 + i * 10 + (j + 1) % 10, e * 400 + (i + 1) * 10 + (j + 1) % 10, e * 400 + (i + 1) * 10 + j] for e in (0, 1) for i in range(39) for j in range(10)], watermat())
        # clothes
        s.cloth = [st.mesh('shirt', world(fa('shirt_p', -1, 3)), ia('shirt_t', -1, 3), grey if clay else plain('shirt', (.03, .06, .06), .9))]; CP, CF, leg = world(fa('coat_p', -1, 3)), ia('coat_t', -1, 3), world(fa('scarf', -1, 5, 3)); GREEN, GREEN2 = (.012, .060, .034), (.050, .190, .110)
        if clay: s.cloth += [st.mesh('coat', CP, CF, grey), st.curves('scarf', smooth_curves(leg, 9), .020, grey, tip=1.)]
        else:
            t = Tree('coat'); n1 = t.n('TexNoise', {'Vector': t.n('TexCoord').outputs['Object'], 'Scale': 22., 'Detail': 6, 'Roughness': .7}).outputs['Fac']; s.cloth.append(st.mesh('coat', CP, CF, t.end(t.n('BsdfPrincipled', {'Base Color': t.mix(t.range(n1, .3, .7), (.24, .115, .022), (.56, .31, .075)), 'Roughness': .95, 'Sheen Weight': .6, 'Sheen Tint': (.9, .62, .3, 1), 'Normal': t.n('Bump', {'Strength': .8, 'Distance': .05, 'Height': n1}).outputs[0]}).outputs[0])))
            hi = CP[CF].mean(1); s.cloth.append(st.curves('coatfuzz', fuzz(CP, CF[(hi[:, 2] > s.neck[2] - 3.2) & (hi[:, 1] < 1.2)], 240000, .060, .55, 3), .0011, wool('coatwool', (.30, .15, .03), (.78, .47, .15)), tip=.5))
            k, fib = 12, 20; c = smooth_curves(leg, k); tan = np.gradient(c, axis=1); tan /= np.linalg.norm(tan, axis=2, keepdims=True); a = np.cross(tan, np.array([.31, .52, .80])); a /= np.linalg.norm(a, axis=2, keepdims=True); b = np.cross(tan, a); n = len(c); s.cloth.append(st.curves('core', c, .0140, wool('core', tuple(q * .6 for q in GREEN), GREEN, .1), tip=1.)); ph = rng.random((n, fib)) * 6.283; rad = .0205 * np.sqrt(.45 + .75 * rng.random((n, fib))); tw = np.linspace(0, 1, k) * 5.2; out = []
            for j in range(fib): an = ph[:, j:j + 1] + tw[None] + .35 * np.sin(ph[:, j:j + 1] * 3 + tw[None] * 2); w = rad[:, j:j + 1] * (1 + .18 * np.sin(ph[:, j:j + 1] * 5 + tw[None] * 3)); out.append(c + a * (np.cos(an) * w)[..., None] + b * (np.sin(an) * w)[..., None])
            s.cloth.append(st.curves('yarn', np.concatenate(out), .0030, wool('yarn', GREEN, GREEN2, .25), tip=1.)); m = 90000; i = rng.integers(0, n, m); q = c[i, rng.integers(2, k - 2, m)]; o = q - np.array([s.neck[0], s.neck[1], 0]); o[:, 2] = 0; o /= np.linalg.norm(o, axis=1, keepdims=True); d = o * .7 + rng.normal(0, .8, (m, 3)); pts = [q]; l = (.045 + .11 * rng.random(m) ** 2)[:, None]
            for _ in range(7): d = d / np.linalg.norm(d, axis=1, keepdims=True); pts.append(pts[-1] + d * l / 7); d = d + rng.normal(0, .5, (m, 3)) + o * .05
            s.cloth.append(st.curves('fluff', np.stack(pts, 1), .0008, wool('fluffy', GREEN2, (.16, .42, .28), .4), tip=.4)); s.plaits = Plaits(st, rng, int(18000 * hairs), s.neck, E, leg)
    def over(s, a):
        """Half width of the eye's ball at an angle from the middle of the iris: 1, and a little more where the cornea bulges."""
        return 1 + s.bulge * (1 - np.clip(np.asarray(a) / s.round, 0, 1) ** 2) ** 1.5
    def slit(s, F, k, az):
        """What the lids leave open of eye k: for each angle az to the right, how high its lower and its upper edge stand, both seen from the middle of the ball; nan where it is shut."""
        T = s.H.T; m = np.linalg.norm(F[T].mean(1) - s.eyes[k], axis=1) < s.r * 2.2; bv = BVHTree.FromPolygons(F[T[m]].reshape(-1, 3).tolist(), np.arange(m.sum() * 3).reshape(-1, 3).tolist()); c, up, out = Vector(s.eyes[k]), np.arange(-46, 50) * RAD, []
        def free(a, e): d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); return bv.ray_cast(c + d * s.r * .8, d, s.r * 1.2)[0] is None
        def edge(a, open_, shut):
            for _ in range(6): mid = (open_ + shut) / 2; open_, shut = (mid, shut) if free(a, mid) else (open_, mid)
            return open_
        for a in az:
            runs, run = [], []
            for i, e in enumerate(up): run = run + [i] if free(a, e) else (runs.append(run), [])[1]
            run = max([*runs, run], key=len); out.append((edge(a, up[run[0]], up[max(run[0] - 1, 0)]), edge(a, up[run[-1]], up[min(run[-1] + 1, len(up) - 1)])) if run else (np.nan, np.nan))
        return np.array(out)
    def rooted(s, k, way, x, line):
        """Lashes stand on the edge of a lid as it is at rest, each on its own spot of the skin."""
        az = np.linspace(-46, 46, 47) * RAD; e = s.slit(s.H.P, k, az)[:, 0 if way < 0 else 1]; ok = ~np.isnan(e); az, e = az[ok], np.convolve(np.pad(e[ok], 3, 'edge'), np.ones(7) / 7, 'valid'); a = np.interp(x, [-1, 1], az[[0, -1]]); e = np.interp(a, az, e); p = s.eyes[k] + s.r * 1.055 * np.stack([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)], -1) + [0, 0, .004 * way]; tree = BVHTree.FromPolygons(s.H.P.tolist(), s.H.T.tolist()); q, f = zip(*[tree.find_nearest(Vector(v))[::2][:2] for v in p]); T = s.H.T[list(f)]; q = np.array(q); return k, T, within(q, *(s.H.P[T[:, i]] for i in range(3))), p - q, e, line
    def fringe(s, F):
        """The lashes go with their lids and sink with a blink."""
        out = []
        for k, T, u, off, rest, line in s.rows:
            p = np.einsum('ij,ijk->ik', u, F[T]) + off; v = p - s.eyes[k]; a = (rest - np.arctan2(v[:, 2], np.hypot(v[:, 0], v[:, 1]))) * .75; c, n = np.cos(a)[:, None], np.sin(a)[:, None]; out.append(p[:, None] + np.stack([line[..., 0], line[..., 1] * c - line[..., 2] * n, line[..., 2] * c + line[..., 1] * n], -1))
        return np.concatenate(out)
    def front(s): return s.R @ ((s.eyes[0] + s.eyes[1]) / 2 + [0, -s.r, 0] - s.neck) + s.neck
    def place(s, P):
        """Above the jaw all of the turn, at the collar none."""
        w = ss(-.32, .42, P[..., 2] - s.neck[2])[..., None]; return P * (1 - w) + ((P - s.neck) @ s.R.T + s.neck) * w
    def look(s, point, share=2 / 3): p = np.asarray(s.root.matrix_world.inverted() @ Vector(point)); y, z = angles(p - (s.eyes[0] + s.eyes[1]) / 2); return y * share, z * share
    def gaze(s, point):
        """The rule of src/people/gaze.js: both eyes on one point, each from its own centre."""
        a, b = s.eyes; mid = (a + b) / 2; to = (np.asarray(point) - s.neck) @ s.R + s.neck - mid if point is not None else np.array([0, -20., 0]); y, z = angles(to); y, z = float(np.clip(y, -SIDE, SIDE)), float(np.clip(z, -DOWN, s.reach)); far = max(np.linalg.norm(to), np.linalg.norm(a - b) / 2 / math.tan(VERGE * RAD / 2)); aim = mid + direction(y, z) * far; return [angles(aim - c) for c in s.eyes]
    def set(s, turn=(0, 0, 0), gaze=None, blink=0., brows=0., smile=0., jaw=0., breath=0., pupil=.36, more={}, late=None, cover=None, crease=0.):
        s.R = turned(*turn); s.looks = s.gaze(None if gaze is None else np.asarray(s.root.matrix_world.inverted() @ Vector(gaze))); w = dict(JawOpen=jaw, BrowInnerUp=.60 * brows, BrowOuterUpLeft=.35 * brows, BrowOuterUpRight=.32 * brows, MouthSmileLeft=smile, MouthSmileRight=.90 * smile, CheekSquintLeft=.35 * smile, CheekSquintRight=.32 * smile, EyeBlinkLeft=blink, EyeBlinkRight=blink)
        for sd, (yaw, pitch), inn in zip(('Left', 'Right'), s.looks, (1, -1)): w[f'EyeLookUp{sd}'], w[f'EyeLookDown{sd}'], w[f'EyeLookIn{sd}'], w[f'EyeLookOut{sd}'] = (max(0, v) * (1 - blink) for v in (pitch / 30, -pitch / 30, yaw * inn / 32, -yaw * inn / 32))
        for n, v in more.items(): w[n] = w.get(n, 0) + v
        F = s.H.shape(w); low = blink; cover = cover or s.cover
        if blink < .97:  # the upper lid touches the top of the iris, the lower one its foot, wherever she looks
            for k, sd in enumerate(('Left', 'Right')):
                yaw, pitch = s.looks[k]; wide, (up0, up1), (lo0, lo1) = math.degrees(math.asin(s.edge)), (-.40, .85), (-.3, 1.2); edges = lambda F: s.slit(F, k, [0.])[0] / RAD
                for _ in range(7):
                    u, l = (up0 + up1) / 2, (lo0 + lo1) / 2; G = F + u * s.H.moves['EyeBlink' + sd] * (1 - blink) + l * s.H.moves['EyeSquint' + sd] * (1 - blink)
                    foot, top = edges(G)
                    if top > (pitch + wide * cover[0]) * (1 - blink) - 30 * blink: up0 = u
                    else: up1 = u
                    if foot < pitch - wide * cover[1]: lo0 = l
                    else: lo1 = l
                F = F + (u * s.H.moves['EyeBlink' + sd] + l * s.H.moves['EyeSquint' + sd]) * (1 - blink); low = max(low, blink + u * (1 - blink))
        s.sunk = .018 * blink + .013 * float(ss(4, 22, -s.looks[0][1])) * (1 - blink); small = 1 - .05 * blink; seat = [e + np.array([0, s.sunk, 0]) for e in s.eyes]
        for k in (0, 1):  # the skin of the lids lies on the ball, also where the cornea bulges and between its corners; what lines them stays behind
            T, look = s.over_ball[k], direction(*s.looks[k])
            for w3 in 2 * [(1, 0, 0), (0, 1, 0), (0, 0, 1), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (.34, .33, .33)]:
                q = np.einsum('i,ijk->jk', np.array(w3, float), F[T].transpose(1, 0, 2)); v = q - seat[k]; l = np.linalg.norm(v, axis=1); need = s.r * s.over(np.arccos(np.clip(v @ look / l, -1, 1))) + .0070; m = (l < need) & (v[:, 1] < -.25 * s.r); push = np.zeros(len(F)); np.maximum.at(push, T[m], ((need - l)[m])[:, None]); i = np.where(push > 0)[0]; d = F[i] - seat[k]; F[i] += d / np.linalg.norm(d, axis=1, keepdims=True) * push[i, None]
        [moveto(o, s.place(F)) for o in (s.skin, s.mouth)]; s.pupil.default_value = pupil
        for k, X in enumerate(s.balls):
            c = s.R @ (seat[k] - s.neck) + s.neck; g = Vector(s.R @ direction(*s.looks[k])); M = Matrix.Translation(Vector(c)) @ g.to_track_quat('-Y', 'Z').to_matrix().to_4x4() @ Matrix.Scale(s.r * small, 4)
            for o in X: o.matrix_local = M
            s.shade(F, k, X[0])
        for o in s.cloth: o.location = (0, -.02 * breath, .05 * breath + s.snug)
        if s.clay: return
        s.lowered.default_value, s.crease.default_value = low, crease
        for o, b in ((s.brows, s.brow), (s.down, s.fluff)): moveto(o, s.place(b.at(F)))
        moveto(s.lashes, s.place(s.fringe(F)))
        s.water(F); s.plaits.at(s.R, -(turn[0] if late is None else late), .05 * breath + s.snug)
        if s.turn != tuple(turn): moveto(s.hair, s.place(s.strands)); s.turn = tuple(turn)
    def shade(s, F, k, ball):
        """The soft shadow of the lids on the ball, deeper under the upper one."""
        az = np.linspace(-58, 58, 59) * RAD; low, top = s.slit(F, k, az).T; shut = np.isnan(low); low, top = np.where(shut, 9., low), np.where(shut, -9., top); even = lambda e: np.convolve(np.pad(np.clip(e, -1, 1), 2, 'edge'), np.ones(5) / 5, 'valid'); Q = np.array(Vector(direction(*s.looks[k])).to_track_quat('-Y', 'Z').to_matrix()); V = s.round_ball @ Q.T; a, e = np.arctan2(V[:, 0], -V[:, 1]), np.arcsin(np.clip(V[:, 2], -1, 1)); ball.data.attributes['lit'].data.foreach_set('value', (ss(-.04, .36, np.interp(a, az, even(top)) - e) * ss(-.04, .10, e - np.interp(a, az, even(low)))).astype(np.float32))
    def water(s, F):
        """The film of water that stands between ball and lower lid."""
        L = []
        for k in (0, 1):
            az = np.linspace(-42, 42, 43) * RAD; low = s.slit(F, k, az)[:, 0]; ok = ~np.isnan(low); a = np.linspace(*(az[ok][[1, -2]] if ok.sum() > 8 else (-.1, .1)), 40); e = np.convolve(np.pad(np.interp(a, az[ok], low[ok]) if ok.sum() > 8 else a * 0, 3, 'edge'), np.ones(7) / 7, 'valid'); L.append(s.eyes[k] + s.r * (1.008 if ok.sum() > 8 else .5) * np.stack([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)], -1))
        L = np.array(L); T = np.gradient(L, axis=1); T /= np.linalg.norm(T, axis=2, keepdims=True); A = np.cross(T, [0, -1., 0]); A /= np.linalg.norm(A, axis=2, keepdims=True); B = np.cross(T, A); a = np.arange(10) / 10 * 2 * math.pi; thick = .0034 * np.sin(np.linspace(.06, math.pi - .06, 40)) ** .4; moveto(s.tears, s.place((L[:, :, None] + (A[:, :, None] * np.cos(a)[None, None, :, None] + B[:, :, None] * np.sin(a)[None, None, :, None]) * thick[None, :, None, None]).reshape(-1, 3)))
    reach = UP  # how far her eyes go up in the head before the head has to follow
    cover = (.50, .93)  # how much of the iris shows above and below its middle
    snug = 0.  # how much higher scarf and coat sit
    def at(s, t): s.set(**s.pose_at(t), late=s.pose_at(max(0, t - LAG))['turn'][0]); s.stage.sc.view_layers[0].update()
def girl(sc, pose_at, data=DATA, child=CHILD, **kw): return Girl(sc, pose_at, data, child, **kw)
def tell(G): (a, b), (c, d) = G.looks; u, v = direction(a, b), direction(c, d); print(f'gaze in the head: her left eye yaw {a:.2f} pitch {b:.2f}, her right eye yaw {c:.2f} pitch {d:.2f}, between them {2 * math.asin(np.linalg.norm(u - v) / 2) / RAD:.2f} degrees')

# ---------- light, lens, surroundings
def area(sc, name, at, size, power, col, to):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = Vector(at); o.rotation_euler = (Vector(to) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
def sky(sc, col, k): w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n = w.node_tree.nodes['Background']; n.inputs[0].default_value = (*col, 1); n.inputs[1].default_value = k
def blind(o, things):
    """This lamp does not reach these things."""
    c = bpy.data.collections.new(o.name + ' spares'); o.light_linking.receiver_collection = c
    for q in things: c.objects.link(q)
    for q in c.collection_objects: q.light_linking.link_state = 'EXCLUDE'
def camera(sc, mm, stop):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); sc.camera = o; c.lens = mm; c.sensor_width = 36; c.dof.use_dof = stop is not None; c.dof.aperture_fstop = (stop or 40) / 10; return o  # ten times life size
def aim(cam, at, to, focus): cam.location = Vector(at); cam.rotation_euler = (Vector(to) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.dof.focus_distance = (Vector(focus) - cam.location).dot(cam.rotation_euler.to_matrix() @ Vector((0, 0, -1)))
def glint(sc, G):
    """A small window high up on her side of the light, seen only by mirrors; in it, tiny, a man with a helmet."""
    st = Stage(sc, 'glint'); E = G.eyes[0] / 2 + G.eyes[1] / 2; at = E + direction(27, 33) * 14; st.root.location = Vector(at); st.root.rotation_mode = 'QUATERNION'; st.root.rotation_quaternion = (Vector(E) - Vector(at)).to_track_quat('Y', 'Z'); t = Tree('glint'); g = t.n('SeparateXYZ', {0: t.n('TexCoord').outputs['Generated']}); glass = t.end(t.n('Emission', {'Color': t.mix(g.outputs[2], (1., .80, .58), (.92, .96, 1.)), 'Strength': 26.}).outputs[0]); t = Tree('dark'); dark = t.end(t.n('Emission', {'Color': (.010, .011, .015, 1), 'Strength': 1.}).outputs[0])
    st.mesh('glass', np.array([[-1.9, 0, -2.4], [1.9, 0, -2.4], [1.9, 0, 2.4], [-1.9, 0, 2.4]]), [[0, 1, 2, 3]], glass, smooth=False); a = np.arange(40) / 40 * 2 * math.pi
    for name, rows in (('body', ((-2.5, .82), (-1.4, .74), (-.5, .78), (-.05, .70), (.18, .40), (.30, .24))), ('head', ((.22, .20), (.45, .30), (.75, .33), (.80, .43), (1.0, .42), (1.18, .28), (1.24, .06)))): P = np.concatenate([np.stack([np.cos(a) * w, np.sin(a) * w * .5 + .6, 0 * a + z], -1) for z, w in rows]); st.mesh(name, P, [[i * 40 + j, i * 40 + (j + 1) % 40, (i + 1) * 40 + (j + 1) % 40, (i + 1) * 40 + j] for i in range(len(rows) - 1) for j in range(40)], dark)
    for o in st.root.children: o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = o.visible_volume_scatter = False
    return st
def renderer(sc, size, samples):
    r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'METAL'
    cy.device = 'GPU'; cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .016; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_use_gpu = True; cy.max_bounces = 10; cy.transparent_max_bounces = 16; cy.sample_clamp_indirect = 1.6; cy.sample_clamp_direct = 6; cy.caustics_refractive = cy.caustics_reflective = False; sc.cycles_curves.shape = 'RIBBONS'; r.resolution_x, r.resolution_y = size; r.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
def crop(sc, box): r = sc.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = box
def lamps(sc, G):
    """Warm window light from the left, a soft fill, an edge of light on hair and wool, and the glint in her eyes. Returns the lamp of the window."""
    E = (G.eyes[0] + G.eyes[1]) / 2; K = lambda *p: E + np.array(p); sky(sc, (.60, .52, .44), .24); key = area(sc, 'window', K(-11, -7.5, 4.5), (6, 8), 3100, (1., .87, .73), E); fill = area(sc, 'fill', K(8, -10, -1), (9, 9), 560, (1., .86, .74), E); fill.visible_glossy = False; rim = area(sc, 'rim', K(6, 5, 5), (3, 4), 760, (1., .84, .66), E); locks = [G.hair, G.plaits.hair]; blind(key, [*[q for X in G.balls for q in X], *locks]); blind(fill, locks); glint(sc, G)
    smile = area(sc, 'mouthlight', K(.6, -9, -1.6), (3, 3), 210, (1., .90, .80), E + np.array([0, 0, -.55])); smile.light_linking.receiver_collection = bpy.data.collections.new('mouth only'); smile.light_linking.receiver_collection.objects.link(G.mouth); smile.visible_glossy = False
    for lamp, things in ((rim, [G.plaits.ties, G.plaits.nap, *G.cloth]), (area(sc, 'hairlight', K(-10, -5, 8), (7, 7), 860, (1., .88, .74), E), locks), (area(sc, 'hairrim', K(6, 5, 6), (3, 4), 520, (1., .80, .58), E), locks)):
        lamp.light_linking.receiver_collection = bpy.data.collections.new(lamp.name + ' only'); [lamp.light_linking.receiver_collection.objects.link(o) for o in things]
    return key
def still(out, opt, clay):
    """One picture of her: the head and the shoulders, to judge the face."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; G = girl(sc, None, opt('data', DATA), opt('child', CHILD), clay=clay, hairs=float(opt('hairs', 1))); E = (G.eyes[0] + G.eyes[1]) / 2; him = E + np.array([float(opt('gx', -4)), -17, float(opt('gz', 4))]); turn = G.look(him)
    G.set(turn=(turn[0] + float(opt('yaw', 0)), turn[1], float(opt('roll', -2))), gaze=him, blink=float(opt('blink', 0)), brows=float(opt('brows', .35)), smile=float(opt('smile', .08)), jaw=float(opt('jaw', 0))); tell(G); surroundings(sc)
    if not clay: lamps(sc, G)
    cam = camera(sc, float(opt('mm', 100)), None if clay else 3.2); to = E + np.array([float(opt('cx', .2)), 0, float(opt('cz', -.25))]); aim(cam, to + np.array([.35, -13.2, .4]), to, G.front()); renderer(sc, tuple(map(int, opt('size', '1920x1080').split('x'))), int(opt('samples', 256)))
    if opt('crop', None): crop(sc, map(float, opt('crop', '').split(',')))
    sc.render.filepath = os.path.abspath(out); t = time.time(); bpy.ops.render.render(write_still=True); print('drawn', round(time.time() - t, 1), 's', out)
def surroundings(sc):
    """The car, her grandmother asleep beside her and the grown-ups with their phones."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import car; car.iaia(sc); car.commuters(sc); car.interior(st := Stage(sc, 'car')); [car.ball(st, (x, 33, 11.6 + z), (.55, .55, .55), car.glow(f'far{x}', col, k)) for x, z, k, col in ((-15, 2.6, 5, (1., .62, .26)), (-11, 1.2, 3, (1., .50, .16)), (-6, 3.4, 4, (1., .70, .36)), (3, 2.2, 4, (1., .58, .22)), (9, 3.6, 3, (.75, .85, 1.)), (14, 1.6, 5, (1., .62, .26)), (21, 3., 4, (1., .52, .18)))]; area(sc, 'carlight', (3, 11, 20.3), (30, 6), 2400, (1., .85, .64), (3, 13, 3))

# ---------- shot `eyes`: she sits lost in thought; somebody gets on; she looks up, looks again, and knows him. One look at her grandmother: nobody else has seen it. Then only joy
FPS, END = 60, 3.60; UP_AT, KNOWS, ASIDE, BACK = .30, 1.02, 2.04, 2.58  # the cues of tools/score2.cut.json in seconds
def eyes_pose(t, E):
    s = lambda a, b: float(ss(a, b, t)); jerk = lambda a, b: (lambda u: u ** 3 * (10 - 15 * u + 6 * u * u))(min(1., max(0., (t - a) / (b - a)))); spring = lambda a, T, over=.06: (lambda u: 0. if u <= 0 else 1 - math.exp(-4.2 * u) * (math.cos(3.6 * u * (1 + over)) + 4.2 / 3.6 * math.sin(3.6 * u * (1 + over))))(max(0., (t - a) / T)); wink = lambda a, k=1.: k * s(a - .08, a - .01) * (1 - s(a + .03, a + .20))
    dart, aside = s(UP_AT, UP_AT + .07), s(ASIDE, ASIDE + .07) * (1 - s(BACK, BACK + .07)); rise = jerk(UP_AT + .06, UP_AT + .62); away = jerk(ASIDE + .05, ASIDE + .42) * (1 - jerk(BACK + .02, BACK + .42)); gasp = spring(KNOWS + .10, .34) * (1 - .62 * s(KNOWS + .42, KNOWS + .95)); joy = jerk(KNOWS + .34, KNOWS + .95); beam = jerk(BACK + .05, BACK + .55); held = away * joy
    him = lambda: E + direction(-5. - 3. * s(1.0, 3.), 20.5) * 20.; gaze = E + direction(4., -37. + 1.5 * s(0, .25)) * 6.; gaze = gaze + (him() - gaze) * dart; gran = E + direction(-47., 1.) * 6.; gaze = gaze + (gran - gaze) * aside
    turn = (3.5 - 8.0 * rise - 25. * away - 1.5 * beam + .25 * math.sin(t * 2.1), -14.5 + s(0, .3) + 24.0 * rise + 1.2 * gasp - 7.0 * away - 5.0 * beam + .4 * beam * math.sin((t - BACK) * 11.) * (1 - s(3.0, 3.5)), 4.5 - 6.0 * rise - 2.5 * away + 5.5 * beam)
    grin = .78 * joy * (1 - .06 * held) + .26 * beam; blink = min(1., wink(UP_AT, .30) + wink(KNOWS) + wink(BACK + .02, .85)); show = joy * (1 - held)
    return dict(turn=turn, gaze=gaze, blink=blink, brows=.45 * jerk(.45, .85) * (1 - .75 * joy) + .62 * gasp * (1 - .55 * joy), smile=.05 + .15 * joy, jaw=.006 + .024 * jerk(.6, 1.0) * (1 - joy) + .21 * gasp * (1 - .5 * joy) + .035 * show + .075 * beam, breath=.15 + .85 * spring(KNOWS + .06, .40) - .30 * s(2.0, 2.6) + .30 * beam, pupil=.40 + .10 * s(.4, 1.3), cover=(.50 - .06 * joy - .06 * beam, .93 - .30 * joy - .14 * beam), crease=.55 * joy + .45 * beam,
        more=dict(BrowOuterUpLeft=.30 * joy, BrowOuterUpRight=.26 * joy, GrinLeft=grin, GrinRight=.92 * grin, EyeWideLeft=.8 * gasp * (1 - joy), EyeWideRight=.8 * gasp * (1 - joy), CheekSquintLeft=.12 * joy, CheekSquintRight=.11 * joy, MouthUpperUpLeft=.22 * show + .16 * beam, MouthUpperUpRight=.20 * show + .15 * beam, MouthPressLeft=.28 * held, MouthPressRight=.28 * held, MouthRollLower=.42 * held, MouthShrugLower=.10 * held))
def eyes(folder, opt, clay):
    """216 frames, 3.6 seconds: she among the others in the car, then nearer and nearer to her face."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; G = girl(sc, None, opt('data', DATA), opt('child', CHILD), clay=clay, iris=.50, white=.84); G.snug, G.reach = .06, 13; E = (G.eyes[0] + G.eyes[1]) / 2; G.pose_at = lambda t: eyes_pose(t, E); surroundings(sc); key = lamps(sc, G); bright = key.data.energy; cam = camera(sc, 72, 3.4); renderer(sc, tuple(map(int, opt('size', '1920x1080').split('x'))), int(opt('samples', 128))); sc.render.use_persistent_data = True
    todo = [n for part in opt('frames', '1-216/2,2-216/2').split(',') for a, b, step in [(part.partition('/')[0].partition('-')[0], part.partition('/')[0].partition('-')[2], part.partition('/')[2])] for n in range(int(a), int(b or a) + 1, int(step or 1))]; os.makedirs(folder, exist_ok=True)
    if opt('crop', None): crop(sc, map(float, opt('crop', '').split(',')))
    for n in todo:
        out = os.path.abspath(f'{folder}/{n:04d}.png')
        if os.path.exists(out): continue
        t = (n - 1) / FPS; t0 = time.time(); G.at(t); s = lambda a, b: float(ss(a, b, t)); key.data.energy = bright * (.80 + .20 * s(.05, .55)); u = t / END; near = .30 * u + .70 * s(.55, 1.75) * (1 - .18 * s(1.75, 3.6)) + .126 * s(1.75, 3.6) * u; dist, wide = 14.6 - 4.6 * near, 7.9 - 4.0 * near; rise = s(.36, 1.0)
        to = E + np.array([.18 + .10 * near, 0, -.62 + .16 * rise + .26 * near]); at = to + direction(9 - 3 * near, 3 + 1.5 * near) * dist; cam.data.lens = 36 * dist / wide; aim(cam, at, to, G.front()); tmp = out[:-4] + '.part.png'; sc.render.filepath = tmp; t1 = time.time(); bpy.ops.render.render(write_still=True); os.replace(tmp, out); print('frame', n, 'pose', round(t1 - t0, 1), 'drawn', round(time.time() - t1, 1), 's', flush=True)
        if n % 24 == 1: tell(G)

if __name__ == '__main__' and '--' in sys.argv:
    A = sys.argv[sys.argv.index('--') + 1:]; opt = lambda k, d: A[A.index('--' + k) + 1] if '--' + k in A else d
    {'still': still, 'eyes': eyes}[A[0]](A[1], opt, '--clay' in A)
