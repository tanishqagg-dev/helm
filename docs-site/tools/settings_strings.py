#!/usr/bin/env python3
"""Look up the English text behind Helm's settings strings.

Reads the patched Chromium tree (read-only) and maps loadTimeData keys such as
`minimalLocationBar` to their IDS_ message and English text. Used to check that
the docs quote Helm's real labels.

  python3 settings_strings.py minimalLocationBar browserZenMode
  python3 settings_strings.py --grep "zen mode"
  python3 settings_strings.py --file chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts

The tree defaults to ~/Developer/helm/build/src; set HELM_SRC to change it.
"""

import html
import os
import re
import sys
from pathlib import Path

SRC = Path(os.environ.get("HELM_SRC", Path.home() / "Developer/helm/build/src"))

GRD_GLOBS = [
    "chrome/app/*.grd",
    "chrome/app/*.grdp",
    "components/*.grd",
    "components/*.grdp",
    "components/*/*.grdp",
    "ui/strings/*.grd",
]

PROVIDERS = [
    "chrome/browser/ui/webui/settings/settings_localized_strings_provider.cc",
    "chrome/browser/ui/webui/settings/shared_settings_localized_strings_provider.cc",
    "chrome/browser/ui/webui/settings/settings_localized_strings_privacy_sandbox_provider.cc",
    "chrome/browser/ui/webui/settings/settings_ui.cc",
]

MESSAGE_RE = re.compile(
    r'<message\s+name="(IDS_[A-Z0-9_]+)"[^>]*>(.*?)</message>', re.S)
TOKEN_RE = re.compile(
    r'<if\s+expr="(?P<if>[^"]*)"\s*>|(?P<endif></if>)|'
    r'<message\s+name="(?P<name>IDS_[A-Z0-9_]+)"[^>]*>(?P<body>.*?)</message>', re.S)


def mac_ok(cond):
    """Best-effort: does an <if expr> hold on macOS desktop builds?"""
    env = {"is_macosx": True, "is_mac": True, "is_posix": True, "use_titlecase": True,
           "is_win": False, "is_linux": False, "is_chromeos": False, "is_android": False,
           "is_ios": False, "is_fuchsia": False, "chromeos_ash": False,
           "toolkit_views": True, "enable_extensions": True, "_google_chrome": False,
           "is_chrome_branded": False, "enable_glic": False}
    expr = cond.replace("not ", " not ").replace("&&", " and ").replace("||", " or ")
    try:
        return bool(eval(expr, {"__builtins__": {}}, env))
    except Exception:
        return True


PH_RE = re.compile(r'<ph\s+name="([A-Z0-9_]+)"\s*>(.*?)</ph>', re.S)
EX_RE = re.compile(r'<ex>.*?</ex>', re.S)
PAIR_RE = re.compile(r'\{\s*"([A-Za-z0-9_]+)"\s*,\s*(IDS_[A-Z0-9_]+)\s*\}')
I18N_RE = re.compile(r'\$i18n(?:Raw|Polymer)?\{([A-Za-z0-9_]+)\}')
GETSTR_RE = re.compile(r"getString\('([A-Za-z0-9_]+)'\)")
PREF_RE = re.compile(r'pref-key="([^"]+)"|prefs\.([a-z_][a-z0-9_.]+)')


def clean(text):
    text = EX_RE.sub("", text)
    # Keep placeholder contents that are literal text (brand names, links).
    def ph(m):
        inner = m.group(2).strip()
        if inner.startswith("$") or not inner:
            return "{" + m.group(1) + "}"
        return re.sub(r"<[^>]+>", "", inner)
    text = PH_RE.sub(ph, text)
    text = re.sub(r"\s+", " ", text).strip()
    return html.unescape(text.strip("'"))


def load_messages():
    messages = {}
    for pattern in GRD_GLOBS:
        for path in sorted(SRC.glob(pattern)):
            try:
                data = path.read_text(errors="replace")
            except OSError:
                continue
            # Track the <if expr> each message sits in, so the Mac variant
            # can be told apart (Macs use title case: use_titlecase).
            stack = []
            for m in TOKEN_RE.finditer(data):
                if m.group("if") is not None:
                    stack.append(m.group("if"))
                elif m.group("endif"):
                    if stack:
                        stack.pop()
                else:
                    name, body = m.group("name"), m.group("body")
                    variants = messages.setdefault(name, [])
                    text = clean(body)
                    cond = " and ".join(stack)
                    if cond and not mac_ok(cond):
                        text = f"{text}  [not on Mac: {cond}]"
                    if text not in variants:
                        variants.append(text)
    return messages


def load_keys():
    keys = {}
    for rel in PROVIDERS:
        path = SRC / rel
        if path.exists():
            for key, ids in PAIR_RE.findall(path.read_text(errors="replace")):
                keys.setdefault(key, [])
                if ids not in keys[key]:
                    keys[key].append(ids)
    return keys


def describe(key, keys, messages):
    out = []
    for ids in keys.get(key, []):
        for text in messages.get(ids, ["?"]):
            out.append(f"{key}\t{ids}\t{text}")
    return out or [f"{key}\t(not found)"]


def main(argv):
    if not SRC.exists():
        sys.exit(f"No Chromium tree at {SRC}")
    messages = load_messages()
    keys = load_keys()
    if not argv:
        print(__doc__)
        return
    if argv[0] == "--grep":
        needle = re.compile(" ".join(argv[1:]), re.I)
        by_ids = {}
        for key, idss in keys.items():
            for ids in idss:
                by_ids.setdefault(ids, []).append(key)
        for ids, texts in messages.items():
            for text in texts:
                if needle.search(text) or needle.search(ids):
                    print(f"{','.join(by_ids.get(ids, ['-']))}\t{ids}\t{text}")
        return
    if argv[0] == "--file":
        path = SRC / argv[1]
        data = path.read_text()
        seen = set()
        for line_no, line in enumerate(data.splitlines(), 1):
            for m in PREF_RE.finditer(line):
                print(f"{line_no}\tPREF\t{m.group(1) or m.group(2)}")
            for key in I18N_RE.findall(line) + GETSTR_RE.findall(line):
                if key in seen:
                    continue
                seen.add(key)
                for row in describe(key, keys, messages):
                    print(f"{line_no}\t{row}")
        return
    for key in argv:
        if key.startswith("IDS_"):
            for text in messages.get(key, ["(not found)"]):
                print(f"{key}\t{text}")
        else:
            print("\n".join(describe(key, keys, messages)))


if __name__ == "__main__":
    main(sys.argv[1:])
