# The cafe table of the last shot, modelled and lit here without a single photograph (the city in the window comes from the game).
# blender -b --factory-startup --python tools/film/turn/cafe.py -- <folder> <job> ...
#   still <width> <samples> [frame] [left top right bottom]     the picture with the bird, to look at, or a part of it (of 1920 x 1080)
#   plate <width> <samples>             room.png: everything but the bird; window and screen are holes
#   bird <width> <samples> <from> <to>  bird/<n>.png: the part round the bird, one for each pose from afar
#   near <width> <samples> <from> <to>  near/<n>.png: the keyboard with the bird over it, the whole picture, one for each near pose
# Places are metres, x right, y up, z towards us, as in story.mjs; P() turns them into Blender's.
import bpy, bmesh, sys, os, json, math, random
import numpy as np
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; DIR, JOB = A[0], A[1]; N = [int(a) for a in A[2:]]
P = lambda x, y, z: Vector((x, -z, y)); R = random.Random(5)
EYE, MM, AXIS = (-.06, .32, .79), 40, (1290, 105)  # AXIS: where in the picture (1920 x 1080) the lens looks straight ahead; the back of the camera is shifted, so upright things stay upright
BIRD = (360, 330, 1330, 1080)  # left, top, right, bottom
WHOLE = JOB in ('still', 'near')  # city and screen are in the picture
NEAR = {1: dict(eye=(.150, .175, .235), to=(.052, .024, .008), mm=62, stop=7.5), 2: dict(eye=(.030, .185, .270), to=(-.052, .026, .008), mm=62, stop=7.5)}  # the second and third camera: P and L, A and Y
HINGE, LEAN = (-.060, .0165), math.radians(13)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = S.collection

# ---------- materials
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); out = T.nodes.new('ShaderNodeOutputMaterial'); return m, T, out
def node(T, kind, props=None, **ins):
    n = T.nodes.new('ShaderNode' + kind)
    for k, v in (props or {}).items(): setattr(n, k, v)
    for k, v in ins.items():
        s = n.inputs[int(k[1:])] if k[0] == '_' and k[1:].isdigit() else n.inputs[k.replace('_', ' ')]
        if isinstance(v, bpy.types.NodeSocket): T.links.new(v, s)
        else: s.default_value = v
    return n
def rgb(h, k=1.0): return tuple((((h >> s & 255) / 255) ** 2.2) * k for s in (16, 8, 0)) + (1,)
def math_(T, op, a, b=0.0, c=0.0): return node(T, 'Math', {'operation': op}, _0=a, _1=b, _2=c).outputs[0]
def ramp(T, f, stops):
    n = node(T, 'ValToRGB', Fac=f); E = n.color_ramp.elements
    while len(E) < len(stops): E.new(.5)
    for e, (p, c) in zip(E, stops): e.position = p; e.color = c if len(c) == 4 else (*c, 1)
    return n.outputs[0]
def noise(T, scale, detail=6.0, rough=.55, dist=0.0, vec=None):
    n = node(T, 'TexNoise', Scale=scale, Detail=detail, Roughness=rough, Distortion=dist)
    T.links.new(vec or node(T, 'TexCoord').outputs['Object'], n.inputs['Vector']); return n.outputs[0]
