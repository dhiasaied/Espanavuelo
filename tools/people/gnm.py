"""Pose a GNM Body 4.0 skin for the offline bakers. Input and output use metres, Y up, facing -Z."""

import hashlib
import json
import os
from pathlib import Path
import sys

import numpy as np


MODEL = Path(os.environ.get('GNM_BODY', 'work/gnm/gnm_body.npz'))
DIGEST = '262c7a3ff1a3b28926b3b251324a58c465eace7a8d1950c9da28f41db3556353'


def align(a, b):
    """Rotate one bone into another, scaling only along its length."""
    length = np.linalg.norm(b) / np.linalg.norm(a)
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    x, y, z = np.cross(a, b)
    skew = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    rotation = np.eye(3) + skew + skew @ skew / (1 + a @ b)
    return rotation + (length - 1) * np.outer(b, a)


def pose(model, points, joints, rig):
    names = list(model['joint_names'])
    weights = model['skinning_weights']
    result = np.zeros_like(points)
    transforms = []
    for i, name in enumerate(names):
        parent = model['joint_parent_indices'][i]
        if name in rig and rig[name][1]:
            start, end = rig[name]
            j = names.index(end)
            delta = np.array(rig[end][0]) - start
            rotation = align(joints[j] - joints[i], delta)
            offset = start - rotation @ joints[i]
        else:
            rotation, offset = transforms[parent]
        transforms.append((rotation, offset))
        active = weights[i] > 0
        result[active] += (points[active] @ rotation.T + offset) * weights[i, active, None]
    return result


def face(points, joints, groups, fit):
    """Register the eyes, lip line, chin and nose without stretching the eyelids with the jaw."""
    eyes = joints[[6, 7]]
    center = eyes.mean(axis=0)
    eye = np.array(fit['eye'])
    nose = points[groups['nose_region']]
    tip = nose[nose[:, 2].argmin()]
    lips = points[groups['upper_lip'] | groups['lower_lip']]
    chin = points[groups['chin_region'], 1].min()
    result = points - center
    result[:, 0] *= fit['span'] / (eyes[1, 0] - eyes[0, 0])
    result[:, 1] = np.interp(points[:, 1], [chin, lips[:, 1].mean(), tip[1], center[1], points[:, 1].max()],
                            [fit['chin'], fit['mouth'], fit['nose'][1], eye[1], fit['top']]) - eye[1]
    result[:, 2] *= (fit['nose'][2] - eye[2]) / (tip[2] - center[2])
    return result + eye


def generate(request):
    with MODEL.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != DIGEST:
            raise ValueError(f'{MODEL}: expected Google GNM Body v4_0')
    with np.load(MODEL, allow_pickle=False) as model:
        groups = dict(zip(model['vertex_group_names'], model['vertex_groups'] > .5))
        points = model['template_vertex_positions']
        joints = model['template_joint_positions']
        if request.get('seed') is not None:
            weights = np.zeros(len(model['identity_names']), dtype=np.float32)
            rng = np.random.default_rng(request['seed'])
            for region, scale in [('body_', .45), ('face_', .85)]:
                active = np.char.startswith(model['identity_names'], region)
                weights[active] = rng.normal(0, scale, active.sum()).clip(-2, 2)
            points += np.einsum('i,ijk->jk', weights, model['vertex_identity_basis'])
            joints += np.einsum('i,ijk->jk', weights, model['joint_identity_basis'])
        points *= [-1, 1, -1]
        joints *= [-1, 1, -1]
        skin = groups['skin_exterior']
        if 'rig' in request:
            mesh = pose(model, points, joints, request['rig'])
        else:
            mesh = np.zeros_like(points)
            skin &= groups['head']
        if 'face' in request:
            target = face(points, joints, groups, request['face'])
            blend = np.clip((points[:, 1] - 1.455) / .04, 0, 1)[:, None]
            mesh = mesh + (target - mesh) * blend if 'rig' in request else target
        triangles = model['triangles']
        triangles = triangles[skin[triangles].all(axis=1)]
        if not np.isfinite(mesh).all() or not len(triangles):
            raise ValueError('Invalid fitted GNM skin')
        sys.stdout.buffer.write(mesh.astype('<f4').tobytes())
        sys.stdout.buffer.write(triangles.astype('<u4').tobytes())


if __name__ == '__main__':
    generate(json.load(sys.stdin))
