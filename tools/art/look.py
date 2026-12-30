"""A picture of a kit, to judge it by: every model from the front and from behind, in soft daylight.
blender -b --factory-startup -P tools/art/look.py -- work/art/raw/food.glb work/art/food.png [model ...]"""
import glob
import math
import os
import sys

import bpy
from mathutils import Vector

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
source, out, *only = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
scene = bpy.context.scene
models = [o for o in scene.objects if o.type == 'MESH' and (not only or o.name in only)]
for o in [o for o in scene.objects if o not in models]:
    bpy.data.objects.remove(o)


def material(m):
    """Vertex colours times the maps in public/data/art/textures, as the game draws them."""
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out, skin, tone = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeBsdfPrincipled'), t.nodes.new('ShaderNodeVertexColor')
    t.links.new(skin.outputs[0], out.inputs[0])
    skin.inputs['Roughness'].default_value = {'bare-steel': .35, 'wool': .95}.get(m.name, .7)
    skin.inputs['Metallic'].default_value = {'bare-steel': .8}.get(m.name, 0)
    maps = {os.path.basename(f)[:-5]: f for f in glob.glob(f'{ROOT}/public/data/art/textures/{m.name}/*.webp')}
    if not maps:
        return t.links.new(tone.outputs[0], skin.inputs['Base Color'])
    where, scale = t.nodes.new('ShaderNodeUVMap'), t.nodes.new('ShaderNodeVectorMath')
    scale.operation = 'SCALE'
    scale.inputs['Scale'].default_value = 1 / {'tread-plate': .8}.get(m.name, 1)
    t.links.new(where.outputs[0], scale.inputs[0])

    def picture(name, plain):
        n = t.nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(maps[name])
        n.image.colorspace_settings.name = 'Non-Color' if plain else 'sRGB'
        t.links.new(scale.outputs[0], n.inputs[0])
        return n
    mix = t.nodes.new('ShaderNodeVectorMath')
    mix.operation = 'MULTIPLY'
    t.links.new(picture('colour', False).outputs[0], mix.inputs[0])
    t.links.new(tone.outputs[0], mix.inputs[1])
    t.links.new(mix.outputs[0], skin.inputs['Base Color'])
    split, bump = t.nodes.new('ShaderNodeSeparateColor'), t.nodes.new('ShaderNodeNormalMap')
    t.links.new(picture('orm', True).outputs[0], split.inputs[0])
    t.links.new(split.outputs[1], skin.inputs['Roughness'])
    t.links.new(split.outputs[2], skin.inputs['Metallic'])
    t.links.new(picture('normal', True).outputs[0], bump.inputs['Color'])
    t.links.new(bump.outputs[0], skin.inputs['Normal'])


for m in {s.material for o in models for s in o.material_slots}:
    material(m)
wide = math.ceil(math.sqrt(len(models) * 2 * 1.4))
wide += wide % 2
rows = math.ceil(len(models) * 2 / wide)
for i, o in enumerate(models):
    box = [Vector(c) for c in o.bound_box]
    middle, reach = sum(box, Vector()) / 8, max((c - sum(box, Vector()) / 8).length for c in box)
    for k, turn in enumerate((.6, .6 + math.pi)):
        n = i * 2 + k
        c = o if k == 0 else o.copy()
        if k:
            scene.collection.objects.link(c)
        frame = bpy.data.objects.new('frame', None)
        scene.collection.objects.link(frame)
        c.parent = frame
        c.matrix_parent_inverse.identity()
        c.location = -middle
        frame.scale = [.92 / reach] * 3
        frame.rotation_euler = (0, 0, turn)
        frame.location = ((n % wide) * 2 - wide + 1, 0, rows - 1 - (n // wide) * 2)
eye = bpy.data.objects.new('eye', bpy.data.cameras.new('eye'))
scene.collection.objects.link(eye)
scene.camera = eye
eye.data.type = 'ORTHO'
eye.data.ortho_scale = wide * 2
eye.data.clip_end = 200
eye.rotation_euler = (math.radians(68), 0, 0)
eye.location = (0, -40, 40 / math.tan(math.radians(68)))
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
scene.collection.objects.link(sun)
sun.data.energy, sun.data.angle, sun.rotation_euler = 3.2, .05, (.7, .25, .6)
world = scene.world = bpy.data.worlds.new('sky')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.42, .5, .62, 1)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x, scene.render.resolution_y = wide * 240, rows * 240
scene.render.filepath = os.path.abspath(out)
bpy.ops.render.render(write_still=True)