def surface(name, color, rough=.5, metal=0.0, bump=None, coat=0.0, **more):
    m, T, out = nodes(name); b = node(T, 'BsdfPrincipled', Roughness=rough, Metallic=metal, Coat_Weight=coat, Coat_Roughness=.08, **more)
    if isinstance(color, bpy.types.NodeSocket): T.links.new(color, b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = color
    if bump: T.links.new(node(T, 'Bump', Strength=bump[0], Distance=bump[1], Height=bump[2](T)).outputs[0], b.inputs['Normal'])
    T.links.new(b.outputs[0], out.inputs[0]); m['b'] = b.name; return m
def bsdf(m): return m.node_tree, m.node_tree.nodes[m['b']]
def glow(name, c, k, seen=True):
    m, T, out = nodes(name); T.links.new(node(T, 'Emission', Color=c, Strength=k).outputs[0], out.inputs[0]); return m

def clear(name, c, ior):
    """Glass that lets the lamps shine on what is inside it."""
    m, T, out = nodes(name); ray = node(T, 'LightPath'); T.links.new(node(T, 'MixShader', _0=math_(T, 'MAXIMUM', ray.outputs['Is Shadow Ray'], ray.outputs['Is Diffuse Ray']), _1=node(T, 'BsdfGlass', Color=c, Roughness=0.0, IOR=ior).outputs[0], _2=node(T, 'BsdfTransparent', Color=(.93, .93, .93, 1)).outputs[0]).outputs[0], out.inputs[0]); return m

# ---------- shapes
def mesh(name, verts, faces, mat, smooth=True, sub=0, bevel=0, closed=False):
    g = bpy.data.meshes.new(name); g.from_pydata([tuple(v) for v in verts], [], faces); g.update(); o = bpy.data.objects.new(name, g); C.objects.link(o)
    for m in mat if isinstance(mat, list) else [mat]: g.materials.append(m)
    if smooth: g.shade_smooth()
    if closed: q = bmesh.new(); q.from_mesh(g); bmesh.ops.remove_doubles(q, verts=q.verts, dist=1e-7); bmesh.ops.recalc_face_normals(q, faces=q.faces); q.to_mesh(g); q.free()
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def lathe(name, prof, at, mat, n=96):
    V, F = [], []
    for r, y in prof:
        for i in range(n): a = i / n * math.tau; V.append(P(at[0] + r * math.cos(a), at[1] + y, at[2] + r * math.sin(a)))
    for j in range(len(prof) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; F.append((a, b, b + n, a + n))
    return mesh(name, V, F, mat, closed=True)
def slab(name, w, d, h, r, at, mat, bevel=.0008, seg=8):
    """A flat box with round corners: width, depth, height, corner; at is the middle of its foot."""
    ring = [(sx * (w / 2 - r) + r * math.cos(a0 + k / seg * math.pi / 2), sz * (d / 2 - r) + r * math.sin(a0 + k / seg * math.pi / 2)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 3 * math.pi / 2)) for k in range(seg + 1)]
    n = len(ring); V = [P(at[0] + x, at[1] + y, at[2] + z) for y in (0, h) for x, z in ring]; F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = mesh(name, V, F, mat, bevel=bevel); return o
def tube(name, pts, r, mat, res=6, cyclic=False):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = res; c.use_fill_caps = True; s = c.splines.new('NURBS' if len(pts) > 3 else 'POLY'); s.points.add(len(pts) - 1)
    for i, q in enumerate(pts): s.points[i].co = (*P(*q[:3]), 1); s.points[i].radius = q[3] if len(q) > 3 else r
    s.use_endpoint_u = True; s.order_u = 4; s.use_cyclic_u = cyclic; s.resolution_u = 8; o = bpy.data.objects.new(name, c); C.objects.link(o); c.materials.append(mat); return o
def ball(name, at, r, mat, scale=(1, 1, 1), sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=sub, location=P(*at)); o = bpy.context.object; o.name = name; o.scale = (scale[0], scale[2], scale[1]); o.data.materials.append(mat); o.data.shade_smooth(); return o
def lamp(kind, at, to, c, power, size=.1, **o):
    l = bpy.data.lights.new('l', kind); l.color = c; l.energy = power
    if kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    for k, v in o.items(): setattr(l, k, v)
    q = bpy.data.objects.new('l', l); C.objects.link(q); q.location = P(*at); q.rotation_euler = (P(*to) - P(*at)).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = False; return q
WARM, AMBER, BLUE = (1, .66, .36), (1, .50, .18), (.36, .50, 1)

# ---------- the table
def marble():
    m = surface('marble', (.8, .77, .73, 1), .13, coat=.35); T, b = bsdf(m); obj = node(T, 'TexCoord').outputs['Object']
    def vein(scale, dist, width, seed):
        q = node(T, 'Mapping', Location=(seed, seed * 1.7, 0), Rotation=(0, 0, .6), Scale=(1, 2.1, 1), Vector=obj).outputs[0]; n = noise(T, scale, 9, .62, dist, q); d = math_(T, 'ABSOLUTE', math_(T, 'SUBTRACT', n, .5)); return node(T, 'MapRange', {'interpolation_type': 'SMOOTHERSTEP'}, Value=d, _1=0.0, _2=width, _3=1.0, _4=0.0).outputs[0]
    cloud = noise(T, 5, 6, .6, .4); base = ramp(T, cloud, [(.30, (.50, .47, .45)), (.52, (.70, .665, .63)), (.72, (.80, .765, .73))])
    a = math_(T, 'MULTIPLY', vein(2.6, 1.6, .035, 3.1), ramp(T, noise(T, 3.4, 3), [(.42, (0, 0, 0)), (.6, (1, 1, 1))])); f = math_(T, 'MULTIPLY', vein(8.5, 1.0, .028, 7.7), .42); k = math_(T, 'MINIMUM', math_(T, 'ADD', math_(T, 'MULTIPLY', a, .85), f), 1.0)
    T.links.new(node(T, 'Mix', {'data_type': 'RGBA'}, _0=k, _6=base, _7=(.17, .15, .16, 1)).outputs[2], b.inputs['Base Color']); T.links.new(ramp(T, noise(T, 26, 5), [(.35, (.10,) * 3), (.7, (.24,) * 3)]), b.inputs['Roughness']); return m
brass = surface('brass', rgb(0xe0a24a), .24, 1.0, bump=(.10, .0004, lambda T: noise(T, 160, 4)))
T_, b_ = bsdf(brass); T_.links.new(ramp(T_, noise(T_, 34, 6), [(.3, (.16,) * 3), (.75, (.38,) * 3)]), b_.inputs['Roughness'])
MID = (-.30, 0, .10); RAD = .60
lathe('top', [(0, -.022), (RAD - .004, -.022), (RAD, -.018), (RAD, -.003), (RAD - .003, 0), (RAD - .05, 0), (0, 0)], MID, marble(), 192)
lathe('rim', [(RAD + .0004, -.028), (RAD + .012, -.028), (RAD + .015, -.024), (RAD + .0155, -.006), (RAD + .013, -.0005), (RAD + .008, .0018), (RAD + .002, .0018), (RAD + .0004, .0004)], MID, brass, 192)

# ---------- the laptop
alu = surface('alu', rgb(0xa9a7a8), .36, .92, bump=(.05, .0002, lambda T: noise(T, 900, 2)))
dark = surface('well', (.006, .006, .007, 1), .5); black = surface('glass black', (.004, .004, .005, 1), .06, coat=.6); pad = surface('pad', rgb(0x9b9999), .28, .9)
TOP = .0145; slab('base', .312, .221, .0115, .012, (0, .003, .0505), alu, .0016); slab('foot', .29, .20, .003, .01, (0, .0004, .0505), dark, 0)
slab('well', .2775, .1125, .0004, .0035, (0, TOP - .0002, .0075), dark, 0); slab('padline', .1285, .0805, .0002, .005, (0, TOP - .0001, .1125), dark, 0); slab('pad', .1272, .0792, .0003, .0045, (0, TOP - .0001, .1125), pad, .0001)
FONT = bpy.data.fonts.load(os.path.join(DIR, 'cabin.ttf')); cap = surface('cap', (.012, .012, .013, 1), .42, bump=(.05, .0002, lambda T: noise(T, 700, 2))); ink = glow('ink', (.92, .95, 1, 1), 1.15)
def word(s, x, z, size, mat, y=TOP + .0016):
    c = bpy.data.curves.new(s, 'FONT'); c.body = s; c.font = FONT; c.size = size; c.align_x = c.align_y = 'CENTER'; o = bpy.data.objects.new(s, c); C.objects.link(o); o.location = P(x, y, z); c.materials.append(mat); return o
class Lit:
    """One of the four keys that spell PLAY: it goes down and shines from within."""
    def __init__(s, c, x, z, w, d):
        s.x, s.z = x, z; s.cap, s.ink, s.halo = surface('cap' + c, (.012, .012, .013, 1), .42, Emission_Color=(1, .42, .10, 1), Emission_Strength=0.0), glow('ink' + c, (1, .74, .34, 1), 1.15), glow('halo' + c, (1, .46, .12, 1), 0.0)
        s.moves = [slab('key', w, d, .0013, .0018, (x, TOP + .0002, z), s.cap, .0003, 4), word(c, x, z + .0004, .0084, s.ink)]; s.rest = [o.location.z for o in s.moves]; s.rim = slab('halo', w + .0030, d + .003, .0001, .002, (x, TOP + .00021, z), s.halo, 0)
    def set(s, down, light):
        for o, z0 in zip(s.moves, s.rest): o.location.z = z0 - .0009 * down
        s.rim.hide_render = light == 0; warm = min(1, light * 3); T, b = bsdf(s.cap); b.inputs['Emission Strength'].default_value = .16 * light; T = s.ink.node_tree.nodes['Emission']; T.inputs[0].default_value = tuple(a + (b - a) * warm for a, b in zip((.92, .95, 1, 1), (1, .74, .34, 1))); T.inputs[1].default_value = 1.15 + 9 * light; s.halo.node_tree.nodes['Emission'].inputs[1].default_value = 7 * light; s.lamp.location = P(s.x, TOP + .010, s.z + .006); s.lamp.data.energy = .055 * light
LIT = {}
def keys():
    X0, U, D = -.1365, .0190, .0024
    rows = [(-.0400, .0098, [('esc', 1.5)] + [(f'F{i}', 1) for i in range(1, 13)] + [('', .85)]), (-.0212, .0163, [(c, 1) for c in "\u00ba1234567890'\u00a1"] + [('delete', 1.35)]), (-.002, .0163, [('tab', 1.35)] + [(c, 1) for c in 'QWERTYUIOP`+'] + [('return', 1)]), (.0170, .0163, [('caps', 1.6)] + [(c, 1) for c in 'ASDFGHJKL\u00d1\u00b4\u00c7'] + [('', .75)]), (.0360, .0163, [('shift', 1.1), ('<', 1)] + [(c, 1) for c in 'ZXCVBNM,.-'] + [('shift', 2.25)]), (.0550, .0163, [('fn', 1), ('ctrl', 1), ('opt', 1), ('cmd', 1.25), ('', 5.25), ('cmd', 1.25), ('opt', 1), ('<', .87), ('v', .87), ('>', .87)])]  # as in Spain
    for z, d, L in rows:
        k = (.273 / sum(w for _, w in L)); x = X0
        for s, w in L:
            cx = x + w * k / 2
            if s and s in 'PLAY': LIT[s] = Lit(s, cx, z, w * k - D, d)
            else:
                up = .0190 if (s, w) == ('', .75) else 0; slab('key', w * k - D, d + up, .0013, .0018, (cx, TOP + .0002, z - up / 2), cap, .0003, 4)  # the return key reaches over two rows
                if s: word(s, cx, z + (.0004 if len(s) == 1 else .003), .0084 if len(s) == 1 else .0040, ink)
            x += w * k
keys()
hx, hy = HINGE; up = (0, math.cos(LEAN), -math.sin(LEAN)); LID = lambda x, v, n=0: (x, hy + up[1] * v + n * math.sin(LEAN), hx + up[2] * v + n * math.cos(LEAN))
def lid(name, w, v0, v1, r, n0, n1, mat, bevel):
    o = slab(name, w, v1 - v0, n1 - n0, r, (0, 0, 0), mat, bevel); B = Matrix((P(1, 0, 0), P(0, math.sin(LEAN), math.cos(LEAN)), P(0, up[1], up[2]))).transposed(); g = o.data
    for v in g.vertices: x, y, z = v.co; v.co = P(*LID(x, (v0 + v1) / 2 + y, n0 + z))
    if bevel: pass
    return o
lid('lid', .312, 0, .2135, .011, -.0045, 0, alu, .0012); lid('bezel', .3085, .0018, .2118, .0095, 0, .0004, black, .0002)
SCREEN = [(-.1500, .2065), (.1500, .2065), (.1500, .0190), (-.1500, .0190)]; tube('hinge', [(-.13, hy - .001, hx - .001), (.13, hy - .001, hx - .001)], .0042, dark)
def screen():
    m, T, out = nodes('screen'); im = bpy.data.images.load(os.path.join(DIR, 'screen.png')); uv = node(T, 'TexCoord').outputs['UV']; e = node(T, 'Emission', Color=node(T, 'TexImage', {'image': im}, Vector=uv).outputs[0], Strength=2.2); h = node(T, 'Holdout'); seen = node(T, 'LightPath').outputs['Is Camera Ray'] if not WHOLE else 0.0
    T.links.new(node(T, 'MixShader', _0=seen, _1=e.outputs[0], _2=h.outputs[0]).outputs[0], out.inputs[0]); o = mesh('screen', [P(*LID(x, v, .0006)) for x, v in SCREEN], [(0, 3, 2, 1)], m, smooth=False); u = o.data.uv_layers.new(); at = {0: (0, 1), 1: (1, 1), 2: (1, 0), 3: (0, 0)}
    for l in o.data.loops: u.data[l.index].uv = at[l.vertex_index]
screen()

# ---------- his glove
def glove(at, yaw):
    leather = surface('leather', (.012, .0095, .0085, 1), .38, coat=.18, bump=(.5, .0012, lambda T: math_(T, 'ADD', math_(T, 'MULTIPLY', node(T, 'TexVoronoi', {'feature': 'DISTANCE_TO_EDGE'}, Scale=800.0, Vector=node(T, 'TexCoord').outputs['Object']).outputs[0], .35), math_(T, 'ADD', math_(T, 'MULTIPLY', math_(T, 'ABSOLUTE', math_(T, 'SUBTRACT', noise(T, 55, 5, .6, 1.4), .5)), 3.2), math_(T, 'MULTIPLY', noise(T, 160, 4), .5)))))
    parts = []; add = lambda x, y, z, sx, sy, sz: parts.append((x, y, z, sx, sy, sz))
    def finger(x, z, a, l, r, arch):
        for i in range(17): u = i / 16; k = u * l * 1.12; add(x + math.sin(a) * k, r * .66 + arch * math.sin(math.pi * min(1, u * 1.08)) ** 1.0 * (1 - .25 * u), z - math.cos(a) * k, r * (1 - .10 * u), r * (.66 - .14 * u), r * (1 - .12 * u))
    for x, z, a, l, r, h in ((-.030, -.041, -.30, .064, .0096, .010), (-.0105, -.050, -.09, .076, .0100, .017), (.0105, -.049, .10, .071, .0099, .008), (.029, -.040, .33, .054, .0089, .012)): finger(x, z, a, l, r, h)
    finger(.034, .020, .86, .060, .0106, .009)
    for i in range(9): u = i / 8; add(0, .0100 + .003 * math.sin(math.pi * u), -.045 + .085 * u, .0425 - .006 * u, .0105, .016)
    for i in range(9): u = i / 8; add(.001, .0100 + .0030 * u, .038 + .046 * u, .0350 + .0085 * u, .0100 + .0035 * u, .009)
    V, F = [], []
    for x, y, z, sx, sy, sz in parts:
        b = len(V); n, m = 20, 12
        for j in range(m + 1):
            for i in range(n): p, q = j / m * math.pi, i / n * math.tau; V.append((x + sx * math.sin(p) * math.cos(q), y + sy * math.cos(p), z + sz * math.sin(p) * math.sin(q)))
        for j in range(m):
            for i in range(n): a, c = b + j * n + i, b + j * n + (i + 1) % n; F.append((a, c, c + n, a + n))
    c, s = math.cos(yaw), math.sin(yaw); spot = lambda x, y, z: (at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c); put = lambda x, y, z: P(*spot(x, y, z))
    o = mesh('glove', [put(*v) for v in V], F, leather); q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .0011; q.use_smooth_shade = True; q = o.modifiers.new('m', 'SMOOTH'); q.factor = .5; q.iterations = 9
    t = bpy.data.textures.new('fold', 'CLOUDS'); t.noise_scale = .034; t.noise_depth = 2; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.strength = .0075; q.mid_level = .52; q.texture_coords = 'GLOBAL'
    seam = surface('seam', (.022, .019, .018, 1), .5)
    bpy.context.view_layer.update(); skin = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    def on(x, z): q = spot(x, 0, z); hit, p, _, _ = skin.ray_cast(P(q[0], .2, q[2]), Vector((0, 0, -1))); return (q[0], (p.z if hit else .02) + .0002, q[2])
    for x in (-.0200, 0, .0205): tube('seam', [on(x * (1 + .1 * u), -.040 + .066 * u) for u in [i / 15 for i in range(16)]], .0008, seam)
    def hoop(z, w, h, r, mat): tube('hoop', [spot(.001 + w * math.cos(a), .0136 + h * math.sin(a), z) for a in [i / 24 * math.tau for i in range(24)]], r, mat, cyclic=True)
    hoop(.0925, .0415, .0125, .0024, leather); hoop(.084, .0436, .0140, .0006, seam); m = 32; mesh('mouth', [put(.001, .0136, .070)] + [put(.001 + .0405 * math.cos(i / m * math.tau), .0136 + .0118 * math.sin(i / m * math.tau), .0932) for i in range(m)], [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)], glow('mouth', (.004, .003, .003, 1), 1)); ball('stud', (0, 0, 0), .0050, brass, (1, .5, 1)).location = put(.004, .0262, .056)
