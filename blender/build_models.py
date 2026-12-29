"""Builds public/models/{male,female}.glb and manifest.json.

Run from the project folder:
  blender -b --factory-startup -P blender/build_models.py -- <folder with male-base.glb and female-base.glb> public/models

Every mesh gets the same five shape keys. Key value 1 means +25% on that
measurement. Sources are Z-up with the face towards -Y.
"""
import json
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

STEP = 0.25
ARM_ANGLE = math.radians(27)  # from vertical, the relaxed A-pose both bodies share

# Positions are fractions of body height unless noted.
SPEC = {
    'male': dict(source='male-base.glb', height=1.75, shoulder=(0.112, 0.785), tris=9500,
                 chest=0.725, waist=0.615, hip=0.505, hem=0.525),
    'female': dict(source='female-base.glb', height=1.66, shoulder=(0.093, 0.805), tris=9500,
                   chest=0.720, waist=0.625, hip=0.520, hem=0.560),
}


def smooth(edge0, edge1, x):
    t = min(1.0, max(0.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


def bump(z, centre, half):
    d = abs(z - centre) / half
    return 0.5 * (1 + math.cos(math.pi * d)) if d < 1 else 0.0


class Body:
    def __init__(self, spec, source_dir):
        self.spec = spec
        self.H = spec['height']
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=f"{source_dir}/{spec['source']}")
        meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        obj = max(meshes, key=lambda o: len(o.data.vertices))
        world = obj.matrix_world.copy()
        obj.parent = None
        obj.data.transform(world)
        obj.matrix_world = Matrix.Identity(4)
        for other in list(bpy.context.scene.objects):
            if other != obj:
                bpy.data.objects.remove(other)
        obj.name = 'body'
        self.obj = obj

        pts = [v.co.copy() for v in obj.data.vertices]
        lo = Vector([min(p[i] for p in pts) for i in range(3)])
        hi = Vector([max(p[i] for p in pts) for i in range(3)])
        scale = self.H / (hi.z - lo.z)
        origin = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
        for v in obj.data.vertices:
            v.co = (v.co - origin) * scale

        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0006)
        bm.to_mesh(obj.data)
        bm.free()
        tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        if tris > spec['tris']:
            mod = obj.modifiers.new('d', 'DECIMATE')
            mod.ratio = spec['tris'] / tris
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=mod.name)

        sx, sz = spec['shoulder']
        self.S = Vector((sx * self.H, 0, sz * self.H))
        if spec['source'].startswith('female'):
            self._lower_arms()
        self.axis = Vector((math.sin(ARM_ANGLE), 0, -math.cos(ARM_ANGLE)))
        for p in obj.data.polygons:
            p.use_smooth = True
        obj.data.update()
        self.bvh = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())

    def _lower_arms(self):
        """The female source is a T-pose: swing both arms down into the A-pose."""
        angle = math.radians(90) - ARM_ANGLE
        for v in self.obj.data.vertices:
            side = 1 if v.co.x >= 0 else -1
            pivot = Vector((side * self.S.x, 0, self.S.z))
            out = (v.co.x - pivot.x) * side
            w = smooth(-0.02, 0.09, out) * smooth(0.64 * self.H, 0.72 * self.H, v.co.z)
            if w > 0:
                rot = Matrix.Rotation(side * angle * w, 3, 'Y')
                v.co = pivot + rot @ (v.co - pivot)

    def arm_weight(self, co):
        side = 1 if co.x >= 0 else -1
        p = Vector((abs(co.x), 0, co.z)) - self.S
        along = p.dot(self.axis)
        away = (p - self.axis * along).length
        radius = 0.075 + 0.05 * smooth(0.40, 0.55, along)
        return smooth(-0.05, 0.07, along) * (1 - smooth(radius, radius + 0.025, away))

    def arm_length(self):
        best = 0
        for v in self.obj.data.vertices:
            if self.arm_weight(v.co) > 0.9:
                best = max(best, (Vector((abs(v.co.x), 0, v.co.z)) - self.S).dot(self.axis))
        return best

    def half_width(self, z):
        xs = [abs(v.co.x) for v in self.obj.data.vertices
              if abs(v.co.z - z) < 0.025 and self.arm_weight(v.co) < 0.3]
        return max(xs) if xs else 0.15

    def deformer(self):
        """Returns {key: function(co) -> new co} for the five measurements."""
        H, spec = self.H, self.spec
        chest_shift = STEP * self.half_width(spec['chest'] * H)
        front = min(v.co.y for v in self.obj.data.vertices
                    if abs(v.co.z - spec['chest'] * H) < 0.04 and self.arm_weight(v.co) < 0.3)

        def girth(centre, half, arm_shift):
            def fn(co):
                w = self.arm_weight(co)
                k = STEP * bump(co.z, centre * H, half * H)
                torso = Vector((co.x * (1 + k), co.y * (1 + k), co.z))
                side = 1 if co.x >= 0 else -1
                arm = co + Vector((side * arm_shift, 0, 0))
                return torso.lerp(arm, w)
            return fn

        def shoulder(co):
            w = self.arm_weight(co)
            side = 1 if co.x >= 0 else -1
            torso = Vector((co.x * (1 + STEP * bump(co.z, 0.79 * H, 0.11 * H)), co.y, co.z))
            return torso.lerp(co + Vector((side * STEP * self.S.x, 0, 0)), w)

        def bust(co):
            w = self.arm_weight(co)
            if co.y >= 0 or w > 0.5:
                return co.copy()
            lift = bump(co.z, spec['chest'] * H, 0.075 * H) * bump(abs(co.x), 0.085, 0.10)
            return co + Vector((0, STEP * front * 0.9 * lift, 0))

        return {
            'chest': girth(spec['chest'], 0.11, chest_shift),
            'waist': girth(spec['waist'], 0.11, 0.0),
            'hip': girth(spec['hip'], 0.12, 0.0),
            'shoulder': shoulder,
            'bust': bust,
        }

    # ── garments ────────────────────────────────────────────────────────────
    def shell(self, name, offset, keep, cuts=(), relax=12, drape=False):
        """Copy of the body, cut cleanly along planes, filtered and pushed outwards."""
        bm = bmesh.new()
        bm.from_mesh(self.obj.data)
        for point, normal, arms_only in cuts:
            for side in ((1, -1) if arms_only else (1,)):
                if arms_only:
                    faces = [f for f in bm.faces if self.arm_weight(f.calc_center_median()) > 0.5
                             and f.calc_center_median().x * side > 0]
                    geom = list({e for f in faces for e in f.edges}) + faces + list({v for f in faces for v in f.verts})
                else:
                    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
                bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-6,
                                       plane_co=Vector((point.x * side, point.y, point.z)),
                                       plane_no=Vector((normal.x * side, normal.y, normal.z)))
        drop = [f for f in bm.faces if not keep(f.calc_center_median(), self.arm_weight(f.calc_center_median()))]
        bmesh.ops.delete(bm, geom=drop, context='FACES')
        loose = [v for v in bm.verts if not v.link_faces]
        bmesh.ops.delete(bm, geom=loose, context='VERTS')
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

        for _ in range(30):  # straighten open edges along themselves
            moved = {}
            for v in bm.verts:
                ring = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
                if len(ring) == 2:
                    moved[v] = v.co * 0.5 + (ring[0].co + ring[1].co) * 0.25
            for v, co in moved.items():
                v.co = co
        for i in range(relax):  # cloth should not show muscle detail
            # thin parts (arms, shoulders) shrink away if smoothed as much as the torso
            free = [v for v in bm.verts if not v.is_boundary and (i < 8 or self.arm_weight(v.co) < 0.05 and v.co.z < 0.74 * self.H)]
            bmesh.ops.smooth_vert(bm, verts=free, factor=0.5,
                                  use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.normal_update()
        for v in bm.verts:
            v.co += v.normal * offset
        for v in bm.verts:  # relaxing can sink cloth into the body: lift it back out
            hit, normal, _, _ = self.bvh.find_nearest(v.co)
            if hit is not None and (v.co - hit).dot(normal) < offset * 0.75:
                v.co = hit + normal * offset
        if drape:
            self._drape(bm, offset)
        self._rim(bm)
        return self._object(name, bm)

    def support(self, z, direction, band=0.03):
        """Furthest the torso or legs reach in a direction at height z."""
        if not hasattr(self, '_torso'):
            self._torso = [v.co.copy() for v in self.obj.data.vertices if self.arm_weight(v.co) < 0.3]
        return max((v.x * direction.x + v.y * direction.y for v in self._torso if abs(v.z - z) < band), default=0.0)

    def _drape(self, bm, offset):
        """Below the chest a top hangs from its widest points instead of clinging."""
        top, hem = self.spec['chest'] * self.H, self.spec['hem'] * self.H
        for v in bm.verts:
            flat = Vector((v.co.x, v.co.y, 0))
            if v.co.z >= top or flat.length < 1e-4:
                continue
            k = 0.85 * smooth(top, hem + 0.35 * (top - hem), v.co.z) * (1 - min(1, self.arm_weight(v.co) * 3))
            if k <= 0:
                continue
            d = flat.normalized()
            target = max(flat.length, self.support(v.co.z, d, 0.045) + offset)
            v.co.x, v.co.y = d.x * (flat.length + (target - flat.length) * k), d.y * (flat.length + (target - flat.length) * k)

    def _rim(self, bm):
        """A raised lip round every opening reads as a hem, cuff or collar."""
        bm.normal_update()
        edges = [e for e in bm.edges if e.is_boundary]
        if not edges:
            return
        normals = {v: v.normal.copy() for e in edges for v in e.verts}
        new = bmesh.ops.extrude_edge_only(bm, edges=edges)['geom']
        for v in [g for g in new if isinstance(g, bmesh.types.BMVert)]:
            source = min(normals, key=lambda o: (o.co - v.co).length_squared)
            v.co += normals[source] * 0.006

    def _object(self, name, bm):
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        for p in mesh.polygons:
            p.use_smooth = True
            p.material_index = 0
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj

    def skirt(self, top, bottom, rings=18, around=56):
        H = self.H
        verts = [v.co for v in self.obj.data.vertices if self.arm_weight(v.co) < 0.3]
        radii = [0.0] * around
        bm = bmesh.new()
        grid = []
        for i in range(rings + 1):
            t = i / rings
            z = (top + (bottom - top) * t) * H
            band = [v for v in verts if abs(v.z - z) < 0.035]
            row = []
            for a in range(around):
                ang = 2 * math.pi * a / around
                d = Vector((math.cos(ang), math.sin(ang), 0))
                support = max((v.x * d.x + v.y * d.y for v in band), default=0.0)
                radii[a] = max(radii[a], support)  # never tuck back in under the hips
                fold = 0.012 * t * math.cos(ang * 12)
                r = radii[a] + 0.018 + 0.07 * t * t + fold
                row.append(bm.verts.new((d.x * r, d.y * r, z)))
            grid.append(row)
        for i in range(rings):
            for a in range(around):
                b = (a + 1) % around
                bm.faces.new((grid[i][a], grid[i + 1][a], grid[i + 1][b], grid[i][b]))
        bm.normal_update()
        return self._object('skirt', bm)

    def belt(self, centre, around=56):
        H = self.H
        bm = bmesh.new()
        grid = []
        for dz, extra in ((0.018, 0.018), (0.013, 0.027), (-0.013, 0.027), (-0.018, 0.020)):
            z = centre * H + dz
            row = []
            for a in range(around):
                ang = 2 * math.pi * a / around
                d = Vector((math.cos(ang), math.sin(ang), 0))
                r = self.support(centre * H, d) + extra
                row.append(bm.verts.new((d.x * r, d.y * r, z)))
            grid.append(row)
        for i in range(len(grid) - 1):
            for a in range(around):
                b = (a + 1) % around
                bm.faces.new((grid[i][a], grid[i + 1][a], grid[i + 1][b], grid[i][b]))
        bm.normal_update()
        return self._object('belt', bm)

    def shoes(self, top):
        """A rounded hull round each foot, so no toes show."""
        bm = bmesh.new()
        for side in (1, -1):
            foot = [v.co for v in self.obj.data.vertices if v.co.z < top * self.H and v.co.x * side > 0]
            part = bmesh.new()
            for co in foot:
                part.verts.new(co)
            hull = bmesh.ops.convex_hull(part, input=part.verts)
            inner = [g for g in hull['geom_interior'] if isinstance(g, bmesh.types.BMVert) and g.is_valid]
            bmesh.ops.delete(part, geom=inner, context='VERTS')
            bmesh.ops.triangulate(part, faces=part.faces)
            for _ in range(1):
                bmesh.ops.subdivide_edges(part, edges=part.edges, cuts=1, use_grid_fill=True)
                bmesh.ops.smooth_vert(part, verts=part.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bmesh.ops.recalc_face_normals(part, faces=part.faces)
            part.normal_update()
            for v in part.verts:
                v.co += v.normal * 0.012
                v.co.z = max(0.0, v.co.z)
            mesh = bpy.data.meshes.new('foot')
            part.to_mesh(mesh)
            part.free()
            bm.from_mesh(mesh)
        return self._object('shoes', bm)

    def garments(self):
        H = self.H
        arm = self.arm_length()

        def level(f):
            return (Vector((0, 0, f * H)), Vector((0, 0, 1)), False)

        def sleeve(fraction):
            s = Vector((self.S.x, 0, self.S.z)) + self.axis * arm * fraction
            return (s, self.axis, True)

        def collar(height, slope=0.28):
            return (Vector((0, 0, height * H)), Vector((0, -slope, 1)).normalized(), False)

        def below_collar(c, height, slope=0.28):
            return c.z - slope * c.y < height * H

        def along(c):
            return (Vector((abs(c.x), 0, c.z)) - self.S).dot(self.axis)

        def top(hem, neck, reach):
            def keep(c, w):
                if w > 0.5:
                    return along(c) < arm * reach
                return hem * H < c.z and below_collar(c, neck)
            return keep

        waist = self.spec['waist']
        hem = self.spec['hem']
        shirt = self.shell('shirt', 0.013, top(hem, 0.838, 0.80),
                           cuts=[level(hem), collar(0.838), sleeve(0.80)], relax=40, drape=True)

        def jacket_keep(c, w):
            if w < 0.5 and c.y < 0 and abs(c.x) < (c.z - 0.70 * H) * 0.30:
                return False  # open V at the front
            return top(hem - 0.025, 0.845, 0.83)(c, w)

        v_planes = [(Vector((0, 0, 0.70 * H)), Vector((1, 0, -0.30)).normalized(), False),
                    (Vector((0, 0, 0.70 * H)), Vector((-1, 0, -0.30)).normalized(), False)]
        jacket = self.shell('jacket', 0.026, jacket_keep,
                            cuts=[level(hem - 0.025), collar(0.845), sleeve(0.83)] + v_planes, relax=60, drape=True)

        trousers = self.shell('trousers', 0.009,
                              lambda c, w: w < 0.5 and 0.055 * H < c.z < (waist + 0.01) * H,
                              cuts=[level(0.055), level(waist + 0.01)])

        bodice = self.shell('dress', 0.014, top(waist - 0.02, 0.822, 0.20),
                            cuts=[level(waist - 0.02), collar(0.822), sleeve(0.20)])
        skirt = self.skirt(waist, 0.27)
        bpy.ops.object.select_all(action='DESELECT')
        skirt.select_set(True)
        self.belt(waist).select_set(True)
        bodice.select_set(True)
        bpy.context.view_layer.objects.active = bodice
        bpy.ops.object.join()

        shoes = self.shoes(0.048)
        return [shirt, jacket, trousers, bodice, shoes]


def build(gender, source_dir, out_dir):
    body = Body(SPEC[gender], source_dir)
    deform = body.deformer()
    objects = [body.obj] + body.garments()

    for obj in objects:
        material = bpy.data.materials.new(obj.name)
        material.use_nodes = True
        material.use_backface_culling = False
        obj.data.materials.clear()
        obj.data.materials.append(material)
        base = [v.co.copy() for v in obj.data.vertices]
        obj.shape_key_add(name='Basis', from_mix=False)
        for name, fn in deform.items():
            key = obj.shape_key_add(name=name, from_mix=False)
            for i, co in enumerate(base):
                key.data[i].co = fn(co)

    bpy.ops.export_scene.gltf(filepath=f'{out_dir}/{gender}.glb', export_format='GLB',
                              export_morph=True, export_morph_normal=True,
                              export_texcoords=False, export_animations=False, export_yup=True)

    H, spec = body.H, SPEC[gender]

    def zone(centre, half=0.055):
        return [round((centre - half) * H, 3), round((centre + half) * H, 3)]

    return {'height': H, 'zones': {k: zone(spec[k]) for k in ('chest', 'waist', 'hip')}}


if __name__ == '__main__':
    source_dir, out_dir = sys.argv[sys.argv.index('--') + 1:]
    manifest = {'step': STEP, **{g: build(g, source_dir, out_dir) for g in SPEC}}
    with open(f'{out_dir}/manifest.json', 'w') as f:
        json.dump(manifest, f, indent=2)
    print('BUILT', json.dumps(manifest))
