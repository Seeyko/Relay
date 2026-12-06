"""Render the Relay shots.  Usage:

    python3 render.py mark    OUT.png [--res 1024] [--samples 160]
    python3 render.py hero    OUT.png --theme dark|light [--res 1600x800]
    python3 render.py fanout  OUT.png --theme dark|light [--res 1600x720] [--style ceramic|onyx]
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


def signal_line(a, b, radius, mat, name="Line"):
    """One smooth line on the floor: leaves `a` along +X (the lines share a trunk), lands on `b`."""
    cd = bpy.data.curves.new(name, "CURVE")
    cd.dimensions = "3D"
    cd.bevel_depth = radius
    cd.bevel_resolution = 6
    cd.resolution_u = 64
    cd.use_fill_caps = True
    sp = cd.splines.new("BEZIER")
    sp.bezier_points.add(1)
    p, q = sp.bezier_points
    reach = (b - a).length
    p.co, q.co = a, b
    p.handle_left, p.handle_right = a - Vector((0.1, 0, 0)), a + Vector((0.20 * reach + 0.30 * (b.x - a.x), 0, 0))
    q.handle_left, q.handle_right = b - (b - a).normalized() * 0.30 * reach, b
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
def floor_point(cam, u, v, z):
    """World point on the plane Z=z seen at screen position (u, v), both 0..1 from the top left."""
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    tr, br, bl, tl = cam.data.view_frame(scene=sc)
    p = tl + (tr - tl) * u + (bl - tl) * v
    o = cam.matrix_world.translation
    d = (cam.matrix_world @ p) - o
    return o + d * ((z - o.z) / d.z)


def arc_points(n, centre, a, b, t0, t1, aspect, power=2.0):
    """n points evenly spaced (in pixels) on a screen-space arc around `centre`: a quarter
    of a superellipse, from angle t0 (0 = to the right) to t1 (90 = straight up)."""
    def pt(t):
        c, s_ = math.cos(t), math.sin(t)
        return (centre[0] + a * math.copysign(abs(c) ** (2 / power), c),
                centre[1] - b * math.copysign(abs(s_) ** (2 / power), s_))
    pts = [pt(math.radians(t1 + (t0 - t1) * i / 600)) for i in range(601)]
    acc = [0.0]
    for p, q in zip(pts, pts[1:]):
        acc.append(acc[-1] + math.hypot((q[0] - p[0]) * aspect, q[1] - p[1]))
    out = []
    for i in range(n):
        want = acc[-1] * i / (n - 1)
        out.append(pts[min(range(len(acc)), key=lambda k: abs(acc[k] - want))])
    return out


def shot_fanout(out, res, samples, theme, style=None):
    """One post, many networks: the signal leaves the mark and fans out to the eight
    platforms Relay integrates, each one a badge carrying the platform's own glyph."""
    import relay_icons as ri
    w, h = res
    rs.reset()
    dark = theme == "dark"
    zf = -0.98
    # long lens, lower than before: the R is seen almost face-on and the badges keep one size
    elev, dist, tgt = math.radians(21.0), 44.0, Vector((0.0, 0.0, -0.2))
    cam = rs.camera((tgt.x, tgt.y - dist * math.cos(elev), tgt.z + dist * math.sin(elev)), tgt, lens=150)
    rs.render_settings(w, h, samples, transparent=not dark)

    m = floor_point(cam, 0.130, 0.850, zf)
    root, sig, bat = rs.build_mark(glow=1.6 if dark else 0.9)
    pose(root, -24, 0, loc=(m.x, m.y, 0))
    fl = floor(theme)
    mark_rig((m.x, m.y, 0), 0.8 if dark else 0.9, sig, bat)

    start = Vector((m.x + 0.72, m.y - 0.25, zf + 0.008))
    mat = trail_material(rs.PALETTE["signal"], 9.0 if dark else 1.6, 500, 600)   # no fade
    mats = ri.materials(style or ("ceramic" if dark else "onyx"))
    size, lean = 0.80, math.radians(6.0)
    parts = []
    for i, (name, (u, v)) in enumerate(zip(ri.ORDER, arc_points(len(ri.ORDER), (0.270, 0.890), 0.655, 0.650, 0, 87, w / h, 2.9))):
        p = floor_point(cam, u, v, zf)
        to_cam = cam.location - p
        # far badges are drawn a touch larger, so the eight read at about the same size
        badge, objs = ri.badge(name, mats, size * (to_cam.length / dist) ** 0.7)
        yaw = math.atan2(to_cam.x, -to_cam.y) + math.radians((-5, 4, -3, 5, -4, 3, -5, 4)[i])
        badge.rotation_euler = (math.pi / 2 - lean, 0, -yaw)
        badge.location = (p.x, p.y, zf)
        parts += objs
        end = Vector((p.x, p.y - 0.06, start.z))
        signal_line(start, end, 0.013, mat)
    c = floor_point(cam, 0.62, 0.55, zf)
    tl = [rs.area("BadgeKey", (c.x - 5.0, c.y - 9.0, 7.0), (7.0, 7.0), 2600 if dark else 1500, (1.0, 0.96, 0.92), target=c),
          rs.area("BadgeFill", (c.x + 7.0, c.y - 8.0, 1.5), (5.0, 5.0), 500 if dark else 300, (0.85, 0.9, 1.0), target=c),
          rs.area("BadgeRim", (c.x + 1.0, c.y + 9.0, 4.0), (14.0, 1.2), 2600 if dark else 600, (0.8, 0.88, 1.0), target=c)]
    link_lights(tl, parts, "Badges")
    if dark:
        rs.set_world(rs.srgb("#0A0A0B"), 1.0)
    else:
        rs.set_world((1, 1, 1, 1), 0.22)
        fl.is_shadow_catcher = True
        rs.area("Shadow", (c.x - 3.0, c.y - 2.0, 9.0), (6.0, 6.0), 1800, target=(c.x - 2.0, c.y, zf))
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
    ap.add_argument("--style", default=None, help="fanout badges: onyx or ceramic")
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
        shot_fanout(a.out, wh((1600, 720)), a.samples, a.theme, a.style)
    elif a.shot == "anim":
        shot_anim(a.out, wh((420, 420))[0], a.samples, a.frames)
