"""What the model scripts share: shapes, colours, shade in the corners, and the GLB they all end up in.
Everything is given in the axes of the game: metres, x to the right, y up, the front towards -z. Blender's own axes appear only in to_blender and to_game."""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree


def arguments():
    """What stands after -- on the command line."""
    return sys.argv[sys.argv.index('--') + 1:]


def to_blender(p):
    return Vector((p[0], -p[2], p[1]))


def to_game(p):
    return Vector((p[0], p[2], -p[1]))


def empty_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def linear(colour):
    """An sRGB hex colour as linear red, green and blue."""
    parts = [(colour >> s & 255) / 255 for s in (16, 8, 0)]
    return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in parts]


def mixed(a, b, t):
    return [p + (q - p) * t for p, q in zip(a, b)]


def solid(points, faces, colour=0xffffff, surface='painted'):
    """A mesh from points and faces in game axes, all in one colour."""
    mesh = bpy.data.meshes.new('part')
    mesh.from_pydata([to_blender(p) for p in points], [], faces)
    mesh.validate()
    o = bpy.data.objects.new('part', mesh)
    bpy.context.scene.collection.objects.link(o)
    if surface not in bpy.data.materials:
        bpy.data.materials.new(surface)
    mesh.materials.append(bpy.data.materials[surface])
    mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    mesh.color_attributes.active_color_index = 0
    mesh.uv_layers.new(name='UVMap')
    return paint(o, colour)


def edited(o, change):
    """Runs change(bmesh) on the mesh of o."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    change(bm)
    bm.normal_update()
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    return o


def paint(o, colour, vary=0.):
    """Colours every corner. colour: an sRGB hex, or a function of a point and its normal that gives linear red, green and blue. vary: how much it wanders in light and dark."""
    plain = None if callable(colour) else linear(colour)
    layer = o.data.color_attributes['Color'].data
    for v in o.data.vertices:
        p, n = to_game(v.co), to_game(v.normal)
        c = plain or colour(p, n)
        k = 1 + vary * noise.noise(p * 90) + vary * .5 * noise.noise(p * 260)
        layer[v.index].color = (*[max(0, q * k) for q in c], 1)
    return o


def moved(o, at=(0, 0, 0), turn=(0, 0, 0), size=(1, 1, 1)):
    """Scales, turns (radians round x, then y, then z of the game) and moves a part."""
    m = Matrix.Translation(Vector(at)) @ Matrix.Rotation(turn[0], 4, 'X') @ Matrix.Rotation(turn[1], 4, 'Y') @ Matrix.Rotation(turn[2], 4, 'Z') @ Matrix.Diagonal((*size, 1))
    for v in o.data.vertices:
        v.co = to_blender(m @ to_game(v.co))
    if m.determinant() < 0:
        o.data.flip_normals()
    o.data.update()
    return o


def box(w, h, d, colour, at=(0, 0, 0), turn=(0, 0, 0), bevel=0., segments=2, cuts=0, surface='painted'):
    """A box round its middle. bevel: metres; cuts: how often its long side is divided."""
    x, y, z = w / 2, h / 2, d / 2
    points = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    o = solid(points, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], colour, surface)

    def change(bm):
        if cuts:
            axis = max(range(3), key=(w, h, d).__getitem__)
            long = [e for e in bm.edges if abs((to_game(e.verts[0].co) - to_game(e.verts[1].co))[axis]) > 1e-6]
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=cuts, use_grid_fill=True)
        if bevel:
            sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .5]
            bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=segments, profile=.5, affect='EDGES', clamp_overlap=True)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return moved(paint(edited(o, change), colour), at, turn)


def ball(r, colour, at=(0, 0, 0), size=(1, 1, 1), turn=(0, 0, 0), detail=2, surface='painted'):
    """An icosphere: 20 triangles at detail 1, four times as many with each step."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=r)
    bm.verts.ensure_lookup_table()
    points, faces = [to_game(v.co) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return moved(solid(points, faces, colour, surface), at, turn, size)


def net(rows, colour, around=False, caps=False, surface='painted', uv=None):
    """A skin over rows of points. around: the last point of each row meets the first; caps: both ends are closed. uv(row, column): metres on the surface."""
    m, n = len(rows), len(rows[0])
    points = [p for row in rows for p in row]
    wide = n if around else n - 1
    faces = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(wide)]
    if caps:
        faces += [tuple(reversed(range(n))), tuple((m - 1) * n + j for j in range(n))]
    o = solid(points, faces, colour, surface)
    if uv:
        layer = o.data.uv_layers['UVMap'].data
        for f in o.data.polygons:
            across = [o.data.loops[k].vertex_index % n for k in f.loop_indices]
            seam = around and max(across) - min(across) > 1
            for k in f.loop_indices:
                i, j = divmod(o.data.loops[k].vertex_index, n)
                layer[k].uv = uv(i, n if seam and j == 0 else j)
    return o


