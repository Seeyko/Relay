"""Turn the raw Cycles renders into the final Relay assets (Pillow + numpy only).

    python3 compose.py RAW_DIR ASSETS_DIR

Grading, bloom, grain, typography (Inter Display / Inter / JetBrains Mono),
rounded corners, favicons, the animated WebP and the flat favicon.svg.
"""
import glob
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

INK, PAPER = (17, 17, 16), (250, 250, 249)
SIGNAL, AMBER, EMBER, ALU = "#FF5A1F", "#FF9A1A", "#FF2E3D", "#8E949E"
FONT_DIRS = ["/usr/share/fonts/opentype/inter", "/usr/share/fonts/truetype/jetbrains-mono",
             os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")]


def font(name, size):
    for d in FONT_DIRS:
        p = os.path.join(d, name)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    raise FileNotFoundError(name)


def load(path):
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.float32) / 255.0


def to_img(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def grade(rgb, sat=1.12, contrast=1.04):
    lum = (rgb * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
    rgb = lum + (rgb - lum) * sat
    return np.clip((rgb - 0.5) * contrast + 0.5, 0, 1)


def blur(a, r):
    return np.asarray(to_img(a).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255.0


def bloom(rgb, thresh=0.62, amount=0.55):
    hot = np.clip(rgb - thresh, 0, 1) / (1 - thresh)
    g = blur(hot, 6) * 0.5 + blur(hot, 22) * 0.35 + blur(hot, 70) * 0.3
    return 1 - (1 - rgb) * (1 - np.clip(g * amount, 0, 1))


def grain(rgb, amount=0.012, seed=7):
    rng = np.random.default_rng(seed)
    return rgb + rng.normal(0, amount, rgb.shape[:2] + (1,)).astype(np.float32)


def rounded(img, radius):
    w, h = img.size
    m = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 4 - 1, h * 4 - 1], radius * 4, fill=255)
    img = img.convert("RGBA")
    img.putalpha(m.resize((w, h), Image.LANCZOS))
    return img


def tracked(draw, xy, text, fnt, fill, tracking=0.0):
    """Draw text with letter-spacing (em units) while keeping the font's kerning."""
    x, y = xy
    for i, ch in enumerate(text):
        off = fnt.getlength(text[:i + 1]) - fnt.getlength(ch)
        draw.text((x + off + i * tracking * fnt.size, y), ch, font=fnt, fill=fill)
    return fnt.getlength(text) + (len(text) - 1) * tracking * fnt.size


def save_png(img, path, colors=None):
    if colors:
        img = img.quantize(colors, method=Image.Quantize.FASTOCTREE if img.mode == "RGBA" else Image.Quantize.MEDIANCUT,
                           dither=Image.Dither.FLOYDSTEINBERG)
    img.save(path, optimize=True)
    print(f"{os.path.basename(path):28s} {img.size[0]}x{img.size[1]}  {os.path.getsize(path) / 1024:.0f} KB")


# ------------------------------------------------------------------- banners
TAGLINE = "The agent-first social media scheduler."
FACTS = ["MCP + REST", "one Go binary", "one SQLite file"]


def dark_plate(raw):
    """Black studio render -> ink background with a soft pool of light, bloom and grain."""
    a = load(raw)[..., :3]
    h, w = a.shape[:2]
    a = bloom(grade(a, 1.15, 1.03))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # pool of light behind the mark, falling off to ink
    cx, cy = 0.30 * w, 0.52 * h
    d = np.sqrt(((xx - cx) / (0.62 * w)) ** 2 + ((yy - cy) / (0.95 * h)) ** 2)
    pool = np.clip(1 - d, 0, 1)[..., None] ** 2
    base = np.array(INK, np.float32) / 255 * (0.62 + 0.9 * pool) + np.array([0.030, 0.018, 0.012]) * pool
    a = 1 - (1 - a) * (1 - base)                       # screen the render over the plate
    return np.clip(grain(a, 0.004), 0, 1)


def light_plate(raw):
    a = load(raw)
    h, w = a.shape[:2]
    rgb, al = grade(a[..., :3], 1.18, 1.05), a[..., 3:]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - 0.30 * w) / (0.8 * w)) ** 2 + ((yy - 0.45 * h) / (1.1 * h)) ** 2)
    base = np.array(PAPER, np.float32) / 255 - 0.045 * np.clip(d, 0, 1)[..., None] ** 1.5
    out = rgb * al + base * (1 - al)
    return np.clip(grain(out, 0.003), 0, 1)


