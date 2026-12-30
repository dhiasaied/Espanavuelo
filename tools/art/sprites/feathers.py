"""Four loose feathers of a town pigeon for src/pigeon/down.js, tip upwards: pale, so that the game can give each its own grey.
blender -b --factory-startup --python-exit-code 1 -P tools/art/sprites/feathers.py -- feathers.png 128"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import studio
from mathutils import Vector


def skin(name, colour):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (*colour, 1)
    s.inputs['Roughness'].default_value = .75
    return m


def strands(name, lines, thick, material):
    """Many thin threads in one object. lines: lists of (point, thickness from 0 to 1)."""
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution = '3D', thick, 1
    for line in lines:
        s = c.splines.new('POLY')
        s.points.add(len(line) - 1)
        for q, (p, r) in zip(s.points, line):
            q.co, q.radius = (*p, 1), r
    c.materials.append(material)
    o = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(o)
    return o


def feather(seed, wide, lean, tip, tints):
    """A shaft, barbs that lie close together along both sides, splits here and there, and down at the foot."""
    rnd = random.Random(seed)
    pale, dark, quill, down = tints
    shaft = lambda t: Vector((lean * (t * t - .5) * .3, -.94 + 1.56 * t, .04 * math.sin(t * 3)))
    parts = [strands('shaft', [[(shaft(i / 24), 1 - .8 * i / 24) for i in range(25)]], .02, quill)]
    vane, band, fluff = [], [], []
    for side in (-1, 1):
        split = [rnd.uniform(.35, .9) for _ in range(2)]
        for i in range(150):
            t = .2 + .795 * i / 149
            shape = (math.sin(min(1, (t - .1) / .62) * math.pi / 2) ** .8) * (1 - max(0, (t - .62) / .4) ** 2.3) ** .5 if t < 1.02 else 0
            long = wide * (1.42 if side > 0 else 1.05) * shape + .02
            rise = .52 + .5 * t + sum(.16 * math.exp(-((t - s) / .012) ** 2) for s in split)
            at, bend = shaft(t), rnd.uniform(-.02, .02)
            line = []
            for k in range(7):
                u = k / 6
                line.append((at + Vector((side * long * u * math.cos(rise * (1 - .25 * u)), long * u * math.sin(rise) + bend * u * u, .03 * math.sin(u * 2.4) + .012 * (i % 2))), 1 - .45 * u))
            (band if tip and t > tip else vane).append(line)
        for i in range(46):
            t = .07 + .2 * i / 45
            at, a, long = shaft(t), rnd.uniform(-.5, .75), rnd.uniform(.12, .3) * (.6 + 2 * t)
            p, line = at.copy(), [(at, 1)]
            for k in range(7):
                a += rnd.uniform(-.55, .55)
                p = p + Vector((side * math.cos(a), math.sin(a), rnd.uniform(-.3, .3))) * long / 7
                line.append((p.copy(), .8 - .09 * k))
            fluff.append(line)
    parts += [strands('vane', vane, .0085, pale), strands('down', fluff, .0052, down)]
    if band:
        parts.append(strands('band', band, .0085, dark))
    return parts


out, size = studio.arguments()
size = int(size)
scene = studio.studio(size, 128)
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.94, .97, 1, 1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = .75
studio.sun((-.5, .5, .75), 1.7, .3)
quill, down = skin('quill', (.8, .76, .66)), skin('down', (.93, .93, .92))
pale, blue, dark, brown = skin('pale', (.92, .93, .95)), skin('blue', (.66, .7, .78)), skin('dark', (.2, .21, .25)), skin('brown', (.78, .7, .63))
row = []
for seed, wide, lean, tip, tints in ((1, .3, .5, 0, (pale, dark, quill, down)), (2, .27, -.9, .8, (blue, dark, quill, down)), (3, .36, .9, 0, (blue, dark, quill, down)), (4, .31, -.4, .68, (brown, dark, quill, down))):
    parts = feather(seed, wide, lean, tip, tints)
    shot = studio.clear(studio.photographed(), .8)
    shot[..., :3] = studio.srgb(shot[..., :3])
    row.append(shot)
    for o in parts:
        bpy.data.objects.remove(o)
studio.sheet([row], out)
