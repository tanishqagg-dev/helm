#!/usr/bin/env python3
"""Alternate Helm app icons for the "App icon" setting.

Every variant keeps the same h-sail glyph (utils/helm_glyph.py) and the same
glow geometry (resources/helm/glow.json); only the material changes:
  glow     the default: full brand glow, white glyph
  midnight ink tile, the glow only as a faint rim light, white glyph
  paper    Paper tile, ink glyph, a whisper of glow in two corners
  ember    the glow remapped to warm (ember, flare, sun)
  ocean    the glow remapped to cool (signal blue, violet, cyan)
  mono     pure black tile, white glyph
Outputs 1024 px full-bleed squares (for the Dock/Icon Composer) and a sheet.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).resolve().parent))
import helm_glyph
from make_branding import render_glow, glyph_mask, normalize, squircle_mask

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'resources' / 'helm' / 'app-icons'
spec = json.loads((ROOT / 'resources' / 'helm' / 'glow.json').read_text())
S = 1024
glow = np.asarray(render_glow(spec, S)).astype(np.float32) / 255
lum = glow @ np.array([0.2126, 0.7152, 0.0722], np.float32)
yy, xx = np.mgrid[0:S, 0:S] / (S - 1)
cov = glyph_mask(normalize(helm_glyph.subpaths(), S, 0.20), S)[..., None]

def ramp(t, stops):
    """Map 0..1 through colour stops [(pos, (r,g,b)), ...]."""
    t = np.clip(t, 0, 1)[..., None]
    out = np.zeros(t.shape[:-1] + (3,), np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (t >= p0) & (t <= p1)
        k = (t - p0) / max(p1 - p0, 1e-6)
        col = np.array(c0, np.float32) / 255 * (1 - k) + np.array(c1, np.float32) / 255 * k
        out = np.where(m, col, out)
    return out

def tile(bg, glyph_rgb):
    rgb = bg * (1 - cov) + np.array(glyph_rgb, np.float32) / 255 * cov
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))

variants = {}
variants['glow'] = tile(glow, (247, 245, 240))
rim = np.clip(1.6 * np.maximum(np.exp(-((xx) ** 2 + (yy - 1) ** 2) / 0.10), np.exp(-((xx - 1) ** 2 + yy ** 2) / 0.10)), 0, 1)[..., None]
ink = np.array([10, 10, 12], np.float32) / 255
variants['midnight'] = tile(ink * (1 - 0.55 * rim) + glow * 0.55 * rim, (247, 245, 240))
paper = np.array([247, 245, 240], np.float32) / 255
whisper = 0.22 * rim
variants['paper'] = tile(paper * (1 - whisper) + glow * whisper, (10, 10, 12))
warm_t = 0.55 * lum + 0.45 * (1 - xx * 0.6 - (1 - yy) * 0.4)
variants['ember'] = tile(ramp(warm_t, [(0, (20, 4, 8)), (0.35, (255, 45, 58)), (0.65, (255, 122, 26)), (1, (255, 214, 60))]), (247, 245, 240))
cool_t = 0.55 * lum + 0.45 * (xx * 0.6 + (1 - yy) * 0.4)
variants['ocean'] = tile(ramp(cool_t, [(0, (4, 6, 26)), (0.35, (31, 75, 255)), (0.62, (123, 59, 255)), (1, (0, 200, 255))]), (247, 245, 240))
variants['mono'] = tile(np.zeros_like(glow), (247, 245, 240))

OUT.mkdir(parents=True, exist_ok=True)
for name, im in variants.items():
    im.save(OUT / f'{name}.png', optimize=True)
cell = 300
sheet = Image.new('RGBA', (cell * 3 + 40, cell * 2 + 80), (24, 24, 28, 255))
d = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(variants.items()):
    t = im.resize((240, 240), Image.LANCZOS).convert('RGBA'); t.putalpha(squircle_mask(240, 0.225))
    x, y = 20 + (i % 3) * cell + 30, 20 + (i // 3) * (cell + 20)
    sheet.alpha_composite(t, (x, y)); d.text((x + 120 - len(name) * 3, y + 250), name.capitalize(), fill=(220, 220, 225, 255))
sheet.save(OUT / 'sheet.png')
print({k: (OUT / f'{k}.png').stat().st_size for k in variants})
