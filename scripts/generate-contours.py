# Generates the homepage's topographic relief (illustrative, not real terrain).
# Usage: python3 scripts/generate-contours.py public/images/contours.svg  (needs numpy, matplotlib)
# The summit sits at the centre of the square sheet; the page centres it on the photo inset.
import sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

rng = np.random.default_rng(14410)  # fixed seed, reproducible
S = 2400
x = np.linspace(0, S, 480); y = np.linspace(0, S, 480)
X, Y = np.meshgrid(x, y)

def bump(cx, cy, sx, sy, h, rot=0.0):
    c, s = np.cos(rot), np.sin(rot)
    dx, dy = X - cx, Y - cy
    u, v = c * dx + s * dy, -s * dx + c * dy
    return h * np.exp(-(u**2 / (2 * sx**2) + v**2 / (2 * sy**2)))

Z = bump(1200, 1200, 300, 240, 1.0, 0.4)        # summit (behind the photo)
Z += bump(1480, 1010, 160, 100, 0.33, -0.5)     # shoulder ridge
Z += bump(930, 1400, 210, 130, 0.30, 0.9)
Z += bump(500, 1900, 320, 200, 0.24, 0.2)       # lowlands
Z += bump(650, 700, 260, 160, 0.20, -0.3)
Z += bump(1800, 1750, 220, 180, 0.22, 0.0)
Z += bump(1900, 500, 240, 160, 0.18, 0.6)
for k in range(6):
    fx, fy = rng.uniform(0.003, 0.014, 2); ph = rng.uniform(0, 6.28, 2)
    Z += 0.035 / (k + 1) * np.sin(X * fx + ph[0]) * np.cos(Y * fy + ph[1])

levels = np.linspace(0.04, 1.05, 34)
fig = plt.figure(); cs = plt.contour(X, Y, Z, levels=levels)
paths, labels = [], []
for i, segs in enumerate(cs.allsegs):
    index = i % 5 == 0
    elev = 4000 + i * 300  # illustrative feet, rising toward the summit
    for seg in segs:
        if len(seg) < 8:
            continue
        pts = seg[::3] if len(seg) > 60 else seg
        d = "M" + " L".join(f"{p[0]:.0f} {p[1]:.0f}" for p in pts)
        paths.append(f'<path class="{"i" if index else "c"}" d="{d}"/>')
        if index and len(seg) > 80:
            # Several labels per index contour, never under the photo inset
            for frac in (0.125, 0.375, 0.625, 0.875):
                j = int(len(seg) * frac)
                if j < 4 or j > len(seg) - 5:
                    continue
                px, py = seg[j]
                if abs(px - 1200) < 420 and abs(py - 1150) < 360:
                    continue  # under the photo inset
                if py < 1060 and px < 1500:
                    continue  # behind the title block at desktop and phone widths
                (x0, y0), (x1, y1) = seg[j - 3], seg[j + 3]
                ang = np.degrees(np.arctan2(y1 - y0, x1 - x0))
                if ang > 90: ang -= 180
                if ang < -90: ang += 180
                labels.append(f'<text x="{px:.0f}" y="{py:.0f}" transform="rotate({ang:.0f} {px:.0f} {py:.0f})">{elev:,}</text>')

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" aria-hidden="true">'
    '<style>.c{stroke-width:1;opacity:.42}.i{stroke-width:1.8;opacity:.7}'
    'text{font:italic 600 17px Archivo,Arial,sans-serif;fill:#8a5d35;text-anchor:middle;dominant-baseline:central;'
    'paint-order:stroke;stroke:#dfead3;stroke-width:7px;stroke-linejoin:round}</style>'
    '<g fill="none" stroke="#9a6b3f" stroke-linejoin="round" stroke-linecap="round">' + "".join(paths) + '</g>'
    '<g>' + "".join(labels) + '</g></svg>'
)
open(sys.argv[1], "w").write(svg)
print(len(paths), "paths,", len(labels), "labels,", len(svg) // 1024, "KB")
