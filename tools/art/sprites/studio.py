"""Where sprites are photographed: a scene with nothing in it, a camera that looks at a square two metres wide (x to the right, y up, z towards the eye), and a sheet to put the pictures on."""
import os
import sys
import tempfile

import bpy
import numpy as np


def arguments():
    return sys.argv[sys.argv.index('--') + 1:]


def studio(size, samples):
    """An empty scene that Cycles draws, size x size dots with a clear background."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.seed = 1
    s.cycles.use_denoising = False
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = size
    s.render.image_settings.file_format = 'OPEN_EXR'
    s.render.image_settings.color_depth = '32'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Raw'
    s.world = bpy.data.worlds.new('dark')
    eye = bpy.data.objects.new('eye', bpy.data.cameras.new('eye'))
    eye.data.type, eye.data.ortho_scale, eye.location = 'ORTHO', 2, (0, 0, 10)
    s.collection.objects.link(eye)
    s.camera = eye
    return s


def sun(way, strength, soft=.05):
    """Light that comes from the side `way` points to."""
    from mathutils import Vector
    o = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    o.data.energy, o.data.angle = strength, soft
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector(way).to_track_quat('Z', 'Y')
    bpy.context.scene.collection.objects.link(o)
    return o


def photographed():
    """The picture as (rows from the top, columns, red green blue alpha), linear, colours multiplied by alpha."""
    s = bpy.context.scene
    with tempfile.TemporaryDirectory() as d:
        s.render.filepath = os.path.join(d, 'one.exr')
        bpy.ops.render.render(write_still=True)
        image = bpy.data.images.load(s.render.filepath)
        n = image.size[0]
        dots = np.empty(n * n * 4, np.float32)
        image.pixels.foreach_get(dots)
        bpy.data.images.remove(image)
    return dots.reshape(n, n, 4)[::-1].copy()


def srgb(v):
    v = np.clip(v, 0, 1)
    return np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)


def clear(picture, colour=1.):
    """Colours without their alpha. Where there is nothing at all they become `colour`, so that no dark rim shows."""
    a = picture[..., 3:]
    return np.concatenate([(picture[..., :3] + colour * 1e-3) / (a + 1e-3), a], -1)


def sheet(rows, path):
    """Puts rows of pictures together and writes them as they are, 8 bits a channel."""
    whole = np.concatenate([np.concatenate(r, 1) for r in rows], 0)
    h, w = whole.shape[:2]
    image = bpy.data.images.new('sheet', w, h, alpha=True, float_buffer=False)
    image.colorspace_settings.name = 'Non-Color'
    image.alpha_mode = 'CHANNEL_PACKED'
    image.pixels.foreach_set(np.clip(whole[::-1], 0, 1).astype(np.float32).ravel())
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    image.filepath_raw, image.file_format = os.path.abspath(path), 'PNG'
    image.save()
    print(f'sheet {os.path.basename(path)}: {w} x {h} dots')
