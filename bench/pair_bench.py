#!/usr/bin/env python3
"""Paired A/B sessions: baseline (A) and a candidate config (B) run at the same time.

The host this was built on is shared with other heavy apps (load average 10-290, swap
nearly full), so sequential runs mostly measure the host. Here both instances load the same
10 pages concurrently, are measured within seconds of each other, and their second visits
alternate page by page (order flipped every page), so host drift hits A and B alike.
Both windows are 730x900 and side by side on the 1470x956-point main display, so neither
occludes the other. "baseline" as B gives an A/A control for the noise floor.

Raw output: results/pair-<config>-NN.json
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import fcntl
import json
import statistics
import time

import ram_bench as rb

SIDE = {"A": ["--window-position=0,30", "--window-size=730,900"],
        "B": ["--window-position=740,30", "--window-size=730,900"]}


def load_workload(browser, timeout):
    initial = list(browser.tabs())
    ids = {}
    for name in rb.PAGES:
        ids[name] = browser.new_tab(background=bool(ids))
        if len(ids) == 1:
            for extra in initial:
                browser.close(extra)
    return ids


def first_visits(browser, ids, timeout):
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = {n: pool.submit(rb.navigate, browser, ids[n], n, u, timeout, n == "youtube")
                   for n, (u, _, _) in rb.PAGES.items()}
        visits = {n: f.result() for n, f in futures.items()}
    for name, (url, _, _) in rb.PAGES.items():
        for _ in range(2):  # reload an errored/challenged page like a user would
            if not visits[name]["invalid"]:
                break
            time.sleep(5)
            visits[name] = rb.navigate(browser, ids[name], name, url, timeout, name == "youtube")
    return visits


def paired_memory(a, b, samples=3, gap=2.0):
    taken = {"A": [], "B": []}
    for i in range(samples):
        if i:
            time.sleep(gap)
        for side, br in (("A", a), ("B", b)) if i % 2 == 0 else (("B", b), ("A", a)):
            taken[side].append(br.memory())
    out = {}
    for side, ms in taken.items():
        chosen = dict(sorted(ms, key=lambda m: m["bytes"])[len(ms) // 2])
        chosen["sample_bytes"] = [m["bytes"] for m in ms]
        out[side] = chosen
    return out


def second_visit(browser, name, url, timeout):
    tab = browser.new_tab(background=False)
    try:
        return rb.navigate(browser, tab, name, url, timeout)
    finally:
        browser.close(tab)


def session(cfg_name, cfg, index, args):
    base = rb.configs()["baseline"]
    result = {"status": "running", "config": cfg_name, "session": index, "started_at": rb.timestamp(),
              "machine": rb.environment(), "protocol": {
                  "A": {"config": "baseline", "switches": rb.switches_for(base) + SIDE["A"]},
                  "B": {"config": cfg_name, "switches": rb.switches_for(cfg) + SIDE["B"]},
                  "settle_seconds": args.settle, "background_seconds": args.background,
                  "visit_rounds": args.rounds, "pages": {n: u for n, (u, _, _) in rb.PAGES.items()}}}
    path = rb.RESULTS / f"pair-{cfg_name}-{index:02}.json"

    def save():
        rb.atomic_json(path, result)

    try:
        with rb.Browser(rb.switches_for(base) + SIDE["A"], rb.RESULTS / f"pair-{cfg_name}-{index:02}-A.log",
                        base.get("prefs"), base.get("local_state")) as a, \
             rb.Browser(rb.switches_for(cfg) + SIDE["B"], rb.RESULTS / f"pair-{cfg_name}-{index:02}-B.log",
                        cfg.get("prefs"), cfg.get("local_state")) as b:
            result["version"] = a.version["Browser"]
            rb.wait_alive(a, 4)
            if cfg.get("disable_ublock"):
                rb.disable_ublock(b)
            rb.wait_alive(a, 4)
            ids = {"A": load_workload(a, args.timeout), "B": load_workload(b, args.timeout)}
            with ThreadPoolExecutor(max_workers=2) as pool:
                fa = pool.submit(first_visits, a, ids["A"], args.timeout)
                fb = pool.submit(first_visits, b, ids["B"], args.timeout)
                result["first_visit"] = {"A": fa.result(), "B": fb.result()}
            result["invalid_pages"] = {s: {n: v["invalid"] for n, v in fv.items() if v["invalid"]}
                                       for s, fv in result["first_visit"].items()}
            if any(result["invalid_pages"].values()):
                raise RuntimeError(f"invalid pages: {result['invalid_pages']}")
            save()
            rb.wait_alive(a, args.settle)
            result["settled"] = paired_memory(a, b)
            save()
            print(f"  settled A {result['settled']['A']['bytes'] / 2**20:.0f} "
                  f"B {result['settled']['B']['bytes'] / 2**20:.0f} MiB", flush=True)
            result["second_visit"] = {"A": {}, "B": {}}
            for rnd in range(args.rounds):
                for i, (name, (url, _, _)) in enumerate(rb.PAGES.items()):
                    order = (("A", a), ("B", b)) if (i + rnd) % 2 == 0 else (("B", b), ("A", a))
                    for side, br in order:
                        result["second_visit"][side].setdefault(name, []).append(
                            second_visit(br, name, url, args.timeout))
            for side, br in (("A", a), ("B", b)):
                br.activate(ids[side][next(iter(rb.PAGES))])
            save()
            if cfg.get("background") and args.background:
                start = time.monotonic()
                if cfg.get("force_discard"):
                    result["forced_discard"] = rb.discards(b, ids["B"][next(iter(rb.PAGES))], force=True)
                result["timeline"] = []
                while time.monotonic() - start < args.background - 8:
                    m = {"A": a.memory()["bytes"], "B": b.memory()["bytes"]}
                    result["timeline"].append({"t": round(time.monotonic() - start), **m})
                    rb.wait_alive(a, min(30, max(1, args.background - 6 - (time.monotonic() - start))))
                result["background"] = paired_memory(a, b)
                print(f"  background A {result['background']['A']['bytes'] / 2**20:.0f} "
                      f"B {result['background']['B']['bytes'] / 2**20:.0f} MiB", flush=True)
                save()
        result["status"] = "complete"
    except KeyboardInterrupt:
        result["status"] = "interrupted"
        raise
    except Exception as exc:
        result.update(status="failed", error=repr(exc))
        print(f"  FAILED {exc!r}", flush=True)
    finally:
        result["finished_at"] = rb.timestamp()
        save()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--configs", nargs="+", required=True)
    parser.add_argument("--sessions", type=int, default=3)
    parser.add_argument("--first-session", type=int, default=1)
    parser.add_argument("--settle", type=float, default=45)
    parser.add_argument("--background", type=float, default=0)
    parser.add_argument("--rounds", type=int, default=2, help="second-visit rounds per page")
    parser.add_argument("--timeout", type=float, default=40)
    args = parser.parse_args()
    all_configs = rb.configs()
    selected = {n: all_configs[n] for n in args.configs}
    with (rb.ROOT / ".bench.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        rb.validate_features({**selected, "baseline": all_configs["baseline"]})
        for index in range(args.first_session, args.first_session + args.sessions):
            for name, cfg in selected.items():
                path = rb.RESULTS / f"pair-{name}-{index:02}.json"
                if path.exists() and json.loads(path.read_text()).get("status") == "complete":
                    continue
                for attempt in range(2):
                    rb.preflight()
                    print(f"{rb.timestamp()} pair {name} session {index} attempt {attempt + 1}", flush=True)
                    if session(name, cfg, index, args)["status"] == "complete":
                        break
                    path.replace(rb.RESULTS / f"pair-{name}-{index:02}-rejected{attempt + 1}.json")
                    time.sleep(10)


if __name__ == "__main__":
    import signal

    def interrupted(_sig, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, interrupted)
    signal.signal(signal.SIGHUP, interrupted)
    main()
