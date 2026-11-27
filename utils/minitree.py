#!/usr/bin/env python3
"""Build a tiny Chromium tree containing only the files Helm patches.

Helm can't keep a full Chromium checkout on a laptop. To write a patch that
applies cleanly we need each target file exactly as it looks after every
Helium patch has been applied. This script:

  1. downloads the pristine file from chromium.googlesource.com at the
     version in helium-chromium/chromium_version.txt,
  2. applies, in series order, every hunk from the Helium core patches and the
     platform (helium-macos) patches that touches that file,
  3. optionally applies the Helm patches too (--with-helm), so you can check
     that the whole stack still applies.

Usage:
  utils/minitree.py OUT_DIR path/in/chromium.cc [more paths...]
  utils/minitree.py --with-helm OUT_DIR path/in/chromium.cc
  utils/minitree.py --check-helm OUT_DIR   # dry-run every Helm patch

Files that are created by a patch (not in Chromium) start empty.
Files that come from deps.ini downloads (e.g. third_party/ublock) are skipped
by --check-helm; those patches are checked against the real download.
"""

import argparse
import base64
import re
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CORE = ROOT / 'helium-chromium'
GITILES = 'https://chromium.googlesource.com/chromium/src/+/refs/tags/{ver}/{path}?format=TEXT'
DEPS_PREFIXES = ('third_party/ublock/', 'components/helium_onboarding/',
                 'third_party/search_engines_data/resources_internal/')


def series(patch_dir):
    lines = (patch_dir / 'series').read_text().splitlines()
    return [patch_dir / l.strip() for l in lines if l.strip() and not l.startswith('#')]


def platform_series(helm):
    """Platform series, split into upstream platform patches and Helm's own."""
    all_patches = series(ROOT / 'patches')
    upstream = [p for p in all_patches if '/patches/helm/' not in str(p)]
    ours = [p for p in all_patches if '/patches/helm/' in str(p)]
    return upstream + (ours if helm else []), ours


FILE_HDR = re.compile(r'^\+\+\+ b/(\S+)')


def split_patch(path):
    """Yield (target_path, diff_text) for each file section in a patch."""
    text = path.read_text(errors='replace')
    chunks = re.split(r'(?m)^(?=--- (?:a/|/dev/null))', text)
    for chunk in chunks:
        m = re.search(r'(?m)^\+\+\+ b/(\S+)', chunk)
        if m and chunk.startswith('--- '):
            yield m.group(1), chunk


def fetch(version, rel):
    url = GITILES.format(ver=version, path=rel)
    try:
        with urllib.request.urlopen(url, timeout=60) as r:
            return base64.b64decode(r.read())
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def build(out, files, with_helm):
    version = (CORE / 'chromium_version.txt').read_text().strip()
    out.mkdir(parents=True, exist_ok=True)
    patches = series(CORE / 'patches') + platform_series(with_helm)[0]
    wanted = set(files)
    for rel in files:
        dest = out / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        data = fetch(version, rel)
        dest.write_bytes(data or b'')
        print(f'fetched {rel}' if data is not None else f'new file {rel}')
    for patch in patches:
        for target, diff in split_patch(patch):
            if target not in wanted:
                continue
            r = subprocess.run(['patch', '-p1', '-s', '--no-backup-if-mismatch', '-d', str(out)],
                               input=diff, text=True, capture_output=True)
            status = 'ok' if r.returncode == 0 else 'FAILED'
            print(f'  {status}: {patch.relative_to(ROOT)} -> {target}')
            if r.returncode:
                print(r.stdout, r.stderr)
                sys.exit(1)


def check_helm(out):
    _, ours = platform_series(True)
    targets = sorted({t for p in ours for t, _ in split_patch(p)
                      if not t.startswith(DEPS_PREFIXES)})
    build(out, targets, with_helm=True)
    print(f'\nAll {len(ours)} Helm patches applied on top of Helium.')


def refresh_helm(out):
    """Rewrite each Helm patch against the exact post-Helium file contents, so
    it applies with zero offset/fuzz (Helium's sanity CI rejects offsets)."""
    import shutil
    _, ours = platform_series(True)
    done = []
    for patch in ours:
        targets = [t for t, _ in split_patch(patch) if not t.startswith(DEPS_PREFIXES)]
        if not targets:
            print(f'skip (deps-only): {patch.relative_to(ROOT)}')
            done.append(patch)
            continue
        base = out / 'base'
        shutil.rmtree(out, ignore_errors=True)
        # Helium + platform + Helm patches already refreshed (earlier in series)
        build_with(base, targets, extra=done)
        new = out / 'new'
        shutil.copytree(base, new)
        for target, diff in split_patch(patch):
            if target in targets:
                subprocess.run(['patch', '-p1', '-s', '--no-backup-if-mismatch', '-d', str(new)],
                               input=diff, text=True, check=True)
        text = ''
        for target in targets:
            r = subprocess.run(['diff', '-u', str(base / target), str(new / target)],
                               capture_output=True, text=True)
            lines = r.stdout.splitlines(keepends=True)
            if lines:
                lines[0] = f'--- a/{target}\n'
                lines[1] = f'+++ b/{target}\n'
            text += ''.join(lines)
        patch.write_text(text)
        print(f'refreshed: {patch.relative_to(ROOT)}')
        done.append(patch)


def build_with(out, files, extra):
    version = (CORE / 'chromium_version.txt').read_text().strip()
    out.mkdir(parents=True, exist_ok=True)
    patches = series(CORE / 'patches') + platform_series(False)[0] + list(extra)
    wanted = set(files)
    for rel in files:
        dest = out / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(fetch(version, rel) or b'')
    for patch in patches:
        for target, diff in split_patch(patch):
            if target in wanted:
                subprocess.run(['patch', '-p1', '-s', '--no-backup-if-mismatch', '-d', str(out)],
                               input=diff, text=True, check=True, capture_output=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--with-helm', action='store_true')
    ap.add_argument('--check-helm', action='store_true')
    ap.add_argument('--refresh-helm', action='store_true')
    ap.add_argument('out', type=Path)
    ap.add_argument('files', nargs='*')
    a = ap.parse_args()
    if a.refresh_helm:
        refresh_helm(a.out)
    elif a.check_helm:
        check_helm(a.out)
    else:
        build(a.out, a.files, a.with_helm)


if __name__ == '__main__':
    main()
