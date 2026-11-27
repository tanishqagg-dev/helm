#!/usr/bin/env python3
"""Summarise ram_bench.py results into results/summary.json and Markdown tables.

Decision rule: a difference is real only when the config's runs and the baseline's runs do
not overlap at all AND the gap between the closest runs is wider than either group's own
spread. Non-overlap alone is the strictest rank test at 3 vs 3 (one-sided p = 1/20) but
happens by chance 1 time in 3 at 2 vs 2, hence the extra gap condition. Anything else is
reported as "noise", whatever its median says.
"""
import json
import math
import statistics
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RESULTS = ROOT / "results"
MIB = 2 ** 20
METRICS = ("responseStart", "domContentLoadedEventEnd", "loadEventEnd")
FROZEN, DISCARDED = 3, 5  # LifecycleUnitState values seen in chrome://discards


def load(campaign, mode):
    runs = defaultdict(list)
    for path in sorted(RESULTS.glob(f"{campaign}-{mode}-*.json")):
        if "-rejected" in path.name:
            continue
        data = json.loads(path.read_text())
        if data.get("status") != "complete" or data.get("invalid_pages"):
            continue
        data["_file"] = path.name
        runs[data["config"]].append(data)
    return runs


def rejected(campaign, mode):
    out = []
    for path in sorted(RESULTS.glob(f"{campaign}-{mode}-*-rejected*.json")):
        data = json.loads(path.read_text())
        out.append({"file": path.name, "config": data.get("config"),
                    "invalid_pages": data.get("invalid_pages"), "error": data.get("error")})
    return out


def verdict(values, base, lower_is_better=True):
    """Real only if the two run sets do not overlap AND the gap between their closest runs is
    wider than either set's own spread (max-min). Stricter than non-overlap alone, which at
    n=2 vs 2 happens by chance 1 time in 3."""
    if not values or not base or len(values) < 2 or len(base) < 2:
        return "n/a"
    need = max(max(values) - min(values), max(base) - min(base))
    if max(values) < min(base) and min(base) - max(values) > need:
        return "better" if lower_is_better else "worse"
    if min(values) > max(base) and min(values) - max(base) > need:
        return "worse" if lower_is_better else "better"
    return "noise"


def geomean(xs):
    xs = [x for x in xs if x and x > 0]
    return math.exp(sum(map(math.log, xs)) / len(xs)) if xs else None


def timing_ok(visit):
    t = visit.get("timing") or {}
    return (not visit.get("invalid") and not visit.get("challenged") and not visit.get("load_timeout")
            and (t.get("loadEventEnd") or 0) > 0)


def page_values(runs, phase="second_visit"):
    """{page: {metric: [value per run]}} for clean (non-error, non-challenge) loads only."""
    out = defaultdict(lambda: defaultdict(list))
    for run in runs:
        for page, visit in run.get(phase, {}).items():
            if timing_ok(visit):
                for m in METRICS:
                    out[page][m].append(visit["timing"][m])
    return out


def run_scores(runs, base_medians, pages, metric, phase="second_visit"):
    """Per run: geomean over common pages of value / baseline median (1.0 = baseline)."""
    scores = []
    for run in runs:
        ratios = []
        for page in pages:
            visit = run.get(phase, {}).get(page)
            if visit and timing_ok(visit):
                ratios.append(visit["timing"][metric] / base_medians[page])
        score = geomean(ratios)
        if score:
            scores.append(score)
    return scores


def spread(xs):
    return (max(xs) - min(xs)) if xs else None