glove((-.435, 0, -.050), math.radians(-112))

# ---------- a cortado
def cortado(at):
    x, y, z = at; china = surface('china', (.80, .77, .72, 1), .16, coat=.5); glass = clear('glass', (.985, .99, .985, 1), 1.48)
    lathe('saucer', [(0, .003), (.030, .003), (.034, .0035), (.052, .0085), (.0655, .0135), (.0672, .0148), (.0662, .0158), (.052, .0112), (.036, .0072), (.030, .0066), (0, .0066)], at, china, 128)
    lathe('tumbler', [(0, .0070), (.0248, .0070), (.0268, .0082), (.0285, .016), (.0345, .0905), (.0352, .0920), (.0345, .0930), (.0336, .0920), (.0278, .0205), (.0255, .0165), (0, .0160)], at, glass, 128)
    m = surface('coffee', (.1, .04, .015, 1), .25, Subsurface_Weight=.12, Subsurface_Radius=(.004, .002, .001)); T, b = bsdf(m); h = node(T, 'SeparateXYZ', Vector=node(T, 'NewGeometry').outputs['Position']).outputs[2]; f = node(T, 'MapRange', Value=math_(T, 'ADD', h, math_(T, 'MULTIPLY', noise(T, 90, 4), .006)), _1=y + .018, _2=y + .087).outputs[0]; T.links.new(ramp(T, f, [(0, (.10, .030, .008)), (.28, (.20, .070, .020)), (.52, (.52, .24, .085)), (.80, (.66, .36, .15)), (.90, (.86, .66, .42)), (1, (.90, .72, .50))]), b.inputs['Base Color'])
    lathe('coffee', [(0, .0158), (.0258, .0160), (.0284, .0205), (.0339, .0850), (.0330, .0862), (0, .0868)], at, m, 128)
    foam, T, out = nodes('foam'); b = node(T, 'BsdfPrincipled', Roughness=.38, Subsurface_Weight=.2, Subsurface_Radius=(.003, .002, .001)); q = node(T, 'SeparateXYZ', Vector=node(T, 'TexCoord').outputs['UV']); u, v = q.outputs[0], q.outputs[1]
    # a heart of milk, drawn as rings that a stroke has pulled together
    au = math_(T, 'ABSOLUTE', math_(T, 'ADD', u, math_(T, 'MULTIPLY', math_(T, 'SUBTRACT', noise(T, 60, 3), .5), .10))); hv = math_(T, 'SUBTRACT', v, math_(T, 'MULTIPLY', math_(T, 'POWER', au, .62), .62)); r2 = math_(T, 'SQRT', math_(T, 'ADD', math_(T, 'MULTIPLY', au, au), math_(T, 'MULTIPLY', hv, hv)))
    w = math_(T, 'SINE', math_(T, 'MULTIPLY', r2, 30.0)); mk = math_(T, 'MULTIPLY', node(T, 'MapRange', Value=w, _1=-.25, _2=.25).outputs[0], node(T, 'MapRange', Value=r2, _1=.62, _2=.56).outputs[0]); rim = node(T, 'MapRange', Value=math_(T, 'SQRT', math_(T, 'ADD', math_(T, 'MULTIPLY', u, u), math_(T, 'MULTIPLY', v, v))), _1=.74, _2=1.0).outputs[0]
    c = node(T, 'Mix', {'data_type': 'RGBA'}, _0=mk, _6=(.46, .200, .055, 1), _7=(.93, .84, .68, 1)).outputs[2]; T.links.new(node(T, 'Mix', {'data_type': 'RGBA'}, _0=rim, _6=c, _7=(.30, .115, .035, 1)).outputs[2], b.inputs['Base Color']); T.links.new(node(T, 'Bump', Strength=.2, Distance=.0006, Height=noise(T, 900, 3)).outputs[0], b.inputs['Normal']); T.links.new(b.outputs[0], out.inputs[0])
    n = 96; r = .0334; g = mesh('foam', [P(x, y + .0873, z)] + [P(x + r * math.cos(i / n * math.tau), y + .0866, z + r * math.sin(i / n * math.tau)) for i in range(n)], [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], foam); L = g.data.uv_layers.new()
    for l in g.data.loops: p = g.data.vertices[l.vertex_index].co; L.data[l.index].uv = ((p.x - x) / r, -(-p.y - z) / r)
    steel = surface('steel', (.72, .70, .67, 1), .14, 1.0); tube('spoon', [(x - .060, y + .0165, z + .034, .0016), (x - .030, y + .0125, z + .046, .0014), (x + .010, y + .0125, z + .050, .0013), (x + .055, y + .0175, z + .046, .0018), (x + .088, y + .022, z + .040, .0024)], .0015, steel); ball('bowl', (x - .063, y + .0145, z + .032), .0125, steel, (1.35, .28, .85))
