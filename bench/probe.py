#!/usr/bin/env python3
"""One-off probes: page stability, uBlock-off mechanisms, default prefs."""
import json
import sys
import time

import ram_bench as rb

CANDIDATES = {
    "news": [("https://apnews.com/", "apnews.com", r"ap news|associated press"),
             ("https://www.bbc.com/news", "bbc.com", r"bbc"),
             ("https://arstechnica.com/", "arstechnica.com", r"ars technica"),
             ("https://www.npr.org/", "npr.org", r"npr"),
             ("https://www.ikea.com/us/en/", "ikea.com", r"ikea"),
             ("https://www.ebay.com/", "ebay.com", r"ebay")],
}


def pages_probe():
    out = {}
    with rb.Browser([], rb.TMP / "probe-pages.log") as b:
        rb.wait_alive(b, 5)
        for name, (url, host, title) in list(rb.PAGES.items()):
            tab = b.new_tab(background=False)
            info = rb.navigate(b, tab, name, url, 40)
            b.close(tab)
            out[name] = {k: info.get(k) for k in ("invalid", "title", "url", "wall_ms")}
            out[name]["status"] = (info.get("timing") or {}).get("responseStatus")
            print(name, out[name], flush=True)
        for url, host, title in CANDIDATES["news"]:
            rb.PAGES["cand"] = (url, host, title)
            tab = b.new_tab(background=False)
            info = rb.navigate(b, tab, "cand", url, 40)
            b.close(tab)
            print("CAND", url, info.get("invalid"), (info.get("timing") or {}).get("responseStatus"),
                  info.get("title"), info.get("wall_ms"), flush=True)
    return out


def ublock_probe(switches, prefs=None, label=""):
    with rb.Browser(switches, rb.TMP / f"probe-ublock.log", prefs) as b:
        rb.wait_alive(b, 8)
        targets = [(t["type"], t["url"][:80]) for t in b.targets()]
        mem = b.memory()
        print(label, "ublock_loaded=", any(rb.UBLOCK_ID in t[1] for t in targets),
              mem["counts"], round(mem["bytes"] / 2**20), "MiB", targets, flush=True)
        if label == "baseline":
            tab = b.new_tab(background=False, url="chrome://settings/preloading")
            time.sleep(3)
            with b.connect(tab) as cdp:
                for pref in ("net.network_prediction_options", "helium.completed_onboarding",
                             "helium.services.enabled", "helium.services.user_consented",
                             "helium.services.ublock_assets"):
                    try:
                        val = cdp.js(f"new Promise(r => chrome.settingsPrivate.getPref('{pref}', r))",
                                     await_promise=True)
                        print("PREF", pref, json.dumps(val)[:300], flush=True)
                    except RuntimeError as exc:
                        print("PREF", pref, "ERR", exc, flush=True)


if __name__ == "__main__":
    what = sys.argv[1]
    if what == "pages":
        pages_probe()
    elif what == "ublock":
        ublock_probe([], label="baseline")
        ublock_probe(["--disable-extensions"], label="disable-extensions")
        ublock_probe(["--disable-component-extensions-with-background-pages"], label="no-bg-component")
        ublock_probe([], {"extensions": {"settings": {rb.UBLOCK_ID: {"state": 0, "disable_reasons": [1]}}}},
                     label="prefs-disabled")