def facing(o, way):
    """Turns the skin round if most of it looks away from `way`."""
    if sum((to_game(f.normal) * f.area for f in o.data.polygons), Vector()).dot(Vector(way)) < 0:
        o.data.flip_normals()
        o.data.update()
    return o


def turned(line, colour, n=16, at=(0, 0, 0), turn=(0, 0, 0), surface='painted'):
    """A line of (radius, height), from below upwards, turned round the y axis."""
    rows = [[(max(r, 1e-5) * math.cos(-j / n * math.tau), y, max(r, 1e-5) * math.sin(-j / n * math.tau)) for j in range(n)] for r, y in line]
    o = net(rows, colour, around=True, caps=True, surface=surface)
    edited(o, lambda bm: (bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5), bmesh.ops.recalc_face_normals(bm, faces=bm.faces)))
    return moved(paint(o, colour), at, turn)


def rod(r0, r1, h, colour, n=12, at=(0, 0, 0), turn=(0, 0, 0), bevel=0., surface='painted'):
    """A cylinder or cone round its middle, r0 below and r1 above."""
    b = min(bevel, h / 2)
    line = [(r0, -h / 2), (r1, h / 2)] if not b else [(r0 - b, -h / 2), (r0, -h / 2 + b), (r1, h / 2 - b), (r1 - b, h / 2)]
    return turned(line, colour, n, at, turn, surface)


def smooth_path(points, steps):
    """Points along a soft curve through the given ones."""
    P = [Vector(p) for p in points]
    P = [P[0] * 2 - P[1], *P, P[-1] * 2 - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        for k in range(steps):
            t = k / steps
            a, b, c, d = P[i - 1:i + 3]
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return [*out, P[-2]]


def tube(points, r, colour, n=8, steps=4, section=None, flat=1., surface='painted'):
    """A tube along a soft curve. r: metres, or a function of the way along (0 to 1); section(angle): a factor for the outline; flat: its thickness over its width."""
    path = smooth_path(points, steps)
    width = r if callable(r) else lambda u: r
    side = None
    rows = []
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        side = (side - d * side.dot(d)).normalized() if side else d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))).normalized()
        up = side.cross(d)
        size = width(i / (len(path) - 1))
        rows.append([p + (side * math.cos(a) + up * math.sin(a) * flat) * size * (section(a) if section else 1) for a in (j / n * math.tau for j in range(n))])
    o = net(rows, colour, around=True, caps=True, surface=surface)
    edited(o, lambda bm: bmesh.ops.recalc_face_normals(bm, faces=bm.faces))
    return paint(o, colour)


def ring(r, thick, colour, at=(0, 0, 0), turn=(0, 0, 0), n=20, m=8, size=(1, 1, 1), surface='painted'):
    """A torus that lies flat."""
    rows = [[((r + thick * math.cos(b)) * math.cos(a), thick * math.sin(b), (r + thick * math.cos(b)) * math.sin(a)) for b in (j / m * math.tau for j in range(m))] for a in (i / n * math.tau for i in range(n))]
    o = net([*rows, rows[0]], colour, around=True, surface=surface)
    edited(o, lambda bm: (bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6), bmesh.ops.recalc_face_normals(bm, faces=bm.faces)))
    return moved(paint(o, colour), at, turn, size)


def roughened(o, depth, scale, seed=0.):
    """Pushes the skin in and out by up to `depth` metres in lumps of about `scale` metres."""
    push = [v.normal * noise.noise(to_game(v.co) / scale + Vector((seed * 7.1, seed * 3.7, seed))) * depth for v in o.data.vertices]
    for v, p in zip(o.data.vertices, push):
        v.co += p
    o.data.update()
    return o


