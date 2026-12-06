"""Render the Relay shots.  Usage:

    python3 render.py mark    OUT.png [--res 1024] [--samples 160]
    python3 render.py hero    OUT.png --theme dark|light [--res 1600x800]
    python3 render.py fanout  OUT.png [--res 1600x720]
    python3 render.py anim    OUT_DIR [--frames 40] [--res 420]

Raw renders go to a scratch folder; compose.py turns them into the final assets.
"""
import argparse
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import relay_scene as rs  # noqa: E402

MARK_YAW, MARK_PITCH = -24.0, 0.0     # the "house angle" of the mark


def pose(root, yaw=MARK_YAW, pitch=MARK_PITCH, loc=(0, 0, 0), scale=1.0):
    root.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    root.location = loc
    root.scale = (scale,) * 3


def shot_mark(out, res, samples, yaw=MARK_YAW, phase=None, glow=1.0, step=0.007):
    rs.reset()
    root, sig, bat = rs.build_mark(glow=glow, pulse_phase=phase, step=step)
    pose(root, yaw)
    mark_rig((0, 0, 0), 1.0, sig, bat)
    rs.set_world((0.02, 0.022, 0.026, 1), 1.0)
    rs.camera((0.0, -11.0, 1.1), (0.01, 0, 0.0), lens=135)
    rs.render_settings(res, res, samples, transparent=True)
    rs.render(out)


# ------------------------------------------------------------ floor / props
def floor(theme):
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.98))
    ob = bpy.context.object
    mat = bpy.data.materials.new("Floor")
    mat.use_nodes = True
    nt, bsdf = rs._nodes(mat)
    N, L = nt.nodes, nt.links
    if theme == "dark":
        bsdf.inputs["Base Color"].default_value = rs.srgb("#0B0B0C")
        # satin stone: roughness breaks up the reflections a little
        tc = N.new("ShaderNodeTexCoord")
        noise = N.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 2.2
        noise.inputs["Detail"].default_value = 8.0
        noise.inputs["Roughness"].default_value = 0.6
        L.new(tc.outputs["Object"], noise.inputs["Vector"])
        mr = N.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = 0.14
        mr.inputs["To Max"].default_value = 0.30
        L.new(noise.outputs["Fac"], mr.inputs[0])
        L.new(mr.outputs[0], bsdf.inputs["Roughness"])
        bsdf.inputs["Specular IOR Level"].default_value = 0.5
    else:
        bsdf.inputs["Base Color"].default_value = rs.srgb("#F4F3F0")
        bsdf.inputs["Roughness"].default_value = 0.42
    ob.data.materials.append(mat)
    return ob


def curve_tube(points, radius, mat, name="Trail"):
    cd = bpy.data.curves.new(name, "CURVE")
    cd.dimensions = "3D"
    cd.bevel_depth = radius
    cd.bevel_resolution = 6
    cd.resolution_u = 24
    sp = cd.splines.new("BEZIER")
    sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    cd.use_fill_caps = True
    ob = bpy.data.objects.new(name, cd)
    ob.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def link_lights(lights, objs, name="Lit"):
    """Light linking: these lights only touch `objs` (keeps softboxes off the floor)."""
    coll = bpy.data.collections.new(name)
    for o in objs:
        coll.objects.link(o)
    for l in lights:
        l.light_linking.receiver_collection = coll


def trail_material(color_hex, strength, x0, x1):
    """Emissive line that fades out between world x0 and x1."""
    mat = bpy.data.materials.new("Trail")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    out = N.new("ShaderNodeOutputMaterial")
    em = N.new("ShaderNodeEmission")
    em.inputs[0].default_value = rs.srgb(color_hex)
    geo = N.new("ShaderNodeNewGeometry")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(geo.outputs["Position"], sep.inputs[0])
    mr = N.new("ShaderNodeMapRange")
    mr.interpolation_type = "SMOOTHSTEP"
    mr.inputs["From Min"].default_value = x0
    mr.inputs["From Max"].default_value = x1
    mr.inputs["To Min"].default_value = strength
    mr.inputs["To Max"].default_value = 0.0
    L.new(sep.outputs["X"], mr.inputs[0])
    L.new(mr.outputs[0], em.inputs[1])
    L.new(em.outputs[0], out.inputs[0])
    return mat


