#!/usr/bin/env python3
"""Generate every Helm branding asset from two sources.

Sources (in resources/helm/source/):
  helm-icon.png   the approved Helm icon render (brand/brandkit/helm-icon.png)
  glyph.svg       potrace trace of the white h-sail glyph in that render

Outputs:
  resources/helm/branding/...   drop-in replacements for Helium's
                                helium-chromium/resources/branding/ files
  resources/helm/AppIcon.icon/  Icon Composer bundle (glow layer + glyph layer)
  resources/helm/legacy*.png    full-bleed icon for the pre-Tahoe .icns

Every vector slot uses the same traced glyph, so the h-sail looks identical
in the Dock, the tab strip, settings and the omnibox.

Usage: python3 utils/make_branding.py
Needs: numpy, Pillow (both used only at asset-generation time, never at build).
"""

import json
import re
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
SRC = ROOT / 'resources' / 'helm' / 'source'
OUT = ROOT / 'resources' / 'helm'
BRANDING = OUT / 'branding'

PAPER = (0xF7, 0xF5, 0xF0)
MIDNIGHT = (0x0B, 0x0F, 0x2A)

# ---------------------------------------------------------------- glyph path


def parse_potrace(svg_text):
    """Return a list of subpaths; each is a list of ('M'|'L'|'C', pts...)
    in source-pixel coordinates (potrace transform applied)."""
    m = re.search(r'translate\(([-\d.]+),([-\d.]+)\)\s*scale\(([-\d.]+),([-\d.]+)\)', svg_text)
    tx, ty, sx, sy = map(float, m.groups())
    d_all = ' '.join(re.findall(r'<path d="([^"]+)"', svg_text))
    tokens = re.findall(r'[MmLlCcZz]|-?\d+(?:\.\d+)?', d_all)
    subpaths, cur, i = [], None, 0
    x = y = 0.0
    cmd = None

    def tr(px, py):
        return (tx + sx * px, ty + sy * py)

    while i < len(tokens):
        t = tokens[i]
        if re.match(r'[MmLlCcZz]', t):
            cmd = t
            i += 1
            if cmd in 'Zz':
                if cur:
                    cur.append(('Z',))
                continue
        nums = lambda n: [float(v) for v in tokens[i:i + n]]
        if cmd in 'Mm':
            dx, dy = nums(2)
            i += 2
            x, y = (x + dx, y + dy) if cmd == 'm' else (dx, dy)
            cur = [('M', tr(x, y))]
            subpaths.append(cur)
            cmd = 'l' if cmd == 'm' else 'L'
        elif cmd in 'Ll':
            dx, dy = nums(2)
            i += 2
            x, y = (x + dx, y + dy) if cmd == 'l' else (dx, dy)
            cur.append(('L', tr(x, y)))
        elif cmd in 'Cc':
            v = nums(6)
            i += 6
            if cmd == 'c':
                p1 = (x + v[0], y + v[1]); p2 = (x + v[2], y + v[3]); p3 = (x + v[4], y + v[5])
            else:
                p1, p2, p3 = (v[0], v[1]), (v[2], v[3]), (v[4], v[5])
            x, y = p3
            cur.append(('C', tr(*p1), tr(*p2), tr(*p3)))
        else:
            raise ValueError(cmd)
    return subpaths


def normalize(subpaths, box, margin_frac):
    """Fit the glyph into a box×box canvas, centred, keeping aspect ratio.
    margin_frac is the empty space on each side as a fraction of the box."""
    pts = [p for sp in subpaths for seg in sp for p in seg[1:]]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    scale = box * (1 - 2 * margin_frac) / max(w, h)
    ox = (box - w * scale) / 2 - min(xs) * scale
    oy = (box - h * scale) / 2 - min(ys) * scale
    f = lambda p: (p[0] * scale + ox, p[1] * scale + oy)
    return [[(seg[0], *map(f, seg[1:])) for seg in sp] for sp in subpaths]