def joined(parts, name):
    """One object out of many. Parts of the same surface become one piece of the model."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = name
    return o


def thinned(o, most):
    """Lets go of triangles until at most `most` are left."""
    now = triangles(o)
    if now > most:
        m = o.modifiers.new('thin', 'DECIMATE')
        m.ratio = most / now * .99
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def triangles(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)


def shaded(o, reach, strength=.75, floor=None, rays=48):
    """Darkens the colours where little of the sky is seen within `reach` metres. floor: height of the ground, if there is one."""
    tree = BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
    rnd = random.Random(3)
    ways = []
    for i in range(rays):
        z = 1 - (i + .5) / rays
        a = i * 2.399963 + rnd.random() * .3
        ways.append(Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z)))
    layer = o.data.color_attributes['Color'].data
    for v in o.data.vertices:
        n = v.normal
        turn = n.to_track_quat('Z', 'Y')
        start = v.co + n * min(reach * .02, .002)
        dark = full = 0.
        for w in ways:
            d = turn @ w
            full += w.z
            hit = tree.ray_cast(start, d, reach)[3]
            if floor is not None and d.z < -1e-3:
                low = (start.z - floor) / -d.z
                hit = min(hit, low) if hit is not None else low
            if hit is not None and hit < reach:
                dark += w.z * (1 - hit / reach) ** .5
        k = 1 - strength * dark / full
        c = layer[v.index].color
        layer[v.index].color = (c[0] * k, c[1] * k, c[2] * k, 1)
    return o


def flat(o, shades):
    """Gives every face one colour out of at most `shades`, chosen to lie close to what was there. The crowd draws what people hold from a small sheet of flat patches (src/people/crowd.js)."""
    mesh = o.data
    old = np.array([c.color[:3] for c in mesh.color_attributes['Color'].data])
    faces = np.array([old[list(f.vertices)].mean(0) for f in mesh.polygons])
    area = np.array([f.area for f in mesh.polygons]) ** .5
    seen = np.sqrt(faces)
    pick = [int(area.argmax())]
    while len(pick) < min(shades, len(seen)):
        far = np.min([((seen - seen[i]) ** 2).sum(1) for i in pick], 0) * area
        if far.max() <= 0:
            break
        pick.append(int(far.argmax()))
    centre = seen[pick]
    for _ in range(24):
        which = ((seen[:, None] - centre[None]) ** 2).sum(2).argmin(1)
        centre = np.array([np.average(seen[which == i], 0, area[which == i]) if (which == i).any() else c for i, c in enumerate(centre)])
    mesh.color_attributes.remove(mesh.color_attributes['Color'])
    layer = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
    mesh.color_attributes.active_color_index = 0
    for f, i in zip(mesh.polygons, which):
        for k in f.loop_indices:
            layer.data[k].color = (*centre[i] ** 2, 1)
    return o


def mapped(o, slide=(0, 0)):
    """Lays the texture on from the side each face looks to, one unit of uv to the metre."""
    layer = o.data.uv_layers['UVMap'].data
    for f in o.data.polygons:
        n = to_game(f.normal)
        for k in f.loop_indices:
            p = to_game(o.data.vertices[o.data.loops[k].vertex_index].co)
            if abs(n.y) >= max(abs(n.x), abs(n.z)) * .6:
                uv = (p.x, -p.z)
            elif abs(n.x) > abs(n.z):
                uv = (-p.z, p.y)
            else:
                uv = (p.x, p.y)
            layer[k].uv = (uv[0] + slide[0], uv[1] + slide[1])
    return o


def finished(o, sharp=40):
    """Soft normals, but hard ones across edges sharper than `sharp` degrees. Large faces stay flat between their bevels."""
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(sharp))
    m = o.modifiers.new('flat', 'WEIGHTED_NORMAL')
    m.keep_sharp = True
    return o


def save(models, path):
    """Writes the models into one GLB, each under its own name."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in models:
        o.select_set(True)
        print(f'model {o.name}: {triangles(o)} triangles')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_normals=True, export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_animations=False)