def mark_rig(tgt, s, sig, bat):
    """Softbox rig for the mark. Tall boxes read as long clean streaks on the baton."""
    L = rs.area
    x = tgt[0]
    warm, cool = (1.0, 0.93, 0.86), (0.80, 0.88, 1.0)
    lights = [
        L("Key", (x - 4.2, -3.0, 1.8), (1.3, 9.0), 700 * s, warm, target=tgt),
        L("Fill", (x + 4.4, -2.6, 0.2), (1.2, 9.0), 160 * s, cool, target=tgt),
        L("RimL", (x - 2.8, 2.4, 0.6), (0.7, 9.0), 520 * s, cool, target=tgt),
        L("RimR", (x + 2.9, 2.2, 0.8), (0.7, 9.0), 620 * s, (1, 1, 1), target=tgt),
        L("Top", (x + 0.2, -0.6, 3.6), (4.0, 1.2), 240 * s, (1, 1, 1), target=tgt),
        L("Front", (x - 0.9, -6.0, 0.0), (0.35, 9.0), 40 * s, (1, 1, 1), target=tgt),
    ]
    link_lights(lights, [sig, bat])
    # a wide card that only the metal sees: fills the baton's dark core
    card = L("BatonCard", (x - 1.9, -5.5, 0.4), (1.8, 9.0), 110 * s, (1, 1, 1), target=tgt)
    link_lights([card], [bat], "BatonOnly")
    return lights + [card]


HERO_X = -2.15


def fan_trails(start, ends, mat, radius=0.008):
    for e in ends:
        curve_tube([start, start + Vector((0.9, 0.0, 0)),
                    Vector(((start.x + e.x) * 0.5 - 0.6, start.y + (e.y - start.y) * 0.5, start.z)), e],
                   radius, mat)


def shot_hero(out, res, samples, theme):
    w, h = res
    rs.reset()
    dark = theme == "dark"
    root, sig, bat = rs.build_mark(glow=1.6 if dark else 0.9)
    pose(root, -24, 0, loc=(HERO_X, 0, 0))
    fl = floor(theme)
    tgt = (HERO_X, 0, 0)
    zf = -0.98
    mark_rig(tgt, 0.8 if dark else 0.9, sig, bat)
    mat = trail_material(rs.PALETTE["signal"], 9.0 if dark else 1.6, *((HERO_X + 1.2, 5.4) if dark else (50, 60)))
    start = Vector((HERO_X + 0.72, -0.25, zf + 0.008))
    n = 7
    fan_trails(start, [Vector((6.0, -1.5 + 6.6 * (i / (n - 1)) ** 1.25, start.z)) for i in range(n)], mat)
    if dark:
        rs.set_world(rs.srgb("#0A0A0B"), 1.0)
    else:
        rs.set_world((1, 1, 1, 1), 0.22)
        fl.is_shadow_catcher = True
        rs.area("Shadow", (HERO_X - 1.2, -2.0, 6.0), (3.5, 3.5), 500, target=(HERO_X, 0, zf))
    rs.camera((0.0, -12.5, 1.7), (0.0, 0, -0.12), lens=62)
    rs.render_settings(w, h, samples, transparent=not dark)
    rs.render(out)


# --------------------------------------------------------------- fan-out art
def token(kind, loc, color_hex, scale=0.34):
    """Abstract 'network' tokens: plain solids, deliberately not real logos."""
    if kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1)
    elif kind == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1.62)
    elif kind == "torus":
        bpy.ops.mesh.primitive_torus_add(major_radius=0.78, minor_radius=0.32, major_segments=128, minor_segments=48)
    elif kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.9, depth=1.3)
    elif kind == "cone":
        bpy.ops.mesh.primitive_cone_add(vertices=128, radius1=1.0, depth=1.7)
    elif kind == "ico":
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.08)
    elif kind == "prism":
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=1.0, depth=1.2)
    elif kind == "pill":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=0.78)
    ob = bpy.context.object
    if kind == "pill":
        ob.scale = (1.0, 1.0, 1.45)
    if kind in ("cube", "cyl", "cone", "ico", "prism"):
        bv = ob.modifiers.new("bevel", "BEVEL")
        bv.width = 0.12 if kind != "ico" else 0.06
        bv.segments = 8
        bv.limit_method = "ANGLE"
        bv.angle_limit = math.radians(35)
    if kind in ("torus", "cyl", "prism"):
        ob.rotation_euler = (math.radians(90), 0, math.radians(20))
    if kind == "cube":
        ob.rotation_euler = (0, 0, math.radians(28))
    if kind == "ico":
        ob.rotation_euler = (0.3, 0.2, 0.5)
    bpy.ops.object.shade_smooth()
    ob.scale = tuple(c * scale for c in ob.scale)
    ob.location = loc
    mat = bpy.data.materials.new("Token")
    mat.use_nodes = True
    _, bsdf = rs._nodes(mat)
    bsdf.inputs["Base Color"].default_value = rs.srgb(color_hex)
    bsdf.inputs["Roughness"].default_value = 0.32
    bsdf.inputs["Coat Weight"].default_value = 0.6
    bsdf.inputs["Coat Roughness"].default_value = 0.08
    ob.data.materials.append(mat)
    return ob