def typeset(img, theme, scale=1.0, x=None, y=None, facts=True):
    w, h = img.size
    d = ImageDraw.Draw(img)
    fg = PAPER if theme == "dark" else INK
    mid = (176, 175, 170) if theme == "dark" else (88, 88, 84)
    dim = (124, 123, 119) if theme == "dark" else (128, 128, 123)
    s = scale * w / 1600
    x = int((x if x is not None else 0.415) * w)
    y = int((y if y is not None else 0.150) * h)
    f1 = font("InterDisplay-SemiBold.otf", int(212 * s))
    tracked(d, (x - int(10 * s), y), "Relay", f1, fg, -0.022)
    f2 = font("Inter-Medium.otf", int(35 * s))
    y2 = y + int(246 * s)
    tracked(d, (x, y2), TAGLINE, f2, mid, -0.008)
    if facts:
        f3 = font("JetBrainsMono-Regular.ttf", int(20.5 * s))
        y3 = y2 + int(62 * s)
        cx = x
        for i, t in enumerate(FACTS):
            if i:
                r = 3.2 * s
                d.ellipse([cx + 13 * s - r, y3 + 14 * s - r, cx + 13 * s + r, y3 + 14 * s + r], fill=SIGNAL)
                cx += 28 * s
            cx += tracked(d, (cx, y3), t, f3, dim, 0.0) + 2 * s
    return img


def banners(raw, out):
    for theme, plate in (("dark", dark_plate), ("light", light_plate)):
        src = os.path.join(raw, f"hero_{theme}.png")
        if not os.path.exists(src):
            continue
        img = typeset(to_img(plate(src)), theme)
        save_png(rounded(img, 28), os.path.join(out, f"banner-{theme}.png"))
        if theme == "dark":
            soc = to_img(plate(src)).resize((1280, 640), Image.LANCZOS)
            soc = typeset(soc, theme, scale=1.08, x=0.405, y=0.125)
            save_png(soc.convert("RGB"), os.path.join(out, "social-preview.png"))
    for theme, plate in (("dark", dark_plate), ("light", light_plate)):
        src = os.path.join(raw, f"fan_{theme}.png")
        if os.path.exists(src):
            save_png(rounded(to_img(plate(src)), 28), os.path.join(out, f"fanout-{theme}.png"))


# ---------------------------------------------------------------- mark/icons
def mark_rgba(path):
    a = load(path)
    a[..., :3] = grade(a[..., :3], 1.15, 1.04)
    return to_img(a)


