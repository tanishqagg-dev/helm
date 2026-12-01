#!/usr/bin/env python3
"""Tables from results/speed/<tag>/<bench>/*.json.

  report.py <tag> [--ref helium] [--variants a b ...] [--md]

Per benchmark and metric: n, median (IQR) for every variant, and for each variant
against the reference: median % difference, a bootstrap 95% CI of that
difference, and a two-sided Mann-Whitney p. A difference is called real only if
the CI excludes zero and p < 0.05; everything else is "noise".
"""
import argparse
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hb  # noqa: E402

# metric -> (label, unit, lower_is_better)
METRICS = {
    "startup-warm": [("to_tab_paint", "warm start → new tab painted", "ms", True),
                     ("to_window_paint", "warm start → window painted", "ms", True),
                     ("cpu_first_10s_ms", "CPU in first 10 s", "ms", True),
                     ("energy_first_10s_j", "energy in first 10 s", "J", True)],
    "startup-cold": [("to_tab_paint", "cold start → new tab painted", "ms", True),
                     ("to_window_paint", "cold start → window painted", "ms", True),
                     ("cpu_first_10s_ms", "CPU in first 10 s", "ms", True)],
    "firstrun": [("ublock_ready_ms", "first launch: uBlock ready to filter", "ms", True),
                 ("ublock_cpu_30s_ms", "first launch: uBlock CPU in 30 s", "ms", True),
                 ("cpu_30s_ms", "first launch: all CPU in 30 s", "ms", True)],
    "newtab": [("request_to_fcp", "new tab → painted (FCP)", "ms", True),
               ("request_to_load", "new tab → load event", "ms", True),
               ("first_open_fcp", "first new tab after launch → painted", "ms", True),
               ("cpu_ms_per_open", "CPU per new tab", "ms", True)],
    "session10": [("memory_mb", "memory, 10 tabs", "MB", True),
                  ("renderers", "renderer processes, 10 tabs", "", True),
                  ("idle_cpu_pct", "idle CPU, 10 tabs", "%", True),
                  ("idle_wakeups_per_s", "idle wakeups, 10 tabs", "/s", True),
                  ("idle_power_mw", "idle CPU power, 10 tabs", "mW", True),
                  ("tab_switch_ms", "tab switch → frame shown (Chrome histogram)", "ms", True),
                  ("tab_switch_inpage_ms", "tab switch → visible + 2 frames (in page)", "ms", True)],
    "session30": [("memory_mb", "memory, 30 tabs", "MB", True),
                  ("renderers", "renderer processes, 30 tabs", "", True),
                  ("idle_cpu_pct", "idle CPU, 30 tabs", "%", True),
                  ("idle_wakeups_per_s", "idle wakeups, 30 tabs", "/s", True),
                  ("idle_power_mw", "idle CPU power, 30 tabs", "mW", True),
                  ("tab_switch_ms", "tab switch → frame shown, 30 tabs", "ms", True),
                  ("tab_switch_inpage_ms", "tab switch → visible + 2 frames, 30 tabs", "ms", True)],
    "longidle10": [("early_cpu_pct", "idle CPU 1-3 min after last visit, 10 tabs", "%", True),
                   ("early_wakeups_per_s", "idle wakeups 1-3 min", "/s", True),
                   ("early_power_mw", "idle CPU power 1-3 min", "mW", True),
                   ("late_cpu_pct", "idle CPU 6-8 min after last visit, 10 tabs", "%", True),
                   ("late_wakeups_per_s", "idle wakeups 6-8 min", "/s", True),
                   ("late_power_mw", "idle CPU power 6-8 min", "mW", True),
                   ("late_memory_mb", "memory 8 min after last visit, 10 tabs", "MB", True),
                   ("frozen_tabs", "tabs frozen at 8 min (of 9 background)", "", False)],
    "longmem10": [("start_memory_mb", "memory right after visiting 10 tabs", "MB", True),
                   ("end_memory_mb", "memory after the tabs sat untouched (see minutes)", "MB", True),
                   ("discarded_tabs", "tabs discarded at the end", "", False),
                   ("frozen_tabs", "tabs frozen at the end", "", False)],
    "longmem30": [("start_memory_mb", "memory right after visiting 30 tabs", "MB", True),
                   ("end_memory_mb", "memory after the tabs sat untouched (see minutes)", "MB", True),
                   ("discarded_tabs", "tabs discarded at the end", "", False),
                   ("frozen_tabs", "tabs frozen at the end", "", False)],
    "pageload": [("cold_load_ms_geomean", "page load (geomean of 10 sites)", "ms", True),
                 ("cold_fcp_ms_geomean", "first contentful paint (geomean)", "ms", True),
                 ("cold_lcp_ms_geomean", "largest contentful paint (geomean)", "ms", True),
                 ("cold_cpu_ms_geomean", "CPU per page load (geomean)", "ms", True),
                 ("cold_requests_total", "requests made, 10 sites", "", True),
                 ("warm_load_ms_geomean", "repeat visit load (geomean)", "ms", True)],
    "speedometer": [("score", "Speedometer 3.1", "score", False)],
    "jetstream": [("score", "JetStream 2.2", "score", False)],
    "idle-ntp": [("idle_cpu_pct", "idle CPU, new tab page only", "%", True),
                 ("idle_wakeups_per_s", "idle wakeups, new tab page only", "/s", True),
                 ("idle_power_mw", "idle CPU power, new tab page only", "mW", True),
                 ("memory_mb", "memory, new tab page only", "MB", True)],
}


