import bpy
import json
from math import cos, sin, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def ambient(mesh):
    tree = BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons])
    samples = []
    for i in range(72):
        radius = sqrt((i + .5) / 72)
        samples.append(Vector((radius * cos(2.4 * i), radius * sin(2.4 * i), sqrt(1 - radius * radius))))

    def openness(vertex):
        start = vertex.co + vertex.normal * .001
        align = Vector((0, 0, 1)).rotation_difference(vertex.normal)
        shade = 0
        for ray in samples:
            distance = tree.ray_cast(start, align @ ray, .26)[3]
            if distance is not None:
                shade += (1 - distance / .26) ** 2
        return round(255 * (1 - shade / len(samples)))

    return openness


def parts(sex):
    """Pass headless samples to the in-memory garment cutter, never to the asset directory."""
    mesh = bpy.data.objects[f'GEO-body_{sex}_realistic'].data
    labels = mesh.attributes['.sculpt_face_set'].data
    vertices, triangles, indices, shade = [], [], {}, []
    openness = ambient(mesh)
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        group = labels[tri.polygon_index].value
        if group in (2, 3, 4, 5, 7, 8, 17, 22):
            continue
        points = [mesh.vertices[i].co for i in tri.vertices]
        corners = []
        for i, p in zip(tri.vertices, points):
            if i not in indices:
                indices[i] = len(vertices)
                shade.append(openness(mesh.vertices[i]))
                vertices.append([round(x, 6) for x in (p.x, p.z, p.y)])
            corners.append(indices[i])
        triangles.append([group, *reversed(corners)])
    return [vertices, triangles, shade]


for sex in ['female', 'male']:
    print('SWIM:' + json.dumps(parts(sex), separators=(',', ':')))