def summarise_web(runs):
    base = runs.get("baseline", [])
    base_pages = page_values(base)
    base_med = {m: {p: statistics.median(v[m]) for p, v in base_pages.items() if len(v[m]) >= 2}
                for m in METRICS}
    base_settled = [r["settled"]["bytes"] / MIB for r in base]
    base_bg = [r["background"]["bytes"] / MIB for r in base if "background" in r]
    summary = {}
    for config, rs in sorted(runs.items()):
        settled = [r["settled"]["bytes"] / MIB for r in rs]
        s = {"n": len(rs), "files": [r["_file"] for r in rs],
             "settled_mib": settled, "settled_median": statistics.median(settled),
             "settled_spread": spread(settled)}
        if base_settled:
            s["settled_delta"] = s["settled_median"] - statistics.median(base_settled)
            s["settled_delta_pct"] = 100 * s["settled_delta"] / statistics.median(base_settled)
            s["settled_verdict"] = verdict(settled, base_settled)
        counts = defaultdict(list)
        kinds = defaultdict(list)
        for r in rs:
            c = r["settled"]["counts"]
            for k in ("renderer", "extension", "gpu", "utility", "browser"):
                counts[k].append(c.get(k, 0))
            counts["total"].append(sum(c.values()))
            for k, v in r["settled"].get("bytes_by_kind", {}).items():
                kinds[k].append(v / MIB)
        s["counts_median"] = {k: statistics.median(v) for k, v in counts.items()}
        s["mib_by_kind_median"] = {k: statistics.median(v) for k, v in kinds.items()}
        s["extension_mib"] = [r["settled"]["extension_bytes"] / MIB for r in rs]
        s["ublock_loaded"] = [r.get("ublock_loaded") for r in rs]
        s["blank_mib"] = [r["blank"]["bytes"] / MIB for r in rs]
        # Second-visit navigation timing
        pages = page_values(rs)
        s["timing"] = {}
        for m in METRICS:
            common = sorted(p for p in base_med[m] if len(pages.get(p, {}).get(m, [])) >= 2)
            cfg_med = {p: statistics.median(pages[p][m]) for p in common}
            ratio = geomean([cfg_med[p] / base_med[m][p] for p in common if base_med[m][p] > 0])
            cfg_scores = run_scores(rs, base_med[m], common, m)
            base_scores = run_scores(base, base_med[m], common, m)
            s["timing"][m] = {
                "pages": common,
                "excluded_pages": sorted(set(base_med[m]) - set(common)),
                "geomean_ratio": ratio,
                "delta_pct": 100 * (ratio - 1) if ratio else None,
                "run_scores": cfg_scores, "baseline_run_scores": base_scores,
                "verdict": verdict(cfg_scores, base_scores) if config != "baseline" else "n/a",
                "per_page_ms": {p: cfg_med[p] for p in common},
            }
        s["second_visit_rejected"] = sum(
            1 for r in rs for v in r.get("second_visit", {}).values() if not timing_ok(v))
        s["second_visit_rejected_detail"] = sorted({
            f"{p}: {v.get('invalid') or ('challenge' if v.get('challenged') else 'load timeout')}"
            for r in rs for p, v in r.get("second_visit", {}).items() if not timing_ok(v)})
        # Background phase
        bg = [r for r in rs if "background" in r]
        if bg:
            vals = [r["background"]["bytes"] / MIB for r in bg]
            s["background_mib"] = vals
            s["background_median"] = statistics.median(vals)
            s["background_spread"] = spread(vals)
            if base_bg:
                s["background_delta"] = s["background_median"] - statistics.median(base_bg)
                s["background_delta_pct"] = 100 * s["background_delta"] / statistics.median(base_bg)
                s["background_verdict"] = verdict(vals, base_bg)
            s["background_renderers"] = [r["background"]["counts"].get("renderer", 0) for r in bg]
            states = []
            for r in bg:
                infos = (r.get("discards_after_background") or {}).get("before") or []
                tabs = [i for i in infos if (i.get("title") or "") != "Discards"]
                states.append({"frozen": sum(i["state"] == FROZEN for i in tabs),
                               "discarded": sum(i["state"] == DISCARDED for i in tabs)})
            s["background_tab_states"] = states
            react = [v["activation_to_ready_ms"] for r in bg for v in r.get("reactivation", {}).values()
                     if not v.get("invalid")]
            s["reactivation_ms_median"] = statistics.median(react) if react else None
            s["reactivation_ms_p90"] = (sorted(react)[int(0.9 * (len(react) - 1))] if react else None)
            s["reactivation_ms_max"] = max(react) if react else None
            s["reactivation_failures"] = sum(1 for r in bg for v in r.get("reactivation", {}).values()
                                             if v.get("invalid"))
            forced = [r.get("forced_discard", {}).get("discarded_urls") for r in bg if r.get("forced_discard")]
            if forced:
                s["forced_discard_clicked"] = [len(f or []) for f in forced]
        summary[config] = s
    return summary