def to_svg_d(subpaths, nd=2):
    fmt = lambda v: f'{v:.{nd}f}'.rstrip('0').rstrip('.')
    out = []
    for sp in subpaths:
        for seg in sp:
            if seg[0] == 'Z':
                out.append('Z')
            else:
                out.append(seg[0] + ' '.join(f'{fmt(px)} {fmt(py)}' for px, py in seg[1:]))
    return ''.join(out)


def to_chromium_icon(subpaths, canvas, header):
    """Chromium .icon vector format (see components/vector_icons/README.md)."""
    def fmt(v):
        # Chromium .icon numbers: integers bare, fractions with an 'f' suffix.
        # Decide on the rounded value, or 12.004 becomes the invalid "12f".
        r = round(v, 2)
        if abs(r - round(r)) < 1e-9:
            return str(int(round(r)))
        return f'{r:.2f}'.rstrip('0') + 'f'
    lines = [header, '', f'CANVAS_DIMENSIONS, {canvas},', 'FILL_RULE_NONZERO,']
    for sp in subpaths:
        for seg in sp:
            if seg[0] == 'M':
                lines.append(f'MOVE_TO, {fmt(seg[1][0])}, {fmt(seg[1][1])},')
            elif seg[0] == 'L':
                lines.append(f'LINE_TO, {fmt(seg[1][0])}, {fmt(seg[1][1])},')
            elif seg[0] == 'C':
                a = ', '.join(f'{fmt(px)}, {fmt(py)}' for px, py in seg[1:])
                lines.append(f'CUBIC_TO, {a},')
            elif seg[0] == 'Z':
                lines.append('CLOSE,')
    return '\n'.join(lines) + '\n'


def flatten(subpaths, steps=24):
    polys = []
    for sp in subpaths:
        poly, last = [], None
        for seg in sp:
            if seg[0] == 'M':
                if poly:
                    polys.append(poly)
                poly, last = [seg[1]], seg[1]
            elif seg[0] == 'L':
                poly.append(seg[1]); last = seg[1]
            elif seg[0] == 'C':
                p0, p1, p2, p3 = last, *seg[1:]
                for k in range(1, steps + 1):
                    t = k / steps; u = 1 - t
                    poly.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                                 u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
                last = p3
        if poly:
            polys.append(poly)
    return polys


def glyph_mask(subpaths_in_box, size, ss=4):
    """Anti-aliased glyph coverage (0..1) at size×size. Potrace emits the
    outer shape and holes as separate subpaths, so even-odd fill is right."""
    big = size * ss
    acc = np.zeros((big, big), dtype=np.uint8)
    for poly in flatten(subpaths_in_box):
        layer = Image.new('L', (big, big), 0)
        ImageDraw.Draw(layer).polygon([(x * ss, y * ss) for x, y in poly], fill=1)
        acc ^= np.asarray(layer)
    img = Image.fromarray(acc * 255).resize((size, size), Image.LANCZOS)
    return np.asarray(img).astype(np.float32) / 255.0


# ---------------------------------------------------------------- glow layer


def gblur(a, radius):
    """Gaussian-ish blur of a float array (three box passes, separable)."""
    r = max(1, int(radius * 0.9))
    out = a.astype(np.float32)
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0)] * out.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(out, pad, mode='edge'), axis=axis)
            hi = np.take(c, range(2 * r + 1, c.shape[axis]), axis=axis)
            lo = np.take(c, range(0, c.shape[axis] - 2 * r - 1), axis=axis)
            out = (hi - lo) / (2 * r + 1)
    return out


