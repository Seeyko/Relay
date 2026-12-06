"""Platform badges for the fan-out illustration.

Each network Relay integrates is a small 3D badge: a rounded tile with the platform's
glyph standing proud of its face. The glyph outlines are imported untouched from the
SVG files in `icons/` (see icons/README.md for sources and licenses) and only extruded,
so the shapes stay those of the official marks.
"""
import math
import os
import re
import tempfile

import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt, interpolate_bezier

import relay_scene as rs

ICON_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")

# name -> optical size of the 24-unit glyph box relative to the tile width.
# Marks that fill their whole box (LinkedIn, Facebook) are set a little smaller,
# open marks a little larger, so the eight badges carry the same visual weight.
PLATFORMS = {
    "x": 0.56,
    "linkedin": 0.58,
    "facebook": 0.64,
    "instagram": 0.60,
    "threads": 0.60,
    "youtube": 0.70,
    "tiktok": 0.60,
    "website": 0.66,
}
ORDER = ["youtube", "instagram", "x", "linkedin", "facebook", "threads", "tiktok", "website"]

TILE = 1.0          # tile width (local units, before the badge is scaled)
TILE_T = 0.17       # tile thickness
GLYPH_T = 0.045     # how far the glyph stands out of the face


def _enable_svg():
    import addon_utils
    addon_utils.enable("io_curve_svg")


