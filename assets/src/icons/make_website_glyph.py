"""Draw website.svg, the neutral globe that stands for "any website" (not a brand mark).

    python3 make_website_glyph.py            # rewrites website.svg next to this file

A circle, an equator and one meridian, 2 units thick on a 24x24 grid. The strokes are
merged into one outline (signed-distance field + contour tracing) so that the 3D
extrusion in relay_icons.py gets a single clean shape, like the brand glyphs.
"""
import os

import numpy as np
from skimage import measure

PX = 48                      # samples per unit
R, RX, HALF = 10.0, 4.3, 1.0   # globe radius, meridian half-width, half stroke


def field():
    n = 24 * PX
    y, x = (np.mgrid[0:n, 0:n].astype(np.float64) + 0.5) / PX
    x, y = x - 12, y - 12
    r = np.hypot(x, y)
    circle = np.abs(r - R)
    equator = np.where(np.abs(x) <= R, np.abs(y), 99.0)
    f = np.sqrt((x / RX) ** 2 + (y / R) ** 2)                       # ellipse, first-order distance
    grad = np.hypot(x / RX ** 2, y / R ** 2) / np.maximum(f, 1e-9)
    meridian = np.abs(f - 1) / np.maximum(grad, 1e-9)
    return np.minimum.reduce([circle, equator, meridian]) - HALF


def main():
    parts = []
    for c in measure.find_contours(field(), 0.0):
        c = measure.approximate_polygon(c, 0.004 * PX)
        if len(c) < 12:                   # specks where the meridian meets the circle
            continue
        pts = [(p[1] + 0.5) / PX for p in c[:-1]], [(p[0] + 0.5) / PX for p in c[:-1]]
        parts.append("M" + "L".join(f"{a:.2f} {b:.2f}" for a, b in zip(*pts)) + "Z")
    svg = ('<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Website</title>'
           f'<path fill-rule="evenodd" d="{"".join(parts)}"/></svg>\n')
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "website.svg")
    with open(out, "w") as fh:
        fh.write(svg)
    print(out, len(parts), "contours", len(svg), "bytes")


if __name__ == "__main__":
    main()
