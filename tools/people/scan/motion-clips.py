"""Recorded gestures of the Microsoft Rocketbox library (MIT) as postures of src/people/head/body.js: hand from the shoulder, palm, elbow, fingers, and what trunk and head do besides.
Blender -b -P tools/people/scan/motion-clips.py"""
import base64
import json
import pathlib

import bpy
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[3]
LAB = pathlib.Path('/Users/jans-agent/Code/bicing-bcn/work/faces-lab/src/rbx')
FPS = 12
CLIPS = {
    'talkCalm': ('f_gestic_talk_neutral_01', 0, 9), 'talkOpen': ('f_gestic_talk_neutral_02', 0, 9), 'talkEasy': ('f_gestic_talk_relaxed_01', 0, 9), 'talkFirm': ('m_gestic_talk_neutral_01', 0, 9), 'talkLoose': ('m_gestic_talk_relaxed_01', 0, 9),
    'tableCalm': ('f_sit_table_idle_neutral_01', 0, 9), 'tableEasy': ('f_sit_table_idle_relaxed_01', 0, 9), 'tableStill': ('m_sit_table_idle_neutral_01', 0, 9), 'tableThink': ('f_sit_table_gestic_thoughtful', 0, 9), 'tableDoubt': ('m_sit_table_gestic_thoughtful', 0, 9), 'tableShrug': ('f_sit_table_gestic_shrug_01', 0, 5),
}


def unit(v):
    return v / (np.linalg.norm(v) or 1)


def bend(a, b):
    """Angle between two directions."""
    return float(np.arccos(np.clip(unit(a) @ unit(b), -1, 1)))


def places(arm, rest=False):
    """Joints by name in the space of the game: left -x, face -z, y up."""
    out = {}
    for b in arm.data.bones if rest else arm.pose.bones:
        p = np.array(arm.matrix_world @ (b.head_local if rest else b.head))
        out[b.name.replace('Bip01 ', '')] = np.array([-p[0], p[2], p[1]])
    return out


def curls(j, side):
    """Bends of the four fingers at knuckle and middle joint."""
    out = []
    for f in range(1, 5):
        a, b, c = (j[f'{side} Finger{f}{k}'] for k in ('', '1', '2'))
        out += [bend(a - j[f'{side} Hand'], b - a), bend(b - a, c - b)]
    return np.array(out)


def frame(j, rest):
    """45 numbers: both arms (hand, palm, elbow, fingers, eight bends), then lean, twist, look, nod and tilt."""
    row = []
    right = unit(j['R UpperArm'] - j['L UpperArm'])
    up = unit(j['Neck'] - j['Spine1'])
    back = unit(np.cross(right, up))
    chest = np.stack([right, np.cross(back, right), back])
    level = np.stack([unit(right * [1, 0, 1]), [0, 1, 0], unit(np.cross(unit(right * [1, 0, 1]), [0, 1, 0]))])
    for side, sg in (('L', -1), ('R', 1)):
        shoulder, elbow, wrist = j[f'{side} UpperArm'], j[f'{side} Forearm'], j[f'{side} Hand']
        knuckles = np.mean([j[f'{side} Finger{f}'] for f in range(1, 5)], 0)
        out = np.array([sg, 1, -1])
        way, line = unit(knuckles - wrist), unit(j[f'{side} Finger4'] - j[f'{side} Finger1'])
        palm = np.cross(way, line) * sg
        reach = unit(wrist - shoulder)
        pole = (elbow - shoulder) - reach * ((elbow - shoulder) @ reach)
        fore = wrist - elbow
        row += list(chest @ (wrist - shoulder) * out) + list(level @ palm * out) + list(unit(level @ pole) * out) + list((level @ (way * .25 - fore * .55)) / .135 * out) + list(curls(j, side) - rest[side])
    head = unit(j['REye'] - j['LEye'])
    crown = unit(j['HeadNub'] - j['Head'])
    front = -np.cross(head, crown)
    row += [np.arctan2(-up[2], up[1]), np.arctan2(-right[2], right[0]), np.arctan2(-front[0], -front[2]), -np.arcsin(np.clip(front[1], -1, 1)), np.arctan2(head[1], crown[1])]
    return row


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(LAB / 'adult/Female_Adult_05/p.fbx'))
still = places(next(o for o in bpy.data.objects if o.type == 'ARMATURE'), rest=True)
rest = {side: curls(still, side) for side in 'LR'}
clips = {}
for name, (file, start, seconds) in CLIPS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(LAB / 'anim' / f'{file}.fbx'))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    first, last = next(a for a in bpy.data.actions if a.name.startswith('Bip01|')).frame_range
    count = int(min(seconds, (last - first) / 30 - start) * FPS)
    rows = []
    for i in range(count):
        at = first + (start + i / FPS) * 30
        bpy.context.scene.frame_set(int(at), subframe=at % 1)
        rows.append(frame(places(arm), rest))
    rows = np.array(rows)
    rows[:, 40:] -= rows[:, 40:].mean(0)
    clips[name] = {'fps': FPS, 'frames': count, 'data': base64.b64encode(np.clip(np.round(rows * 1000), -32767, 32767).astype('<i2').tobytes()).decode()}
    print('CLIP', name, count, 'R hand', rows[:, 20:23].min(0).round(2), rows[:, 20:23].max(0).round(2), 'trunk', rows[:, 40:].std(0).round(3))
out = ROOT / 'public/data/heads/gestures.json'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps({'about': 'Microsoft Rocketbox avatar library, MIT; made by tools/people/scan/motion-clips.py', 'clips': clips}))
print('WROTE', out.stat().st_size)