def summarise_speed(runs):
    out = {}
    base = [r["speedometer"]["display_score"] for r in runs.get("baseline", [])]
    for config, rs in sorted(runs.items()):
        scores = [r["speedometer"]["display_score"] for r in rs]
        s = {"n": len(scores), "scores": scores, "median": statistics.median(scores),
             "spread": spread(scores),
             "valid_visibility": all(r["speedometer"].get("valid_visibility", True) for r in rs),
             "observed_busy": [r["speedometer"].get("observed_busy") for r in rs],
             "files": [r["_file"] for r in rs]}
        if base:
            s["delta_pct"] = 100 * (s["median"] / statistics.median(base) - 1)
            s["verdict"] = verdict(scores, base, lower_is_better=False) if config != "baseline" else "n/a"
        out[config] = s
    return out


def load_pairs():
    runs = defaultdict(list)
    for path in sorted(RESULTS.glob("pair-*.json")):
        if "-rejected" in path.name:
            continue
        data = json.loads(path.read_text())
        if data.get("status") == "complete":
            data["_file"] = path.name
            runs[data["config"]].append(data)
    return runs


def pair_timing_ratio(session, metric):
    """Per page: median(B clean visits) / median(A clean visits); geomean over pages."""
    ratios = {}
    for page, a_visits in session["second_visit"]["A"].items():
        a = [v["timing"][metric] for v in a_visits if timing_ok(v)]
        b = [v["timing"][metric] for v in session["second_visit"]["B"].get(page, []) if timing_ok(v)]
        if a and b and statistics.median(a) > 0:
            ratios[page] = statistics.median(b) / statistics.median(a)
    return geomean(list(ratios.values())), ratios


def summarise_pairs(runs):
    """Paired rule: an effect is real only if every session moves the same way AND beyond the
    largest |B-A| seen in the A/A (baseline vs baseline) control sessions."""
    out = {}
    aa = runs.get("baseline", [])
    floor = {}
    for phase in ("settled", "background"):
        d = [(r[phase]["B"]["bytes"] - r[phase]["A"]["bytes"]) / MIB for r in aa if phase in r]
        floor[phase] = max(map(abs, d)) if d else None
    tfloor = {}
    for m in METRICS:
        rs = [pair_timing_ratio(r, m)[0] for r in aa]
        tfloor[m] = max(abs(x - 1) for x in rs if x) if rs else None
    for config, rs in sorted(runs.items()):
        s = {"n": len(rs), "files": [r["_file"] for r in rs]}
        for phase in ("settled", "background"):
            d = [(r[phase]["B"]["bytes"] - r[phase]["A"]["bytes"]) / MIB for r in rs if phase in r]
            if not d:
                continue
            a_abs = [r[phase]["A"]["bytes"] / MIB for r in rs if phase in r]
            same_sign = all(x < 0 for x in d) or all(x > 0 for x in d)
            beyond = floor[phase] is not None and config != "baseline" and all(abs(x) > floor[phase] for x in d)
            s[phase] = {"delta_mib": d, "median_delta": statistics.median(d),
                        "median_pct": 100 * statistics.median(d) / statistics.median(a_abs),
                        "A_mib": a_abs, "aa_floor_mib": floor[phase],
                        "verdict": ("n/a" if config == "baseline" else
                                    ("better" if d[0] < 0 else "worse") if same_sign and beyond else "noise")}
        s["timing"] = {}
        for m in METRICS:
            per = [pair_timing_ratio(r, m) for r in rs]
            ratios = [x[0] for x in per if x[0]]
            ok = ratios and tfloor[m] is not None and config != "baseline" and (
                all(x - 1 > tfloor[m] for x in ratios) or all(1 - x > tfloor[m] for x in ratios))
            s["timing"][m] = {"session_ratios": ratios, "median_pct": 100 * (statistics.median(ratios) - 1)
                              if ratios else None, "aa_floor_pct": 100 * tfloor[m] if tfloor[m] else None,
                              "verdict": "n/a" if config == "baseline" else
                              (("slower" if ratios[0] > 1 else "faster") if ok else "noise"),
                              "pages": sorted(per[0][1]) if per else []}
        s["counts_B"] = [r["settled"]["B"]["counts"] for r in rs]
        s["counts_A"] = [r["settled"]["A"]["counts"] for r in rs]
        out[config] = s
    return out


