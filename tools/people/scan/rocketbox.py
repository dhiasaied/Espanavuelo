"""Blender, headless: writes one Rocketbox person as plain numbers. blender -b -P rocketbox.py -- <p.fbx> <folder out>. Units: metres, z up, the face looks to -y, as Blender gives them."""
import bpy, sys, json, os
import numpy as np
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
meta = {'bones': [], 'meshes': []}
for b in arm.data.bones:
    m = arm.matrix_world @ b.matrix_local
    meta['bones'].append({'name': b.name, 'parent': b.parent.name if b.parent else None, 'm': [round(x, 7) for r in m for x in r]})
index = {b['name']: i for i, b in enumerate(meta['bones'])}
for n, o in enumerate(x for x in bpy.data.objects if x.type == 'MESH'):
    me, M = o.data, np.array(o.matrix_world)
    me.calc_loop_triangles()
    def place(co):
        return (co @ M[:3, :3].T + M[:3, 3]).astype(np.float32)
    def read(points):
        a = np.empty(len(me.vertices) * 3, np.float32); points.foreach_get('co', a); return a.reshape(-1, 3)
    base = place(read(me.vertices)); base.tofile(f'{out}/{n}.pos')
    poly = np.array([[len(p.vertices), p.material_index] for p in me.polygons], np.int32); poly.tofile(f'{out}/{n}.poly')
    loops = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', loops); loops.tofile(f'{out}/{n}.loop')
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv.tofile(f'{out}/{n}.uv')
    w = np.zeros((len(me.vertices), 8), np.float32)
    names = [g.name for g in o.vertex_groups]
    for v in me.vertices:
        g = sorted(((x.weight, index.get(names[x.group], 0)) for x in v.groups), reverse=True)[:4]; s = sum(x[0] for x in g) or 1
        for k, (a, b) in enumerate(g): w[v.index, k] = b; w[v.index, 4 + k] = a / s
    w.tofile(f'{out}/{n}.skin')
    keys = []
    if me.shape_keys:
        ref = place(read(me.shape_keys.key_blocks[0].data)); L = []
        for k in me.shape_keys.key_blocks[1:]:
            d = place(read(k.data)) - ref
            if k.name[:3] in ('AA_', 'AK_'): keys.append(k.name); L.append(d)
        np.array(L, np.float32).tofile(f'{out}/{n}.keys')
    meta['meshes'].append({'name': o.name, 'materials': [m.name if m else '' for m in me.materials], 'verts': len(me.vertices), 'polys': len(me.polygons), 'keys': keys})
json.dump(meta, open(f'{out}/meta.json', 'w'))