def load(tag):
    root = hb.RESULTS / tag
    data = {}
    for bench_dir in sorted(p for p in root.iterdir() if p.is_dir()):
        for f in sorted(bench_dir.glob("*.json")):
            r = json.loads(f.read_text())
            data.setdefault(bench_dir.name, {}).setdefault(r["variant"], []).append(r)
    return data


def fmt(x, unit):
    if x is None:
        return "–"
    if unit in ("score",):
        return f"{x:.2f}"
    if unit in ("%",):
        return f"{x:.2f}%"
    if unit in ("J",):
        return f"{x:.2f} J"
    if abs(x) >= 100:
        return f"{x:.0f}{' ' + unit if unit else ''}"
    return f"{x:.1f}{' ' + unit if unit else ''}"


def generic_metrics(runs):
    """For benchmarks without a hand-written row list: every numeric metric, unit from its name."""
    keys = []
    for rs in runs.values():
        for r in rs:
            for k, v in r.get("metrics", {}).items():
                if isinstance(v, (int, float)) and k not in keys:
                    keys.append(k)
    out = []
    for k in keys:
        unit = "MB" if k.endswith("_mb") or "_mb_" in k else "ms" if k.endswith("_ms") or "_ms_" in k else ""
        higher_better = (any(w in k for w in ("preserved", "score", "headroom", "from_bfcache", "fits"))
                         or k.endswith("_pass"))
        out.append((k, k.replace("_", " "), unit, not higher_better))
    return out


def table(data, ref, only=None):
    lines = []
    known = dict(METRICS)
    for bench in data:
        if bench not in known:
            known[bench] = generic_metrics(data[bench])
    for bench, metrics in known.items():
        if bench not in data:
            continue
        runs = data[bench]
        variants = [v for v in ([ref] + sorted(k for k in runs if k != ref)) if v in runs]
        if only:
            variants = [v for v in variants if v in only]
        if ref not in runs:
            continue
        lines.append(f"\n### {bench}\n")
        lines.append("| metric | " + " | ".join(f"{v} (n)" for v in variants) +
                     " | " + " | ".join(f"{v} vs {ref}" for v in variants if v != ref) + " |")
        lines.append("|" + "---|" * (1 + len(variants) + len(variants) - 1))
        for key, label, unit, lower in metrics:
            vals = {v: [r["metrics"].get(key) for r in runs[v]] for v in variants}
            cells = []
            for v in variants:
                xs = [x for x in vals[v] if x is not None]
                cells.append(f"{fmt(hb.med(xs), unit)} ({len(xs)})")
            comps = []
            for v in variants:
                if v == ref:
                    continue
                a, b = vals[ref], vals[v]
                ma, mb = hb.med(a), hb.med(b)
                if not ma or mb is None:
                    comps.append("–")
                    continue
                d = mb / ma - 1
                ci = hb.bootstrap_ratio_ci(a, b)
                p = hb.mann_whitney_p(a, b)
                real = ci and (ci[0] > 0 or ci[1] < 0) and p is not None and p < 0.05
                better = (d < 0) == lower
                tag = ("**better**" if better else "**worse**") if real else "noise"
                ci_s = f" [{ci[0]*100:+.0f}, {ci[1]*100:+.0f}]" if ci else ""
                p_s = f" p={p:.3f}" if p is not None else ""
                comps.append(f"{d*100:+.1f}%{ci_s}{p_s} {tag}")
            lines.append(f"| {label} | " + " | ".join(cells) + " | " + " | ".join(comps) + " |")
        loads = [r["host_before"]["load"][0] for v in variants for r in runs[v]]
        builds = sum(1 for v in variants for r in runs[v] if r["host_before"].get("build"))
        lines.append(f"\nHost load (1-min) at run start: median {hb.med(loads):.1f}, "
                     f"range {min(loads):.1f}–{max(loads):.1f}; runs during another chat's build: {builds}.")
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("tag")
    ap.add_argument("--ref", default="helium")
    ap.add_argument("--variants", nargs="+")
    a = ap.parse_args()
    print(table(load(a.tag), a.ref, a.variants))


if __name__ == "__main__":
    main()