def fmt(x, nd=0):
    return "-" if x is None else f"{x:.{nd}f}"


def markdown(web, speed):
    lines = []
    base = web.get("baseline", {})
    lines.append("| config | n | settled MB median | delta vs baseline | runs (min-max) | verdict | "
                 "renderers / ext / utility / total procs | 2nd-visit responseStart | DCL | load | "
                 "nav verdict (load) | Speedometer 3.1 |")
    lines.append("|" + "---|" * 12)
    order = (["baseline"] if "baseline" in web else []) + sorted(
        (k for k in web if k != "baseline"), key=lambda k: web[k].get("settled_delta", 0))
    for k in order:
        s = web[k]
        c = s["counts_median"]
        t = s["timing"]
        sp = speed.get(k)
        sp_txt = (f"{sp['median']:.1f} ({min(sp['scores']):.1f}-{max(sp['scores']):.1f})"
                  + (f", {sp['delta_pct']:+.1f}% {sp['verdict']}" if k != "baseline" and "delta_pct" in sp else "")
                  if sp else "-")
        delta = ("-" if "settled_delta" not in s or k == "baseline"
                 else f"{s['settled_delta']:+.0f} ({s['settled_delta_pct']:+.1f}%)")
        lines.append(
            f"| {k} | {s['n']} | {s['settled_median']:.0f} | {delta} | "
            f"{min(s['settled_mib']):.0f}-{max(s['settled_mib']):.0f} (spread {s['settled_spread']:.0f}) | "
            f"{s.get('settled_verdict', '-') if k != 'baseline' else '-'} | "
            f"{c['renderer']:g} / {c['extension']:g} / {c['utility']:g} / {c['total']:g} | "
            + " | ".join("-" if k == "baseline" else f"{fmt(t[m]['delta_pct'], 1)}%" for m in METRICS)
            + f" | {t['loadEventEnd']['verdict']} | {sp_txt} |")
    lines.append("")
    lines.append("| config (background phase) | n | MB median | delta vs baseline | runs (min-max) | verdict | "
                 "renderers left | frozen / discarded tabs (of 9) | reactivation median / p90 / max ms |")
    lines.append("|" + "---|" * 9)
    for k in order:
        s = web[k]
        if "background_median" not in s:
            continue
        st = s["background_tab_states"]
        delta = ("-" if "background_delta" not in s or k == "baseline"
                 else f"{s['background_delta']:+.0f} ({s['background_delta_pct']:+.1f}%)")
        lines.append(
            f"| {k} | {len(s['background_mib'])} | {s['background_median']:.0f} | {delta} | "
            f"{min(s['background_mib']):.0f}-{max(s['background_mib']):.0f} | "
            f"{s.get('background_verdict', '-') if k != 'baseline' else '-'} | "
            f"{', '.join(map(str, s['background_renderers']))} | "
            f"{', '.join(str(x['frozen']) + '/' + str(x['discarded']) for x in st)} | "
            f"{fmt(s['reactivation_ms_median'])} / {fmt(s['reactivation_ms_p90'])} / {fmt(s['reactivation_ms_max'])} |")
    return "\n".join(lines)


def main():
    campaign = sys.argv[1] if len(sys.argv) > 1 else "main"
    speed_campaign = sys.argv[2] if len(sys.argv) > 2 else "speed"
    web = summarise_web(load(campaign, "web"))
    speed = summarise_speed(load(speed_campaign, "speedometer"))
    pairs = summarise_pairs(load_pairs())
    out = {"web": web, "speedometer": speed, "pairs": pairs, "rejected_attempts": rejected(campaign, "web"),
           "rule": __doc__.strip()}
    (RESULTS / f"summary-{campaign}.json").write_text(json.dumps(out, indent=2) + "\n")
    print(markdown(web, speed))


if __name__ == "__main__":
    main()
