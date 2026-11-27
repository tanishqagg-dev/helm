#!/usr/bin/env python3
"""uBlock Origin footprint on first launch vs a second launch of the same profile.

A fresh profile makes uBO compile its bundled filter lists; later launches load its cache.
Raw output: results/ublock-relaunch-NN.json.
"""
import json
import shutil
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import ram_bench as rb


def ext_timeline(browser, seconds, step=5):
    out, start = [], time.monotonic()
    while time.monotonic() - start < seconds:
        m = browser.memory()
        out.append({"t": round(time.monotonic() - start, 1), "extension_mib": m["extension_bytes"] / 2**20,
                    "total_mib": m["bytes"] / 2**20})
        rb.wait_alive(browser, step)
    return out


def main(repeats=3):
    for i in range(1, repeats + 1):
        profile = Path(tempfile.mkdtemp(prefix="relaunch-", dir=rb.TMP))
        result = {"repeat": i, "started_at": rb.timestamp()}
        try:
            with rb.Browser([], rb.RESULTS / f"ublock-relaunch-{i:02}-first.log", profile=profile) as b:
                result["version"] = b.version["Browser"]
                result["first_launch"] = ext_timeline(b, 60)
            time.sleep(3)
            with rb.Browser([], rb.RESULTS / f"ublock-relaunch-{i:02}-second.log", profile=profile) as b:
                result["second_launch"] = ext_timeline(b, 60)
                # Same 10-page workload on the warm profile.
                ids = {}
                initial = list(b.tabs())
                for name in rb.PAGES:
                    ids[name] = b.new_tab(background=bool(ids))
                    if len(ids) == 1:
                        for extra in initial:
                            b.close(extra)
                with ThreadPoolExecutor(max_workers=5) as pool:
                    visits = {name: pool.submit(rb.navigate, b, ids[name], name, url, 40, name == "youtube")
                              for name, (url, _, _) in rb.PAGES.items()}
                result["invalid_pages"] = {n: f.result()["invalid"] for n, f in visits.items()
                                           if f.result()["invalid"]}
                rb.wait_alive(b, 45)
                m = b.memory_median()
                result["second_launch_settled"] = {"extension_mib": m["extension_bytes"] / 2**20,
                                                   "total_mib": m["bytes"] / 2**20, "counts": m["counts"]}
            result["status"] = "complete"
        finally:
            shutil.rmtree(profile, ignore_errors=True)
            rb.atomic_json(rb.RESULTS / f"ublock-relaunch-{i:02}.json", result)
        print(i, "first@60s", round(result["first_launch"][-1]["extension_mib"]),
              "second@60s", round(result["second_launch"][-1]["extension_mib"]),
              "second+pages", round(result["second_launch_settled"]["extension_mib"]), flush=True)


if __name__ == "__main__":
    main()
