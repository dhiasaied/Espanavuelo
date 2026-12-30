"""The inside of our own car. Run: blender -b --factory-startup -P tools/cars/own/cabin.py -- OUT.glb
Nodes: `body` and its four doors with one mesh per material, `helm` (the steering wheel, turns round its own z), `charm` (hangs from the mirror), `cabin_far` (what is left of it all from more than 15 m).
Vertex colours hold the daylight that reaches each place through the windows, floor dark, dashboard bright; they multiply the colour of the material."""
import os, sys
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
import cabin_skin as skin, cabin_trim, cabin_dash, cabin_seats
from cabin_kit import *
from cabin_dash import HELM, TILT, SCREEN
from body_doors import HINGES

CHARM = cabin_trim.MIRROR + np.array([0, -.0335, .0045])
LOOK = dict(leather=((.030, .030, .032), .52, 0), fabric=((.07, .072, .076), .92, 0), carbon=((.032, .034, .036), .24, .38), headliner=((.40, .385, .355), .95, 0), carpet=((.022, .022, .024), 1, 0), dash_soft=((.034, .035, .038), .72, 0), dash_hard=((.03, .03, .032), .6, 0), wood=((.36, .215, .115), .45, 0), satin=((.60, .60, .59), .34, 1), steel=((.55, .55, .55), .3, 1), plastic_smooth=((.012, .012, .013), .28, 0), plastic_grain=((.028, .028, .030), .66, 0), rubber=((.012, .012, .012), .8, 0), gap=((.004, .004, .004), .9, 0), lens_clear=((.75, .74, .70), .3, 0), lens_red=((.32, .012, .01), .4, 0), screen=((.008, .008, .009), .15, 0), mirror_glass_in=((.8, .8, .8), .04, 1))


def charm(k):
    """A paving tile of the city, thumb high, of wood on a string."""
    n = 72; Q = even(oblong(.030, .030, .005, 6), n, True); k.solid('wood', put(slab(Q, .0046, .0011, 2), (0, -.062, -.0023)), node='charm'); P = [np.array([0, 0, 0.]), np.array([0, -.047, 0])]; k.solid('wood', tube(even(P, 6), oval(.0007, .0007, 6), up=(0, 0, 1)), node='charm')
    for s in (1, -1):
        V, F = [], []
        for q in range(4):
            c = np.array([np.cos(q * np.pi / 2), np.sin(q * np.pi / 2)]) * .0062; t = np.arange(14) / 14 * 2 * np.pi; F.append(tuple(range(len(V), len(V) + 14))[::s]); V += [(c[0] + np.cos(b) * .0036, c[1] - .062 + np.sin(b) * .0036, s * .00245) for b in t]
        k.add('gap', V, F, 'charm')


def far(k):
    """Seats, dashboard, wheel, roof edge and floor in one dark piece."""
    e = lambda w, h, d, at, rot=(0, 0, 0), n=1: k.solid('plastic_grain', put(box(w, h, d, min(w, h, d) * .42, n), at, rot), node='cabin_far')
    for s in (-1, 1):
        e(.50, .16, .56, (s * .37, .45, .08)); e(.47, .66, .14, (s * .37, .80, .41), (.30, 0, 0)); e(.26, .17, .10, (s * .37, 1.17, .53), (.25, 0, 0)); e(.24, .14, .10, (s * .37, 1.07, 1.45), (.3, 0, 0))
    e(1.36, .14, .55, (0, .42, .98)); e(1.36, .62, .14, (0, .74, 1.30), (.42, 0, 0)); e(1.64, .17, .42, (0, .87, -.80)); e(1.5, .05, .55, (0, .945, 1.65)); e(.22, .3, 1.1, (0, .42, -.1)); e(1.7, .03, 2.3, (0, .255, .1)); e(.38, .22, .02, SCREEN['at'], SCREEN['rot'])
    a = np.arange(28) / 28 * 2 * np.pi; k.solid('plastic_grain', put(tube(np.stack([np.sin(a) * .184, np.cos(a) * .184, a * 0], 1), oval(.015, .015, 6), up=(0, 0, 1), shut=True), HELM, (TILT, 0, 0)), node='cabin_far'); e(.32, .06, .02, tuple(HELM), (TILT, 0, 0))


def shell():
    """The body round the cabin with its windows open, only there to keep the daylight out."""
    z = np.linspace(-1.35, 2.2, 143); a = np.linspace(-.9, np.pi / 2, 70); A, Z = np.meshgrid(a, z); lo, hi = np.zeros(A.shape), np.full(A.shape, 1.6); at = lambda r: np.stack([np.cos(A) * r, .8 + np.sin(A) * r, Z], -1)
    for _ in range(26): m = (lo + hi) / 2; q = skin.F(at(m)) < 0; lo, hi = np.where(q, m, lo), np.where(q, hi, m)
    P = at(lo); F = quads(*A.shape); C = np.array([P.reshape(-1, 3)[f].mean(0) for f in F]); x, y, zc = C.T; f = zc - skin.sweep(zc) * np.minimum(1.25, x / skin.W) ** skin._power(zc); w = skin.wide(y, zc); up = y > .9
    pane = skin.outline(cabin_trim.PANES)(zc, y) < 0; side = pane & (w - x < .02) & up; ws = up & (f > -1.035) & (f < -.317) & (x < w - .083); bk = up & (f > 1.055) & (f < 1.95) & (x < w - .15); roof = up & (x < .51) & (zc > -.2) & (zc < .95) & (y > 1.33)
    return P.reshape(-1, 3), [q for q, o in zip(F, side | ws | bk | roof) if not o], [q for q, o in zip(F, roof | bk | (side & (zc > .42))) if o]


