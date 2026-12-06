"""Relay brand mark: procedural 3D scene (Blender `bpy` module, Cycles on CPU).

The mark is a monogram "R" made of two objects:
  * the BATON  : a lathe-turned, brushed-aluminium capsule (the stem of the R)
  * the SIGNAL : one continuous luminous resin tube (bowl + leg of the R), the
                 message that leaves the baton and is relayed outward.

Everything is generated from the numbers below: no external models, textures
or HDRIs. The same centre-line drives the flat favicon.svg (see compose.py).
"""
import math
import os

import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from relay_scene_geom import (ARC_C, ARC_R, P0, P1, P2, P4, PJ, R_TUBE,  # noqa: E402,F401
                              STEM_X, STEM_Z)

# ------------------------------------------------------------------ palette
def srgb(hexstr):
    """#rrggbb -> linear RGBA tuple for Blender."""
    h = hexstr.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, 1.0)

PALETTE = {
    "signal": "#FF5A1F",   # brand orange
    "ember": "#FF2E3D",    # hot end of the signal gradient
    "amber": "#FF9A1A",    # cool end of the signal gradient
    "alu": "#A9AEB6",      # baton aluminium
    "ink": "#111110",      # dark background (matches the dashboard)
    "paper": "#FAFAF9",    # light background (matches the dashboard)
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    return scene


# -------------------------------------------------------------- signal mesh
def _seg(px, pz, py, a, b):
    ax, az = a
    bx, bz = b
    dx, dz = bx - ax, bz - az
    ln = math.hypot(dx, dz)
    u = np.clip(((px - ax) * dx + (pz - az) * dz) / (ln * ln), 0, 1)
    d = np.sqrt((px - (ax + u * dx)) ** 2 + (pz - (az + u * dz)) ** 2 + py ** 2)
    return d, u * ln, ln


def signal_field(px, py, pz):
    """Signed distance to the signal tube and arc-length parameter (0..1)."""
    d1, t1, l1 = _seg(px, pz, py, P0, P1)
    ang = np.arctan2(px - ARC_C[0], pz - ARC_C[1])       # 0 at top, clockwise
    planar = np.abs(np.hypot(px - ARC_C[0], pz - ARC_C[1]) - ARC_R)
    d2 = np.where((ang >= 0) & (ang <= math.pi), np.sqrt(planar ** 2 + py ** 2), 1e3)
    l2 = math.pi * ARC_R
    t2 = np.clip(ang, 0, math.pi) * ARC_R
    d3, t3, l3 = _seg(px, pz, py, P2, PJ)
    d4, t4, l4 = _seg(px, pz, py, PJ, P4)
    total = l1 + l2 + l3 + l4
    ds = np.stack([d1, d2, d3, d4])
    ts = np.stack([t1, l1 + t2, l1 + l2 + t3, l1 + l2 + l3 + t4]) / total
    idx = np.argmin(ds, axis=0)
    t = np.take_along_axis(ts, idx[None], 0)[0]
    # bar -> bowl -> bar is one C1 chain (exact min); only the leg is blended in
    # with a polynomial smooth-min, which gives the junction a small liquid fillet
    k = 0.03
    chain = np.minimum(np.minimum(d1, d2), d3)
    h = np.clip(0.5 + 0.5 * (d4 - chain) / k, 0, 1)
    d = d4 * (1 - h) + chain * h - k * h * (1 - h)
    return d - R_TUBE, t


def build_signal(step=0.007):
    from skimage import measure
    lo = np.array([-0.40, -0.30, -1.08])
    hi = np.array([0.94, 0.30, 1.08])
    n = np.ceil((hi - lo) / step).astype(int) + 1
    xs, ys, zs = (lo[i] + np.arange(n[i]) * step for i in range(3))
    gx, gy, gz = np.meshgrid(xs, ys, zs, indexing="ij")
    d, _ = signal_field(gx, gy, gz)
    verts, faces, _, _ = measure.marching_cubes(d.astype(np.float32), 0.0, spacing=(step,) * 3)
    verts = verts + lo
    # two Newton steps onto the true surface -> perfectly smooth shading
    e = 1e-4
    for _ in range(2):
        x, y, z = verts[:, 0], verts[:, 1], verts[:, 2]
        d0, _ = signal_field(x, y, z)
        g = np.stack([
            signal_field(x + e, y, z)[0] - signal_field(x - e, y, z)[0],
            signal_field(x, y + e, z)[0] - signal_field(x, y - e, z)[0],
            signal_field(x, y, z + e)[0] - signal_field(x, y, z - e)[0]], 1) / (2 * e)
        g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        verts = verts - g * d0[:, None]
    _, t = signal_field(verts[:, 0], verts[:, 1], verts[:, 2])
    me = bpy.data.meshes.new("Signal")
    me.vertices.add(len(verts))
    me.vertices.foreach_set("co", verts.astype(np.float32).ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set("vertex_index", faces[:, ::-1].astype(np.int32).ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set("loop_start", np.arange(0, faces.size, 3, dtype=np.int32))
    me.polygons.foreach_set("loop_total", np.full(len(faces), 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.validate()
    attr = me.attributes.new("t", "FLOAT", "POINT")
    attr.data.foreach_set("value", t.astype(np.float32))
    me.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    ob = bpy.data.objects.new("Signal", me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# --------------------------------------------------------------- baton mesh
BAND = (-0.565, -0.435)            # enamel inlay on the baton (z range)
GROOVES = (0.50, 0.42)             # two machined grooves near the top


def build_baton(segments=160):
    r = R_TUBE
    prof = []                       # (radius, z, material index)
    ncap = 40
    for i in range(ncap + 1):       # bottom cap
        a = -math.pi / 2 + (math.pi / 2) * i / ncap
        prof.append((r * math.cos(a), -STEM_Z + r * math.sin(a), 0))
    def groove(zc, w=0.007, depth=0.006):
        return [(r, zc - w, 0), (r - depth, zc - w * 0.45, 0), (r - depth, zc + w * 0.45, 0), (r, zc + w, 0)]
    # enamel band, slightly recessed with tiny chamfers
    b0, b1 = BAND
    prof += [(r, b0 - 0.006, 0), (r - 0.006, b0, 1), (r - 0.006, b1, 0), (r, b1 + 0.006, 0)]
    for zc in sorted(GROOVES):
        prof += groove(zc)
    for i in range(ncap + 1):       # top cap
        a = (math.pi / 2) * i / ncap
        prof.append((r * math.cos(a), STEM_Z + r * math.sin(a), 0))
    verts, faces, mats = [], [], []
    for (rad, z, _m) in prof:
        for s in range(segments):
            a = 2 * math.pi * s / segments
            verts.append((STEM_X + rad * math.cos(a), rad * math.sin(a), z))
    for i in range(len(prof) - 1):
        for s in range(segments):
            s2 = (s + 1) % segments
            faces.append((i * segments + s, i * segments + s2, (i + 1) * segments + s2, (i + 1) * segments + s))
            mats.append(prof[i][2])
    me = bpy.data.meshes.new("Baton")
    me.from_pydata(verts, [], faces)
    me.update()
    me.polygons.foreach_set("material_index", mats)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    ob = bpy.data.objects.new("Baton", me)
    bpy.context.scene.collection.objects.link(ob)
    # weld the poles, keep crisp groove edges
    m = ob.modifiers.new("weld", "WELD")
    m.merge_threshold = 1e-5
    return ob


# ---------------------------------------------------------------- materials
def _nodes(mat):
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    return nt, bsdf


def mat_signal(glow=1.0, pulse_phase=None, pulse_gain=6.0):
    """Luminous resin: subsurface body, clear coat, emission that follows `t`."""
    mat = bpy.data.materials.new("SignalResin")
    mat.use_nodes = True
    nt, bsdf = _nodes(mat)
    N, L = nt.nodes, nt.links
    at = N.new("ShaderNodeAttribute")
    at.attribute_name = "t"
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position, cr.elements[0].color = 0.0, srgb(PALETTE["amber"])
    cr.elements[1].position, cr.elements[1].color = 1.0, srgb(PALETTE["ember"])
    mid = cr.elements.new(0.45)
    mid.color = srgb(PALETTE["signal"])
    L.new(at.outputs["Fac"], ramp.inputs[0])
    L.new(ramp.outputs[0], bsdf.inputs["Base Color"])
    bsdf.inputs["Subsurface Weight"].default_value = 0.65
    bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.30, 0.08)
    bsdf.inputs["Subsurface Scale"].default_value = 0.07
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["IOR"].default_value = 1.5
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.04
    L.new(ramp.outputs[0], bsdf.inputs["Emission Color"])
    # emission: gentle base + stronger toward the end (+ optional travelling pulse)
    m = N.new("ShaderNodeMath")
    m.operation = "MULTIPLY_ADD"
    L.new(at.outputs["Fac"], m.inputs[0])
    m.inputs[1].default_value = 0.40 * glow
    m.inputs[2].default_value = 0.16 * glow
    strength = m.outputs[0]
    if pulse_phase is not None:
        # gaussian bump centred on pulse_phase, wrapping around 0..1 (+ margin)
        def bump(center):
            s = N.new("ShaderNodeMath"); s.operation = "SUBTRACT"
            L.new(at.outputs["Fac"], s.inputs[0]); s.inputs[1].default_value = center
            p = N.new("ShaderNodeMath"); p.operation = "POWER"
            L.new(s.outputs[0], p.inputs[0]); p.inputs[1].default_value = 2.0
            q = N.new("ShaderNodeMath"); q.operation = "MULTIPLY"
            L.new(p.outputs[0], q.inputs[0]); q.inputs[1].default_value = -1.0 / (2 * 0.085 ** 2)
            ex = N.new("ShaderNodeMath"); ex.operation = "EXPONENT"
            L.new(q.outputs[0], ex.inputs[0])
            return ex.outputs[0]
        b = bump(pulse_phase)
        g = N.new("ShaderNodeMath"); g.operation = "MULTIPLY_ADD"
        L.new(b, g.inputs[0]); g.inputs[1].default_value = pulse_gain
        L.new(strength, g.inputs[2])
        strength = g.outputs[0]
    L.new(strength, bsdf.inputs["Emission Strength"])
    return mat


def mat_aluminium():
    """Lathe-turned anodised aluminium: anisotropic, fine circumferential grain."""
    mat = bpy.data.materials.new("BatonAluminium")
    mat.use_nodes = True
    nt, bsdf = _nodes(mat)
    N, L = nt.nodes, nt.links
    bsdf.inputs["Base Color"].default_value = srgb(PALETTE["alu"])
    bsdf.inputs["Metallic"].default_value = 1.0
    bsdf.inputs["Anisotropic"].default_value = 0.75
    tan = N.new("ShaderNodeTangent")
    tan.direction_type = "RADIAL"
    tan.axis = "Z"
    L.new(tan.outputs[0], bsdf.inputs["Tangent"])
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.02, 0.02, 600.0)   # stretched around the axis
    L.new(tc.outputs["Object"], mp.inputs[0])
    noise = N.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.0
    noise.inputs["Detail"].default_value = 6.0
    L.new(mp.outputs[0], noise.inputs["Vector"])
    rr = N.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value = 0.26
    rr.inputs["To Max"].default_value = 0.38
    L.new(noise.outputs["Fac"], rr.inputs[0])
    L.new(rr.outputs[0], bsdf.inputs["Roughness"])
    bump = N.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.0
    bump.inputs["Distance"].default_value = 0.002
    L.new(noise.outputs["Fac"], bump.inputs["Height"])
    L.new(bump.outputs[0], bsdf.inputs["Normal"])
    return mat


def mat_enamel():
    mat = bpy.data.materials.new("BatonEnamel")
    mat.use_nodes = True
    _, bsdf = _nodes(mat)
    bsdf.inputs["Base Color"].default_value = srgb(PALETTE["signal"])
    bsdf.inputs["Roughness"].default_value = 0.25
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.03
    bsdf.inputs["Emission Color"].default_value = srgb(PALETTE["signal"])
    bsdf.inputs["Emission Strength"].default_value = 0.25
    return mat


def build_mark(glow=1.0, pulse_phase=None, step=0.007):
    """Returns an empty parenting the two objects of the mark."""
    root = bpy.data.objects.new("Mark", None)
    bpy.context.scene.collection.objects.link(root)
    sig = build_signal(step)
    sig.data.materials.append(mat_signal(glow, pulse_phase))
    bat = build_baton()
    bat.data.materials.append(mat_aluminium())
    bat.data.materials.append(mat_enamel())
    for ob in (sig, bat):
        ob.parent = root
    return root, sig, bat


# ----------------------------------------------------------------- lighting
def area(name, loc, size, energy, color=(1, 1, 1), target=(0, 0, 0), shape="RECTANGLE"):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = shape
    ld.size = size[0]
    if shape == "RECTANGLE":
        ld.size_y = size[1]
    ld.energy = energy
    ld.color = color
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(ob)
    return ob


def set_world(color, strength=1.0):
    w = bpy.context.scene.world
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
    out = w.node_tree.nodes.get("World Output") or w.node_tree.nodes.new("ShaderNodeOutputWorld")
    w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs[0].default_value = color
    bg.inputs[1].default_value = strength


def camera(loc, target, lens=85, ortho=None):
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cd.sensor_width = 36
    if ortho:
        cd.type = "ORTHO"
        cd.ortho_scale = ortho
    ob = bpy.data.objects.new("Cam", cd)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    return ob


def render_settings(w, h, samples=128, transparent=True, look=os.environ.get("RELAY_LOOK", "AgX - Punchy"), view=os.environ.get("RELAY_VIEW", "AgX"),
                    exposure=0.0, threads=4):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.015
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    sc.cycles.max_bounces = 8
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 6.0
    sc.render.threads_mode = "FIXED"
    sc.render.threads = threads
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "16"
    sc.view_settings.view_transform = view
    try:
        sc.view_settings.look = look
    except Exception:
        pass
    sc.view_settings.exposure = exposure
    return sc


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
