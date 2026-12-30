from math import radians
from pathlib import Path
import bpy
from mathutils import Vector


PALETTE = {
    'paint': ((.19, .305, .445), .232, .63), 'chrome': ((.78, .79, .81), .193, .82),
    'satin': ((.446, .48, .502), .31, .75), 'steel': ((.43, .43, .4), .39, .87),
    'alloy_dark': ((.073, .082, .099), .27, .73), 'disc': ((.46, .456, .427), .4, .94),
    'caliper_red': ((.614, .012, .006), .3, .31), 'tyre': ((.018, .017, .016), .73, 0),
    'rubber': ((.009, .009, .01), .71, 0), 'frit': ((.004, .005, .006), .135, .12),
    'gap': ((.003, .003, .004), .95, 0), 'liner': ((.005, .005, .005), .92, 0),
    'plastic_smooth': ((.011, .012, .014), .283, .13), 'plastic_grain': ((.016, .016, .017), .62, 0),
    'light_day': ((.76, .86, 1.), .144, .18), 'light_head': ((.43, .5, .61), .09, .69),
    'light_brake': ((.57, .003, .003), .249, .19), 'light_tail': ((.77, .004, .004), .192, .26),
    'light_reverse': ((.72, .737, .762), .177, .25), 'light_turn': ((.66, .188, .014), .18, .16),
    'reflector': ((.87, .88, .91), .084, .93), 'lamp_housing': ((.013, .013, .015), .32, .25),
    'wood': ((.292, .16, .081), .418, 0), 'fabric': ((.064, .061, .057), .88, 0),
    'headliner': ((.34, .33, .319), .916, 0), 'carpet': ((.016, .017, .018), .96, 0),
    'screen': ((.004, .006, .009), .09, .21), 'leather': ((.036, .037, .04), .511, 0),
    'plate': ((.743, .753, .76), .407, 0), 'mirror_glass': ((.669, .7, .734), .018, 1.),
    'carbon': ((.028, .031, .037), .27, .38), 'floor': ((.29, .306, .325), .68, 0)
}
PANES = {'glass_clear': (.84, .92, .96), 'glass_tinted': (.32, .389, .411), 'glass_roof': (.123, .17, .18), 'lens_clear': (.835, .858, .894), 'lamp_cover': (.963, .971, .984), 'lens_red': (.849, .05, .033)}


def finish(m):
    m.use_nodes = True
    key = m.name.split('.')[0]
    t = m.node_tree
    t.nodes.clear()
    shade = t.nodes.new('ShaderNodeBsdfPrincipled')
    match = next((name for name in PALETTE if key.startswith(name)), None)
    rgb, r, metal = PALETTE.get(match, ((.024, .023, .026), .545, .0))
    if key in PANES:
        rgb, r, metal = (.51, .562, .6), .048, 1.
    shade.inputs['Base Color'].default_value = (*rgb, 1)
    shade.inputs['Roughness'].default_value = r
    shade.inputs['Metallic'].default_value = metal
    if key == 'paint':
        shade.inputs['Coat Weight'].default_value = .51
        shade.inputs['Coat Roughness'].default_value = .097
    if key in ('light_tail', 'light_day'):
        shade.inputs['Emission Color'].default_value = (*rgb, 1)
        shade.inputs['Emission Strength'].default_value = 1.2
    m.diffuse_color = (*rgb, .28 if key in PANES else 1.)
    if key in PANES:
        clear = t.nodes.new('ShaderNodeBsdfTransparent')
        clear.inputs[0].default_value = (*PANES[key], 1.)
        mix = t.nodes.new('ShaderNodeMixShader')
        facing = t.nodes.new('ShaderNodeLayerWeight')
        facing.inputs[0].default_value = .5
        power = t.nodes.new('ShaderNodeMath')
        power.operation = 'POWER'
        power.inputs[1].default_value = 5.
        t.links.new(facing.outputs['Facing'], power.inputs[0])
        tint = t.nodes.new('ShaderNodeMath')
        tint.operation = 'MULTIPLY_ADD'
        tint.inputs[1].default_value = .95 if key.startswith('glass') else .61
        tint.inputs[2].default_value = .055 if key.startswith('glass') else .019
        t.links.new(power.outputs[0], tint.inputs[0])
        t.links.new(tint.outputs[0], mix.inputs[0])
        t.links.new(clear.outputs[0], mix.inputs[1])
        t.links.new(shade.outputs[0], mix.inputs[2])
        shade = mix
    t.links.new(shade.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    t.nodes['Material Output'].location = (415, 0)


def aim(o, at):
    o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler()


def studio(folder, files=('body.glb', 'cabin.glb')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in files:
        bpy.ops.import_scene.gltf(filepath=str(folder / name), merge_vertices=False)
    far = bpy.data.objects.get('cabin_far')
    if far:
        for obj in [*far.children_recursive, far]:
            bpy.data.objects.remove(obj, do_unlink=True)
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio sky')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.59, .64, .75, 1.)
    bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, -.0015))
    bpy.context.object.name = 'Studio floor'
    bpy.context.object.data.materials.append(bpy.data.materials.new('floor'))
    for m in bpy.data.materials:
        finish(m)
    for at, size, power in (((-5, .63, 4.9), (6.6, 2.45), 490), ((3, -3, 5), (5.8, 2.66), 860), ((.42, 4, 3.9), (5.08, 1.4), 457), ((-1.6, -4.4, 2.47), (3.4, 1.21), 382)):
        bpy.ops.object.light_add(type='AREA', location=at)
        light = bpy.context.object
        light.data.shape = 'RECTANGLE'
        light.data.size, light.data.size_y = size
        light.data.energy = power
        aim(light, (0, 0, .8))
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 5
    scene.cycles.transparent_max_bounces = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 1190
    scene.render.resolution_y = 730
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.image_settings.file_format = 'PNG'
    view('front')
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version = 0
    if len(files) == 2:
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'car.blend'), compress=True)


def view(name):
    at, focus, lens = {
        'front': ((-5.67, 6.99, 2.61), (0, .18, .823), 61),
        'rear': ((-4.9, -6.9, 2.27), (0, -.162, .827), 58),
        'side': ((-16.0, .06, 1.24), (0, 0, .827), 104),
        'doors': ((-6.1, -3.64, 2.73), (0, .0, .84), 44),
        'cabin': ((-1.79, -.778, 1.43), (-.03, .416, .957), 36),
        'driver': ((-.37, -.16, 1.3), (-.17, .619, 1.079), 20),
    }[name]
    for i in ('fl', 'fr', 'rl', 'rr'):
        o = bpy.data.objects['door_' + i]
        o.rotation_mode = 'XYZ'
        o.rotation_euler.z = radians((-1 if i[1] == 'l' else 1) * (65 if i[0] == 'f' else 60)) if name in ('doors', 'cabin') else 0
    cam = bpy.context.scene.camera
    cam.location = at
    cam.data.lens = lens
    cam.data.clip_start = .019
    aim(cam, focus)


def render(folder, names):
    for name in names:
        view(name)
        bpy.context.scene.render.filepath = str(Path(folder) / (name + '.png'))
        bpy.ops.render.render(write_still=True)
