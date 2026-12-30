"""Puffs of smoke for src/drive/smoke.js: eight clouds, each lit from six sides in turn, so that the game can light them from anywhere.
Rows 1 and 2: light from the right, from the left and from above (red, green, blue). Rows 3 and 4: from below, from the eye and from behind. Rows 5 and 6: the root of how much smoke stands in the way.
blender -b --factory-startup --python-exit-code 1 -P tools/art/sprites/puffs.py -- smoke.png 128"""
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import openvdb
import studio

N, PUFFS, THICK, FILL = 112, 8, 7., .775
SIDES = {(1, 0, 0): .52, (-1, 0, 0): .52, (0, 1, 0): .53, (0, -1, 0): .51, (0, 0, 1): .65, (0, 0, -1): .37}


def lattice(rnd, n):
    """A cube of numbers that is read smoothly anywhere and goes on for ever."""
    g = rnd.random((n, n, n))

    def at(p):
        i = np.floor(p).astype(int)
        f = p - i
        f = f * f * (3 - 2 * f)
        out = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    w = (f[0] if a else 1 - f[0]) * (f[1] if b else 1 - f[1]) * (f[2] if c else 1 - f[2])
                    out = out + w * g[(i[0] + a) % n, (i[1] + b) % n, (i[2] + c) % n]
        return out
    return at


def cloud(seed):
    """How thick the smoke is at N x N x N places: balls that run into one another, eaten away from outside by lumps, each made of smaller ones."""
    rnd = np.random.default_rng(seed)
    noise = lattice(rnd, 32)
    line = ((np.arange(N) + .5) / N * 2 - 1) * FILL
    p = np.stack(np.meshgrid(line, line, line, indexing='ij'))
    swirl = np.stack([noise(p * 2.1 + k * 9.7) - .5 for k in range(3)])
    q = p + swirl * .34
    near = np.zeros((N, N, N))
    for i in range(12):
        way = rnd.normal(size=3)
        way /= np.linalg.norm(way)
        at = way * (rnd.uniform(.2, .5) if i else 0)
        size = rnd.uniform(.22, .4) if i else .46
        near += np.clip(1 - ((q - at[:, None, None, None]) ** 2).sum(0) / size ** 2 * .42, 0, None) ** 3
    billow = sum(np.abs(noise(q * f + 3.1 * k) * 2 - 1) * w for k, (f, w) in enumerate(((3.4, .5), (7.1, .27), (14.6, .15), (29., .08))))
    body = np.clip(near * .62, 0, 1)
    body = body * body * (3 - 2 * body)
    return np.clip((body * 1.3 - billow * 1.55 + .04) * 1.5, 0, 1) * np.clip((.97 - np.sqrt((p ** 2).sum(0)) / FILL) * 9, 0, 1)


def softened(picture, reach=1.3):
    """Evens out the grain that Cycles leaves. Light in smoke changes slowly, so nothing is lost."""
    r = np.arange(-4, 5)
    w = np.exp(-(r / reach) ** 2 / 2)
    for axis in (-1, -2):
        picture = sum(np.roll(picture, k, axis) * v for k, v in zip(r, w / w.sum()))
    return picture


def smoke():
    """White smoke that hands light on from grain to grain."""
    m = bpy.data.materials.new('smoke')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out, puff = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeVolumePrincipled')
    puff.inputs['Color'].default_value = (.93, .93, .93, 1)
    puff.inputs['Density'].default_value = THICK
    puff.inputs['Anisotropy'].default_value = .15
    t.links.new(puff.outputs[0], out.inputs['Volume'])
    return m


out, size = studio.arguments()
size = int(size)
scene = studio.studio(size, 160)
scene.cycles.volume_bounces = 6
scene.cycles.max_bounces = 8
lights = {way: studio.sun(way, 4) for way in SIDES}
skin, shots, bodies = smoke(), {way: [] for way in SIDES}, []
with tempfile.TemporaryDirectory() as d:
    for c in range(PUFFS):
        D = cloud(21 + c * 7)
        grid = openvdb.FloatGrid()
        grid.copyFromArray(D.astype(np.float32), tolerance=1e-3)
        grid.name, grid.gridClass = 'density', openvdb.GridClass.FOG_VOLUME
        grid.transform = openvdb.createLinearTransform(voxelSize=2 / N)
        file = os.path.join(d, f'{c}.vdb')
        openvdb.write(file, grids=[grid])
        volume = bpy.data.volumes.new('puff')
        volume.filepath = file
        volume.materials.append(skin)
        o = bpy.data.objects.new('puff', volume)
        o.location = (-1 + 1 / N,) * 3
        scene.collection.objects.link(o)
        for way in SIDES:
            for w, light in lights.items():
                light.hide_render = w != way
            shots[way].append(studio.photographed())
        bpy.data.objects.remove(o)
        thick = D.sum(2).T[::-1]
        k = N // size if N >= size else 1
        at = (np.arange(size) + .5) / size * N - .5
        i = np.clip(np.floor(at).astype(int), 0, N - 2)
        f = np.clip(at - i, 0, 1)
        rows = thick[i] * (1 - f)[:, None] + thick[i + 1] * f[:, None]
        thick = rows[:, i] * (1 - f) + rows[:, i + 1] * f
        bodies.append(thick / thick.max())
weight = np.stack(bodies)
lit = {}
for way, mean in SIDES.items():
    v = np.stack([(s[..., :3].mean(-1), s[..., 3]) for s in shots[way]], 1)
    light, solid = softened(v[0]), softened(v[1])
    level = (light * weight).sum() / (solid * weight).sum()
    lit[way] = np.clip((light * mean / level + .03 * .9) / (solid + .03), 0, 1)
print(f'sheet smoke: {(weight > .01).mean():.3f} covered, {weight.mean():.3f} thick on average')
keys, one = list(SIDES), np.ones((size, size))
tiles = [[np.stack([lit[keys[a]][c], lit[keys[a + 1]][c], lit[keys[a + 2]][c], one], -1) for c in range(PUFFS)] for a in (0, 3)]
tiles.append([np.stack([np.sqrt(weight[c])] * 3 + [one], -1) for c in range(PUFFS)])
studio.sheet([part[r * 4:r * 4 + 4] for part in tiles for r in range(2)], out)
