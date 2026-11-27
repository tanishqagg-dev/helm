"""Subset Geist and Geist Mono (SIL OFL 1.1) to Latin for Helm Core.

usage: subset-fonts.py <source dir with Geist.woff2, GeistMono.woff2> <out dir>

Keeps the Google Fonts "latin" range plus the arrows the UI draws
(← ↑ → ↓ ↵ ⇧), and narrows the weight axis to what the CSS uses:
Geist 400-700, Geist Mono 400-600. Run through tools/vendor.mjs.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

LATIN = ('0000-00FF 0131 0152-0153 02BB-02BC 02C6 02DA 02DC 0304 0308 0329 2000-206F '
         '20AC 2122 2190-2193 21B5 21E7 2212 2215 FEFF FFFD')
FEATURES = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk', 'ss01', 'tnum', 'case']
FONTS = {'Geist': (400, 700), 'GeistMono': (400, 600)}


def codepoints():
    out = []
    for part in LATIN.split():
        first, _, last = part.partition('-')
        out += range(int(first, 16), int(last or first, 16) + 1)
    return out


def main(source, dest):
    for name, (low, high) in FONTS.items():
        font = TTFont(source / f'{name}.woff2', lazy=False)
        options = subset.Options()
        options.layout_features = FEATURES
        options.name_IDs = ['*']
        options.name_languages = ['*']
        options.notdef_outline = True
        options.hinting = False
        subsetter = subset.Subsetter(options)
        subsetter.populate(unicodes=codepoints())
        subsetter.subset(font)
        font = instancer.instantiateVariableFont(font, {'wght': (low, 400, high)})
        font.flavor = 'woff2'
        out = dest / f'{name}-latin.woff2'
        font.save(out)
        print(f'{out.name}: {out.stat().st_size} bytes, wght {low}-{high}')


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
