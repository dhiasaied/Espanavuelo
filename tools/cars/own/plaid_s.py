import sys
from pathlib import Path
import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from body_make import Pile
from cabin import LOOK
from plaid_s_form import Shell
import plaid_s_cabin as cabin
import plaid_s_trim as trim
import plaid_s_wheels as wheels


def exterior(dest, fine):
    car = Pile()
    shell = Shell(car, fine)
    shell.paint()
    shell.windows()
    shell.doors()
    trim.build(shell)
    wheels.build(car, fine)
    car.write(str(dest), uv={'plate': trim.plate_uv})
    return shell


def studio_materials():
    finishes = {
        'paint': ((.485, .015, .02), .231, .66), 'alloy_dark': ((.055, .056, .06), .26, .75),
        'chrome': ((.78, .79, .81), .23, .72), 'satin': ((.45, .452, .455), .3, 1), 'disc': ((.5, .49, .48), .34, .9),
        'caliper_red': ((.62, .014, .009), .31, .26), 'tyre': ((.019, .018, .017), .71, 0), 'plate': ((.74, .74, .72), .38, 0),
        'light_tail': ((.49, .006, .006), .25, 0), 'light_brake': ((.22, .007, .006), .24, 0),
        'light_day': ((.77, .814, .90), .21, 0), 'light_head': ((.085, .097, .12), .1, .6),
        'screen': ((.027, .046, .078), .165, .1), 'gap': ((.0035, .0035, .0035), .95, 0), 'frit': ((.005, .005, .0052), .16, 0)}
    panes = {'glass_clear': .80, 'glass_roof': .14, 'glass_tinted': .34, 'lamp_cover': .92, 'lens_red': .61}
    for m in bpy.data.materials:
        m.use_nodes = True
        col, rough, metal = finishes.get(m.name, LOOK.get(m.name, ((.016, .017, .02), .45, 0)))
        m.diffuse_color, m.metallic, m.roughness = (*col, 1 - panes.get(m.name, 0)), metal, rough
        tree = m.node_tree
        shader = tree.nodes['Principled BSDF']
        for name, value in [('Base Color', (*col, 1)), ('Roughness', rough), ('Metallic', metal)]:
            shader.inputs[name].default_value = value
        if m.name == 'paint':
            shader.inputs['Coat Weight'].default_value = .64
        if m.name in panes:
            blend = tree.nodes.new('ShaderNodeMixShader')
            blend.inputs[0].default_value = panes[m.name]
            transparent = tree.nodes.new('ShaderNodeBsdfTransparent')
            tree.links.new(shader.outputs[0], blend.inputs[1])
            tree.links.new(transparent.outputs[0], blend.inputs[2])
            tree.links.new(blend.outputs[0], tree.nodes['Material Output'].inputs[0])


def main(folder):
    folder.mkdir(exist_ok=True, parents=True)
    exterior(folder / 'mid.glb', False)
    shell = exterior(folder / 'body.glb', True)
    cabin.build(shell.inner, folder / 'cabin.glb')
    studio_materials()
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'car.blend'), compress=True)
    print('Driver eye', cabin.EYE, flush=True)


if __name__ == '__main__':
    main(Path(sys.argv[sys.argv.index('--') + 1]).resolve())