TOKENS = ["sphere", "cube", "torus", "cone", "pill", "prism", "ico", "cyl"]


def shot_fanout(out, res, samples, theme):
    """One post, many networks: the signal leaves the mark and fans out to 8 abstract tokens."""
    w, h = res
    rs.reset()
    dark = theme == "dark"
    root, sig, bat = rs.build_mark(glow=1.6 if dark else 0.9)
    mx = -3.7
    pose(root, -24, 0, loc=(mx, 0, 0))
    fl = floor(theme)
    mark_rig((mx, 0, 0), 0.8 if dark else 0.9, sig, bat)
    zf = -0.98
    start = Vector((mx + 0.72, -0.25, zf + 0.008))
    mat = trail_material(rs.PALETTE["signal"], 9.0 if dark else 1.6, 50, 60)   # no fade
    n = len(TOKENS)
    toks, ends = [], []
    for i, kind in enumerate(TOKENS):
        f = i / (n - 1)
        ang = math.radians(-50 + 100 * f)
        rad = 4.6
        p = Vector((start.x + 0.6 + rad * math.cos(ang), 1.2 + rad * math.sin(ang) * 1.1, zf))
        lift = {"sphere": 0.34, "cube": 0.275, "torus": 0.375, "cone": 0.29, "pill": 0.385,
                "prism": 0.34, "ico": 0.33, "cyl": 0.306}[kind]
        toks.append(token(kind, (p.x, p.y, zf + lift * 0.26 / 0.34), "#ECEAE4", scale=0.26))
        ends.append(Vector((p.x, p.y, start.z)))
    for e in ends:
        d = e - start
        curve_tube([start, start + Vector((0.8, 0, 0)), start + Vector((0.8 + d.x * 0.38, d.y * 0.24, 0)), e],
                   0.011, mat)
    c = (start.x + 4.5, 1.2, zf)
    tl = [rs.area("TokKey", (c[0] - 3.0, -5.0, 6.0), (6.0, 6.0), 1500 if dark else 900, (1.0, 0.96, 0.92), target=c),
          rs.area("TokRim", (c[0] + 1.0, 8.0, 2.5), (10.0, 1.0), 1600 if dark else 500, (0.8, 0.88, 1.0), target=c)]
    link_lights(tl, toks, "Tokens")
    if dark:
        rs.set_world(rs.srgb("#0A0A0B"), 1.0)
    else:
        rs.set_world((1, 1, 1, 1), 0.22)
        fl.is_shadow_catcher = True
        rs.area("Shadow", (0.0, -2.0, 9.0), (6.0, 6.0), 1800, target=(0, 0.5, zf))
    rs.camera((-0.75, -23.0, 13.0), (-0.75, 0.30, -0.3), lens=96)
    rs.render_settings(w, h, samples, transparent=not dark)
    rs.render(out)


def shot_anim(outdir, res, samples, frames):
    os.makedirs(outdir, exist_ok=True)
    for i in range(frames):
        f = i / frames
        # the pulse runs baton -> leg tip (with a short off-screen rest), the mark sways
        phase = -0.25 + 1.6 * f
        yaw = MARK_YAW + 14.0 * math.sin(2 * math.pi * f)
        shot_mark(os.path.join(outdir, f"f{i:03d}.png"), res, samples, yaw=yaw, phase=phase, glow=0.8, step=0.01)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("shot")
    ap.add_argument("out")
    ap.add_argument("--res", default=None)
    ap.add_argument("--samples", type=int, default=128)
    ap.add_argument("--theme", default="dark")
    ap.add_argument("--frames", type=int, default=40)
    ap.add_argument("--yaw", type=float, default=MARK_YAW)
    a = ap.parse_args()

    def wh(default):
        if not a.res:
            return default
        if "x" in a.res:
            return tuple(int(v) for v in a.res.split("x"))
        return (int(a.res), int(a.res))

    if a.shot == "mark":
        shot_mark(a.out, wh((1024, 1024))[0], a.samples, yaw=a.yaw)
    elif a.shot == "hero":
        shot_hero(a.out, wh((1600, 800)), a.samples, a.theme)
    elif a.shot == "fanout":
        shot_fanout(a.out, wh((1600, 700)), a.samples, a.theme)
    elif a.shot == "anim":
        shot_anim(a.out, wh((420, 420))[0], a.samples, a.frames)