cortado((-.545, 0, -.30))

# ---------- a lantern
def lantern(at):
    x, y, z = at; r, h = .036, .092; m, T, out = nodes('tin'); q = node(T, 'SeparateXYZ', Vector=node(T, 'TexCoord').outputs['UV']); a, v = math_(T, 'MULTIPLY', q.outputs[0], 30.0), math_(T, 'MULTIPLY', q.outputs[1], 14.0); row = math_(T, 'FLOOR', v); fx = math_(T, 'SUBTRACT', math_(T, 'FRACT', math_(T, 'ADD', a, math_(T, 'MULTIPLY', row, .5))), .5); fy = math_(T, 'SUBTRACT', math_(T, 'FRACT', v), .5); d = math_(T, 'SQRT', math_(T, 'ADD', math_(T, 'MULTIPLY', fx, fx), math_(T, 'MULTIPLY', fy, fy))); open_ = math_(T, 'MULTIPLY', math_(T, 'LESS_THAN', d, .37), math_(T, 'MULTIPLY', math_(T, 'GREATER_THAN', q.outputs[1], .06), math_(T, 'LESS_THAN', q.outputs[1], .94)))
    b = node(T, 'BsdfPrincipled', Base_Color=rgb(0xd9a050), Metallic=1.0, Roughness=.24); T.links.new(node(T, 'MixShader', _0=open_, _1=b.outputs[0], _2=node(T, 'BsdfTransparent').outputs[0]).outputs[0], out.inputs[0]); n = 120
    o = mesh('tin', [P(x + r * math.cos(i / n * math.tau), y + .002 + h * j, z + r * math.sin(i / n * math.tau)) for j in (0, 1) for i in range(n)], [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m); L = o.data.uv_layers.new()
    for p in o.data.polygons:
        for k, l in enumerate(p.loop_indices): L.data[l].uv = ((p.index + (k in (1, 2))) / n, float(k in (2, 3)))
    for yy in (.002, .002 + h): tube('ring', [(x + r * math.cos(i / 24 * math.tau), y + yy, z + r * math.sin(i / 24 * math.tau)) for i in range(24)], .0017, brass, cyclic=True)
    lathe('floor', [(0, .001), (r, .001)], at, brass, 48); lathe('wax', [(0, .003), (.021, .003), (.021, .040), (.018, .041), (0, .038)], at, surface('wax', (.9, .62, .34, 1), .5, Subsurface_Weight=.6, Subsurface_Radius=(.02, .01, .005), Emission_Color=(1, .42, .12, 1), Emission_Strength=1.6), 48); ball('flame', (x, y + .056, z), .0052, glow('flame', (1, .52, .16, 1), 90), (1, 2.3, 1)); lamp('POINT', (x, y + .060, z), (x, 0, z), AMBER, .75, .008)
lantern((-.668, 0, -.32))
# ---------- the window
wood = surface('wood', rgb(0x3a2417), .38, coat=.25, bump=(.25, .001, lambda T: noise(T, 22, 6, .6, 2.0))); BACK = -1.10
def box(name, x0, x1, y0, y1, z0, z1, mat, bevel=.004): return mesh(name, [P(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, smooth=False, bevel=bevel)
box('post', -1.40, -1.175, -1, 1.6, BACK - .05, BACK + .05, wood); box('sill', -1.6, 1.2, -.34, -.27, BACK - .08, BACK + .12, wood); box('wall', -2.2, 2.2, -1.2, -.34, BACK - .06, BACK, wood); box('floor', -3, 3, -.80, -.76, -2, 3, surface('floor', rgb(0x3a2519), .4))

# ---------- light: a warm lamp over the table, others in the room, the blue of the night from the window
lamp('AREA', (-.75, .95, .50), (-.18, .04, -.03), WARM, 17, .20); lamp('AREA', (.85, .80, .10), (.15, .02, -.05), (1, .60, .30), 7.5, .16); lamp('AREA', (0, .75, -1.02), (0, 0, 0), BLUE, 9, 1.4); lamp('AREA', (.1, 1.3, 1.5), (0, 0, 0), (1, .74, .52), 6, .8); lamp('SPOT', (-1.1, .7, .2), (-.95, .1, -1.05), WARM, 7, .05, spot_size=1.5)

for k in LIT.values(): k.lamp = lamp('POINT', (0, TOP + .010, 0), (0, 0, 0), (1, .48, .14), 0, .006); k.lamp.visible_glossy = False
fill = lamp('AREA', (0, .2, .2), (0, 0, 0), (1, .84, .70), 0, .10); shade = glow('shade', (1, .60, .28, 1), 9)
for p in ((-1.2, 1.1, 1.2), (.4, 1.35, 1.6), (1.5, 1.0, .9), (-.5, 1.0, 2.2), (2.0, .9, 2.0)): ball('pendant', p, .085, shade)
m, T, out = nodes('city'); im = bpy.data.images.load(os.path.join(DIR, 'city.png')); T.links.new(node(T, 'Emission', Color=node(T, 'TexImage', {'image': im}).outputs[0], Strength=1.0).outputs[0], out.inputs[0]); city = mesh('city', [P(-2.35, -1.05, -2.2), P(1.35, -1.05, -2.2), P(1.35, 1.03, -2.2), P(-2.35, 1.03, -2.2)], [(0, 1, 2, 3)], m, smooth=False); L = city.data.uv_layers.new()
for l, q in zip(city.data.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): L.data[l.index].uv = q
city.visible_camera = WHOLE; w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.030, .017, .010, 1)

# ---------- the pigeon
def plumage():
    m, T, out = nodes('plume'); col = node(T, 'VertexColor', {'layer_name': 'tone'}).outputs[0]; q = node(T, 'SeparateXYZ', Vector=node(T, 'Attribute', {'attribute_name': 'spot'}).outputs['Vector']); u, v, sheen = q.outputs[0], q.outputs[1], q.outputs[2]; edge = node(T, 'LayerWeight', Blend=.42).outputs[1]
    barb = math_(T, 'SINE', math_(T, 'MULTIPLY', math_(T, 'SUBTRACT', v, math_(T, 'MULTIPLY', math_(T, 'ABSOLUTE', math_(T, 'SUBTRACT', u, .5)), .5)), 260.0)); shaft = node(T, 'MapRange', Value=math_(T, 'ABSOLUTE', math_(T, 'SUBTRACT', u, .5)), _1=.012, _2=.035, _3=.80, _4=1.0).outputs[0]; side = node(T, 'MapRange', {'interpolation_type': 'SMOOTHSTEP'}, Value=math_(T, 'MAXIMUM', math_(T, 'MULTIPLY', math_(T, 'ABSOLUTE', math_(T, 'SUBTRACT', u, .5)), 2.0), v), _1=.78, _2=.99, _3=.95, _4=1.13).outputs[0]; k = math_(T, 'MULTIPLY', math_(T, 'MULTIPLY', shaft, side), math_(T, 'ADD', 1.0, math_(T, 'MULTIPLY', barb, .05)))
    base = node(T, 'Mix', {'data_type': 'RGBA', 'blend_type': 'MULTIPLY'}, _0=1.0, _6=col, _7=node(T, 'CombineColor', _0=k, _1=k, _2=k).outputs[0]).outputs[2]; hue = ramp(T, math_(T, 'ADD', edge, math_(T, 'MULTIPLY', math_(T, 'SUBTRACT', noise(T, 34, 2), .47), .9)), [(.08, (.012, .115, .065)), (.34, (.020, .100, .085)), (.50, (.105, .035, .120)), (.85, (.135, .030, .085))]); b = node(T, 'BsdfPrincipled', Base_Color=node(T, 'Mix', {'data_type': 'RGBA'}, _0=math_(T, 'MULTIPLY', sheen, .88), _6=base, _7=hue).outputs[2], Metallic=math_(T, 'MULTIPLY', sheen, .55), Roughness=node(T, 'MapRange', Value=sheen, _3=.62, _4=.33).outputs[0], Specular_IOR_Level=.28)
    T.links.new(node(T, 'Bump', Strength=.25, Distance=.0003, Height=barb).outputs[0], b.inputs['Normal']); rim = math_(T, 'ADD', math_(T, 'MAXIMUM', v, math_(T, 'MULTIPLY', math_(T, 'ABSOLUTE', math_(T, 'SUBTRACT', u, .5)), 1.9)), math_(T, 'MULTIPLY', math_(T, 'SUBTRACT', noise(T, 1.0, 3, .6, 0, node(T, 'CombineXYZ', _0=math_(T, 'MULTIPLY', u, 26.0), _1=math_(T, 'MULTIPLY', v, 3.0), _2=math_(T, 'MULTIPLY', node(T, 'NewGeometry').outputs['Random Per Island'], 90.0)).outputs[0]), .5), .55)); gone = math_(T, 'MULTIPLY', node(T, 'Attribute', {'attribute_name': 'soft'}).outputs['Fac'], node(T, 'MapRange', {'interpolation_type': 'SMOOTHSTEP'}, Value=rim, _1=.55, _2=1.0).outputs[0]); T.links.new(node(T, 'MixShader', _0=gone, _1=b.outputs[0], _2=node(T, 'BsdfTransparent').outputs[0]).outputs[0], out.inputs[0]); return m
def hard(name, rough, coat, scale):
    m = surface(name, (1, 1, 1, 1), rough, coat=coat, bump=(.35, .0005, lambda T: noise(T, scale, 3)) if scale else None); T, b = bsdf(m); T.links.new(node(T, 'VertexColor', {'layer_name': 'tone'}).outputs[0], b.inputs['Base Color']); return m
SIZE = .84; FEATHERS = [plumage(), hard('horn', .42, .1, 900), hard('eye', .03, 1.0, 0)]; Ro, Se = 72, 28
def fledge(p, c, u):
    """The soft coat of the body and the folded wing. Every feather lies on the smooth skin; on the body they are strewn, small on the head and larger behind, and melt into each other at their tips; the wing has its true rows: small coverts, middle ones, great ones and the secondaries, the last two with the dark bars."""
    g = p[:(Ro + 1) * (Se + 1)].reshape(Ro + 1, Se + 1, 3); k = c[:(Ro + 1) * (Se + 1)].reshape(Ro + 1, Se + 1, 3); I = u[:(Ro + 1) * (Se + 1), 3].reshape(Ro + 1, Se + 1); mid = g.mean(1, keepdims=True); du = np.roll(g[:, :-1], -1, 1) - np.roll(g[:, :-1], 1, 1); dv = np.gradient(g, axis=0)[:, :-1]; n = np.cross(du, dv); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-12; n *= np.sign((n * (g - mid)[:, :-1]).sum(2, keepdims=True)); shut = lambda a: np.concatenate([a, a[:, :1]], 1); n = shut(n); wide_, long_ = shut(np.linalg.norm(du, axis=2) / 2), shut(np.linalg.norm(dv, axis=2))
    def at(a, t, s): t = np.clip(t, 0, Ro - 1e-3); s = np.mod(s, Se); i, j = np.floor(t).astype(int), np.floor(s).astype(int); x, y = (t - i)[..., None], (s - j)[..., None]; a = a if a.ndim == 3 else a[..., None]; return (a[i, j] * (1 - y) + a[i, j + 1] * y) * (1 - x) + (a[i + 1, j] * (1 - y) + a[i + 1, j + 1] * y) * x
    ease = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1)); rng = np.random.default_rng(4); B, X, WI = np.linspace(0, 1, 7), np.array([-1, -.5, 0, .5, 1]), np.array([.50, .82, .97, 1.0, .93, .70, .20]); out = [[], [], [], []]; grey = np.array([.215, .240, .285]); ink = np.array([.034, .037, .046]); count = 0; FRONT = lambda t: ease(25.5, 30.5, t)[:, None, None, None]  # small coverts take the colour of the breast where they meet it
    def lay(t0, s0, L, W, layer, lift, soft, color=None, band=None, turn=.12, spread=.10):
        nonlocal count
        q = len(t0); a = rng.normal(0, turn, q)[:, None, None]; v, x = B[None, :, None], X[None, None, :]; kt, ks = np.maximum(at(long_, t0, s0)[:, 0], 1e-4)[:, None, None], np.maximum(at(wide_, t0, s0)[:, 0], 3e-4)[:, None, None]; along, across = v * L[:, None, None], x * WI[None, :, None] * W[:, None, None] * .5; T0 = t0[:, None, None] - (along * np.cos(a) - across * np.sin(a)) / kt; S0 = s0[:, None, None] + (across * np.cos(a) + along * np.sin(a)) / ks; side = np.minimum(np.mod(S0, Se), Se - np.mod(S0, Se))
        h = lift * (.15 + v ** 1.7 * (1 - .5 * x * x)) + rng.uniform(0, lift * .5, (q, 1, 1)); h = h + (0 if layer is None else (.0118 + layer) * ease(30.6, 24.0, T0 + .35 * (side - 4)) * ease(8.9, 6.6, side) * ease(.1, 2.4, side)); V = at(g, T0, S0) + at(n, T0, S0) * h[..., None]; one = np.ones_like(S0); K = (at(k, t0[:, None, None] * one, s0[:, None, None] * one) * (1 if layer is None else FRONT(t0)) + (0 if layer is None else grey * (1 - FRONT(t0))) if color is None else np.broadcast_to(color, (*S0.shape, 3))) * (rng.normal(1, spread, (q, 1, 1)) * one)[..., None]
        if band: d = np.clip((v - band[0]) / .07, 0, 1) * np.clip((band[1] - v) / .07, 0, 1) * one; K = K * (1 - .93 * d[..., None]) + ink * .93 * d[..., None]
        Z = np.stack([np.broadcast_to(X * .5 + .5, S0.shape), v * one, at(I, T0, S0)[..., 0] * (1 if layer is None else FRONT(t0)[..., 0]) if color is None else 0 * one], -1); out[0].append(V.reshape(-1, 3)); out[1].append(K.reshape(-1, 3)); out[2].append(Z.reshape(-1, 3)); out[3].append(np.full((q * 35), soft)); count += q
    N = 5200; i = np.arange(N) + .5; t0 = 4 + 59.4 * np.mod(i * .7548776662, 1); s0 = Se * np.mod(i * .5698402910, 1); L = np.interp(t0, [4, 14, 26, 34, 42, 48, 54, 63], [.015, .016, .014, .0125, .0095, .0065, .0042, .0028]) * SIZE * rng.uniform(.8, 1.2, N); lay(t0, s0, L, L * rng.uniform(.62, .85, N), None, .00055, 1.0, spread=.045)
    for far in (0, 1):
        put = lambda t, s: (t - .35 * (s - 4), Se - s if far else s)
        for t, m, L, W, layer, band, lo, hi in ((17.2, 15, .056, .0205, 0, (.60, .80), 1.0, 7.4), (21.2, 17, .037, .0165, .0010, (.56, .82), 1.0, 7.5), (23.4, 19, .024, .0135, .0018, None, .9, 7.6)): s = np.linspace(lo, hi, m) + rng.uniform(-.05, .05, m); lay(*put(t + rng.uniform(-.05, .05, m), s), np.full(m, L * SIZE) * rng.uniform(.95, 1.05, m), np.full(m, W * SIZE), layer, .0009, .22, grey, band, .03, .05)
        m = 330; i = np.arange(m) + .5; s = .7 + 7.4 * np.mod(i * .5698402910, 1); lay(*put(23.2 + 8.2 * np.mod(i * .7548776662, 1), s), .0135 * SIZE * rng.uniform(.8, 1.2, m), .0092 * SIZE * rng.uniform(.8, 1.1, m), .0026, .0006, .7, None, None, .10, .05)
    f = np.array([(i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j) for i in range(6) for j in range(4)]); return *(np.concatenate(o) for o in out), (f[None] + np.arange(count)[:, None, None] * 35).reshape(-1, 4)