def import_glyph(name):
    """Import icons/NAME.svg as one 2D curve object, centred, 1 unit = the 24-unit box."""
    _enable_svg()
    with open(os.path.join(ICON_DIR, name + ".svg")) as fh:
        svg = fh.read()
    # a 24x24 reference square, imported with the glyph, gives the importer's scale and origin
    svg = re.sub(r"(<path )", r'<path d="M0 0h24v24H0z"/>\1', svg, count=1)
    tmp = os.path.join(tempfile.mkdtemp(prefix="relay-glyph-"), name + ".svg")
    with open(tmp, "w") as fh:
        fh.write(svg)
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=tmp)
    new = [o for o in bpy.data.objects if o not in before]
    os.remove(tmp)
    os.rmdir(os.path.dirname(tmp))

    def bbox(o):
        xs = [o.matrix_world @ p.co for s in o.data.splines for p in s.bezier_points]
        xs += [o.matrix_world @ p.co.to_3d() for s in o.data.splines for p in s.points]
        return (min(v.x for v in xs), min(v.y for v in xs), max(v.x for v in xs), max(v.y for v in xs))
    new.sort(key=lambda o: o.name)
    bpy.context.view_layer.update()
    boxes = [bbox(o) for o in new]
    # the reference square: a single 4-point spline (ties broken by the larger box)
    def is_ref(i):
        sp = new[i].data.splines
        return len(sp) == 1 and len(sp[0].bezier_points) + len(sp[0].points) <= 5
    ref_i = max((i for i in range(len(new)) if is_ref(i)), key=lambda i: boxes[i][2] - boxes[i][0])
    x0, y0, x1, y1 = boxes[ref_i]
    ref = new.pop(ref_i)
    bpy.data.objects.remove(ref)
    k = 1.0 / (x1 - x0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    glyph = new[0]
    for o in new[1:]:                      # (our files have a single path, but be safe)
        for s in o.data.splines:
            ns = glyph.data.splines.new(s.type)
            ns.bezier_points.add(len(s.bezier_points) - 1)
            for a, b in zip(ns.bezier_points, s.bezier_points):
                a.co, a.handle_left, a.handle_right = b.co, b.handle_left, b.handle_right
            ns.use_cyclic_u = s.use_cyclic_u
        bpy.data.objects.remove(o)
    mw = glyph.matrix_world.copy()
    for s in glyph.data.splines:           # bake: centre on the box, 1 unit wide
        for p in s.bezier_points:
            for attr in ("co", "handle_left", "handle_right"):
                v = mw @ getattr(p, attr)
                setattr(p, attr, ((v.x - cx) * k, (v.y - cy) * k, 0.0))
    glyph.matrix_world.identity()
    for c in list(glyph.users_collection):
        c.objects.unlink(glyph)
    bpy.context.scene.collection.objects.link(glyph)
    glyph.data.materials.clear()
    return glyph


def _outlines(curve, res=14):
    """Sample the Bezier splines of a glyph curve into closed 2D polylines."""
    loops = []
    for sp in curve.data.splines:
        bp = sp.bezier_points
        pts = []
        for i in range(len(bp)):
            a, b = bp[i], bp[(i + 1) % len(bp)]
            chord = b.co - a.co
            straight = all(abs((h - a.co).cross(chord).z) < 1e-7 for h in (a.handle_right, b.handle_left))
            seg = [a.co, b.co] if straight else interpolate_bezier(a.co, a.handle_right, b.handle_left, b.co, res + 1)
            pts += [Vector((p.x, p.y)) for p in seg[:-1]]
        clean = [p for i, p in enumerate(pts) if (p - pts[i - 1]).length > 1e-6]
        if len(clean) >= 3:
            loops.append(clean)
    return loops


def _slab(name, loops, depth, bevel, segments, mat):
    """Closed outlines (holes found by nesting) -> a slab from z=-depth to z=0 with a small
    chamfered edge. The outline itself is neither grown nor shrunk."""
    verts, faces = [], []
    for lp in loops:
        faces.append(list(range(len(verts), len(verts) + len(lp))))
        verts += lp
    v2, _e, f2, *_ = delaunay_2d_cdt(verts, [], faces, 3, 1e-7)
    me = bpy.data.meshes.new(name)
    me.from_pydata([(v.x, v.y, 0.0) for v in v2], [], [list(f) for f in f2])
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    so = ob.modifiers.new("solid", "SOLIDIFY")
    so.thickness, so.offset = depth, -1.0
    bv = ob.modifiers.new("bevel", "BEVEL")
    bv.width, bv.segments = bevel, segments
    bv.limit_method, bv.angle_limit = "ANGLE", math.radians(50)
    dg = bpy.context.evaluated_depsgraph_get()
    done = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = done
    bpy.data.meshes.remove(me)
    done.polygons.foreach_set("use_smooth", [True] * len(done.polygons))
    done.set_sharp_from_angle(angle=math.radians(40))
    for p in done.polygons:               # front and back stay perfectly flat
        if abs(p.normal.z) > 0.999:
            p.use_smooth = False
    done.materials.append(mat)
    return ob


def squircle(width=TILE, n=4.6, count=240):
    """Rounded tile outline (superellipse)."""
    a = width / 2
    out = []
    for i in range(count):
        t = 2 * math.pi * i / count
        c, s = math.cos(t), math.sin(t)
        out.append(Vector((a * math.copysign(abs(c) ** (2 / n), c), a * math.copysign(abs(s) ** (2 / n), s))))
    return out


def _mat(name, color, rough, coat=1.0, coat_rough=0.05, metallic=0.0, emission=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    _, bsdf = rs._nodes(mat)
    bsdf.inputs["Base Color"].default_value = rs.srgb(color)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if emission:
        bsdf.inputs["Emission Color"].default_value = rs.srgb(color)
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat


def materials(style):
    """(tile, glyph) materials. `ceramic`: white tile, ink glyph. `onyx`: ink tile, white glyph."""
    if style == "ceramic":
        return (_mat("TileCeramic", "#EEECE6", 0.50, coat=0.35, coat_rough=0.30),
                _mat("GlyphInk", "#141413", 0.45, coat=0.5, coat_rough=0.25))
    return (_mat("TileOnyx", "#1B1B1A", 0.45, coat=0.5, coat_rough=0.25),
            _mat("GlyphCeramic", "#F4F2EC", 0.50, coat=0.35, coat_rough=0.30))


def badge(name, mats, size=1.0):
    """Tile + glyph under one empty. Local frame: face towards +Z, up is +Y, origin at
    the middle of the bottom edge on the back of the tile."""
    root = bpy.data.objects.new("Badge_" + name, None)
    bpy.context.scene.collection.objects.link(root)
    tile = _slab("Tile_" + name, [squircle()], TILE_T, 0.03, 5, mats[0])
    curve = import_glyph(name)
    k = PLATFORMS[name]
    glyph = _slab("Glyph_" + name, [[p * k for p in lp] for lp in _outlines(curve)], GLYPH_T * 2, 0.007, 2, mats[1])
    bpy.data.objects.remove(curve)
    tile.location = (0, TILE / 2, TILE_T)
    glyph.location = (0, TILE / 2, TILE_T + GLYPH_T)   # the lower half of the glyph slab is sunk in the tile
    for ob in (tile, glyph):
        ob.parent = root
    root.scale = (size,) * 3
    return root, [tile, glyph]
