"""What flies in src/play/fx.js: three shards of glazed tile and a slip of paper, each turning over once in eight pictures, and a spark that burns down in eight.
Grey: the game gives each its colour, and a value of 0.8 leaves that colour as it is.
blender -b --factory-startup --python-exit-code 1 -P tools/art/sprites/shards.py -- shards.png 64"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
import numpy as np
import studio
from mathutils import Matrix, Vector

TURNS, PLAIN = 8, .8


def skin(name, colour, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (colour, colour, colour, 1)
    s.inputs['Roughness'].default_value = rough
    return m


def piece(outline, thick, face, body, bend=0.):
    """A flat piece with a glazed face and a raw edge and back."""
    bm = bmesh.new()
    top, low = ([bm.verts.new((x, y, z)) for x, y in outline] for z in (thick / 2, -thick / 2))
    n = len(outline)
    bm.faces.new(top).material_index = 0
    bm.faces.new(low[::-1]).material_index = 1
    for i in range(n):
        bm.faces.new((low[i], low[(i + 1) % n], top[(i + 1) % n], top[i])).material_index = 1
    if bend:
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .5], cuts=6, use_grid_fill=True)
        for v in bm.verts:
            v.co.z += math.sin(v.co.x * 2.4) * bend + v.co.y ** 2 * bend * .6
    else:
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges if any(f.material_index == 0 for f in e.link_faces)], offset=thick * .22, segments=2, affect='EDGES', material=0)
    mesh = bpy.data.meshes.new('piece')
    bm.to_mesh(mesh)
    bm.free()
    for m in (face, body):
        mesh.materials.append(m)
    o = bpy.data.objects.new('piece', mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def broken(seed, corners):
    """The outline of a shard: no two sides alike, one of them the old straight edge of the tile."""
    rnd = random.Random(seed)
    turns = sorted((i + rnd.uniform(-.32, .32)) / corners * math.tau for i in range(corners))
    return [(math.cos(a) * r, math.sin(a) * r) for a, r in ((a, rnd.uniform(.52, .86)) for a in turns)]


def spark(size, age):
    """A drop of glowing steel with a short star round it. It shrinks and loses its rays."""
    line = (np.arange(size) + .5) / size * 2 - 1
    x, y = np.meshgrid(line, line)
    r = np.hypot(x, y)
    core, ray = .5 * (1 - .55 * age), .95 * (1 - .8 * age)
    glow = np.exp(-(r / core * 1.55) ** 2) + .35 * np.clip(1 - r / .98, 0, 1) ** 2 * (1 - .6 * age)
    star = sum(np.exp(-(np.abs(a) / .045) ** 1.4) * np.clip(1 - np.abs(b) / ray, 0, 1) ** 2 for a, b in ((x, y), (y, x))) * .55 * (1 - age)
    alpha = np.clip(glow + star, 0, 1) * np.clip((1 - r) * 8, 0, 1)
    return np.stack([np.full_like(r, PLAIN)] * 3 + [alpha], -1)


out, size = studio.arguments()
size = int(size)
scene = studio.studio(size, 96)
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = .62
studio.sun((-.45, .75, .6), 2.6, .12)
glaze, clay, paper = skin('glaze', .74, .12), skin('clay', .5, .9), skin('paper', .8, .8)
pieces = [piece(broken(3, 5), .17, glaze, clay), piece(broken(8, 4), .15, glaze, clay), piece(broken(14, 6), .16, glaze, clay),
          piece([(-.72, -.42), (.72, -.42), (.72, .42), (-.72, .42)], .012, paper, paper, .16)]
ways = [Vector((.8, .55, .25)), Vector((.3, 1, -.35)), Vector((1, -.25, .4)), Vector((.9, .35, .2))]
rows = []
for o, way in zip(pieces, ways):
    row = []
    for p in pieces:
        p.hide_render = p is not o
    for i in range(TURNS):
        o.matrix_world = Matrix.Rotation(i / TURNS * math.tau + .35, 4, way) @ Matrix.Rotation(.3, 4, 'X')
        shot = studio.clear(studio.photographed(), PLAIN)
        grey = shot[..., :3].mean(-1, keepdims=True)
        row.append(np.concatenate([np.repeat(grey, 3, -1), shot[..., 3:]], -1))
    seen = np.concatenate([q[..., 0][q[..., 3] > .5] for q in row])
    for q in row:
        q[..., :3] = np.clip(q[..., :3] * PLAIN / seen.mean(), .12, 1)
    rows.append(row)
rows.append([spark(size, i / (TURNS - 1)) for i in range(TURNS)])
studio.sheet(rows, out)
