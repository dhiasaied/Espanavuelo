import sys
from pathlib import Path
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from body import plate_uv
from cyberbeast_mesh import EYE, TILT, Truck
from cyberbeast_shell import shell
from cyberbeast_wheels import wheels
from cyberbeast_cabin import cabin, door_cards, screen_uv
from cyberbeast_seats import seats, far


def export(path, groups):
    for obj in bpy.context.scene.objects:
        group = obj if obj.type == 'EMPTY' else obj.parent
        obj.select_set(group.name in groups)
    bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT', export_tangents=False)


def materials():
    looks = {
        'satin': (.477, .239, .94), 'steel': (.392, .39, .92), 'chrome': (.76, .2, .82), 'alloy': (.43, .29, .92), 'alloy_dark': (.053, .31, .75),
        'fabric': (.066, .83, 0), 'carpet': (.018, .98, 0), 'headliner': (.533, .69, 0), 'leather': (.032, .47, 0), 'dash_soft': (.028, .65, 0),
        'mirror_glass_l': (.64, .022, 1), 'mirror_glass_r': (.64, .022, 1), 'mirror_glass_in': (.61, .022, 1), 'reflector': (.774, .09, 1),
        'plastic_smooth': (.014, .34, 0), 'plastic_grain': (.023, .56, 0), 'liner': (.007, .96, 0), 'tyre': (.021, .73, 0), 'rubber': (.012, .68, 0), 'gap': (.004, .91, 0),
        'frit': (.005, .153, 0), 'screen': (.006, .087, .15), 'lamp_housing': (.014, .2, .32), 'disc': (.38, .31, .92), 'plate': (.64, .5, 0)
    }
    lamps = {'light_day': ((.74, .868, 1), 2.67), 'light_head': ((.744, .829, 1), 4.7), 'light_tail': ((1, .003, .002), 2.46), 'light_brake': ((.52, .006, .004), .66), 'light_reverse': ((.71, .72, .74), .26), 'light_turn_l': ((.63, .179, .018), .374), 'light_turn_r': ((.63, .179, .018), .374)}
    panes = {'glass_clear': .841, 'glass_roof': .207, 'glass_tinted': .353, 'lamp_cover': .92, 'lens_red': .71, 'lens_clear': .83}
    for m in bpy.data.materials:
        if m.name == 'Dots Stroke':
            continue
        value, rough, metallic = looks.get(m.name, (.017, .43, .04))
        colour = (value, value, value * 1.039)
        colour, strength = lamps.get(m.name, (colour, 0))
        m.use_nodes = True
        tree = m.node_tree
        node = tree.nodes.get('Principled BSDF')
        if not node:
            continue
        node.inputs['Base Color'].default_value = (*colour, 1)
        node.inputs['Roughness'].default_value = rough
        node.inputs['Metallic'].default_value = metallic
        node.inputs['Emission Color'].default_value = (*colour, 1)
        node.inputs['Emission Strength'].default_value = strength
        if m.name in panes:
            mix = tree.nodes.new('ShaderNodeMixShader')
            light = tree.nodes.new('ShaderNodeBsdfTransparent')
            amount = panes[m.name]
            light.inputs[0].default_value = (amount * .934, amount * .985, amount, 1) if m.name != 'lens_red' else (.87, .036, .01, 1)
            geometry = tree.nodes.new('ShaderNodeNewGeometry')
            cosine = tree.nodes.new('ShaderNodeVectorMath')
            cosine.operation = 'DOT_PRODUCT'
            tree.links.new(geometry.outputs['Incoming'], cosine.inputs[0])
            tree.links.new(geometry.outputs['Normal'], cosine.inputs[1])
            fresnel = tree.nodes.new('ShaderNodeMapRange')
            fresnel.inputs['From Min'].default_value = .03
            fresnel.inputs['From Max'].default_value = .64
            fresnel.inputs['To Min'].default_value = .59
            fresnel.inputs['To Max'].default_value = .084
            tree.links.new(cosine.outputs['Value'], fresnel.inputs[0])
            node.inputs['Roughness'].default_value = .042
            node.inputs['Metallic'].default_value = 1
            node.inputs['Base Color'].default_value = (.78, .82, .86, 1)
            tree.links.new(fresnel.outputs[0], mix.inputs[0])
            tree.links.new(light.outputs[0], mix.inputs[1])
            tree.links.new(node.outputs[0], mix.inputs[2])
            tree.links.new(mix.outputs[0], tree.nodes.get('Material Output').inputs[0])
        m.diffuse_color = (*colour, .26 if m.name in panes else 1)


def build(out):
    out.mkdir(exist_ok=True, parents=True)
    uv = {'plate': plate_uv, 'screen': screen_uv}
    mid = Truck(False)
    shell(mid)
    mid.write(str(out / 'mid.glb'), wheels(mid), uv)
    truck = Truck(True)
    shell(truck)
    door_cards(truck)
    same = wheels(truck)
    exterior = set(truck.nodes)
    inside = Truck(True)
    cabin(inside)
    seats(inside)
    far(inside)
    for name in inside.nodes:
        target = 'cabin' if name == 'body' else name
        truck.node(target, inside.where[name][0], 'body')
        truck.nodes[target] = inside.nodes[name]
    truck.write(str(out / 'body.glb'), same, uv)
    bpy.data.objects['helm'].rotation_euler[0] = TILT
    bpy.context.view_layer.update()
    export(out / 'body.glb', exterior)
    export(out / 'cabin.glb', set(truck.nodes) - exterior)
    for obj in list(bpy.context.scene.objects):
        if obj.name.startswith('cabin_far'):
            bpy.data.objects.remove(obj, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    materials()
    bpy.context.scene['eye'] = EYE
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'car.blend'), compress=True)
    print('Cyberbeast:', sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'), 'triangles. Eye:', EYE)


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--') + 1]).resolve())