def fit(mark, size, pad=0.06):
    """Crop to the alpha bbox, centre in a square with padding."""
    box = mark.getbbox()
    m = mark.crop(box)
    inner = size * (1 - 2 * pad)
    k = inner / max(m.size)
    m = m.resize((max(1, round(m.size[0] * k)), max(1, round(m.size[1] * k))), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.alpha_composite(m, ((size - m.size[0]) // 2, (size - m.size[1]) // 2))
    return out


def tile(size, mark, radius=None, pad=0.13):
    """Ink app-icon tile with a warm glow behind the mark."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    d = np.sqrt((xx - 0.5) ** 2 + (yy - 0.42) ** 2)
    g = np.clip(1 - d / 0.75, 0, 1)[..., None] ** 2
    base = np.array(INK, np.float32) / 255 * (0.8 + 1.5 * g) + np.array([0.05, 0.022, 0.01]) * g
    img = to_img(base).convert("RGBA")
    img.alpha_composite(fit(mark, size, pad))
    return rounded(img, radius) if radius else img.convert("RGB")


def _hex(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def flat_mark(size, ss=8):
    """Rasterise the flat mark (identical geometry to favicon.svg), supersampled."""
    import relay_scene_geom as g
    n = size * ss
    S, cx = 29.0 / 64 * n, 0.02
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) + 0.5
    X, Z = (xx - n / 2) / S + cx, (n / 2 - yy) / S

    def seg(a, b):
        ax, az, bx, bz = *a, *b
        dx, dz = bx - ax, bz - az
        u = np.clip(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1)
        return np.hypot(X - ax - u * dx, Z - az - u * dz)
    ang = np.arctan2(X - g.ARC_C[0], Z - g.ARC_C[1])
    arc = np.where(ang >= 0, np.abs(np.hypot(X - g.ARC_C[0], Z - g.ARC_C[1]) - g.ARC_R), 9)
    sig = np.minimum.reduce([seg(g.P0, g.P1), arc, seg(g.P2, g.PJ), seg(g.PJ, g.P4)]) <= g.R_TUBE
    stem = seg((g.STEM_X, -g.STEM_Z), (g.STEM_X, g.STEM_Z)) <= g.R_TUBE
    # same gradient axis as the SVG: (30,6) -> (52,58) in 64-unit space
    gx, gy = xx / n * 64, yy / n * 64
    t = np.clip(((gx - 30) * 22 + (gy - 6) * 52) / (22 * 22 + 52 * 52), 0, 1)[..., None]
    col = np.where(t < 0.45, _hex(AMBER) + (_hex(SIGNAL) - _hex(AMBER)) * t / 0.45,
                   _hex(SIGNAL) + (_hex(EMBER) - _hex(SIGNAL)) * (t - 0.45) / 0.55)
    rgba = np.zeros((n, n, 4), np.float32)
    rgba[stem] = [*_hex(ALU), 255]
    rgba[sig] = np.concatenate([col, np.full((n, n, 1), 255, np.float32)], -1)[sig]
    im = Image.fromarray(rgba.astype(np.uint8), "RGBA")
    return im.resize((size, size), Image.BOX)


def icons(raw, out):
    src = os.path.join(raw, "mark.png")
    if not os.path.exists(src):
        return
    m = mark_rgba(src)
    for s in (1024, 512, 256):
        save_png(fit(m, s, 0.05), os.path.join(out, f"logo-{s}.png" if s != 1024 else "logo.png"))
    # 48 px and below use the flat simplification (same drawing as favicon.svg)
    small = {s: flat_mark(s) for s in (16, 32, 48)}
    save_png(small[32], os.path.join(out, "favicon-32.png"))
    small[48].save(os.path.join(out, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)],
                   append_images=[small[16], small[32]])
    print("favicon.ico                  16/32/48  %.0f KB" % (os.path.getsize(os.path.join(out, "favicon.ico")) / 1024))
    save_png(tile(180, m), os.path.join(out, "apple-touch-icon.png"))
    save_png(tile(512, m, radius=114), os.path.join(out, "icon-512.png"))


def favicon_svg(out):
    import relay_scene_geom as g
    S, cx = 29.0, 0.02

    def P(p):
        return f"{32 + (p[0] - cx) * S:.2f} {32 - p[1] * S:.2f}"
    sw = 2 * g.R_TUBE * S
    r = g.ARC_R * S
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="{sw:.2f}">
  <title>Relay</title>
  <defs>
    <linearGradient id="s" gradientUnits="userSpaceOnUse" x1="30" y1="6" x2="52" y2="58">
      <stop offset="0" stop-color="{AMBER}"/><stop offset=".45" stop-color="{SIGNAL}"/><stop offset="1" stop-color="{EMBER}"/>
    </linearGradient>
  </defs>
  <path stroke="{ALU}" d="M{P((g.STEM_X, g.STEM_Z))}V{32 + g.STEM_Z * S:.2f}"/>
  <path stroke="url(#s)" d="M{P(g.P0)}L{P(g.P1)}A{r:.2f} {r:.2f} 0 0 1 {P(g.P2)}L{P(g.PJ)}L{P(g.P4)}"/>
</svg>
'''
    with open(os.path.join(out, "favicon.svg"), "w") as f:
        f.write(svg)
    print("favicon.svg                  vector    %.1f KB" % (len(svg) / 1024))


# ------------------------------------------------------------------ animation
def animation(raw, out, size=360):
    frames = sorted(glob.glob(os.path.join(raw, "anim", "f*.png")))
    if not frames:
        return
    ims = []
    for f in frames:
        a = load(f)
        rgb, al = a[..., :3], a[..., 3:]
        rgb = grade(rgb, 1.15, 1.04)
        # bloom kept inside the silhouette, so the edge stays clean on white and on dark
        hot = np.clip(rgb - 0.72, 0, 1) / 0.28 * al
        g = blur(hot, 5) * 0.6 + blur(hot, 16) * 0.5
        rgb = 1 - (1 - rgb) * (1 - np.clip(g * 0.6, 0, 1))
        im = to_img(np.concatenate([rgb, al], -1)).resize((size, size), Image.LANCZOS)
        ims.append(im)
    p = os.path.join(out, "logo-pulse.webp")
    ims[0].save(p, save_all=True, append_images=ims[1:], duration=50, loop=0, quality=82, method=6)
    print(f"logo-pulse.webp              {size}x{size} x{len(ims)}  {os.path.getsize(p) / 1024:.0f} KB")


if __name__ == "__main__":
    raw, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    what = sys.argv[3:] or ["icons", "svg", "banners", "anim"]
    if "icons" in what:
        icons(raw, out)
    if "svg" in what:
        favicon_svg(out)
    if "banners" in what:
        banners(raw, out)
    if "anim" in what:
        animation(raw, out)
