"""Renders a contact sheet row per GLB to check garments and shape keys.

  blender -b --factory-startup -P blender/preview.py -- public/models <output folder>
"""
import sys

import bpy
from mathutils import Vector

models, out = sys.argv[sys.argv.index('--') + 1:]
COLOURS = {'body': (0.45, 0.26, 0.16), 'shirt': (0.1, 0.4, 0.2), 'jacket': (0.5, 0.1, 0.05),
           'trousers': (0.03, 0.04, 0.08), 'dress': (0.1, 0.12, 0.45), 'shoes': (0.7, 0.65, 0.5)}
OUTFITS = [('body',), ('body', 'shirt', 'trousers', 'shoes'), ('body', 'jacket', 'trousers', 'shoes'),
           ('body', 'dress', 'shoes')]
# (label, outfit index, key weights, camera yaw)
SHOTS = [('a', 0, {}, 0), ('b', 1, {}, 0), ('c', 2, {}, 0), ('d', 3, {}, 0), ('e', 1, {}, 1),
         ('f', 3, dict(chest=1.4, waist=1.4, hip=1.4, shoulder=0.8, bust=1.4), 0),
         ('g', 2, dict(chest=-1, waist=-1.2, hip=-1, shoulder=-0.8, bust=-1), 0)]

for gender in ('male', 'female'):
    for label, outfit, weights, side in SHOTS:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=f'{models}/{gender}.glb')
        scene = bpy.context.scene
        for o in [o for o in scene.objects if o.type == 'MESH']:
            name = o.name.split('.')[0]
            o.hide_render = name not in OUTFITS[outfit]
            for m in o.data.materials:
                m.diffuse_color = (*COLOURS.get(name, (0.5, 0.5, 0.5)), 1)
            if o.data.shape_keys:
                for key in o.data.shape_keys.key_blocks[1:]:
                    key.slider_min, key.slider_max = -2, 2
                    key.value = weights.get(key.name, 0)
        cam = bpy.data.cameras.new('c')
        cam.type, cam.ortho_scale = 'ORTHO', 1.9
        co = bpy.data.objects.new('c', cam)
        scene.collection.objects.link(co)
        co.location = Vector((4, -0.001, 0.88)) if side else Vector((0, -4, 0.88))
        co.rotation_euler = (Vector((0, 0, 0.88)) - co.location).to_track_quat('-Z', 'Y').to_euler()
        scene.camera = co
        scene.render.engine = 'BLENDER_WORKBENCH'
        scene.display.shading.color_type = 'MATERIAL'
        scene.display.shading.light = 'STUDIO'
        scene.render.resolution_x, scene.render.resolution_y = 300, 600
        scene.render.filepath = f'{out}/{gender}-{label}.png'
        bpy.ops.render.render(write_still=True)

    # stitch this gender's shots into one image
    imgs = [bpy.data.images.load(f'{out}/{gender}-{s[0]}.png') for s in SHOTS]
    w, h = 300, 600
    sheet = bpy.data.images.new('sheet', w * len(imgs), h, alpha=True)
    buf = [0.0] * (w * len(imgs) * h * 4)
    for i, img in enumerate(imgs):
        px = list(img.pixels)
        for y in range(h):
            start = (y * w * len(imgs) + i * w) * 4
            buf[start:start + w * 4] = px[y * w * 4:(y + 1) * w * 4]
    sheet.pixels = buf
    sheet.filepath_raw = f'{out}/sheet-{gender}.png'
    sheet.file_format = 'PNG'
    sheet.save()
    print('SHEET', gender)
