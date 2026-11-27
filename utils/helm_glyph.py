#!/usr/bin/env python3
"""The Helm h-sail glyph, built from geometry instead of a trace.

Proportions were measured from the approved icon render
(brand/brandkit/helm-icon.png) and then regularised, which is the vector pass
BRAND.md asked for:
  * one stroke weight for the stem, the arch and the right leg;
  * the inner counter and the outer arch are concentric circles;
  * one constant gap between the mast and the sail, and between the sail's
    foot and the arch (the foot is the arch's circle grown by that gap);
  * the sail's leech is a single cubic fitted to the render's curve.

Units: a 400×400 design box, y pointing down. make_branding.py normalises it
into every output canvas.
"""

import math

import numpy as np

STROKE = 68.0          # stem / arch / leg weight
GAP = 19.0             # mast↔sail and arch↔sail gap
STEM_X0 = 57.0
STEM_X1 = STEM_X0 + STROKE
TOP = 20.0
BASE = 380.0
CX = 200.0             # arch centre
CY = 368.0
R_IN = 75.0            # counter radius
R_OUT = R_IN + STROKE  # outer arch radius
LEG_X0 = CX + R_IN     # right leg inner edge
LEG_X1 = CX + R_OUT    # right leg outer edge
SAIL_X = STEM_X1 + GAP
SAIL_TOP = TOP + 2.0
R_FOOT = R_OUT + GAP   # sail foot follows the arch at a constant gap
TIP_X = 316.0

# Points along the render's sail edge (leech), measured in the same box.
LEECH_SAMPLES = [(161, 30), (205, 60), (245, 100), (281, 150), (306, 200)]


def _arc(cx, cy, r, t0, t1):
    """Cubic Bézier segments for a circular arc from angle t0 to t1 (degrees,
    maths convention with y flipped for screen space). Returns C segments."""
    segs = []
    n = max(1, math.ceil(abs(t1 - t0) / 90))
    step = (t1 - t0) / n
    for i in range(n):
        a0 = math.radians(t0 + step * i)
        a1 = math.radians(t0 + step * (i + 1))
        k = 4 / 3 * math.tan((a1 - a0) / 4)
        p0 = (cx + r * math.cos(a0), cy - r * math.sin(a0))
        p3 = (cx + r * math.cos(a1), cy - r * math.sin(a1))
        p1 = (p0[0] - k * r * math.sin(a0), p0[1] - k * r * math.cos(a0))
        p2 = (p3[0] + k * r * math.sin(a1), p3[1] + k * r * math.cos(a1))
        segs.append(('C', p1, p2, p3))
    return segs


def _fit_leech(p0, p3, samples):
    """Least-squares control points for a cubic through p0, p3 and samples."""
    pts = np.array([p0] + samples + [p3], float)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    t = d / d[-1]
    b0, b1, b2, b3 = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3
    a = np.stack([b1, b2], 1)
    rhs = pts - np.outer(b0, p0) - np.outer(b3, p3)
    (c1, c2), *_ = np.linalg.lstsq(a, rhs, rcond=None)
    return tuple(c1), tuple(c2)


def subpaths():
    # --- the h: stem, outer arch, right leg, counter, back down the stem.
    t_join = math.degrees(math.acos((STEM_X1 - CX) / R_OUT))   # where arch meets stem
    h = [('M', (STEM_X0, TOP)), ('L', (STEM_X1, TOP)),
         ('L', (STEM_X1, CY - R_OUT * math.sin(math.radians(t_join))))]
    h += _arc(CX, CY, R_OUT, t_join, 0)                         # over the top, to the right
    h += [('L', (LEG_X1, BASE)), ('L', (LEG_X0, BASE)), ('L', (LEG_X0, CY))]
    h += _arc(CX, CY, R_IN, 0, 180)                             # counter, right → left
    h += [('L', (STEM_X1, BASE)), ('L', (STEM_X0, BASE)), ('Z',)]

    # --- the sail: mast edge, fitted leech, foot arc back to the mast.
    t_tip = math.degrees(math.acos((TIP_X - CX) / R_FOOT))
    t_mast = math.degrees(math.acos((SAIL_X - CX) / R_FOOT))
    tip = (TIP_X, CY - R_FOOT * math.sin(math.radians(t_tip)))
    c1, c2 = _fit_leech((SAIL_X, SAIL_TOP), tip, LEECH_SAMPLES)
    sail = [('M', (SAIL_X, SAIL_TOP)), ('C', c1, c2, tip)]
    sail += _arc(CX, CY, R_FOOT, t_tip, t_mast)                 # foot, tip → mast
    sail += [('L', (SAIL_X, SAIL_TOP)), ('Z',)]
    return [h, sail]


if __name__ == '__main__':
    for sp in subpaths():
        print(len(sp), 'segments')
