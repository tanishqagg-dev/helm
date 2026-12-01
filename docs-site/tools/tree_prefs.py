#!/usr/bin/env python3
"""Index every pref the patched Chromium tree registers.

Scans the tree (read-only) for Register*Pref calls, resolves the C++ name
constants to their string names, and notes which prefs the settings pages may
read and write (the settingsPrivate allowlist in prefs_util.cc). The result
goes to tools/tree-prefs.json, which build.py uses to check the docs.

  python3 tree_prefs.py --scan                 # rebuild tree-prefs.json (~1 min)
  python3 tree_prefs.py helium.browser.layout  # look up names (substring ok)
  python3 tree_prefs.py --const kHeliumLayout  # look up a C++ constant

The tree defaults to ~/Developer/helm/build/src; set HELM_SRC to change it.
"""

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

SRC = Path(os.environ.get("HELM_SRC", Path.home() / "Developer/helm/build/src"))
OUT = Path(__file__).with_name("tree-prefs.json")
ROOTS = ["chrome", "components", "extensions", "content", "ui", "services"]
SKIP_PARTS = {"test", "tests", "test_support", "fuzzers", "android", "chromeos",
              "ash", "ios", "lacros", "fuchsia", "testing"}

REG_RE = re.compile(
    r"Register(Boolean|Integer|String|List|Dictionary|Double|Time|Int64|"
    r"Uint64|FilePath|TimeDelta)Pref\(")
CONST_RE = re.compile(
    r'(?:inline\s+)?(?:constexpr|const)\s+char\s+(k\w+)\[\]\s*=\s*((?:"[^"]*"\s*)+);')
ALLOW_RE = re.compile(
    r"\(\*s_allowlist\)\s*\[\s*([^\]]+?)\s*\]\s*=\s*settings_api::PrefType::k(\w+)")
LOOP_RE = re.compile(
    r"for\s*\(\s*const\s+char\s*\*\s*key\s*:\s*\{([^}]*)\}\s*\)\s*\{\s*"
    r"\(\*s_allowlist\)\s*\[\s*key\s*\]\s*=\s*settings_api::PrefType::k(\w+)")
TYPES = {
    "Boolean": "boolean", "Integer": "integer", "String": "string",
    "List": "list", "Dictionary": "dictionary", "Double": "double",
    "Time": "time", "Int64": "int64", "Uint64": "uint64",
    "FilePath": "filepath", "TimeDelta": "timedelta",
}


def skip(path):
    parts = set(path.parts)
    name = path.name
    return (parts & SKIP_PARTS or "unittest" in name or "browsertest" in name
            or "_test." in name or "test_" in name)


def candidate_files():
    """Files with pref registrations or string constants."""
    rg = shutil.which("rg")
    exe = os.environ.get("CLAUDE_CODE_EXECPATH")
    pattern = r"Register\w+Pref\(|char k\w+\[\]\s*="
    cmd = None
    if rg:
        cmd = [rg]
    elif exe and os.access(exe, os.X_OK):
        cmd = [exe]
    if cmd:
        env = dict(os.environ, ARGV0="rg") if cmd[0] == exe else None
        try:
            res = subprocess.run(
                cmd + ["-l", "-g", "*.h", "-g", "*.cc", "-g", "*.mm", pattern]
                + ROOTS, cwd=SRC, capture_output=True, text=True, env=env,
                timeout=300)
            if res.returncode in (0, 1) and res.stdout:
                return [SRC / line for line in res.stdout.splitlines()]
        except (OSError, subprocess.SubprocessError):
            pass
    files = []
    for root in ROOTS:
        for dirpath, dirnames, filenames in os.walk(SRC / root):
            dirnames[:] = [d for d in dirnames if d not in SKIP_PARTS]
            for f in filenames:
                if f.endswith((".h", ".cc", ".mm")):
                    files.append(Path(dirpath) / f)
    return files


def split_args(text, start):
    """Split a call's arguments at top-level commas, from just after '('."""
    depth, args, cur, i = 0, [], [], start
    in_str = False
    while i < len(text):
        c = text[i]
        if in_str:
            cur.append(c)
            if c == "\\":
                cur.append(text[i + 1])
                i += 1
            elif c == '"':
                in_str = False
        elif c == '"':
            in_str = True
            cur.append(c)
        elif c in "([{":
            depth += 1
            cur.append(c)
        elif c in ")]}":
            if depth == 0:
                args.append("".join(cur).strip())
                return args, i
            depth -= 1
            cur.append(c)
        elif c == "," and depth == 0:
            args.append("".join(cur).strip())
            cur = []
        else:
            cur.append(c)
        i += 1
    return args, i