def fit_glow(icon_png, grid=6, sigma=0.17, n=128):
    """Fit the approved render's background with a grid of Gaussian colour
    blobs (least squares, glyph pixels down-weighted and pre-filled by a blur
    so the fit stays smooth where the h was). Returns a JSON-able spec that
    the icon, product_logo.svg and the onboarding shader all render from."""
    im = np.asarray(Image.open(icon_png).convert('RGB')).astype(np.float64) / 255
    h, w, _ = im.shape
    m = int(w * 0.075)  # inside the squircle rim (gloss + black corners)
    crop = Image.fromarray((im[m:h - m, m:w - m] * 255).astype(np.uint8))
    small = np.asarray(crop.resize((n, n), Image.LANCZOS)).astype(np.float64) / 255
    mn, mx = small.min(-1), small.max(-1)
    glyph = (mn > 0.62) & ((mx - mn) < 0.25)
    glyph = np.asarray(Image.fromarray(glyph.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9))) > 0
    keep = (~glyph).astype(np.float64)
    filled = gblur(small * keep[..., None], 14) / np.maximum(gblur(keep, 14), 1e-6)[..., None]
    target = np.where(glyph[..., None], filled, small).reshape(-1, 3)
    weights = np.where(glyph, 0.35, 1.0).ravel()
    cs = np.linspace(-0.1, 1.1, grid)
    centers = [(cx, cy) for cy in cs for cx in cs]
    basis = glow_basis(centers, sigma, n)
    coef = np.linalg.lstsq((basis * weights[:, None]).T @ basis + 1e-4 * np.eye(basis.shape[1]),
                           (basis * weights[:, None]).T @ target, rcond=None)[0]
    return {
        'sigma': sigma,
        'centers': [[round(cx, 4), round(cy, 4)] for cx, cy in centers],
        'weights': [[round(float(v), 5) for v in c] for c in coef[:-1]],
        'bias': [round(float(v), 5) for v in coef[-1]],
    }


def glow_basis(centers, sigma, size):
    y, x = np.mgrid[0:size, 0:size] / (size - 1)
    cols = [np.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sigma * sigma)) for cx, cy in centers]
    return np.stack(cols + [np.ones_like(x)], -1).reshape(-1, len(centers) + 1)


def render_glow(spec, size):
    coef = np.array(spec['weights'] + [spec['bias']])
    rgb = glow_basis([tuple(c) for c in spec['centers']], spec['sigma'], size) @ coef
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).reshape(size, size, 3).astype(np.uint8))


def squircle_mask(size, radius_frac=67 / 256):
    big = size * 4
    m = Image.new('L', (big, big), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, big - 1, big - 1], radius=int(big * radius_frac), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def tile(glow, glyph_cov, size, rounded=True):
    bg = np.asarray(glow.resize((size, size), Image.LANCZOS).convert('RGB')).astype(np.float32)
    cov = glyph_cov[..., None]
    rgb = bg * (1 - cov) + np.array(PAPER, np.float32) * cov
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert('RGBA')
    if rounded:
        img.putalpha(squircle_mask(size))
    return img


def solid_glyph(glyph_cov, color):
    a = (glyph_cov * 255).astype(np.uint8)
    img = Image.new('RGBA', a.shape[::-1], color + (0,))
    img.putalpha(Image.fromarray(a))
    return img


# ---------------------------------------------------------------- main

HEADER = ('// Copyright 2026 Overboard. Helm is based on Helium (The Helium Authors).\n'
          '// You can use, redistribute, and/or modify this source code under\n'
          '// the terms of the GPL-3.0 license that can be found in the LICENSE file.')