def down(p):
    """The feathered thighs: short feathers hanging over each other."""
    out = [[], [], [], []]; rng = np.random.default_rng(9); half = len(p) // 2; base = 0; f = np.array([(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(3) for j in range(2)])
    for q in (p[:half], p[half:]):
        lo, hi = q.min(0), q.max(0); c, e = (lo + hi) / 2, (hi - lo) / 2; n = 420; h = 1 - 2 * (np.arange(n) + .5) / n; a = np.arange(n) * 2.39996 + rng.uniform(-.2, .2, n); d = np.c_[np.sqrt(1 - h * h) * np.cos(a), h, np.sqrt(1 - h * h) * np.sin(a)]; root = c + d * e; side = np.cross(d, [0, 1, 0]); side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9; fall = np.cross(side, d); fall *= -np.sign(fall[:, 1:2]); fall = fall * .9 + [-.25, -.15, 0]
        for i, u in enumerate((0, .4, .8, 1)):
            for x in (-1, 0, 1): out[0].append(root + d * (.0002 + .0006 * u * u) + fall * u * .0070 + side * x * .0024 * (.6, 1, .8, .25)[i]); out[1].append(np.array([.150, .165, .195]) * (rng.uniform(.8, 1.15, (n, 1)) * (.85 + .2 * u))); out[2].append(np.tile([x * .5 + .5, u, 0], (n, 1)))
        out[3].append(f)
    k = [np.stack([np.stack(v[g * 12:g * 12 + 12], 1) for g in range(2)]).reshape(-1, 3) for v in out[:3]]; return (*k, (f[None] + np.arange(len(k[0]) // 12)[:, None, None] * 12).reshape(-1, 4))
TINT = np.array([.92, 1.02, 1.18])
def bars(c, u):
    """Dark flight feathers and the band at the end of the tail; every feather of the model has 45 points."""
    at = np.flatnonzero((u[:, 2] > .5) & (u[:, 2] < 1.5)); v = u[at, 1]; k = np.arange(len(at)) // 45; ink = np.array([.040, .044, .055]); band = lambda a, b: np.clip((v - a) / .06, 0, 1) * np.clip((b - v) / .06, 0, 1); d = np.where(k < 20, .88, band(.70, .95)); c[at] = c[at] * (1 - d[:, None]) + ink * d[:, None]; return c
def geometry(n):
    raw = open(os.path.join(DIR, 'bird', f'{n}.bin'), 'rb').read(); nv, nf = np.frombuffer(raw, 'u4', 2); o = 8; take = lambda k: np.frombuffer(raw, 'f4', nv * k, o).reshape(nv, k); p = take(3); o += nv * 12; c = take(3); o += nv * 12; u = take(4); o += nv * 16; f = np.frombuffer(raw, 'u4', nf * 3, o).reshape(-1, 3).astype(int)
    c = c.copy(); soft = u[:, 2] < 1.5; c[soft] *= TINT; c = bars(c, u); bony = np.flatnonzero(~soft); _, one, back = np.unique(np.round(np.c_[p[bony], c[bony]], 6), axis=0, return_index=True, return_inverse=True); weld = np.arange(nv); weld[bony] = bony[one[back.ravel()]]; f = weld[f]; thigh = ~soft & (np.abs(c - [.1529, .1746, .2122]).max(1) < .004); c[thigh] *= .44; legs = down(p[thigh]); cere = ~soft & (c.min(1) > .55); c[cere] *= .62; a = fledge(p, c, u); fv, fc, fu, fs = np.concatenate([a[0], legs[0]]), np.concatenate([a[1], legs[1]]), np.concatenate([a[2], legs[2]]), np.concatenate([a[3], np.full(len(legs[0]), .8)]); ff = np.concatenate([a[4], legs[3] + len(a[0])]); mat = np.where(u[:, 2] > 1.5, 1, 0); eye = (u[:, 2] > 1.5) & (((c[:, 0] > .4) & (c[:, 1] < .09) & (c[:, 2] < .02)) | (c.max(1) < .003)); mat[eye] = 2; v = np.concatenate([p, fv]); col = np.concatenate([c, fc]); spot = np.concatenate([np.c_[u[:, :2], u[:, 3]], fu]); spot[:nv][u[:, 2] < .5, 0] = .2
    return np.c_[v[:, 0], -v[:, 2], v[:, 1]].astype('f4'), nv, f, ff, mat, col, fs, spot

def pose(n, motion=None):
    old = bpy.data.objects.get('pigeon')
    if old: g = old.data; bpy.data.objects.remove(old); bpy.data.meshes.remove(g)
    v, nv, f, ff, mat, col, fs, spot = geometry(n)
    g = bpy.data.meshes.new('pigeon'); g.vertices.add(len(v)); g.vertices.foreach_set('co', v.ravel()); loops = np.concatenate([f.ravel(), (ff + nv).ravel()]); size = np.concatenate([np.full(len(f), 3), np.full(len(ff), 4)]); g.loops.add(len(loops)); g.loops.foreach_set('vertex_index', loops.astype('i4')); g.polygons.add(len(size)); g.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(size)[:-1]]).astype('i4'))
    for m in FEATHERS: g.materials.append(m)
    g.polygons.foreach_set('material_index', np.concatenate([mat[f[:, 0]], np.zeros(len(ff), int)]).astype('i4')); g.update(calc_edges=True); g.shade_smooth(); a = g.attributes.new('tone', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype('f4').ravel()); a = g.attributes.new('soft', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.r_[np.zeros(nv), fs].astype('f4')); a = g.attributes.new('spot', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', spot.astype('f4').ravel()); o = bpy.data.objects.new('pigeon', g); C.objects.link(o)
    if motion:
        before, after = motion
        velocity = (geometry(after)[0] - geometry(before)[0]) * .5
        o.shape_key_add(name='Basis')
        shutter = o.shape_key_add(name='Shutter')
        shutter.data.foreach_set('co', (v + velocity).ravel())
        shutter.slider_min = -1
        shutter.driver_add('value').driver.expression = 'frame - 1'
        o.cycles.use_deform_motion = True

def press(states):
    for c, state in zip('PLAY', states): LIT[c].set(*state)

# ---------- the camera and the pictures
cam = bpy.data.cameras.new('c'); q = bpy.data.objects.new('c', cam); C.objects.link(q); S.camera = q; q.location = P(*EYE); q.rotation_euler = (math.pi / 2, 0, 0); cam.lens = MM; cam.sensor_width = 36; cam.shift_x = (960 - AXIS[0]) / 1920; cam.shift_y = (AXIS[1] - 540) / 1920; cam.clip_start = .05; cam.dof.use_dof = True; cam.dof.focus_distance = .815; cam.dof.aperture_fstop = 2.8; cam.dof.aperture_blades = 0
def come(view):
    """Puts the lens over the keyboard; view 0 is the first camera and stays as it is."""
    if view: n = NEAR[view]; q.location = P(*n['eye']); d = P(*n['to']) - q.location; q.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.lens = n['mm']; cam.shift_x = cam.shift_y = 0; cam.dof.focus_distance = d.length; cam.dof.aperture_fstop = n['stop']; S.view_settings.exposure = .45; fill.location = P(n['eye'][0] + .16, .17, .20); fill.rotation_euler = (P(n['to'][0], .06, -.01) - fill.location).to_track_quat('-Z', 'Y').to_euler(); fill.data.energy = .75
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
for d in p.devices: d.use = d.type == 'METAL'
S.render.engine = 'CYCLES'; Y = S.cycles; Y.device = 'GPU'; Y.samples = N[1]; Y.use_adaptive_sampling = True; Y.adaptive_threshold = .012; Y.use_denoising = True; Y.denoiser = 'OPENIMAGEDENOISE'; Y.denoising_use_gpu = True; Y.max_bounces = 9; Y.transmission_bounces = 9; Y.transparent_max_bounces = 12; Y.diffuse_bounces = 3; Y.glossy_bounces = 4; Y.caustics_refractive = Y.caustics_reflective = False; Y.sample_clamp_indirect = 6; Y.sample_clamp_direct = 0; Y.seed = 7
V = S.view_settings; V.view_transform = 'AgX'; V.look = 'AgX - Medium High Contrast'; V.exposure = .0; r = S.render; r.film_transparent = not WHOLE; r.use_persistent_data = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.resolution_x = N[0]; r.resolution_y = round(N[0] * 9 / 16); r.resolution_percentage = 100
def region(b): r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x = b[0] / 1920, b[2] / 1920; r.border_min_y, r.border_max_y = 1 - b[3] / 1080, 1 - b[1] / 1080
def shoot(name): r.filepath = os.path.join(DIR, name); bpy.ops.render.render(write_still=True)
def seen(x, y, z): d = EYE[2] - z; k = MM / 36 * 1920 / d; return [AXIS[0] + (x - EYE[0]) * k, AXIS[1] - (y - EYE[1]) * k, d]
json.dump({'screen': [seen(*LID(x, v, .0006)) for x, v in SCREEN], 'bird': BIRD}, open(os.path.join(DIR, 'places.json'), 'w'))
T = json.load(open(os.path.join(DIR, 'bird', 'bird.json'))) if os.path.exists(os.path.join(DIR, 'bird', 'bird.json')) else None
if JOB == 'still':
    if len(N) > 6: region(N[3:7])
    n, view, k = T['frames'][N[2] if len(N) > 2 else 0]; come(view); pose(n); press(k); shoot(f"still-{N[2] if len(N) > 2 else 0}.png")
elif JOB == 'plate': press(T['frames'][-1][2]); shoot('room.png')
else:
    done = set()
    if JOB == 'bird': region(BIRD)
    if JOB == 'near':
        r.use_motion_blur = True
        r.motion_blur_shutter = 1
        S.frame_set(1)
    selected = set(N[4:])
    for i, (n, view, k) in enumerate(T['frames']):
        if selected and n not in selected: continue
        if n in done or (view > 0) != (JOB == 'near') or not N[2] <= n < N[3]: continue
        motion = None
        if view and 0 < i < len(T['frames']) - 1:
            prev, nxt = T['frames'][i - 1], T['frames'][i + 1]
            if prev[1] == view == nxt[1] and n not in (prev[0], nxt[0]):
                motion = prev[0], nxt[0]
        done.add(n); come(view); pose(n, motion); press(k); shoot(f"{JOB}/{n}.png")
