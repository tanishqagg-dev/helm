#!/usr/bin/env python3
"""Rename Helium to Helm in every user-visible string.

Runs after Helium's own name_substitution.py (which turns Chrome/Chromium into
Helium). It reuses Helium's machinery unchanged: it rewrites <message> text in
.grd/.grdp files, recomputes each message's GRIT fingerprint, and rewrites the
matching .xtb translation IDs. Translations therefore keep working after the
English text changes, which a plain find-and-replace would break.

Only the replacement rules differ:
  * "Helium" → "Helm" (whole word, so HeliumServices etc. in code are untouched)
  * "helium://" → "helm://"
  * credit lines that must keep naming Helium (the project Helm is built on)
    are protected.

Usage: helm_name_substitution.py -t <chromium src>
"""

import re
import sys
from pathlib import Path

CORE_UTILS = Path(__file__).resolve().parents[1] / 'helium-chromium' / 'utils'
sys.path.insert(0, str(CORE_UTILS))

import name_substitution  # noqa: E402  (Helium's script)
import name_substitution_utils as util  # noqa: E402

# Applied at import time so ProcessPoolExecutor workers (spawned, not forked,
# on macOS) re-import this module and get the same rules.
util.REPLACEMENT_REGEXES = [(re.compile(a), b) for a, b in [
    # the About page's copyright line names Helm's maker, and keeps the credit
    (r'(?<!Overboard and )\bThe Helium Authors\b',
     'Overboard and The Helium_unreplace Authors'),
    # keep attribution to the upstream project intact
    (r'Helium Authors', 'Helium_unreplace Authors'),
    (r'based on Helium', 'based on Helium_unreplace'),
    (r'imputnet/helium', 'imputnet/helium_unreplace'),
    # main replacements
    (r'(\b)helium://', r'\1helm://'),
    (r'\bHelium\b', 'Helm'),
    # cleanup
    (r'_unreplace', ''),
]]


def replacement_sanity():
    cases = [
        ('Helium', 'Helm'),
        ('Welcome to Helium!', 'Welcome to Helm!'),
        ('helium://settings', 'helm://settings'),
        ('Copyright 2026 The Helium Authors. All rights reserved.',
         'Copyright 2026 Overboard and The Helium Authors. All rights reserved.'),
        ('Overboard and The Helium Authors', 'Overboard and The Helium Authors'),
        ('HeliumServices', 'HeliumServices'),
    ]
    for before, after in cases:
        got, _ = util.replace_text(before)
        assert got == after, f'sanity: {before!r} -> {got!r}, expected {after!r}'


name_substitution.replacement_sanity = replacement_sanity

if __name__ == '__main__':
    if '--sub' not in sys.argv and '--unsub' not in sys.argv:
        sys.argv.insert(1, '--sub')
    name_substitution.main()