def main():
    # Geometric glyph (utils/helm_glyph.py). source/glyph.svg is the potrace
    # trace it was measured from, kept for reference.
    import helm_glyph
    raw = helm_glyph.subpaths()
    BRANDING.mkdir(parents=True, exist_ok=True)
    (BRANDING / 'app_icon').mkdir(exist_ok=True)

    # Glyph geometry in a few canvases.
    g256_tile = normalize(raw, 256, 0.20)   # glyph inside a 256 tile
    g256_full = normalize(raw, 256, 0.02)   # glyph alone, nearly edge to edge
    g56 = normalize(raw, 56, 0.06)          # Chromium vector icon canvas (Helium uses 56)
    g22 = normalize(raw, 22, 0.04)

    spec = fit_glow(SRC / 'helm-icon.png')
    (OUT / 'glow.json').write_text(json.dumps(spec) + '\n')
    glow = render_glow(spec, 1024)
    glow.save(OUT / 'glow-1024.png')

    # --- SVG product logo: the fitted glow as a small embedded JPEG (~4 KB)
    # under the vector glyph, clipped to Helium's 256/rx67 tile.
    import base64, io
    buf = io.BytesIO()
    render_glow(spec, 128).save(buf, 'JPEG', quality=88)
    glow_b64 = base64.b64encode(buf.getvalue()).decode()
    d_tile = to_svg_d(g256_tile)
    (BRANDING / 'product_logo.svg').write_text(
        '<svg width="256" height="256" viewBox="0 0 256 256" fill="none" '
        'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">'
        '<clipPath id="c"><rect width="256" height="256" rx="67"/></clipPath>'
        f'<image clip-path="url(#c)" width="256" height="256" preserveAspectRatio="none" '
        f'href="data:image/jpeg;base64,{glow_b64}"/>'
        f'<path d="{d_tile}" fill="#F7F5F0" fill-rule="evenodd"/></svg>\n')

    # --- Chromium vector icons (tab strip, omnibox, menus, notifications)
    (BRANDING / 'product_logo.icon').write_text(to_chromium_icon(g56, 56, HEADER))
    (BRANDING / 'product_logo_color.icon').write_text(to_chromium_icon(g56, 56, HEADER))

    # --- Raster slots
    cov = {s: glyph_mask(normalize(raw, s, 0.20), s) for s in (16, 32, 256, 512)}
    tile(glow, cov[256], 256).save(BRANDING / 'app_icon' / 'raw.png')
    tile(glow, cov[512], 512).save(BRANDING / 'app_icon' / 'file.png')
    # product_logo(.png/_200): glyph-on-tile at 16/32 for dark+light UI
    tile(glow, cov[16], 16).save(BRANDING / 'product_logo.png')
    tile(glow, cov[32], 32).save(BRANDING / 'product_logo_200.png')
    # white variants: glyph only, Paper
    solid_glyph(glyph_mask(normalize(raw, 16, 0.04), 16), PAPER).save(BRANDING / 'product_logo_white.png')
    solid_glyph(glyph_mask(normalize(raw, 32, 0.04), 32), PAPER).save(BRANDING / 'product_logo_white_200.png')
    # 22px mono (macOS menu-bar style template): black glyph
    solid_glyph(glyph_mask(g22, 22), (0, 0, 0)).save(BRANDING / 'product_logo_22_mono.png')

    # --- macOS: legacy full-bleed square (pre-Tahoe .icns) and crop
    full = tile(glow, glyph_mask(normalize(raw, 1024, 0.20), 1024), 1024, rounded=False)
    full.save(OUT / 'legacy.png')
    tile(glow, glyph_mask(normalize(raw, 1024, 0.12), 1024), 1024, rounded=False).save(OUT / 'legacy_crop.png')

    # --- Icon Composer bundle: glow image as background layer, glyph as a
    # glass layer on top (Liquid Glass picks up the glyph, not the glow).
    icon = OUT / 'AppIcon.icon'
    if icon.exists():
        shutil.rmtree(icon)
    (icon / 'Assets').mkdir(parents=True)
    glow.save(icon / 'Assets' / 'glow.png')
    d_full = to_svg_d(g256_full)
    (icon / 'Assets' / 'logo.svg').write_text(
        f'<svg width="256" height="256" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">'
        f'<path d="{d_full}" fill="#F7F5F0" fill-rule="evenodd"/></svg>\n')
    (icon / 'icon.json').write_text(json.dumps({
        'fill': {'solid': 'srgb:0.04314,0.05882,0.16471,1.00000'},
        'groups': [
            {'layers': [{'glass': True, 'image-name': 'logo.svg', 'name': 'glyph',
                         'fill': {'solid': 'srgb:0.96863,0.96078,0.94118,1.00000'},
                         'position': {'scale': 2.75, 'translation-in-points': [0, 0]}}],
             'shadow': {'kind': 'neutral', 'opacity': 0.35},
             'specular': 'inside',
             'translucency': {'enabled': False, 'value': 0.0}},
            {'layers': [{'glass': False, 'image-name': 'glow.png', 'name': 'glow',
                         'position': {'scale': 1.0, 'translation-in-points': [0, 0]}}]},
        ],
        'supported-platforms': {'squares': 'shared'},
    }, indent=2) + '\n')

    # New-tab favicon (replaces Helium's asterisk): the h-sail in the same
    # neutral grey as Chromium's other page favicons.
    favs = OUT / 'favicons'
    favs.mkdir(exist_ok=True)
    for size in (16, 32):
        solid_glyph(glyph_mask(normalize(raw, size, 0.06), size), (0x3C, 0x40, 0x43)).save(favs / f'favicon_ntp_{size}.png')

    # Helm Core (built-in extension) toolbar and extension-page icons
    icons = ROOT / 'extension' / 'helm-core' / 'icons'
    icons.mkdir(parents=True, exist_ok=True)
    for size in (16, 32, 48, 128):
        tile(glow, glyph_mask(normalize(raw, size, 0.20), size), size).save(icons / f'helm-{size}.png')

    # DMG background: Helium's layout (app on top, arrows down to
    # Applications) re-coloured with the Helm glow. The blob's shape comes from
    # Helium's art; the colour comes from the fitted glow.
    helium_bg = ROOT / 'resources' / 'dmg_background.helium.png'
    if not helium_bg.exists():
        shutil.copy(ROOT / 'resources' / 'dmg_background.png', helium_bg)
    src = np.asarray(Image.open(helium_bg).convert('RGB')).astype(np.float32) / 255
    h, w, _ = src.shape
    shape = np.clip((1 - src[..., 0]) * 1.25, 0, 1)            # blue blob: low red
    g = np.asarray(render_glow(spec, 256).resize((w, h), Image.LANCZOS)).astype(np.float32) / 255
    lum = g.mean(-1, keepdims=True)
    g = np.clip(g + (0.42 - lum).clip(0) * 1.6 * np.array([0.55, 0.45, 1.0]), 0, 1)  # lift the night band to violet
    out = (1 - shape[..., None]) + shape[..., None] * g
    img = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(img)
    for cy in (480, 538, 596):                                  # the three chevrons
        d.line([(322, cy - 12), (350, cy + 14), (378, cy - 12)], fill=(247, 245, 240, 235), width=6, joint='curve')
    img.convert('RGB').save(ROOT / 'resources' / 'dmg_background.png')

    # Contact sheet for review
    sheet = Image.new('RGBA', (1100, 300), (20, 20, 24, 255))
    sheet.paste(Image.open(BRANDING / 'app_icon' / 'raw.png'), (20, 22))
    sheet.paste(full.resize((256, 256)), (296, 22))
    for i, name in enumerate(['product_logo.png', 'product_logo_200.png', 'product_logo_white_200.png',
                              'product_logo_22_mono.png']):
        im = Image.open(BRANDING / name).convert('RGBA')
        bg = (240, 240, 240, 255) if 'mono' in name else (20, 20, 24, 255)
        cell = Image.new('RGBA', (96, 96), bg)
        im = im.resize((im.width * 2, im.height * 2), Image.NEAREST)
        cell.alpha_composite(im, ((96 - im.width) // 2, (96 - im.height) // 2))
        sheet.paste(cell, (580 + (i % 2) * 120, 40 + (i // 2) * 120))
    sheet.save(OUT / 'contact-sheet.png')
    print('wrote', sorted(str(p.relative_to(ROOT)) for p in OUT.rglob('*') if p.is_file()))


if __name__ == '__main__':
    main()
