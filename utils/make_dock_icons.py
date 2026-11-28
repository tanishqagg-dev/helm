#!/usr/bin/env python3
"""Dock-ready app icons for the "App icon" picker.

Takes the full-bleed 1024 px variants from resources/helm/app-icons/ (made by
make_app_icons.py) and lays each one out on the macOS icon grid: the rounded
square is 824 px on a 1024 px canvas with a soft shadow under it, which is what
the Dock expects from -[NSApplication setApplicationIconImage:]. Writes 512 px
lossless WebP to extension/helm-core/app-icons/, where both the browser
(IDR_HELM_CORE_APP_ICONS_<NAME>_WEBP) and the new tab page's picker read them.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'resources' / 'helm' / 'app-icons'
OUT = ROOT / 'extension' / 'helm-core' / 'app-icons'
NAMES = ['glow', 'midnight', 'paper', 'ember', 'ocean', 'mono']

CANVAS, SHAPE, SIZE = 1024, 824, 512
RADIUS = 185  # the macOS icon grid's corner radius at 824 px


def rounded(size, radius, scale=4):
    m = Image.new('L', (size * scale, size * scale), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size * scale - 1, size * scale - 1], radius=radius * scale, fill=255)
    return m.resize((size, size), Image.LANCZOS)


def dock_icon(full_bleed):
    art = full_bleed.convert('RGB').resize((SHAPE, SHAPE), Image.LANCZOS).convert('RGBA')
    mask = rounded(SHAPE, RADIUS)
    art.putalpha(mask)
    off = (CANVAS - SHAPE) // 2
    canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    # Soft shadow: 12 px down, 24 px blur, 30% black.
    shadow = Image.new('L', (CANVAS, CANVAS), 0)
    shadow.paste(mask.point(lambda v: v * 0.30), (off, off + 12))
    shadow = shadow.filter(ImageFilter.GaussianBlur(24))
    canvas.paste((0, 0, 0, 255), (0, 0), shadow)
    canvas.alpha_composite(art, (off, off))
    return canvas.resize((SIZE, SIZE), Image.LANCZOS)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in NAMES:
        icon = dock_icon(Image.open(SRC / f'{name}.png'))
        path = OUT / f'{name}.webp'
        icon.save(path, 'WEBP', lossless=True, quality=100, method=6)
        print(f'{path.relative_to(ROOT)}  {path.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