def strip_comments(text):
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    return re.sub(r"(?m)//.*$", "", text)


def const_name(expr):
    expr = expr.strip()
    m = re.search(r"(k\w+)$", expr)
    return m.group(1) if m else None


def scan():
    consts = {}
    regs = []
    files = [f for f in candidate_files() if not skip(f.relative_to(SRC))]
    for path in files:
        try:
            raw = path.read_text(errors="replace")
        except OSError:
            continue
        rel = str(path.relative_to(SRC))
        for name, value in CONST_RE.findall(raw):
            string = "".join(re.findall(r'"([^"]*)"', value))
            consts.setdefault(name, {})
            consts[name].setdefault(string, rel)
        if "Pref(" not in raw:
            continue
        text = strip_comments(raw)
        for m in REG_RE.finditer(text):
            args, _ = split_args(text, m.end())
            if not args or not args[0]:
                continue
            line = text.count("\n", 0, m.start()) + 1
            regs.append({
                "expr": args[0],
                "type": TYPES[m.group(1)],
                "default": args[1] if len(args) > 1 else None,
                "file": f"{rel}:{line}",
                "local_state": "local_state" in rel or
                "RegisterLocalState" in text[max(0, m.start() - 4000):m.start()]
                or "RegisterPrefs(PrefRegistrySimple" in
                text[max(0, m.start() - 4000):m.start()],
            })

    def resolve(expr):
        expr = expr.strip()
        if expr.startswith('"'):
            return ["".join(re.findall(r'"([^"]*)"', expr))]
        name = const_name(expr)
        if not name or name not in consts:
            return []
        return list(consts[name].keys())

    prefs = {}
    unresolved = []
    for reg in regs:
        names = resolve(reg["expr"])
        if not names:
            unresolved.append(reg)
            continue
        for name in names if len(names) <= 3 else []:
            entry = prefs.setdefault(name, {"registrations": []})
            entry["registrations"].append(
                {k: reg[k] for k in ("type", "default", "file", "expr")})

    prefs_util = SRC / "chrome/browser/extensions/api/settings_private/prefs_util.cc"
    allow = {}
    if prefs_util.exists():
        util = strip_comments(prefs_util.read_text())
        for expr, kind in ALLOW_RE.findall(util):
            for name in resolve(expr):
                allow[name] = kind.lower()
        # Loops: for (const char* key : {"a", kB}) { (*s_allowlist)[key] = ...; }
        for keys, kind in LOOP_RE.findall(util):
            for expr in re.findall(r'"[^"]*"|k\w+|::\w+(?:::\w+)*', keys):
                for name in resolve(expr):
                    allow[name] = kind.lower()
    for name, kind in allow.items():
        prefs.setdefault(name, {"registrations": []})["settings_private"] = kind

    data = {
        "source": str(SRC),
        "count": len(prefs),
        "prefs": dict(sorted(prefs.items())),
        "unresolved": len(unresolved),
    }
    OUT.write_text(json.dumps(data, indent=1, sort_keys=False) + "\n")
    print(f"{len(prefs)} prefs, {len(allow)} allowlisted, "
          f"{len(unresolved)} unresolved registrations -> {OUT}")


def load():
    if not OUT.exists():
        sys.exit("Run: python3 tree_prefs.py --scan")
    return json.loads(OUT.read_text())["prefs"]


def show(name, entry):
    print(name)
    if "settings_private" in entry:
        print(f"  settings page can set it: yes ({entry['settings_private']})")
    for reg in entry["registrations"]:
        print(f"  {reg['type']}, default {reg['default']}  ({reg['file']})")


def main(argv):
    if not argv:
        print(__doc__)
        return
    if argv[0] == "--scan":
        scan()
        return
    if argv[0] == "--const":
        for c in argv[1:]:
            for name, entry in load().items():
                if any(r["expr"].endswith(c) for r in entry["registrations"]):
                    show(name, entry)
        return
    prefs = load()
    for q in argv:
        if q in prefs:
            show(q, prefs[q])
            continue
        hits = [n for n in prefs if q in n]
        for n in hits[:40]:
            show(n, prefs[n])
        if not hits:
            print(f"{q}: not registered in the tree")


if __name__ == "__main__":
    main(sys.argv[1:])