def mesh(name, V, F, uv=None, weld_=True):
    V = np.asarray(V, float); me = bpy.data.meshes.new(name); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], F)
    if uv is not None:
        l = me.uv_layers.new(name='UVMap'); i = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', i); l.data.foreach_set('uv', uv[i].ravel())
    if weld_:
        b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=2e-5); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-6); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(me); b.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=np.radians(42)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c, r, metal = LOOK[name]; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal; return m


def daylight(objects, samples=48):
    """Bakes what light the windows let in into the vertex colours."""
    V, F, T = shell(); walls, tint = mesh('walls', np.concatenate([V, V * (-1, 1, 1)]), F + [tuple(i + len(V) for i in f) for f in F]), mesh('tint', np.concatenate([V, V * (-1, 1, 1)]), T + [tuple(i + len(V) for i in f) for f in T])
    def plain(c, clear=False):
        m = bpy.data.materials.new('bake'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); s = t.nodes.new('ShaderNodeBsdfTransparent' if clear else 'ShaderNodeBsdfDiffuse'); s.inputs[0].default_value = (*c, 1); t.links.new(s.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs[0]); return m
    walls.data.materials.append(plain((.05,) * 3)); tint.data.materials.append(plain((.45,) * 3, True)); real = {o: o.data.materials[0] for o in objects}; S = bpy.context.scene
    for o in objects: o.data.materials[0] = plain([min(.8, max(.04, v)) for v in LOOK[real[o].name][0]]); o.data.color_attributes.new('Light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color_index = 0; o.data.color_attributes.render_color_index = 0
    w = S.world = bpy.data.worlds.new('sky'); w.use_nodes = True; t = w.node_tree; g, x, r = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeMapRange'); t.links.new(g.outputs['Generated'], x.inputs[0]); t.links.new(x.outputs[2], r.inputs[0]); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = -.06, .06, .32, 1; t.links.new(r.outputs[0], t.nodes['Background'].inputs[0])
    S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = samples; S.cycles.seed = 7; S.cycles.max_bounces = 4; S.cycles.use_denoising = False; S.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]; hidden = [o for o in S.objects if o.type == 'MESH' and o not in objects and o not in (walls, tint)]
    for o in hidden: o.hide_render = True
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    for o in objects:
        o.data.materials[0] = real[o]; me = o.data; L = np.empty(len(me.vertices) * 4); me.color_attributes['Light'].data.foreach_get('color', L); L = L.reshape(-1, 4)[:, 0]; E = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); n = np.bincount(E.ravel(), minlength=len(L)) + 1.
        for _ in range(4): L = (L + np.bincount(E[:, 0], L[E[:, 1]], len(L)) + np.bincount(E[:, 1], L[E[:, 0]], len(L))) / n
        L = np.clip(.06 + 1.25 * L, 0, 1) if real[o].name not in ('screen', 'mirror_glass_in') else np.ones(len(L)); me.color_attributes['Light'].data.foreach_set('color', np.stack([L, L, L, np.ones(len(L))], 1).ravel())
    for o in hidden: o.hide_render = False
    for o in (walls, tint): bpy.data.objects.remove(o)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True); k = Kit()
    for part in (cabin_trim, cabin_dash, cabin_seats): part.build(k)
    charm(k); far(k); nodes = {}; mats = {}; out = []
    for name, at, tilt in (('body', (0, 0, 0), 0), ('helm', HELM, TILT), ('charm', CHARM, 0), ('cabin_far', (0, 0, 0), 0)):
        n = nodes[name] = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(n); n.location = (at[0], -at[2], at[1]); n.rotation_euler = (tilt, 0, 0)
    pivots = {}
    for end, hinge in HINGES.items():
        for side, sign in (('l', -1), ('r', 1)):
            name = 'door_' + end + side
            x, y, z = pivots[name] = np.array(hinge) * (sign, 1, 1)
            n = nodes[name] = bpy.data.objects.new(name, None)
            bpy.context.scene.collection.objects.link(n)
            n.parent = nodes['body']
            n.location = (x, -z, y)
    for (node, mat), o in k.m.items():
        if mat not in mats: mats[mat] = material(mat)
        uv = np.concatenate(o['uv']) if mat in ('screen', 'mirror_glass_in') else None
        V = np.concatenate(o['v'])
        if node in pivots:
            V -= pivots[node]
        if node == 'body':
            at_skin = skin.F(V) > -.005
            if at_skin.any(): V[at_skin] = skin.inset(V[at_skin], .005)
        e = mesh(f'{node}_{mat}', V, o['f'], uv); e.data.materials.append(mats[mat]); e.parent = nodes[node]; out.append(e)
    bpy.context.view_layer.update(); return out


def main(path, samples=48):
    out = build(); near = [o for o in out if o.parent.name != 'cabin_far']; dark = [o for o in out if o.parent.name == 'cabin_far']
    if samples: daylight(near, samples); daylight(dark, samples)
    count = lambda L: sum(len(o.data.polygons) for o in L); print('CABIN', count(near), 'triangles in', len(near), 'meshes, far', count(dark)); print('PARTS', ' '.join(f'{o.name}:{len(o.data.polygons)}' for o in sorted(near, key=lambda o: -len(o.data.polygons))))
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=False, export_vertex_color='ACTIVE' if samples else 'NONE', export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; main(os.path.abspath(a[0]), int(a[1]) if len(a) > 1 else 48)
