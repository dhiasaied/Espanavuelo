"""People of the Microsoft Rocketbox library (MIT) for the motion bench: whole body on the bones of src/people/pose.js, arms hanging, movements of the face as differences.
Blender -b -P tools/people/scan/motion-people.py -- Female_Adult_05 Medical_Male_01
RAW=AU_12_LipCornerPuller,... keeps these keys of the library as they are, for trying recipes."""
import json
import os
import pathlib
import re
import sys

import bpy
import numpy as np

LAB = pathlib.Path('/Users/jans-agent/Code/bicing-bcn/work/faces-lab')
OUT = LAB / 'out/motion'
BONES = ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR']
TRUNK = {'Pelvis': 0, 'Spine': 1, 'Spine1': 2, 'Spine2': 3, 'Neck': 4, 'Head': 5}
LIMB = ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0']
HANGING = {'arm': (.054, -.2336, .0048), 'fore': (.0304, -.2122, -.0529), 'hand': (.0063, -.0908, -.0165)}
FIRST_FINGER = 30
MOVES = json.loads((pathlib.Path(__file__).parent / 'rocketbox-moves.json').read_text())
WHOLE = {'jawForward', 'jawLeft', 'jawOpen', 'jawRight', 'mouthClose', 'mouthFunnel', 'mouthLeft', 'mouthPucker', 'mouthRight', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper'}


def turned(v):
    """From Blender (left +x, face -y, z up) to the game (left -x, face -z, y up)."""
    return np.stack([-v[..., 0], v[..., 2], v[..., 1]], -1)


def bone_of(name):
    """Bone of pose.js, or of the fingers and eyes behind it, for a bone of the library."""
    short = name.replace('Bip01 ', '').replace('Bip01', 'Pelvis')
    if short in TRUNK:
        return TRUNK[short]
    if short in ('LEye', 'REye'):
        return 28 + (short == 'REye')
    side = re.match(r'([LR]) (.*)', short)
    if not side:
        return 5
    right, part = side[1] == 'R', side[2]
    if part in LIMB:
        i = LIMB.index(part)
        return (6 + 4 * right + i) if i < 4 else (14 + 4 * right + i - 4)
    finger = re.match(r'Finger(\d)(\d?)', part)
    if finger and finger[1] != '0':
        return FIRST_FINGER + 8 * right + 2 * (int(finger[1]) - 1) + (finger[2] != '')
    return 9 + 4 * right if finger else 5


def swing(a, b):
    """Smallest turn that brings direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    c, x = a @ b, np.cross(a, b)
    k = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def pairs(p, upper, lower, near):
    """Each point of `upper` with the nearest of `lower`, if it is nearer than `near`."""
    out = []
    for i in upper:
        d = np.linalg.norm(p[lower] - p[i], axis=1)
        if len(d) and d.min() < near:
            out.append((i, lower[d.argmin()]))
    return out


def gaps(base, shapes):
    """Millimetres by which every shape opens (+) or shuts (-) lips and lids, for fit() of src/people/head/shapes.js."""
    up = lambda d, found: float(np.mean([d[i][1] - d[j][1] for i, j in found]) * 1000)
    jaw = -shapes['jawOpen'][:, 1]
    mouth = (np.abs(base[:, 0]) < .022) & (np.linalg.norm(shapes['mouthClose'], axis=1) + np.linalg.norm(shapes['mouthRollUpper'], axis=1) + np.linalg.norm(shapes['mouthRollLower'], axis=1) > .001)
    lips = pairs(base, np.where(mouth & (jaw < .006))[0], np.where(mouth & (jaw > .018))[0], .004)
    lids = []
    for side in ('_L', '_R'):
        d = shapes['eyeBlink' + side]
        lids.append(pairs(base + d, np.where(-d[:, 1] > .004)[0], np.where((np.linalg.norm(d, axis=1) < .003) & (np.linalg.norm(shapes['eyeSquint' + side], axis=1) > .0002))[0], .0025))
    print('PAIRS lips', len(lips), 'lids', [len(q) for q in lids])
    own = [np.mean([base[i][1] - base[j][1] for i, j in q]) * 1000 - np.mean([(base + shapes['eyeBlink' + side])[i][1] - (base + shapes['eyeBlink' + side])[j][1] for i, j in q]) * 1000 for q, side in zip(lids, ('_L', '_R'))]
    table = {'lips': {}, 'lids': {}, 'open': float(np.mean(own))}
    for name, d in shapes.items():
        table['lips'][name] = round(up(d, lips), 3)
        side = 1 if name.endswith('_R') else 0
        table['lids'][name] = round(up(d, lids[side]), 3)
    return table


def bake(who):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(LAB / 'src/rbx/adult' / who / 'p.fbx'))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    ob = next(o for o in bpy.data.objects if o.type == 'MESH')
    mesh, W = ob.data, np.array(ob.matrix_world)
    n = len(mesh.vertices)

    def places(block):
        a = np.zeros(n * 3)
        block.data.foreach_get('co', a)
        return turned(a.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3])

    keys = mesh.shape_keys.key_blocks
    base = places(keys[0])
    joint = {}
    for b in arm.data.bones:
        joint[b.name.replace('Bip01 ', '')] = turned(np.array(arm.matrix_world @ b.head_local))
    J = np.zeros((22, 3))
    for name, p in joint.items():
        k = bone_of(name)
        if k < 22 and (name in TRUNK or name[2:] in LIMB or name == 'Pelvis' or name == 'Bip01'):
            J[k] = p
    J[0] = joint.get('Pelvis', joint.get('Bip01'))
    weights = np.zeros((n, 46))
    index = [bone_of(g.name) for g in ob.vertex_groups]
    for v in mesh.vertices:
        for g in v.groups:
            weights[v.index, index[g.group]] += g.weight
    weights /= np.maximum(weights.sum(1, keepdims=True), 1e-9)

    turn = [np.eye(3) for _ in range(46)]
    at_rest = np.zeros((46, 3))
    at_rest[:22] = J
    after = at_rest.copy()
    fingers = []
    for right in (0, 1):
        side = 'LR'[right]
        o = 6 + 4 * right
        mirror = np.array([1 if right else -1, 1, 1])
        for f in range(4):
            for q in range(2):
                at_rest[FIRST_FINGER + 8 * right + 2 * f + q] = joint[f'{side} Finger{f + 1}' + ('1' if q else '')]
        knuckles = np.mean([at_rest[FIRST_FINGER + 8 * right + 2 * f] for f in range(4)], 0)
        turn[o + 1] = swing(J[o + 2] - J[o + 1], np.array(HANGING['arm']) * mirror)
        turn[o + 2] = swing(J[o + 3] - J[o + 2], np.array(HANGING['fore']) * mirror)
        turn[o + 3] = swing(knuckles - J[o + 3], np.array(HANGING['hand']) * mirror)
        after[o + 1] = J[o + 1]
        after[o + 2] = after[o + 1] + turn[o + 1] @ (J[o + 2] - J[o + 1])
        after[o + 3] = after[o + 2] + turn[o + 2] @ (J[o + 3] - J[o + 2])
        own = []
        for f in range(4):
            pair = []
            for q in range(2):
                k = FIRST_FINGER + 8 * right + 2 * f + q
                turn[k] = turn[o + 3]
                after[k] = after[o + 3] + turn[o + 3] @ (at_rest[k] - J[o + 3])
                pair.append(after[k].tolist())
            own.append(pair)
        line = np.array(own[3][0]) - np.array(own[0][0])
        line /= np.linalg.norm(line)
        fingers.append({'axis': (line if not right else -line).tolist(), 'fingers': own})
    eyes = [joint['LEye'], joint['REye']]
    for k in range(2):
        at_rest[28 + k] = after[28 + k] = eyes[k]
    hung = np.zeros_like(base)
    for b in range(46):
        w = weights[:, b:b + 1]
        if w.any():
            hung += w * ((base - at_rest[b]) @ turn[b].T + after[b])

    mesh.calc_loop_triangles()
    uv = np.zeros(len(mesh.loops) * 2)
    mesh.uv_layers[0].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    corner, points, texture, triangles = {}, [], [], [[], [], []]
    for t in mesh.loop_triangles:
        kind = next(i for i, k in enumerate(('body', 'head', 'opacity')) if k in mesh.materials[t.material_index].name.lower())
        for loop in t.loops:
            v = mesh.loops[loop].vertex_index
            key = (v, round(uv[loop][0], 5), round(uv[loop][1], 5), kind)
            if key not in corner:
                corner[key] = len(points)
                points.append(v)
                texture.append(uv[loop])
            triangles[kind].append(corner[key])
    points = np.array(points)
    top = np.argsort(-weights, 1)[:, :4]
    strong = np.take_along_axis(weights, top, 1)
    strong /= strong.sum(1, keepdims=True)

    ball = (weights[:, 28] + weights[:, 29]) > .5
    def move(key):
        d = places(keys[key]) - base
        d[ball] = 0
        return d

    left = np.clip(.5 - base[:, :1] / .012, 0, 1)
    shapes = {}
    for name, recipe in MOVES.items():
        d = sum(move(key) * k for key, k in recipe.items())
        if name in WHOLE:
            shapes[name] = d
        else:
            shapes[name + '_L'], shapes[name + '_R'] = d * left, d * (1 - left)
    for key in filter(None, os.environ.get('RAW', '').split(',')):
        shapes[key] = move(key)
    for key in keys:
        if key.name.startswith('AA_VI') and 'Sil' not in key.name:
            shapes['viseme_' + key.name.split('_')[3]] = move(key.name)
    names = list(shapes)
    blob = b''.join([hung[points].astype('<f4').tobytes(), np.array(texture, '<f4').tobytes(), top[points].astype('u1').tobytes(), strong[points].astype('<f4').tobytes(), points.astype('<u4').tobytes(), ball[points].astype('<f4').tobytes()] + [np.array(t, '<u4').tobytes() for t in triangles] + [shapes[k][points].astype('<f4').tobytes() for k in names])
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f'{who}.bin').write_bytes(blob)
    info = {'points': len(points), 'own': n, 'triangles': [len(t) for t in triangles], 'shapes': names, 'J': after[:22].tolist(), 'H': float(base[:, 1].max()), 'eyes': [e.tolist() for e in eyes], 'hands': fingers, 'gaps': gaps(base, shapes), 'ball': float(np.linalg.norm(base[ball & (base[:, 0] < 0)] - eyes[0], axis=1).max())}
    (OUT / f'{who}.json').write_text(json.dumps(info))
    print('BAKED', who, len(points), info['triangles'], len(names), 'ball', info['ball'], int(ball.sum()))


for who in sys.argv[sys.argv.index('--') + 1:]:
    bake(who)
