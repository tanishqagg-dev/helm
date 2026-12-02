#!/usr/bin/env python3
"""Helm vs Helium speed suite.

  suite.py template  <variant>...           warm a template profile per browser
  suite.py record                            record the WPR archive (live sites, Helium)
  suite.py startup   --mode warm|cold ...    process creation -> first paint of the startup tab
  suite.py newtab    ...                     Cmd+T path -> new tab page painted
  suite.py session   --tabs 10|30 ...        WPR pages: load, memory, idle CPU/energy, tab switch
  suite.py pageload  ...                     WPR pages, one at a time: FCP/LCP/load, CPU, requests
  suite.py speedometer / jetstream ...       Speedometer 3.1 / JetStream 2.2 from local copies
  suite.py idle      ...                     idle with only the startup new tab page

Variants (variants.json) are a browser plus optional switches/prefs, so a runtime
default can be tested on Helium's own release binary before it becomes a Helm patch.
Runs interleave variants in a shuffled order each round; every result file records
host load and whether another chat's build was running.
"""
import argparse
import http.server
import json
import os
from pathlib import Path
import random
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hb  # noqa: E402

VARIANTS = json.loads((hb.REPO_BENCH / "variants.json").read_text())
SITES = json.loads((hb.REPO_BENCH / "sites.json").read_text())
WPR_SRC = hb.SRC / "catapult/web_page_replay_go"
ARCHIVE = hb.WPR_DIR / "sites.wprgo"
BUILD_LOCK = Path.home() / "Developer/helm-build.noindex/build.lock"
SERVE_PORT = 8771
# Same for every variant in every benchmark: keep a window that the user's other
# windows happen to cover rendering like a visible one, so occlusion can't decide
# whether a run measures anything.
BENCH_SWITCHES = ["--disable-backgrounding-occluded-windows"]


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def build_running():
    """Another chat's build. Our own yielding out/Release build doesn't count: it runs
    for hours, and every variant in a campaign sees the same load from it."""
    try:
        owner = (BUILD_LOCK / "owner").read_text().strip()
    except OSError:
        return None
    return None if "Helm speed" in owner else owner


def host():
    snap = hb.host_snapshot()
    snap["build"] = build_running()
    try:
        owner = (BUILD_LOCK / "owner").read_text().strip()
        snap["own_build"] = owner if "Helm speed" in owner else None
    except OSError:
        snap["own_build"] = None
    return snap


def gate(args):
    """Wait for an unlocked, awake screen; then optionally for other chats' builds and load."""
    t0, said = time.monotonic(), False
    while True:
        st = hb.screen_state()
        if not st["locked"] and not st["display_asleep"]:
            break
        if not said:
            log(f"  screen {'locked' if st['locked'] else 'asleep'}: waiting (paint-based numbers would be invalid)")
            said = True
        if time.monotonic() - t0 > args.wait_screen:
            raise SystemExit("screen stayed locked/asleep; stopping rather than recording invalid runs")
        time.sleep(30)
    if args.wait_build:
        t0 = time.monotonic()
        while build_running() and time.monotonic() - t0 < args.wait_build:
            time.sleep(20)
    return hb.wait_quiet(args.max_load, timeout=args.max_wait, log=log)


# --- variants and profiles -------------------------------------------------------------
def variant(name):
    v = dict(VARIANTS[name])
    v.setdefault("browser", name)
    return v


def template_dir(browser):
    return hb.PROFILES / f"template-{browser}"


def run_profile(vname, tag):
    v = variant(vname)
    tpl = template_dir(v["browser"])
    if not tpl.exists():
        raise SystemExit(f"no template for {v['browser']}: run `suite.py template {vname}`")
    dest = hb.PROFILES / f"run-{vname}-{tag}"
    hb.clone_profile(tpl, dest)
    if v.get("prefs") or v.get("local_state"):
        hb.write_profile(dest, v.get("prefs"), v.get("local_state"))
    return dest


def launch(vname, profile, extra=(), urls=(), tag=""):
    v = variant(vname)
    switches = BENCH_SWITCHES + list(v.get("switches", [])) + list(extra)
    return hb.Browser(v["browser"], profile, switches=switches, urls=urls,
                      log_name=f"{vname}-{tag}-{int(time.time())}.log")


def cleanup_profile(profile):
    shutil.rmtree(profile, ignore_errors=True)


def meta(vname, b=None):
    v = variant(vname)
    m = {"variant": vname, "browser": v["browser"], "switches": v.get("switches", []),
         "prefs": v.get("prefs"), "app_version": hb.app_version(hb.BROWSERS[v["browser"]])}
    if b is not None and getattr(b, "version", None):
        m["product"] = b.version.get("Browser")
    if b is not None and getattr(b, "cdp", None):
        m["cdp_reconnects"] = b.cdp.reconnects
    return m


TAG = "adhoc"


def save(bench, vname, data):
    data["tag"] = TAG
    path = hb.RESULTS / TAG / bench / f"{time.strftime('%Y%m%d-%H%M%S')}-{vname}-{random.randrange(1e6):06d}.json"
    hb.save_json(path, data)
    return path


def rounds(variants, n, seed):
    rng = random.Random(seed)
    for i in range(n):
        order = list(variants)
        rng.shuffle(order)
        for v in order:
            yield i, v


# --- WPR -----------------------------------------------------------------------------------
SPKI = [x for x in (WPR_SRC / "wpr_public_hash.txt").read_text().split() if x]


class WPR:
    def __init__(self, mode="replay", archive=ARCHIVE):
        self.mode, self.archive = mode, archive
        self.http, self.https = hb.free_port(), hb.free_port()

    def __enter__(self):
        args = [str(hb.WPR_DIR / "wpr"), self.mode, f"--http_port={self.http}",
                f"--https_port={self.https}",
                f"--https_cert_file={WPR_SRC/'wpr_cert.pem'},{WPR_SRC/'ecdsa_cert.pem'}",
                f"--https_key_file={WPR_SRC/'wpr_key.pem'},{WPR_SRC/'ecdsa_key.pem'}",
                f"--inject_scripts={WPR_SRC/'deterministic.js'}", str(self.archive)]
        self.log = (hb.LOGS / f"wpr-{self.mode}-{int(time.time())}.log").open("w")
        self.proc = subprocess.Popen(args, stdout=self.log, stderr=self.log, cwd=str(WPR_SRC),
                                     start_new_session=True)
        time.sleep(1.5)
        if self.proc.poll() is not None:
            raise RuntimeError("wpr exited; see " + self.log.name)
        return self

    def switches(self):
        return [f"--host-resolver-rules=MAP *:80 127.0.0.1:{self.http},"
                f"MAP *:443 127.0.0.1:{self.https},EXCLUDE localhost,EXCLUDE 127.0.0.1",
                "--ignore-certificate-errors-spki-list=" + ",".join(SPKI),
                "--disable-quic"]

    def __exit__(self, *_):
        self.proc.send_signal(signal.SIGINT)
        try:
            self.proc.wait(timeout=60)
        except subprocess.TimeoutExpired:
            self.proc.kill()
        self.log.close()


# --- in-page probes ------------------------------------------------------------------------
PAGE_METRICS = r"""(async () => {
  const nav = performance.getEntriesByType('navigation')[0];
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  const lcp = await new Promise(r => { let v = null;
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) v = e.startTime; })
      .observe({type: 'largest-contentful-paint', buffered: true}); } catch (e) {}
    setTimeout(() => r(v), 150); });
  const res = performance.getEntriesByType('resource');
  return {url: location.href, title: document.title, readyState: document.readyState,
    visibility: document.visibilityState,
    timeOrigin: performance.timeOrigin, clockOffset: Date.now() - (performance.timeOrigin + performance.now()),
    fcp: fcp ? fcp.startTime : null, lcp,
    responseStart: nav ? nav.responseStart : null,
    dcl: nav ? nav.domContentLoadedEventEnd : null, load: nav ? nav.loadEventEnd : null,
    status: nav ? nav.responseStatus : null,
    resources: res.length, transfer: res.reduce((a, e) => a + (e.transferSize || 0), 0) +
      (nav ? nav.transferSize || 0 : 0),
    textLength: (document.body && document.body.innerText || '').length};
})()"""


def wait_ready(b, session, timeout=45, state="complete"):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            rs = b.cdp.js(session, "document.readyState", timeout=10)
            if rs == state or (state == "interactive" and rs == "complete"):
                return True
        except (RuntimeError, TimeoutError):
            pass
        time.sleep(0.05)
    return False


def kinds_cpu(before, after):
    """CPU ms per process kind between two owned() snapshots (new processes count in full)."""
    prev = {p["pid"]: p for p in before}
    out = {}
    for p in after:
        base = prev.get(p["pid"])
        d = p["cpu_ns"] - (base["cpu_ns"] if base and base["start"] == p["start"] else 0)
        k = p["kind"].split(":")[0]
        out[k] = out.get(k, 0) + d / 1e6
    return out


def window_delta(before, after, seconds):
    prev = {p["pid"]: p for p in before}
    tot = {"cpu_ms": 0, "interrupt_wakeups": 0, "idle_wakeups": 0, "energy_j": 0}
    by_kind = {}
    for p in after:
        base = prev.get(p["pid"])
        if base is None or base["start"] != p["start"]:
            base = {"cpu_ns": 0, "interrupt_wakeups": 0, "idle_wakeups": 0, "energy_nj": 0}
        d = {"cpu_ms": (p["cpu_ns"] - base["cpu_ns"]) / 1e6,
             "interrupt_wakeups": p["interrupt_wakeups"] - base["interrupt_wakeups"],
             "idle_wakeups": p["idle_wakeups"] - base["idle_wakeups"],
             "energy_j": (p["energy_nj"] - base["energy_nj"]) / 1e9}
        for k, val in d.items():
            tot[k] += val
        bk = by_kind.setdefault(p["kind"], {k: 0 for k in d})
        for k, val in d.items():
            bk[k] += val
    rate = {"cpu_pct": tot["cpu_ms"] / (seconds * 1000) * 100,
            "wakeups_per_s": (tot["interrupt_wakeups"] + tot["idle_wakeups"]) / seconds,
            "power_mw": tot["energy_j"] / seconds * 1000}
    return {"seconds": seconds, "total": tot, "rate": rate, "by_kind": by_kind}


def memory_snapshot(b, samples=3, gap=2.0):
    taken = []
    for i in range(samples):
        if i:
            time.sleep(gap)
        procs = b.owned()
        kinds = {}
        counts = {}
        for p in procs:
            k = p["kind"]
            kinds[k] = kinds.get(k, 0) + p["footprint"]
            counts[k] = counts.get(k, 0) + 1
        taken.append({"bytes": sum(p["footprint"] for p in procs), "by_kind": kinds,
                      "resident_bytes": sum(p.get("resident", 0) for p in procs),
                      "counts": counts, "pressure": hb.host_snapshot()["pressure"]})
    taken.sort(key=lambda m: m["bytes"])
    mid = dict(taken[len(taken) // 2])
    mid["samples"] = [m["bytes"] for m in taken]
    return mid


# --- template ----------------------------------------------------------------------------
UBO_STATE = r"""(async () => {
  const ub = globalThis.µBlock;
  const keys = Object.keys(await chrome.storage.local.get(null));
  return {ready: ub && ub.supportStats ? ub.supportStats.allReadyAfter : null,
          selfie: keys.includes('cache/selfie/staticNetFilteringEngine')};
})()"""


def ublock_state(b):
    for t in b.cdp.send("Target.getTargets")["targetInfos"]:
        if t["type"] == "background_page" and "blockjmkbacgjkknlgpkjjiijinjdanf" in t["url"]:
            try:
                return b.cdp.js(b.attach(t["targetId"]), UBO_STATE, await_promise=True, timeout=15)
            except (RuntimeError, TimeoutError) as e:
                return {"error": str(e)}
    return None


def cmd_template(args):
    """A warmed profile per browser, so runs measure a returning user, not first-run work.

    uBlock Origin compiles its lists on first run and writes a compiled cache ("selfie")
    53 s after the last list change. A list it has to download on first run (Helm adds
    three AdGuard annoyance lists) pushes that past a short warm-up, and every later launch
    would then recompile everything (about 0.85 s of CPU). So launch 1 waits until the
    selfie exists, and launch 2 must start from it."""
    for vname in args.variants:
        v = variant(vname)
        tpl = template_dir(v["browser"])
        if tpl.exists():
            shutil.rmtree(tpl)
        hb.write_profile(tpl)
        log(f"template {v['browser']}: launch 1, at least {args.settle}s and until uBlock's selfie exists")
        with hb.Browser(v["browser"], tpl, switches=BENCH_SWITCHES,
                        log_name=f"template-{v['browser']}-0.log") as b:
            t0 = time.monotonic()
            time.sleep(args.settle)
            log("  pages:", [(p["url"], p["title"]) for p in b.pages()])
            while True:
                st = ublock_state(b)
                if st is None or (st or {}).get("selfie") or time.monotonic() - t0 > args.selfie_timeout:
                    break
                time.sleep(10)
            log(f"  uBlock after {time.monotonic() - t0:.0f}s: {st}")
        # Relaunch until uBlock provably starts from its selfie. Helm's bundled lists
        # invalidate the selfie once more on the first relaunch; a session that stays up
        # past uBlock's 53 s selfie delay rewrites it, and later launches are steady.
        for n in range(2, 8):
            with hb.Browser(v["browser"], tpl, switches=BENCH_SWITCHES,
                            log_name=f"template-{v['browser']}-{n}.log") as b:
                time.sleep(20)
                st = ublock_state(b) or {}
                time.sleep(50)   # past uBlock's 53 s selfie delay, so a rewrite completes
                end = ublock_state(b) or {}
                ok = "selfie" in str(st.get("ready")) and end.get("selfie")
                log(f"  launch {n}: uBlock ready {st.get('ready')}, selfie at end {end.get('selfie')}")
                if ok:
                    break
        else:
            log("  WARNING: uBlock never settled on its selfie")
        for lock in ("SingletonLock", "SingletonSocket", "SingletonCookie"):
            try:
                (tpl / lock).unlink()
            except OSError:
                pass
        log(f"template ready: {tpl}")


def cmd_firstrun(args):
    """A brand-new profile (only onboarding marked done, Helium services consent left at its
    default), first launch: when uBlock is ready to filter (its own supportStats.allReadyAfter;
    it holds network requests until then) and what uBlock's process spends in the first 30 s."""
    for i, vname in rounds(args.variants, args.runs, args.seed):
        h = gate_noscreen(args)
        profile = hb.PROFILES / f"run-{vname}-fr{i}"
        shutil.rmtree(profile, ignore_errors=True)
        v = variant(vname)
        hb.write_profile(profile, v.get("prefs"), v.get("local_state"))
        b = launch(vname, profile, tag=f"fr{i}")
        b.start(poll_delay=3)
        try:
            ready, t0 = None, time.monotonic()
            while time.monotonic() - t0 < 60:
                st = ublock_state(b) or {}
                if st.get("ready") and st["ready"] != "?":
                    ready = st["ready"]
                    break
                time.sleep(1)
            time.sleep(max(0, 30 - (time.time() - b.t_launch)))
            procs = b.owned()
            ext = sorted((p for p in procs if p["kind"] == "extension"), key=lambda p: -p["cpu_ns"])
            ms = float(ready.split()[0]) if ready else None
            r = {"round": i, "ublock_ready": ready, "host_before": h, "host_after": host(),
                 "procs": [{k: p[k] for k in ("kind", "cpu_ns", "footprint")} for p in procs],
                 **meta(vname, b)}
            r["metrics"] = {"ublock_ready_ms": ms,
                            "ublock_cpu_30s_ms": ext[0]["cpu_ns"] / 1e6 if ext else None,
                            "cpu_30s_ms": sum(p["cpu_ns"] for p in procs) / 1e6}
        finally:
            b.stop()
            cleanup_profile(profile)
        save("firstrun", vname, r)
        log(f"firstrun {vname} #{i}: uBlock ready {ready}, uBlock CPU {r['metrics']['ublock_cpu_30s_ms']:.0f} ms, "
            f"all CPU {r['metrics']['cpu_30s_ms']:.0f} ms, load {h['load'][0]}")


def gate_noscreen(args):
    """Like gate(), for benchmarks that don't need painting (screen state is still recorded)."""
    if args.wait_build:
        t0 = time.monotonic()
        while build_running() and time.monotonic() - t0 < args.wait_build:
            time.sleep(20)
    return hb.wait_quiet(args.max_load, timeout=args.max_wait, log=log)


# --- startup --------------------------------------------------------------------------------
STARTUP_KEYS = [
    "Startup.LoadTime.ProcessCreateToApplicationStart",
    "Startup.BrowserMessageLoopStartTime", "Startup.BrowserWindowDisplay",
    "Startup.BrowserWindow.FirstPaint", "Startup.FirstWebContents.MainNavigationStart",
    "Startup.FirstWebContents.MainNavigationFinished",
    "Startup.FirstWebContents.NonEmptyPaint3", "Startup.FirstWebContents.FirstContentfulPaint",
    "Startup.FirstWebContents.FinishReason", "Startup.Temperature",
    "Startup.BrowserMessageLoopStartHardFaultCount", "Startup.BrowserMessageLoopFirstIdle",
    "Startup.CreateFirstProfile", "Startup.StartupBrowserCreator.LaunchBrowser",
    "Startup.BrowserMainRunnerImplInitializeLongTime",
]


def startup_once(vname, mode, tag, urls=()):
    profile = run_profile(vname, tag)
    v = variant(vname)
    app = hb.BROWSERS[v["browser"]]
    if mode == "cold":
        hb.evict(app, profile, hb.PROFILES / f"template-{v['browser']}")
    resident = hb.resident_bytes(app) if mode == "cold" else None
    b = launch(vname, profile, urls=urls, tag=tag)
    # Don't poke the browser while it's starting: first CDP contact after 3 s.
    b.cdp_timeout = 120
    b.start(poll_delay=3)
    try:
        deadline = time.monotonic() + 60
        h = {}
        while time.monotonic() < deadline:
            h = b.histograms("Startup.")
            if "Startup.FirstWebContents.NonEmptyPaint3" in h and \
               "Startup.FirstWebContents.FirstContentfulPaint" in h:
                break
            time.sleep(0.5)
        time.sleep(max(0, 10 - (time.time() - b.t_launch)))
        cpu10 = b.totals()
        vals = {k: hb.hist_mean(h.get(k)) for k in STARTUP_KEYS}
        pc = vals["Startup.LoadTime.ProcessCreateToApplicationStart"] or 0
        m = {
            "to_window_paint": pc + vals["Startup.BrowserWindow.FirstPaint"]
            if vals["Startup.BrowserWindow.FirstPaint"] is not None else None,
            "to_tab_paint": pc + vals["Startup.FirstWebContents.NonEmptyPaint3"]
            if vals["Startup.FirstWebContents.NonEmptyPaint3"] is not None else None,
            "to_tab_fcp": pc + vals["Startup.FirstWebContents.FirstContentfulPaint"]
            if vals["Startup.FirstWebContents.FirstContentfulPaint"] is not None else None,
            "cpu_first_10s_ms": cpu10["cpu_ns"] / 1e6,
            "energy_first_10s_j": cpu10["energy_nj"] / 1e9,
            "footprint_10s_mb": cpu10["footprint"] / 2**20,
            "processes_10s": len(cpu10["procs"]),
        }
        pages = [(p["url"], p["title"]) for p in b.pages()]
        return {"metrics": m, "histograms": vals, "pages": pages,
                "app_resident_before_launch": resident,
                "procs": [{k: p[k] for k in ("kind", "cpu_ns", "footprint")} for p in cpu10["procs"]],
                **meta(vname, b)}
    finally:
        b.stop()
        cleanup_profile(profile)


def cmd_startup(args):
    for i, vname in rounds(args.variants, args.runs + 1, args.seed):
        h = gate(args)
        r = startup_once(vname, args.mode, f"st{i}")
        r.update(mode=args.mode, round=i, host_before=h, host_after=host(),
                 warmup=(i == 0 and args.mode == "warm"))
        if r["warmup"]:
            log(f"startup {args.mode} {vname} warm-up (discarded) {r['metrics']['to_tab_paint']}")
            continue
        save(f"startup-{args.mode}", vname, r)
        m = r["metrics"]
        log(f"startup {args.mode} {vname} #{i}: tab paint {m['to_tab_paint']} ms, window {m['to_window_paint']} ms,"
            f" cpu10 {m['cpu_first_10s_ms']:.0f} ms, load {h['load'][0]}")
        time.sleep(args.gap)


# --- new tab ---------------------------------------------------------------------------------
def cmd_newtab(args):
    for i, vname in rounds(args.variants, args.runs, args.seed):
        h = gate(args)
        profile = run_profile(vname, f"nt{i}")
        with launch(vname, profile, tag=f"nt{i}") as b:
            time.sleep(args.settle)
            opens = []
            for k in range(args.tabs):
                before = b.owned()
                t0 = time.time() * 1000
                tid = b.cdp.send("Target.createTarget", url="chrome://newtab/")["targetId"]
                s = b.attach(tid)
                ok = wait_ready(b, s, 20)
                time.sleep(0.6)
                pm = b.cdp.js(s, PAGE_METRICS, await_promise=True) if ok else None
                after = b.owned()
                row = {"ok": ok}
                if pm and pm["fcp"] is not None:
                    base = pm["timeOrigin"] + pm["clockOffset"]
                    row.update(
                        request_to_nav_start=base - t0,
                        request_to_fcp=base + pm["fcp"] - t0,
                        request_to_lcp=(base + pm["lcp"] - t0) if pm["lcp"] else None,
                        request_to_load=(base + pm["load"] - t0) if pm["load"] else None,
                        nav_to_fcp=pm["fcp"], url=pm["url"], title=pm["title"])
                row["cpu_ms"] = kinds_cpu(before, after)
                opens.append(row)
                b.cdp.send("Target.closeTarget", targetId=tid)
                time.sleep(args.gap)
            mem = memory_snapshot(b, samples=1)
            r = {"opens": opens, "round": i, "host_before": h, "host_after": host(),
                 "memory_after": mem, **meta(vname, b)}
        cleanup_profile(profile)
        fc = hb.med([o.get("request_to_fcp") for o in opens[1:]])
        r["metrics"] = {
            "request_to_fcp": fc,
            "request_to_lcp": hb.med([o.get("request_to_lcp") for o in opens[1:]]),
            "request_to_load": hb.med([o.get("request_to_load") for o in opens[1:]]),
            "first_open_fcp": opens[0].get("request_to_fcp") if opens else None,
            "cpu_ms_per_open": hb.med([sum(o["cpu_ms"].values()) for o in opens[1:]]),
        }
        save("newtab", vname, r)
        log(f"newtab {vname} #{i}: fcp {fc} ms (first {r['metrics']['first_open_fcp']}), "
            f"url {opens[-1].get('url')}, load {h['load'][0]}")


SETTLE_LISTENER = r"""(() => {
  const s = window.__helmSettle = {animEnd: 0, transEnd: 0, animStart: 0, ends: 0};
  const on = (type, key) => addEventListener(type, () => {
    s[key] = Math.max(s[key], performance.now()); if (type !== 'animationstart') s.ends++; }, true);
  on('animationend', 'animEnd'); on('transitionend', 'transEnd'); on('animationstart', 'animStart');
})()"""

SETTLE_READ = r"""(() => {
  const s = window.__helmSettle || {};
  let waapi = 0, running = 0, infinite = 0;
  for (const a of document.getAnimations()) {
    const t = a.effect && a.effect.getComputedTiming();
    if (!t || a.startTime === null) continue;
    if (t.endTime === Infinity) { infinite++; continue; }
    if (a.playState === 'running') running++;
    waapi = Math.max(waapi, a.startTime + t.endTime);
  }
  const nav = performance.getEntriesByType('navigation')[0];
  return {anim_end: s.animEnd || 0, trans_end: s.transEnd || 0, waapi_end: waapi, still_running: running,
          infinite, ends: s.ends || 0, load: nav ? nav.loadEventEnd : null, bg: document.body.dataset.bg || null,
          settle: Math.max(s.animEnd || 0, s.transEnd || 0, waapi)};
})()"""


def cmd_ntpsettle(args):
    """When the new tab page stops moving: the last finite CSS animation or transition end, or
    Web Animation end, in ms since navigation start (infinite loops excluded). A listener goes in
    before the page loads (about:blank tab, addScriptToEvaluateOnNewDocument, then navigate),
    and the result is read --wait s later. First paint doesn't see staggered entrances."""
    for i, vname in rounds(args.variants, args.runs, args.seed):
        h = gate(args)
        profile = run_profile(vname, f"ns{i}")
        with launch(vname, profile, tag=f"ns{i}") as b:
            time.sleep(args.settle)
            v = variant(vname)
            applied = apply_settings_prefs(b, v.get("settings_prefs"), v.get("settings_merge"))
            opens = []
            for k in range(args.opens):
                tid = b.cdp.send("Target.createTarget", url="about:blank")["targetId"]
                s_ = b.attach(tid)
                b.cdp.send("Page.enable", session=s_)
                b.cdp.send("Page.addScriptToEvaluateOnNewDocument", session=s_, source=SETTLE_LISTENER)
                b.cdp.send("Page.navigate", session=s_, url="chrome://newtab/")
                wait_ready(b, s_, 20)
                time.sleep(args.wait)
                opens.append(b.cdp.js(s_, SETTLE_READ))
                b.cdp.send("Target.closeTarget", targetId=tid)
                time.sleep(args.gap)
            r = {"opens": opens, "round": i, "host_before": h, "host_after": host(), "settings": applied,
                 **meta(vname, b)}
        cleanup_profile(profile)
        later = opens[1:] or opens
        r["metrics"] = {"settle_ms": hb.med([o["settle"] for o in later]),
                        "first_open_settle_ms": opens[0]["settle"] if opens else None,
                        "load_ms": hb.med([o["load"] for o in later if o.get("load")]),
                        "animation_ends": hb.med([o["ends"] for o in later])}
        save("ntpsettle", vname, r)
        log(f"ntpsettle {vname} #{i}: settle {r['metrics']['settle_ms']} ms "
            f"(first {r['metrics']['first_open_settle_ms']}), load {r['metrics']['load_ms']} ms")


class Started:
    """`with` for a browser that is already running: stops it on exit without starting it again."""
    def __init__(self, b):
        self.b = b

    def __enter__(self):
        return self.b

    def __exit__(self, *exc):
        return self.b.__exit__(*exc)


def cmd_castoff(args):
    """Setup's Cast off on a fresh profile: time from the click on "Cast off" (after "Use
    defaults") until chrome://new-tab-page commits in that tab (Page.frameNavigated on the
    main frame), plus its load event and first contentful paint. /json/list shows the
    pending URL much sooner, so it can't tell the commit time."""
    find_btn = ("(() => {{ const b = [...document.querySelectorAll('button')]"
                ".find(b => b.textContent.trim().includes({0}) && !b.disabled); return !!b; }})()")
    click_btn = ("(() => {{ const b = [...document.querySelectorAll('button')]"
                 ".find(b => b.textContent.trim().includes({0}) && !b.disabled); b.click(); return 1; }})()")
    for i, vname in rounds(args.variants, args.runs, args.seed):
        h = gate(args)
        profile = hb.PROFILES / f"castoff-{vname}-{i}"
        shutil.rmtree(profile, ignore_errors=True)
        profile.mkdir(parents=True)
        r = {"round": i, "host_before": h}
        common = hb.COMMON_SWITCHES
        hb.COMMON_SWITCHES = [x for x in common if x != "--no-first-run"]   # setup is first run
        try:
            b = launch(vname, profile, tag=f"co{i}")
            b.start()
        finally:
            hb.COMMON_SWITCHES = common
        with Started(b) as b:
            setup = None
            for _ in range(150):
                setup = next((p_ for p_ in b.pages() if p_["url"].startswith("chrome://setup")), None)
                if setup:
                    break
                time.sleep(0.2)
            if not setup:
                r["error"] = f"no setup tab: {[p_['url'] for p_ in b.pages()]}"
            else:
                s_ = b.attach(setup["targetId"])
                b.cdp.send("Page.enable", session=s_)
                b.cdp.send("Page.setLifecycleEventsEnabled", session=s_, enabled=True)

                def wait_btn(text, timeout=20):
                    q = find_btn.format(json.dumps(text))
                    end = time.monotonic() + timeout
                    while time.monotonic() < end:
                        try:
                            if b.cdp.js(s_, q, timeout=5):
                                return True
                        except (RuntimeError, TimeoutError):
                            pass
                        time.sleep(0.1)
                    return False
                if not wait_btn("Use defaults"):
                    r["error"] = "no 'Use defaults' button"
                else:
                    b.cdp.js(s_, click_btn.format(json.dumps("Use defaults")))
                    if not wait_btn("Cast off"):
                        r["error"] = "no 'Cast off' button; buttons: " + str(b.cdp.js(
                            s_, "[...document.querySelectorAll('button')].map(b => b.textContent.trim().slice(0, 40))"))
                    else:
                        time.sleep(args.pause)
                        cur = b.cdp.alias.get(s_, s_)
                        b.cdp.drain()
                        t0 = time.time()
                        b.cdp.js(s_, click_btn.format(json.dumps("Cast off")), retry=False)
                        events, commit, load, fcp = [], None, None, None
                        end = time.monotonic() + args.timeout
                        while time.monotonic() < end and (commit is None or load is None or fcp is None):
                            try:
                                ev = b.cdp.wait_event(lambda e: e.get("sessionId") == cur, timeout=max(0.1, end - time.monotonic()))
                            except TimeoutError:
                                break
                            p_ = ev.get("params", {})
                            if ev["method"] == "Page.frameNavigated" and not p_["frame"].get("parentId"):
                                events.append(("frameNavigated", p_["frame"]["url"], round((ev["_t"] - t0) * 1000, 1)))
                                if p_["frame"]["url"].startswith("chrome://new-tab-page"):
                                    commit = ev["_t"]
                            elif ev["method"] == "Page.lifecycleEvent" and commit is not None:
                                if p_["name"] == "load" and load is None:
                                    load = ev["_t"]
                                if p_["name"] == "firstContentfulPaint" and fcp is None:
                                    fcp = ev["_t"]
                        r["events"] = events
                        r["metrics"] = {k: (round((v - t0) * 1000, 1) if v else None)
                                        for k, v in (("castoff_to_commit_ms", commit), ("castoff_to_load_ms", load),
                                                     ("castoff_to_fcp_ms", fcp))}
            r.update(host_after=host(), **meta(vname, b))
        shutil.rmtree(profile, ignore_errors=True)
        r.setdefault("metrics", {})
        save("castoff", vname, r)
        log(f"castoff {vname} #{i}: {r['metrics']} {r.get('error', '')}")


# --- WPR sessions: memory, idle, tab switch ---------------------------------------------------
def load_tabs(b, urls, batch=5, timeout=45):
    """Tab 1 in the foreground, the rest as background tabs; batches of `batch`.

    Each page's metrics are read the moment it finishes loading: Helium freezes
    never-visible background tabs right after load, and a frozen tab doesn't answer."""
    def metrics(s, u, ok):
        try:
            pm = b.cdp.js(s, PAGE_METRICS, await_promise=True, timeout=8)
        except (RuntimeError, TimeoutError) as e:
            pm = {"error": str(e)}
        pm.update(requested=u, loaded=ok)
        return pm
    first = b.pages()[0]["targetId"]
    s0 = b.attach(first)
    b.cdp.send("Page.navigate", session=s0, url=urls[0])
    ok = wait_ready(b, s0, timeout)
    tabs = [(first, s0, urls[0])]
    info = [metrics(s0, urls[0], ok)]
    rest = urls[1:]
    for j in range(0, len(rest), batch):
        group = []
        for u in rest[j:j + batch]:
            tid = b.cdp.send("Target.createTarget", url=u, background=True)["targetId"]
            group.append((tid, b.attach(tid), u))
        for tid, s, u in group:
            ok = wait_ready(b, s, timeout)
            info.append(metrics(s, u, ok))
        tabs += group
    return tabs, info


# WPR's deterministic.js fakes Date, so page time is read from performance.timeOrigin
# and the skew to host time is measured separately (page_clock_skew).
SWITCH_PROBE = r"""new Promise(r => {
  const done = () => requestAnimationFrame(() => requestAnimationFrame(t =>
      r({visibleAt: performance.timeOrigin + t})));
  if (document.visibilityState === 'visible') done();
  else document.addEventListener('visibilitychange', function f() {
    if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', f); done(); }
  });
})"""


def page_clock_skew(b, session):
    """page epoch ms minus host epoch ms, from a round trip to a running (visible) page."""
    best = None
    for _ in range(3):
        t1 = time.time() * 1000
        v = b.cdp.js(session, "performance.timeOrigin + performance.now()", timeout=5)
        t2 = time.time() * 1000
        if best is None or t2 - t1 < best[1]:
            best = (v - (t1 + t2) / 2, t2 - t1)
    return best


def tab_switches(b, tabs, count):
    out = []
    current = tabs[0]
    b.histograms("Browser.Tabs", delta=True)  # reset the delta baseline
    order = [t for t in tabs[1:]] + [tabs[0]]
    for k in range(count):
        tid, s, u = order[k % len(order)]
        try:
            skew, rtt = page_clock_skew(b, current[1])
        except (RuntimeError, TimeoutError):
            skew, rtt = None, None
        # The probe is armed in the hidden tab first, then the tab is activated.
        armed = threading.Event()
        res = {}

        def run_probe():
            try:
                armed.set()
                res["v"] = b.cdp.js(s, SWITCH_PROBE, await_promise=True, timeout=20, retry=False)
            except Exception as e:  # frozen/discarded tabs may not answer
                res["e"] = str(e)
        th = threading.Thread(target=run_probe)
        th.start()
        armed.wait()
        time.sleep(0.15)
        t0 = time.time() * 1000
        b.cdp.send("Target.activateTarget", targetId=tid)
        th.join(timeout=25)
        row = {"tab": u, "skew_ms": skew, "skew_rtt_ms": rtt}
        if "v" in res and skew is not None:
            row["visible_ms"] = res["v"]["visibleAt"] - skew - t0
        else:
            row["error"] = res.get("e", "timeout or no clock skew")
        out.append(row)
        current = (tid, s, u)
        time.sleep(0.6)
    hist = b.histograms("Browser.Tabs", delta=True)
    return out, {k: {"count": v["count"], "mean": hb.hist_mean(v)} for k, v in hist.items()}


def cmd_session(args):
    urls = [s["url"] for s in SITES["sites"]][:args.tabs]
    with WPR() as wpr:
        for i, vname in rounds(args.variants, args.runs, args.seed):
            h = gate(args)
            profile = run_profile(vname, f"se{args.tabs}-{i}")
            with launch(vname, profile, extra=wpr.switches(), tag=f"se{args.tabs}-{i}") as b:
                time.sleep(8)
                t0 = time.monotonic()
                tabs, info = load_tabs(b, urls)
                load_s = time.monotonic() - t0
                time.sleep(args.settle)
                mem = memory_snapshot(b)
                before = b.owned()
                time.sleep(args.idle)
                idle = window_delta(before, b.owned(), args.idle)
                switches, hist = tab_switches(b, tabs, args.switches) if args.switches else ([], {})
                mem_after = memory_snapshot(b, samples=1)
                r = {"round": i, "tabs": args.tabs, "load_seconds": load_s, "pages": info,
                     "memory": mem, "memory_after_switches": mem_after, "idle": idle,
                     "switches": switches, "switch_histograms": hist,
                     "host_before": h, "host_after": host(), **meta(vname, b)}
            cleanup_profile(profile)
            bad = [p["requested"] for p in info if p.get("error") or (p.get("textLength") or 0) < 50]
            r["metrics"] = {
                "memory_mb": mem["bytes"] / 2**20,
                "renderers": mem["counts"].get("renderer", 0),
                "processes": sum(mem["counts"].values()),
                "idle_cpu_pct": idle["rate"]["cpu_pct"],
                "idle_wakeups_per_s": idle["rate"]["wakeups_per_s"],
                "idle_power_mw": idle["rate"]["power_mw"],
                "tab_switch_ms": (hist.get("Browser.Tabs.TotalSwitchDuration3") or {}).get("mean"),
                "tab_switch_inpage_ms": hb.med([s.get("visible_ms") for s in switches]),
                "bad_pages": len(bad)}
            r["bad_pages"] = bad
            save(f"session{args.tabs}", vname, r)
            m = r["metrics"]
            log(f"session{args.tabs} {vname} #{i}: {m['memory_mb']:.0f} MB, {m['renderers']} renderers, "
                f"idle {m['idle_cpu_pct']:.2f}% cpu {m['idle_wakeups_per_s']:.0f} wk/s {m['idle_power_mw']:.0f} mW, "
                f"switch {m['tab_switch_ms']} ms, bad {bad}, load {h['load'][0]}")


DISCARDS_INFO = r"""(async () => {
  const tab = document.querySelector('discards-main')?.shadowRoot?.querySelector('discards-tab');
  if (!tab || !tab.discardsDetailsProvider_) return null;
  const {infos} = await tab.discardsDetailsProvider_.getTabDiscardsInfo();
  return infos.map(i => ({url: i.tabUrl?.url || i.tabUrl, state: i.state, visibility: i.visibility,
    canFreeze: i.canFreeze, cannotFreezeReasons: i.cannotFreezeReasons,
    discardCount: i.discardCount, lastActiveSeconds: i.lastActiveSeconds,
    canDiscard: i.canDiscard, cannotDiscardReasons: i.cannotDiscardReasons}));
})()"""
FROZEN, DISCARDED = 3, 5  # chrome/browser/resource_coordinator/lifecycle_unit_state.mojom


def tab_lifecycle(b):
    """chrome://discards read from a background tab, so the visible tab stays visible."""
    try:
        tid = b.cdp.send("Target.createTarget", url="chrome://discards/", background=True)["targetId"]
    except Exception:
        b.reconnect()   # the websocket can drop during a long idle wait
        tid = b.cdp.send("Target.createTarget", url="chrome://discards/", background=True)["targetId"]
    s = b.attach(tid)
    try:
        deadline = time.monotonic() + 45   # slow to populate under host load
        while time.monotonic() < deadline:
            try:
                infos = b.cdp.js(s, DISCARDS_INFO, await_promise=True, timeout=10)
                if infos:
                    return [i for i in infos if (i.get("url") or "").startswith("http")]
            except (RuntimeError, TimeoutError):
                pass
            time.sleep(0.5)
        return None
    finally:
        b.cdp.send("Target.closeTarget", targetId=tid)


# Same-site process sharing and DevTools. Chromium won't put a new main frame into a process
# if any frame in it has a DevTools agent host (IsBelowReuseResourceThresholds). A host is
# created per tab by Target.createTarget, Target.getTargets or /json/list, not only by
# attaching, and it lives until the tab closes. So tabs opened through CDP never share.
# (Checked 2026-12-01 with SiteIsolation.MainFrameProcessReuse.BlockReason2 and
# chrome://process-internals: three Wikipedia tabs handed over this way share one process.)
def open_by_handoff(b, urls, gap=4.0):
    """Hand each URL to the running browser the way a link clicked in another app does: a
    second launch with the same profile, which the process singleton turns into a new tab.
    No DevTools host is created. Tabs opened with window.open (even noopener) don't work for
    this: their navigation reuses the popup's blank SiteInstance, and Chromium only considers
    same-site reuse for a new SiteInstance (UpdateProcessReusePolicyForMainFrame)."""
    for u in urls:
        p = subprocess.run([str(b.binary), f"--user-data-dir={b.profile}", u],
                           capture_output=True, text=True, timeout=30)
        if p.returncode != 0:
            raise RuntimeError(f"handoff of {u} exited {p.returncode}: {p.stderr[-200:]}")
        time.sleep(gap)


PROCESS_MAP = r"""(async () => {
  const m = await import('chrome://process-internals/process_internals.mojom-webui.js');
  const {infos} = await m.ProcessInternalsHandler.getRemote().getAllWebContentsInfo();
  const url = u => (u && typeof u === 'object') ? u.url : (u || null);   // a string in this version
  return infos.map(i => ({url: url(i.rootFrame.lastCommittedUrl), process: i.rootFrame.processId}));
})()"""


def tab_processes(b):
    """[{url, process}] for every http(s) tab, from chrome://process-internals in a background
    tab (process = Chrome's child process id). That tab gets a host, but it's chrome://."""
    tid = b.cdp.send("Target.createTarget", url="chrome://process-internals/", background=True)["targetId"]
    s = b.attach(tid)
    try:
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline:
            try:
                rows = b.cdp.js(s, PROCESS_MAP, await_promise=True, timeout=10)
                if rows is not None:
                    return [r for r in rows if (r.get("url") or "").startswith("http")]
            except (RuntimeError, TimeoutError):
                pass
            time.sleep(0.5)
        return None
    finally:
        b.cdp.send("Target.closeTarget", targetId=tid)


def sharing_summary(rows):
    """How many processes hold how many http tabs, per site (registrable host)."""
    if rows is None:
        return None
    by_proc = {}
    for r in rows:
        by_proc.setdefault(r["process"], []).append(r["url"])
    return {"tabs": len(rows), "processes": len(by_proc),
            "max_tabs_per_process": max((len(v) for v in by_proc.values()), default=0),
            "shared_processes": sum(1 for v in by_proc.values() if len(v) > 1)}


def cmd_longidle(args):
    """10 tabs loaded and each visited once, then left alone: idle CPU, wakeups and energy
    at 1-3 min and 6-8 min after the last visit (Chrome protects recently visible tabs
    from freezing for 5 min), memory at both points, and each tab's freeze state."""
    urls = [s["url"] for s in SITES["sites"]][:args.tabs]
    with WPR() as wpr:
        for i, vname in rounds(args.variants, args.runs, args.seed):
            h = gate(args)
            profile = run_profile(vname, f"li{args.tabs}-{i}")
            with launch(vname, profile, extra=wpr.switches(), tag=f"li{args.tabs}-{i}") as b:
                time.sleep(8)
                tabs, info = load_tabs(b, urls)
                switches, hist = tab_switches(b, tabs, len(tabs))  # visit each once, end on tab 1
                t_last = time.monotonic()
                windows = {}
                for name, start in (("early", args.early), ("late", args.late)):
                    time.sleep(max(0, t_last + start - time.monotonic()))
                    before = b.owned()
                    time.sleep(args.window)
                    windows[name] = window_delta(before, b.owned(), args.window)
                    windows[name]["memory"] = memory_snapshot(b)
                states = tab_lifecycle(b)
                r = {"round": i, "tabs": args.tabs, "pages": info, "windows": windows,
                     "switches": switches, "switch_histograms": hist, "lifecycle": states,
                     "host_before": h, "host_after": host(), **meta(vname, b)}
            cleanup_profile(profile)
            m = {}
            for name, w in windows.items():
                m[f"{name}_cpu_pct"] = w["rate"]["cpu_pct"]
                m[f"{name}_wakeups_per_s"] = w["rate"]["wakeups_per_s"]
                m[f"{name}_power_mw"] = w["rate"]["power_mw"]
                m[f"{name}_memory_mb"] = w["memory"]["bytes"] / 2**20
            m["frozen_tabs"] = sum(1 for t in (states or []) if t.get("state") == FROZEN)
            m["tab_switch_ms"] = (hist.get("Browser.Tabs.TotalSwitchDuration3") or {}).get("mean")
            r["metrics"] = m
            save(f"longidle{args.tabs}", vname, r)
            log(f"longidle{args.tabs} {vname} #{i}: early {m['early_cpu_pct']:.2f}% {m['early_wakeups_per_s']:.0f} wk/s, "
                f"late {m['late_cpu_pct']:.2f}% {m['late_wakeups_per_s']:.0f} wk/s {m['late_power_mw']:.0f} mW "
                f"{m['late_memory_mb']:.0f} MB, states {[t.get('state') for t in (states or [])]}, load {h['load'][0]}")


KIND_GROUPS = ("renderer", "gpu", "browser", "extension", "utility")


def by_group_mb(by_kind):
    """MB per process group (utility:* summed; anything else under 'other')."""
    out = dict.fromkeys(KIND_GROUPS + ("other",), 0.0)
    for k, v in by_kind.items():
        g = k.split(":")[0]
        out[g if g in out else "other"] += v / 2**20
    return {k: round(v, 1) for k, v in out.items()}


def detach_all(b, tabs):
    for _, session, _ in tabs:
        try:
            b.cdp.send("Target.detachFromTarget", sessionId=b.cdp.alias.get(session, session), timeout=10)
        except (RuntimeError, TimeoutError):
            pass


def cmd_longmem(args):
    """N replayed tabs, each visited once, then left alone for --minutes. Every variant runs
    at the same time (memory isn't CPU-bound), so they see the same host conditions.
    Memory every --every minutes; tab lifecycle (frozen/discarded) at the end. This is
    where Memory Saver's timer shows: Chromium/Helium discard after 4 h (Medium), Helm 1 h."""
    import contextlib
    urls = [s["url"] for s in SITES[args.list]][:args.tabs]
    name = (args.name or "longmem") + str(args.tabs) + ("" if args.list == "sites" else "-" + args.list)
    for i in range(args.runs):
        h = gate(args)
        with WPR() as wpr, contextlib.ExitStack() as stack:
            runs = {}
            for vname in args.variants:
                profile = run_profile(vname, f"lm{args.tabs}-{i}")
                b = stack.enter_context(launch(vname, profile, extra=wpr.switches(), tag=f"lm{args.tabs}-{i}"))
                runs[vname] = {"b": b, "profile": profile}
            time.sleep(8)
            for vname, r in runs.items():
                v = variant(vname)
                if v.get("settings_prefs") or v.get("settings_merge"):
                    r["settings"] = apply_settings_prefs(r["b"], v.get("settings_prefs"), v.get("settings_merge"))
                    log(f"  {vname}: settings {r['settings']}")
                    time.sleep(5)
            for vname, r in runs.items():
                if args.open == "handoff":   # no DevTools host on the measured tabs (see above)
                    open_by_handoff(r["b"], urls)
                    time.sleep(15)
                    tabs, info = [], []
                else:
                    tabs, info = load_tabs(r["b"], urls)
                    tab_switches(r["b"], tabs, len(tabs))
                # Chrome never discards a tab with a DevTools session attached ("Tab is
                # currently using DevTools"), so let go of every tab before the wait.
                detach_all(r["b"], tabs)
                r.update(info=info, t_last=time.monotonic(), samples=[])
            t_start = time.monotonic()
            # Sample at fixed minutes (--at) or every --every minutes up to --minutes.
            points = [0.0] + sorted(args.at) if args.at else None
            k = 0
            while True:
                minute = (time.monotonic() - t_start) / 60
                for vname, r in runs.items():
                    mem = memory_snapshot(r["b"], samples=1)
                    r["samples"].append({"minute": round(minute, 2), "mb": mem["bytes"] / 2**20,
                                         "by_group_mb": by_group_mb(mem["by_kind"]),
                                         "counts": mem["counts"], "pressure": mem["pressure"]})
                log(f"{name} #{i} min {minute:.1f}: " +
                    ", ".join(f"{v} {r['samples'][-1]['mb']:.0f} MB "
                              f"({r['samples'][-1]['counts'].get('renderer', 0)} renderers)" for v, r in runs.items()))
                if points:
                    k += 1
                    if k >= len(points):
                        break
                    time.sleep(max(0, t_start + points[k] * 60 - time.monotonic()))
                    continue
                if minute >= args.minutes:
                    break
                time.sleep(args.every * 60)
            for vname, r in runs.items():
                if args.open == "handoff":
                    try:
                        r["process_map"] = tab_processes(r["b"])
                    except Exception as e:
                        log(f"  process map failed for {vname}: {e}")
                        r["process_map"] = None
                try:
                    states = tab_lifecycle(r["b"])
                except Exception as e:   # never lose 70 minutes of samples over the readout
                    log(f"  lifecycle readout failed for {vname}: {e}")
                    states = None
                s0 = r["samples"][0]["mb"]
                s1 = r["samples"][-1]["mb"]
                res = {"round": i, "tabs": args.tabs, "minutes": args.minutes, "pages": r["info"],
                       "samples": r["samples"], "lifecycle": states, "host_before": h,
                       "host_after": host(), "concurrent_with": [v for v in runs if v != vname],
                       "open": args.open, "process_map": r.get("process_map"), "settings": r.get("settings"),
                       **meta(vname, r["b"])}
                res["metrics"] = {
                    "start_memory_mb": s0, "end_memory_mb": s1,
                    "discarded_tabs": sum(1 for t in (states or []) if t.get("state") == DISCARDED),
                    "frozen_tabs": sum(1 for t in (states or []) if t.get("state") == FROZEN)}
                if args.at:   # footprint at each requested minute, total and per process group
                    for target in args.at:
                        smp = min(r["samples"][1:], key=lambda x: abs(x["minute"] - target))
                        tag = f"{target:g}m"
                        res["metrics"][f"total_mb_{tag}"] = smp["mb"]
                        for g, mb in smp["by_group_mb"].items():
                            if g != "other":
                                res["metrics"][f"{g}_mb_{tag}"] = mb
                        res["metrics"][f"renderers_{tag}"] = smp["counts"].get("renderer", 0)
                sh = sharing_summary(r.get("process_map"))
                if sh:
                    res["metrics"].update({f"share_{k}": v for k, v in sh.items()})
                save(name, vname, res)
                log(f"{name} {vname} #{i}: {s0:.0f} -> {s1:.0f} MB, "
                    f"states {[t.get('state') for t in (states or [])]}")
        for r in runs.values():
            cleanup_profile(r["profile"])


# --- AI headroom: a stand-in model's memory next to the browser ------------------------------
BALLAST = hb.BENCH / "bin/ballast"   # built from bench/ballast.c


def vm_stats():
    """System memory: free, compressor, wired (MB), swap used (MB), swap-ins/outs, pressure."""
    out = subprocess.run(["vm_stat"], capture_output=True, text=True).stdout
    page = int(re.search(r"page size of (\d+)", out)[1])
    vals = {}
    for line in out.splitlines()[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            try:
                vals[k.strip().strip('"')] = int(v.strip().rstrip("."))
            except ValueError:
                pass
    mb = lambda key: vals.get(key, 0) * page / 2**20  # noqa: E731
    sw = subprocess.run(["sysctl", "-n", "vm.swapusage"], capture_output=True, text=True).stdout
    used = re.search(r"used = ([\d.]+)M", sw)
    pressure = subprocess.run(["sysctl", "-n", "kern.memorystatus_vm_pressure_level"],
                              capture_output=True, text=True).stdout.strip()
    return {"free_mb": round(mb("Pages free")), "compressor_mb": round(mb("Pages occupied by compressor")),
            "compressed_mb": round(mb("Pages stored in compressor")), "wired_mb": round(mb("Pages wired down")),
            "swap_used_mb": float(used[1]) if used else None, "swapins": vals.get("Swapins"),
            "swapouts": vals.get("Swapouts"), "pressure": int(pressure or 0)}


def browser_mem(b):
    if b is None:
        return None
    m = memory_snapshot(b, samples=1)
    return {"mb": round(m["bytes"] / 2**20), "resident_mb": round(m["resident_bytes"] / 2**20),
            "by_group_mb": by_group_mb(m["by_kind"]), "renderers": m["counts"].get("renderer", 0)}


def apply_settings_prefs(b, prefs, merge=None):
    """Set Helm prefs the way its own UI does (chrome.settingsPrivate on a chrome://settings
    page), then read them back. Used for runtime switches such as AI mode. `merge` holds
    dict prefs whose given keys are merged into the pref's current value."""
    if not prefs and not merge:
        return None
    prefs = dict(prefs or {})
    tid = b.cdp.send("Target.createTarget", url="chrome://settings/", background=True)["targetId"]
    s_ = b.attach(tid)
    try:
        for _ in range(100):
            try:
                if b.cdp.js(s_, "!!(globalThis.chrome && chrome.settingsPrivate)", timeout=5):
                    break
            except (RuntimeError, TimeoutError):
                pass
            time.sleep(0.1)
        for name, part in (merge or {}).items():
            cur = b.cdp.js(s_, f"chrome.settingsPrivate.getPref({json.dumps(name)}).then(p => p && p.value)",
                           await_promise=True, timeout=10) or {}
            prefs[name] = {**cur, **part}
        got = {}
        for name, value in prefs.items():
            ok = b.cdp.js(s_, f"chrome.settingsPrivate.setPref({json.dumps(name)}, {json.dumps(value)})",
                          await_promise=True, timeout=10)
            now = b.cdp.js(s_, f"chrome.settingsPrivate.getPref({json.dumps(name)}).then(p => p && p.value)",
                           await_promise=True, timeout=10)
            got[name] = {"set": ok, "value": now}
        return got
    finally:
        b.cdp.send("Target.closeTarget", targetId=tid)


class GrowDone(Exception):
    pass


def free_pct():
    """macOS's free-memory percentage (what memory_pressure prints)."""
    out = subprocess.run(["sysctl", "-n", "kern.memorystatus_level"], capture_output=True, text=True).stdout
    return int(out.strip() or 0)


def wait_free(min_pct, timeout, max_compressor_mb=None):
    """Wait until free memory recovers to min_pct and (if given) the compressor occupies at most
    max_compressor_mb, so an arm doesn't inherit the swap and compressor load of whatever ran
    before it. kern.memorystatus_level alone isn't enough: on 2026-12-03 it said 52% while
    physical free was ~130 MB and the compressor held 12-18 GB, and a 1 GiB model was
    compressed within 2 s even with no browser. Returns (free %, compressor MB, waited s)."""
    t0 = time.monotonic()
    def ok():
        return free_pct() >= min_pct and (max_compressor_mb is None
                                          or vm_stats()["compressor_mb"] <= max_compressor_mb)
    while not ok() and time.monotonic() - t0 < timeout:
        time.sleep(15)
    return free_pct(), vm_stats()["compressor_mb"], round(time.monotonic() - t0)


def grow_model(args, b):
    """Grow the stand-in model in --grow steps until it no longer fits. At each size: wait 2 s,
    read how much of the model is still resident (a pass would fault everything back in and
    hide it), then two read passes. It fits if at least 97% stayed resident and the second
    pass runs within --grow-slow times the median per-GiB speed of the first three sizes
    (pages macOS compressed or swapped out make a pass slow; small sizes run partly from
    cache, so start at 4 GiB or more). Returns (largest fitting GiB, steps, why it stopped)."""
    proc = subprocess.Popen([str(BALLAST), "grow", str(args.grow_start), str(args.grow), str(args.grow_max)],
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1)

    def cmd(c):
        if c:
            proc.stdin.write(c + "\n")
            proc.stdin.flush()
        line = proc.stdout.readline()
        if not line:
            raise RuntimeError("ballast exited")
        return json.loads(line)
    swap0 = vm_stats()["swap_used_mb"] or 0
    steps, fit, why, rates = [], 0.0, "max", []
    try:
        rec = cmd(None)   # the initial fill
        t0 = time.monotonic()
        while True:
            time.sleep(2)
            stat = cmd("s")
            p1, p2 = cmd("p"), cmd("p")
            gib = p2["gib"]
            per = p2["ms"] / gib
            if len(rates) < 3:
                rates.append(per)
            base = hb.med(rates)
            st = vm_stats()
            step = {"gib": round(gib, 2), "fill_ms": rec["ms"], "pass1_ms": p1["ms"], "pass2_ms": p2["ms"],
                    "resident_pct": round(100 * stat["resident_mb"] / (gib * 1024), 1),
                    "ms_per_gib": round(per, 1), "base_ms_per_gib": round(base, 1),
                    "sys": st, "browser": browser_mem(b)}
            steps.append(step)
            swap = (st["swap_used_mb"] or 0) - swap0
            ok = step["resident_pct"] >= 97 and per <= args.grow_slow * base
            if not ok:
                why = f"at {gib:.1f} GiB: {step['resident_pct']}% stayed resident, pass {per:.0f} ms/GiB (base {base:.0f})"
                break
            fit = gib
            if swap > 1024:
                why = f"swap grew {swap:.0f} MB at {gib:.1f} GiB"
                break
            if gib >= args.grow_max - 1e-6 or time.monotonic() - t0 > args.timeout:
                why = "max" if gib >= args.grow_max - 1e-6 else "timeout"
                break
            rec = cmd("+")
    finally:
        try:
            proc.stdin.write("q\n")
            proc.stdin.flush()
        except Exception:
            pass
        try:
            proc.wait(timeout=30)
        except subprocess.TimeoutExpired:
            proc.kill()
    return fit, steps, why


def cmd_headroom(args):
    """30 replayed tabs open (or no browser: variant 'none'), then a stand-in model: --gib of
    touched anonymous memory (bench/ballast.c) and --passes full read passes over it. Records
    the model's load and pass times, the browser's footprint and resident size before, during
    and after, and macOS free/compressed/swap/pressure every --sample seconds. Stops the model
    early if swap grows by more than --max-swap-gb. Run one browser at a time: it's a test of
    how the system behaves under pressure, so nothing else should be running."""
    if not BALLAST.exists():
        raise SystemExit(f"build {BALLAST}: clang -O2 -o {BALLAST} {hb.REPO_BENCH / 'ballast.c'}")
    urls = [s["url"] for s in SITES["sites"]][:args.tabs]
    with WPR() as wpr:
        for i, vname in rounds(args.variants, args.runs, args.seed):
            h = gate(args)
            if args.min_free or args.max_compressor_gb:
                h["free_pct"], h["compressor_mb"], h["free_wait_s"] = wait_free(
                    args.min_free, args.free_wait,
                    args.max_compressor_gb * 1024 if args.max_compressor_gb else None)
                log(f"  {vname} #{i}: {h['free_pct']}% free, compressor {h['compressor_mb']} MB "
                    f"after {h['free_wait_s']} s")
                if args.max_compressor_gb and h["compressor_mb"] > args.max_compressor_gb * 1024:
                    log(f"  {vname} #{i}: skipped, the Mac has no spare memory to measure headroom in")
                    save("headroom-skipped", vname, {"round": i, "host_before": h, "metrics": {},
                                                     "reason": "compressor above --max-compressor-gb"})
                    continue
            b, profile, info = None, None, None
            try:
                if vname != "none":
                    profile = run_profile(vname, f"hr{i}")
                    b = launch(vname, profile, extra=wpr.switches(), tag=f"hr{i}")
                    b.start()
                    time.sleep(8)
                    tabs, info = load_tabs(b, urls)
                    tab_switches(b, tabs, len(tabs))
                    detach_all(b, tabs)
                    time.sleep(args.settle)
                applied = None
                if b is not None and variant(vname).get("settings_prefs"):
                    applied = apply_settings_prefs(b, variant(vname)["settings_prefs"])
                    log(f"  {vname}: settings prefs {applied}")
                    time.sleep(args.settle_after_prefs)
                before = {"sys": vm_stats(), "browser": browser_mem(b)}
                if args.grow:
                    fit, steps, why = grow_model(args, b)
                    after = []
                    for _ in range(max(1, int(args.after // 5))):
                        time.sleep(5)
                        after.append({"sys": vm_stats(), "browser": browser_mem(b)})
                    states = tab_lifecycle(b) if b is not None else None
                    r = {"round": i, "mode": "grow", "tabs": args.tabs if b else 0, "pages": info,
                         "before": before, "steps": steps, "after": after, "stopped": why,
                         "lifecycle": states, "settings_prefs": applied, "host_before": h, "host_after": host(),
                         **(meta(vname, b) if b else {"variant": "none", "browser": None})}
                    last_fit = next((x for x in reversed(steps) if x["gib"] <= fit + 1e-6), None)
                    m = {"model_fits_gib": fit,
                         "swap_growth_mb": max((x["sys"]["swap_used_mb"] or 0) for x in steps) - (before["sys"]["swap_used_mb"] or 0) if steps else None,
                         "pressure_max": max(x["sys"]["pressure"] for x in steps) if steps else None}
                    if b is not None:
                        m.update(browser_mb_before=before["browser"]["mb"],
                                 browser_mb_at_fit=last_fit["browser"]["mb"] if last_fit else None,
                                 browser_mb_after=after[-1]["browser"]["mb"],
                                 renderers_after=after[-1]["browser"]["renderers"],
                                 discarded_tabs=sum(1 for t in (states or []) if t.get("state") == DISCARDED))
                    r["metrics"] = m
                    raise GrowDone
                proc = subprocess.Popen([str(BALLAST), str(args.gib), str(args.passes), str(args.gap)],
                                        stdout=subprocess.PIPE, text=True)
                lines = []
                threading.Thread(target=lambda: [lines.append(json.loads(x)) for x in proc.stdout],
                                 daemon=True).start()
                t0 = time.monotonic()
                samples, aborted, last_pass_at = [], None, None
                while proc.poll() is None:
                    st = {"t": round(time.monotonic() - t0, 1), "sys": vm_stats(), "browser": browser_mem(b)}
                    samples.append(st)
                    grown = (st["sys"]["swap_used_mb"] or 0) - (before["sys"]["swap_used_mb"] or 0)
                    if grown > args.max_swap_gb * 1024 and not aborted:
                        aborted = f"swap grew {grown:.0f} MB"
                        proc.terminate()
                    passes = [x for x in lines if x["phase"] == "pass"]
                    if len(passes) >= args.passes:
                        last_pass_at = last_pass_at or time.monotonic()
                        if time.monotonic() - last_pass_at >= args.hold:
                            proc.terminate()
                    if time.monotonic() - t0 > args.timeout:
                        aborted = aborted or "timeout"
                        proc.terminate()
                    time.sleep(args.sample)
                proc.wait(timeout=30)
                after = []
                for _ in range(max(1, int(args.after // 5))):
                    time.sleep(5)
                    after.append({"sys": vm_stats(), "browser": browser_mem(b)})
                states = None
                if b is not None:
                    try:
                        states = tab_lifecycle(b)
                    except Exception as e:
                        log(f"  lifecycle readout failed: {e}")
                r = {"round": i, "gib": args.gib, "tabs": args.tabs if b else 0, "pages": info,
                     "before": before, "samples": samples, "after": after, "ballast": lines,
                     "aborted": aborted, "lifecycle": states, "settings_prefs": applied,
                     "host_before": h, "host_after": host(),
                     **(meta(vname, b) if b else {"variant": "none", "browser": None})}
            except GrowDone:
                pass
            finally:
                if b is not None:
                    b.stop()
                if profile:
                    cleanup_profile(profile)
            if args.grow:
                save("headroom-grow", vname, r)
                log(f"headroom-grow {vname} #{i}: model fits {r['metrics']['model_fits_gib']:.1f} GiB "
                    f"({r['stopped']}); browser {r['metrics'].get('browser_mb_before')} -> "
                    f"{r['metrics'].get('browser_mb_at_fit')} MB at fit; swap +{r['metrics']['swap_growth_mb']} MB, "
                    f"discarded {r['metrics'].get('discarded_tabs')}")
                continue
            load = next((x for x in lines if x["phase"] == "load"), {})
            passes = [x for x in lines if x["phase"] == "pass"]
            during = [s_["browser"] for s_ in samples if s_["browser"]]
            m = {"model_load_ms": load.get("ms"),
                 "model_pass_ms_first": passes[0]["ms"] if passes else None,
                 "model_pass_ms_median": hb.med([x["ms"] for x in passes]),
                 "model_resident_pct": (100 * passes[-1]["resident_mb"] / (args.gib * 1024)) if passes else None,
                 "pressure_max": max(s_["sys"]["pressure"] for s_ in samples) if samples else None,
                 "swap_growth_mb": max((s_["sys"]["swap_used_mb"] or 0) for s_ in samples) - (before["sys"]["swap_used_mb"] or 0) if samples else None,
                 "compressor_growth_mb": max(s_["sys"]["compressor_mb"] for s_ in samples) - before["sys"]["compressor_mb"] if samples else None}
            if b is not None:
                m.update(browser_mb_before=before["browser"]["mb"],
                         browser_resident_mb_before=before["browser"]["resident_mb"],
                         browser_resident_mb_min=min(d["resident_mb"] for d in during) if during else None,
                         browser_mb_min=min(d["mb"] for d in during) if during else None,
                         browser_mb_after=after[-1]["browser"]["mb"],
                         renderers_before=before["browser"]["renderers"],
                         renderers_after=after[-1]["browser"]["renderers"],
                         discarded_tabs=sum(1 for t in (states or []) if t.get("state") == DISCARDED))
            r["metrics"] = m
            save("headroom", vname, r)
            log(f"headroom {vname} #{i}: model load {m['model_load_ms']} ms, pass median {m['model_pass_ms_median']} ms "
                f"(resident {m['model_resident_pct'] or 0:.0f}%), pressure max {m['pressure_max']}, "
                f"swap +{m['swap_growth_mb'] or 0:.0f} MB, browser {m.get('browser_mb_before')} -> min {m.get('browser_mb_min')} MB"
                f"{' ABORTED: ' + aborted if aborted else ''}")


# --- return cost of a tab Helm shrank or put to sleep ----------------------------------------
RC_DIR = hb.SRC / "rc"
RC_HTML = """<!doctype html><meta charset=utf-8><title>Return cost %(i)s</title>
<style>body{font:16px/1.6 -apple-system,sans-serif;max-width:720px;margin:2em auto}</style>
<h1>Return cost test %(i)s</h1>
<input id=name name=name placeholder=name>
<textarea id=notes name=notes rows=3 cols=40 placeholder=notes></textarea>
<video id=v src=clip.mp4 muted loop playsinline controls width=480></video>
%(body)s
"""
RC_FILL = "<p>" + "Helm keeps this paragraph here so the page is long enough to scroll. " * 12 + "</p>"
RC_STATE = r"""(() => { const v = document.getElementById('v');
  return {scrollY: Math.round(scrollY), name: document.getElementById('name').value,
          notes: document.getElementById('notes').value,
          video: v ? Math.round(v.currentTime * 10) / 10 : null, paused: v ? v.paused : null,
          ready: document.readyState, visible: document.visibilityState}; })()"""
DISCARD_BY_URL = r"""(async (part, how) => {
  const tab = document.querySelector('discards-main').shadowRoot.querySelector('discards-tab');
  const p = tab.discardsDetailsProvider_;
  const {infos} = await p.getTabDiscardsInfo();
  const hits = infos.filter(i => String(i.tabUrl?.url || i.tabUrl).includes(part));
  const reason = {external: 0, urgent: 1, discard: 2}[how];
  for (const i of hits) { if (how === 'freeze') p.freezeById(i.id); else await p.discardById(i.id, reason); }
  return hits.length; })"""


def ensure_rc_assets():
    RC_DIR.mkdir(parents=True, exist_ok=True)
    clip = RC_DIR / "clip.mp4"
    if not clip.exists():
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                        "testsrc=duration=20:size=640x360:rate=30", "-pix_fmt", "yuv420p",
                        "-c:v", "libx264", str(clip)], check=True)
    for i in range(1, 9):
        (RC_DIR / f"page{i}.html").write_text(RC_HTML % {"i": i, "body": RC_FILL * 80})


def discards_action(b, part, how):
    tid = b.cdp.send("Target.createTarget", url="chrome://discards/", background=True)["targetId"]
    s_ = b.attach(tid)
    try:
        for _ in range(60):
            try:
                n = b.cdp.js(s_, DISCARD_BY_URL + f"({json.dumps(part)}, {json.dumps(how)})", await_promise=True, timeout=15)
                return n
            except (RuntimeError, TimeoutError):
                time.sleep(0.5)
        return 0
    finally:
        b.cdp.send("Target.closeTarget", targetId=tid)


def cmd_returncost(args):
    """Tabs with real state (scrolled 3000 px, text typed into an input and a textarea, a video
    seeked to 5 s and paused) are hidden, then 'shrunk' by --action (discard, urgent discard,
    freeze, or none), then brought back one at a time. Records time from activation to a
    visible, complete page and which state survived."""
    ensure_rc_assets()
    srv = serve()
    try:
        for i, vname in rounds(args.variants, args.runs, args.seed):
            h = gate(args)
            profile = run_profile(vname, f"rc{i}")
            rows = []
            with launch(vname, profile, tag=f"rc{i}") as b:
                time.sleep(6)
                home = b.pages()[0]["targetId"]
                tabs = []
                for k in range(1, args.tabs + 1):
                    url = f"http://localhost:{SERVE_PORT}/rc/page{k}.html?r={i}"
                    tid = b.cdp.send("Target.createTarget", url=url)["targetId"]
                    s_ = b.attach(tid)
                    for _ in range(400):   # a new tab is about:blank (already 'complete') at first
                        try:
                            if b.cdp.js(s_, "location.href.includes('/rc/page') && document.readyState === 'complete' && !!document.getElementById('name')"):
                                break
                        except (RuntimeError, TimeoutError):
                            pass
                        time.sleep(0.05)
                    b.cdp.js(s_, "document.getElementById('name').focus()")
                    b.cdp.send("Input.insertText", session=s_, text=f"helm name {k}")
                    b.cdp.js(s_, "document.getElementById('notes').focus()")
                    b.cdp.send("Input.insertText", session=s_, text=f"notes for tab {k}")
                    b.cdp.js(s_, """new Promise(r => { const v = document.getElementById('v');
                        const go = () => { v.currentTime = 5; v.addEventListener('seeked', () => { v.pause(); r(1); }, {once: true}); };
                        v.readyState >= 1 ? go() : v.addEventListener('loadedmetadata', go, {once: true}); })""",
                         await_promise=True, timeout=20)
                    b.cdp.js(s_, "window.scrollTo(0, 3000)")
                    time.sleep(0.4)
                    before = b.cdp.js(s_, RC_STATE)
                    tabs.append((tid, s_, url, before))
                b.cdp.send("Target.activateTarget", targetId=home)
                detach_all(b, [t[:3] for t in tabs])
                time.sleep(args.wait)
                acted = discards_action(b, f"rc/page", args.action) if args.action != "none" else 0
                time.sleep(3)
                states = tab_lifecycle(b)
                b.histograms("Browser.Tabs", delta=True)
                for tid, _, url, before in tabs:
                    # A discarded tab can come back as a new target: find it by URL.
                    cur = next((t["targetId"] for t in b.cdp.send("Target.getTargets")["targetInfos"]
                                if t["type"] == "page" and t["url"].startswith(url.split("?")[0])), tid)
                    t0 = time.monotonic()
                    b.cdp.send("Target.activateTarget", targetId=cur)
                    s2, st = None, None
                    while time.monotonic() - t0 < 30:
                        try:
                            if s2 is None:
                                tgt = next((t for t in b.cdp.send("Target.getTargets")["targetInfos"]
                                            if t["type"] == "page" and t["url"].startswith(url.split("?")[0])), None)
                                if tgt:
                                    s2 = b.attach(tgt["targetId"])
                            if s2:
                                st = b.cdp.js(s2, RC_STATE, timeout=5)
                                if st and st["ready"] == "complete" and st["visible"] == "visible":
                                    break
                        except (RuntimeError, TimeoutError, ConnectionError):
                            s2 = None
                        time.sleep(0.02)
                    ready_ms = (time.monotonic() - t0) * 1000
                    time.sleep(0.5)   # let scroll/form restoration settle, then read the state again
                    try:
                        st = b.cdp.js(s2, RC_STATE, timeout=5) if s2 else st
                    except (RuntimeError, TimeoutError, ConnectionError):
                        pass
                    st = st or {}
                    rows.append({"url": url, "before": before, "after": st, "ready_ms": round(ready_ms),
                                 "scroll_kept": abs((st.get("scrollY") or 0) - before["scrollY"]) < 50,
                                 "input_kept": st.get("name") == before["name"],
                                 "textarea_kept": st.get("notes") == before["notes"],
                                 "video_kept": st.get("video") is not None and abs(st["video"] - before["video"]) < 0.5})
                    b.cdp.send("Target.activateTarget", targetId=home)
                    time.sleep(0.5)
                hist = b.histograms("Browser.Tabs", delta=True)
                r = {"round": i, "action": args.action, "acted_on": acted, "lifecycle": states,
                     "tabs": rows, "switch_histograms": {k: {"count": v["count"], "mean": hb.hist_mean(v)} for k, v in hist.items()},
                     "host_before": h, "host_after": host(), **meta(vname, b)}
            cleanup_profile(profile)
            n = len(rows) or 1
            r["metrics"] = {
                "return_ready_ms": hb.med([x["ready_ms"] for x in rows]),
                "return_switch_ms": (hist.get("Browser.Tabs.TotalSwitchDuration3") or {}).get("mean"),
                "scroll_preserved_pct": 100 * sum(x["scroll_kept"] for x in rows) / n,
                "input_preserved_pct": 100 * sum(x["input_kept"] for x in rows) / n,
                "textarea_preserved_pct": 100 * sum(x["textarea_kept"] for x in rows) / n,
                "video_preserved_pct": 100 * sum(x["video_kept"] for x in rows) / n,
                "tabs_acted_on": acted}
            save(f"returncost-{args.action}", vname, r)
            m = r["metrics"]
            log(f"returncost {args.action} {vname} #{i}: ready {m['return_ready_ms']} ms, switch {m['return_switch_ms']}, "
                f"kept scroll {m['scroll_preserved_pct']:.0f}% input {m['input_preserved_pct']:.0f}% "
                f"textarea {m['textarea_preserved_pct']:.0f}% video {m['video_preserved_pct']:.0f}%, "
                f"states {[t.get('state') for t in (states or []) if 'rc/page' in (t.get('url') or '')]}")
    finally:
        srv.shutdown()


# --- navigation chain: back/forward cache and hidden frames ----------------------------------
CHAIN = ["wikipedia", "wikipedia-www", "wikipedia-browser", "mdn", "mdn-promise", "github"]


def cmd_navchain(args):
    """One tab browses a 6-page chain (replayed), then another tab is in front for --away
    seconds, then the first tab comes back and presses Back --backs times. Records memory
    after the chain and while away (back/forward cache entries keep their renderers and
    frames), the time each Back takes to show its page, and whether it came from the
    back/forward cache (a tag set on the document before leaving survives only then)."""
    by_name = {x["name"]: x["url"] for x in SITES["repeat"]}
    chain = [by_name[n] for n in CHAIN]
    with WPR() as wpr:
        for i, vname in rounds(args.variants, args.runs, args.seed):
            h = gate(args)
            profile = run_profile(vname, f"nc{i}")
            with launch(vname, profile, extra=wpr.switches(), tag=f"nc{i}") as b:
                time.sleep(8)
                a = b.pages()[0]["targetId"]
                s_ = b.attach(a)
                for k, url in enumerate(chain):
                    b.cdp.send("Page.navigate", session=s_, url=url)
                    for _ in range(600):
                        try:
                            if b.cdp.js(s_, f"location.href.startsWith({json.dumps(url[:40])}) && document.readyState === 'complete'", timeout=5):
                                break
                        except (RuntimeError, TimeoutError, ConnectionError):
                            pass
                        time.sleep(0.05)
                    time.sleep(1.5)
                    b.cdp.js(s_, f"window.__helmChain = {k}", timeout=5)
                after_chain = memory_snapshot(b)
                other = b.cdp.send("Target.createTarget", url="https://news.ycombinator.com/")["targetId"]
                time.sleep(30)
                away_30 = memory_snapshot(b, samples=1)
                time.sleep(max(0, args.away - 30))
                away_end = memory_snapshot(b)
                b.cdp.send("Target.activateTarget", targetId=a)
                time.sleep(1)
                backs = []
                for n in range(args.backs):
                    want = chain[-2 - n]
                    t0 = time.monotonic()
                    try:
                        b.cdp.js(s_, "history.back()", timeout=5)
                    except (RuntimeError, TimeoutError, ConnectionError):
                        pass
                    st = None
                    while time.monotonic() - t0 < 30:
                        try:
                            st = b.cdp.js(s_, "({href: location.href, ready: document.readyState, tag: window.__helmChain ?? null})", timeout=5)
                            if st["href"].startswith(want[:40]) and st["ready"] == "complete":
                                break
                        except (RuntimeError, TimeoutError, ConnectionError):
                            pass
                        time.sleep(0.01)
                    backs.append({"to": want, "ms": round((time.monotonic() - t0) * 1000),
                                  "from_bfcache": bool(st) and st.get("tag") == len(chain) - 2 - n})
                    time.sleep(1.5)
                b.cdp.send("Target.closeTarget", targetId=other)
                r = {"round": i, "away_s": args.away, "after_chain": after_chain, "away_30": away_30,
                     "away_end": away_end, "backs": backs, "host_before": h, "host_after": host(),
                     **meta(vname, b)}
            cleanup_profile(profile)
            g = lambda m: by_group_mb(m["by_kind"])  # noqa: E731
            r["metrics"] = {
                "after_chain_mb": after_chain["bytes"] / 2**20,
                "after_chain_gpu_mb": g(after_chain)["gpu"],
                "after_chain_renderers": after_chain["counts"].get("renderer", 0),
                "away_end_mb": away_end["bytes"] / 2**20,
                "away_end_gpu_mb": g(away_end)["gpu"],
                "away_end_renderers": away_end["counts"].get("renderer", 0),
                "back_ms_median": hb.med([x["ms"] for x in backs]),
                "back_from_bfcache_pct": 100 * sum(x["from_bfcache"] for x in backs) / max(1, len(backs)),
            }
            save(f"navchain{args.away}", vname, r)
            m = r["metrics"]
            log(f"navchain{args.away} {vname} #{i}: after chain {m['after_chain_mb']:.0f} MB ({m['after_chain_renderers']} renderers, "
                f"GPU {m['after_chain_gpu_mb']:.0f}), away end {m['away_end_mb']:.0f} MB ({m['away_end_renderers']} r), "
                f"back {m['back_ms_median']} ms, from bfcache {m['back_from_bfcache_pct']:.0f}%")


# --- memory-infra breakdown of hidden renderers -------------------------------------------------
def cmd_meminfra(args):
    """Stock browser, N replayed tabs each visited once, then --wait seconds; then one detailed
    memory-infra dump. Writes the per-process allocator breakdown (malloc, partition_alloc, v8,
    blink_gc, cc, skia, gpu, discardable, font caches, ...) for every process, marking the
    renderers of hidden tabs."""
    import base64
    urls = [s["url"] for s in SITES["sites"]][:args.tabs]
    with WPR() as wpr:
        for vname in args.variants:
            profile = run_profile(vname, "mi")
            with launch(vname, profile, extra=wpr.switches(), tag="mi") as b:
                time.sleep(8)
                tabs, info = load_tabs(b, urls)
                tab_switches(b, tabs, len(tabs))
                detach_all(b, tabs)
                time.sleep(args.wait)
                b.cdp.send("Tracing.start", transferMode="ReturnAsStream", traceConfig={
                    "includedCategories": ["disabled-by-default-memory-infra"],
                    "memoryDumpConfig": {"triggers": [], "allowed_dump_modes": ["detailed", "background", "light"]}})
                time.sleep(1)
                dump = b.cdp.send("Tracing.requestMemoryDump", deterministic=True, levelOfDetail="detailed", timeout=120)
                b.cdp.send("Tracing.end")
                ev = b.cdp.wait_event(lambda e: e.get("method") == "Tracing.tracingComplete", timeout=120)
                handle = ev["params"]["stream"]
                chunks = []
                while True:
                    rr = b.cdp.send("IO.read", handle=handle, size=1 << 20)
                    chunks.append(base64.b64decode(rr["data"]) if rr.get("base64Encoded") else rr["data"].encode())
                    if rr.get("eof"):
                        break
                pids = {p["pid"]: p["kind"] for p in b.owned()}
                fg = b.cdp.send("Target.getTargets")["targetInfos"]
            cleanup_profile(profile)
            trace = json.loads(b"".join(chunks))
            events = trace["traceEvents"] if isinstance(trace, dict) else trace
            procs = {}
            for e in events:
                if e.get("ph") != "v":
                    continue
                allocs = (e.get("args", {}).get("dumps", {}) or {}).get("allocators", {})
                top = {}
                for name, a in allocs.items():
                    root = name.split("/")[0]
                    size = a.get("attrs", {}).get("size", {}).get("value")
                    if size is not None and "/" not in name:
                        top[root] = round(int(size, 16) / 2**20, 1)
                if top:
                    procs[e["pid"]] = {"kind": pids.get(e["pid"], "?"), "allocators_mb": dict(sorted(top.items(), key=lambda kv: -kv[1]))}
            out = {"variant": vname, "wait_s": args.wait, "tabs": args.tabs, "dump_ok": dump.get("success"),
                   "processes": procs, "targets": [t["url"] for t in fg if t["type"] == "page"], **meta(vname)}
            path = hb.RESULTS / TAG / "meminfra" / f"{time.strftime('%Y%m%d-%H%M%S')}-{vname}.json"
            hb.save_json(path, out)
            rend = [p for p in procs.values() if p["kind"] == "renderer"]
            log(f"meminfra {vname}: {len(procs)} processes dumped, {len(rend)} renderers -> {path.name}")
            for p in sorted(rend, key=lambda p: -sum(p["allocators_mb"].values()))[:3]:
                log("   renderer", dict(list(p["allocators_mb"].items())[:8]))


# --- council item 14a: what the new tab glow's WebGL context costs ---------------------------
def gpu_mb(b, samples=3):
    vals = []
    for k in range(samples):
        if k:
            time.sleep(1)
        vals.append(sum(p["footprint"] for p in b.owned() if p["kind"] == "gpu") / 2**20)
    return round(hb.med(vals), 1)


def cmd_glowcost(args):
    """Only the new tab page open. GPU process footprint before any input, then ~20 mouse
    moves over the page (glow.js starts its WebGL context on the first pointer move), then
    GPU footprint 3 s and 15 s later (the glow goes idle again after a few seconds)."""
    for i, vname in rounds(args.variants, args.runs, args.seed):
        h = gate(args)
        profile = run_profile(vname, f"gc{i}")
        with launch(vname, profile, tag=f"gc{i}") as b:
            time.sleep(args.settle)
            v = variant(vname)
            applied = apply_settings_prefs(b, v.get("settings_prefs"), v.get("settings_merge"))
            s_ = b.attach(b.pages()[0]["targetId"])
            if applied or v.get("reduced_motion"):
                if v.get("reduced_motion"):   # this page only, before it loads again
                    b.cdp.send("Emulation.setEmulatedMedia", session=s_,
                               features=[{"name": "prefers-reduced-motion", "value": "reduce"}])
                b.cdp.send("Page.reload", session=s_)
                wait_ready(b, s_, 20)
                time.sleep(args.settle)
            if v.get("inject_css"):   # after navigation, like the ntpfix2 CSS experiments
                b.cdp.js(s_, "(() => { const st = document.createElement('style'); st.id = 'helm-bench-css';"
                             f" st.textContent = {json.dumps(v['inject_css'])}; document.head.append(st); return 1; }})()")
                time.sleep(3)
            page_state = b.cdp.js(s_, "({bg: document.body.dataset.bg || null, css: !!document.getElementById('helm-bench-css'), "
                                      "reduced: matchMedia('(prefers-reduced-motion: reduce)').matches})")
            gl_q = "(() => { const c = document.querySelector('canvas'); return c ? {gl: c.dataset.gl ?? null, w: c.width, h: c.height} : null; })()"
            before = gpu_mb(b)
            gl_before = b.cdp.js(s_, gl_q)
            for k in range(20):
                b.cdp.send("Input.dispatchMouseEvent", session=s_, type="mouseMoved",
                           x=200 + k * 40, y=300 + (k % 5) * 30)
                time.sleep(0.05)
            time.sleep(3)
            at3 = gpu_mb(b)
            gl_after = b.cdp.js(s_, gl_q)
            time.sleep(12)
            at15 = gpu_mb(b)
            r = {"round": i, "gl_before": gl_before, "gl_after": gl_after, "settings": applied, "page": page_state,
                 "host_before": h, "host_after": host(), **meta(vname, b)}
        cleanup_profile(profile)
        r["metrics"] = {"gpu_mb_before": before, "gpu_mb_3s_after_pointer": at3, "gpu_mb_15s_after_pointer": at15,
                        "gpu_mb_delta_3s": round(at3 - before, 1), "gpu_mb_delta_15s": round(at15 - before, 1)}
        save("glowcost", vname, r)
        m = r["metrics"]
        log(f"glowcost {vname} #{i}: GPU {before} -> {at3} (+3 s) -> {at15} MB (+15 s); canvas {gl_before} -> {gl_after}")


# --- page load -----------------------------------------------------------------------------
def cmd_pageload(args):
    sites = SITES["sites"][:args.sites]
    with WPR() as wpr:
        for i, vname in rounds(args.variants, args.runs, args.seed):
            h = gate(args)
            profile = run_profile(vname, f"pl{i}")
            loads = []
            with launch(vname, profile, extra=wpr.switches(), tag=f"pl{i}") as b:
                time.sleep(8)
                # Warm-up navigation (discarded): the session's first navigation pays
                # one-off costs that shouldn't land on whichever site is first.
                tid = b.cdp.send("Target.createTarget", url="about:blank")["targetId"]
                s = b.attach(tid)
                b.cdp.send("Page.navigate", session=s, url="https://news.ycombinator.com/")
                wait_ready(b, s, 30)
                time.sleep(2)
                b.cdp.send("Target.closeTarget", targetId=tid)
                time.sleep(1)
                for site in sites:
                    for visit in ("cold", "warm"):
                        tid = b.cdp.send("Target.createTarget", url="about:blank")["targetId"]
                        s = b.attach(tid)
                        time.sleep(0.3)
                        before = b.owned()
                        b.cdp.send("Page.navigate", session=s, url=site["url"])
                        ok = wait_ready(b, s, 45)
                        time.sleep(3)
                        try:
                            pm = b.cdp.js(s, PAGE_METRICS, await_promise=True, timeout=15)
                        except (RuntimeError, TimeoutError) as e:
                            pm = {"error": str(e)}
                        pm.update(name=site["name"], visit=visit, ok=ok,
                                  cpu_ms=kinds_cpu(before, b.owned()))
                        loads.append(pm)
                        b.cdp.send("Target.closeTarget", targetId=tid)
                        time.sleep(0.5)
                r = {"round": i, "loads": loads, "host_before": h, "host_after": host(), **meta(vname, b)}
            cleanup_profile(profile)
            cold = [x for x in loads if x["visit"] == "cold" and x.get("load")]
            r["metrics"] = {
                "cold_load_ms_geomean": geomean([x["load"] for x in cold]),
                "cold_fcp_ms_geomean": geomean([x["fcp"] for x in cold if x.get("fcp")]),
                "cold_lcp_ms_geomean": geomean([x["lcp"] for x in cold if x.get("lcp")]),
                "cold_cpu_ms_geomean": geomean([sum(x["cpu_ms"].values()) for x in cold]),
                "cold_requests_total": sum(x.get("resources", 0) for x in cold),
                "warm_load_ms_geomean": geomean([x["load"] for x in loads
                                                 if x["visit"] == "warm" and x.get("load")]),
            }
            save("pageload", vname, r)
            m = r["metrics"]
            log(f"pageload {vname} #{i}: cold load {m['cold_load_ms_geomean']:.0f} ms, fcp {m['cold_fcp_ms_geomean']:.0f},"
                f" cpu {m['cold_cpu_ms_geomean']:.0f} ms, requests {m['cold_requests_total']}, load {h['load'][0]}")


def geomean(xs):
    import math
    xs = [x for x in xs if x and x > 0]
    return math.exp(sum(math.log(x) for x in xs) / len(xs)) if xs else None


# --- local benchmark server ------------------------------------------------------------------
class Quiet(http.server.SimpleHTTPRequestHandler):
    reports = []

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        """Byte ranges, like any real media server (needed for seekable <video>)."""
        rng = self.headers.get("Range")
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().do_GET()
        m = re.match(r"bytes=(\d*)-(\d*)", rng)
        size = os.path.getsize(path)
        start = int(m[1]) if m and m[1] else 0
        end = int(m[2]) if m and m[2] else size - 1
        end = min(end, size - 1)
        if start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.end_headers()
            return
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        with open(path, "rb") as f:
            f.seek(start)
            self.wfile.write(f.read(end - start + 1))

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        Quiet.reports.append(self.rfile.read(n).decode(errors="replace"))
        self.send_response(200)
        self.end_headers()


def serve():
    handler = lambda *a, **k: Quiet(*a, directory=str(hb.SRC), **k)  # noqa: E731
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", SERVE_PORT), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


SPEEDOMETER_DONE = "!!(globalThis.benchmarkClient && benchmarkClient._hasResults)"
SPEEDOMETER_RESULT = r"""(() => { const c = benchmarkClient;
  const scores = c._measuredValuesList.map(v => v.score);
  const suites = {};
  for (const [k, m] of Object.entries(c._metrics || {})) if (!k.includes('/') && m.mean !== undefined) suites[k] = m.mean;
  return {scores, mean: scores.reduce((a, b) => a + b, 0) / scores.length, suites}; })()"""
JETSTREAM_DONE = "!!(document.getElementById('result-summary') && document.getElementById('result-summary').classList.contains('done'))"
JETSTREAM_RESULT = r"""(() => { const s = JetStream.benchmarks.map(b => [b.name, b.score]);
  const g = Math.exp(s.reduce((a, [, v]) => a + Math.log(v), 0) / s.length);
  return {score: g, benchmarks: Object.fromEntries(s)}; })()"""


def run_browserbench(args, name, url, done, result, timeout):
    srv = serve()
    try:
        for i, vname in rounds(args.variants, args.runs, args.seed):
            h = gate(args)
            profile = run_profile(vname, f"{name}{i}")
            with launch(vname, profile, tag=f"{name}{i}") as b:
                time.sleep(8)
                tid = b.pages()[0]["targetId"]
                s = b.attach(tid)
                before = b.owned()
                t0 = time.monotonic()
                b.cdp.send("Page.navigate", session=s, url=url)
                res, loads = None, []
                while time.monotonic() - t0 < timeout:
                    time.sleep(10)
                    loads.append(os.getloadavg()[0])
                    try:
                        if b.cdp.js(s, done, timeout=20):
                            res = b.cdp.js(s, result, timeout=30)
                            break
                    except (RuntimeError, TimeoutError):
                        pass
                elapsed = time.monotonic() - t0
                cpu = kinds_cpu(before, b.owned())
                r = {"round": i, "result": res, "elapsed_s": elapsed, "cpu_ms": cpu,
                     "load_during": loads, "host_before": h, "host_after": host(), **meta(vname, b)}
            cleanup_profile(profile)
            score = (res or {}).get("mean") or (res or {}).get("score")
            r["metrics"] = {"score": score, "load_mean": sum(loads) / len(loads) if loads else None}
            save(name, vname, r)
            log(f"{name} {vname} #{i}: score {score}, {elapsed:.0f}s, mean load {r['metrics']['load_mean']}")
    finally:
        srv.shutdown()


def cmd_speedometer(args):
    run_browserbench(args, "speedometer", f"http://localhost:{SERVE_PORT}/speedometer-3.1/index.html?startAutomatically",
                     SPEEDOMETER_DONE, SPEEDOMETER_RESULT, args.timeout or 300)


def cmd_jetstream(args):
    run_browserbench(args, "jetstream", f"http://localhost:{SERVE_PORT}/jetstream-2.2/index.html?report=true",
                     JETSTREAM_DONE, JETSTREAM_RESULT, args.timeout or 600)


# --- idle with only the new tab page ------------------------------------------------------------
def cmd_idle(args):
    for i, vname in rounds(args.variants, args.runs, args.seed):
        h = gate(args)
        profile = run_profile(vname, f"id{i}")
        with launch(vname, profile, tag=f"id{i}") as b:
            time.sleep(args.settle)
            pages = [(p["url"], p["title"]) for p in b.pages()]
            before = b.owned()
            time.sleep(args.idle)
            idle = window_delta(before, b.owned(), args.idle)
            mem = memory_snapshot(b)
            r = {"round": i, "pages": pages, "idle": idle, "memory": mem,
                 "host_before": h, "host_after": host(), **meta(vname, b)}
        cleanup_profile(profile)
        r["metrics"] = {"idle_cpu_pct": idle["rate"]["cpu_pct"],
                        "idle_wakeups_per_s": idle["rate"]["wakeups_per_s"],
                        "idle_power_mw": idle["rate"]["power_mw"],
                        "memory_mb": mem["bytes"] / 2**20,
                        "processes": sum(mem["counts"].values())}
        save("idle-ntp", vname, r)
        m = r["metrics"]
        log(f"idle-ntp {vname} #{i}: {m['idle_cpu_pct']:.2f}% cpu, {m['idle_wakeups_per_s']:.1f} wk/s, "
            f"{m['idle_power_mw']:.1f} mW, {m['memory_mb']:.0f} MB, {pages}, load {h['load'][0]}")


# --- recording ---------------------------------------------------------------------------------
def cmd_record(args):
    out = Path(args.archive) if args.archive else ARCHIVE
    if out.exists() and not args.force:
        raise SystemExit(f"{out} exists; --force to re-record")
    sites = [s for s in SITES[args.list] if not args.only or s["name"] in args.only]
    with WPR("record", archive=out) as wpr:
        profile = run_profile(args.variant, "record")
        with launch(args.variant, profile, extra=wpr.switches(), tag="record") as b:
            time.sleep(8)
            for rep in range(args.passes):
                for site in sites:
                    tid = b.cdp.send("Target.createTarget", url="about:blank")["targetId"]
                    s = b.attach(tid)
                    try:
                        b.cdp.send("Page.navigate", session=s, url=site["url"], timeout=90)
                    except (RuntimeError, TimeoutError) as e:
                        log(f"record {site['name']}: navigate failed ({e}); skipped")
                        b.cdp.send("Target.closeTarget", targetId=tid)
                        continue
                    ok = wait_ready(b, s, 60)
                    time.sleep(6)
                    try:
                        pm = b.cdp.js(s, PAGE_METRICS, await_promise=True, timeout=15)
                    except (RuntimeError, TimeoutError) as e:
                        pm = {"error": str(e)}
                    log(f"record pass {rep} {site['name']}: ok={ok} title={pm.get('title')!r} "
                        f"status={pm.get('status')} text={pm.get('textLength')} res={pm.get('resources')}")
                    b.cdp.send("Target.closeTarget", targetId=tid)
        cleanup_profile(profile)
    log(f"archive: {out} ({out.stat().st_size / 2**20:.1f} MB)")


class SkipRun(Exception):
    pass


def cmd_sharedebug(args):
    """RAM flag run 4c: DevTools on tabs that already share a renderer (Sol's condition).

    A (a Wikipedia page) opens from the command line, B and C are handed to the running
    browser like links from another app, so all three can share one process before the
    harness creates any DevTools host. D and E open the same way. Then, as Helm's MCP agent would,
    the harness lists targets and attaches to A, B and C.
      1. B and C answer a script call within 1 s while A has the debugger enabled (not paused).
      2. A paused at a breakpoint for --pause s: how long B's and C's own timers stall, how soon
         after resume they tick again, and whether DevTools calls to B and C still answer.
      3. D (same site) opened while A's debugger is on: does it join A's process? Then after
         detaching everything and closing D, E: does it join A's process?
      4. A, B and C kept their page (marker), form text and process: no crash, no reload.
    """
    wiki = [s_["url"] for s_ in SITES["repeat"] if "wikipedia" in s_["url"]][:3]
    for i, vname in rounds(args.variants, args.runs, args.seed):
        h = gate(args)
        profile = run_profile(vname, f"sd{i}")
        r = {"round": i, "host_before": h, "urls": wiki}
        m = {}
        try:
            # B and C are background tabs; without this their 20 ms ticker would be aligned to 1 s.
            with WPR() as wpr, launch(vname, profile, urls=wiki[:1], tag=f"sd{i}",
                                      extra=wpr.switches() + ["--disable-background-timer-throttling"]) as b:
                time.sleep(8)
                open_by_handoff(b, wiki[1:], gap=args.load_wait / 2)
                time.sleep(args.settle)
                procs0 = tab_processes(b)
                pages = b.pages()   # creates DevTools hosts for every tab, as any CDP client listing tabs does
                ids = []
                same = lambda a, u: a.lower().startswith(u.lower())  # noqa: E731  (redirects change case)
                for u in wiki:
                    t = next((p_ for p_ in pages if same(p_["url"], u) and p_["targetId"] not in ids), None)
                    ids.append(t and t["targetId"])
                if None in ids:
                    log(f"sharedebug {vname} #{i}: tabs missing: {ids}")
                    r.update(error="tabs missing", pages=pages, **meta(vname, b))
                    raise SkipRun
                A, B, C = ids
                wiki_procs = [p_["process"] for p_ in procs0 or [] if any(same(p_["url"], u) for u in wiki)]
                P = wiki_procs[0] if wiki_procs and len(set(wiki_procs)) == 1 else None
                m["shared_at_start"] = int(P is not None)
                m["wiki_processes_at_start"] = len(set(wiki_procs))
                r["procs_start"] = procs0
                for t in (B, C, A):   # each visible once, so Helm's freezing leaves them running
                    b.cdp.send("Target.activateTarget", targetId=t)
                    time.sleep(1.5)
                sA, sB, sC = (b.attach(t) for t in (A, B, C))
                marks = {}
                for name, s_ in (("A", sA), ("B", sB), ("C", sC)):
                    marks[name] = b.cdp.js(s_, """(() => {
                      window.__helmMark = Math.random().toString(36).slice(2);
                      const i = document.createElement('input'); i.id = 'helm-sd'; document.body.prepend(i);
                      i.value = 'kept-' + window.__helmMark; return window.__helmMark; })()""")

                def rtt(s_, n=5):
                    out = []
                    for _ in range(n):
                        t0 = time.monotonic()
                        b.cdp.js(s_, "1", timeout=10, retry=False)
                        out.append((time.monotonic() - t0) * 1000)
                        time.sleep(0.2)
                    return out
                # 1. debugger on A, not paused
                base = rtt(sB) + rtt(sC)
                b.cdp.send("Debugger.enable", session=sA)
                att = rtt(sB) + rtt(sC)
                m["t1_rtt_before_ms_max"] = round(max(base), 1)
                m["t1_rtt_attached_ms_max"] = round(max(att), 1)
                m["t1_pass"] = int(max(att) < 1000)
                # 2. A paused at a breakpoint. Blink pauses every page in the renderer while one
                # is paused (ScopedPagePauser), but keeps answering DevTools, so the stall is read
                # from timer ticks inside B and C, not from CDP round trips. Page clocks are
                # timeOrigin + now (real time; WPR's deterministic.js only fakes Date).
                ticker = """(() => { window.__helmTicks = []; clearInterval(window.__helmT);
                  window.__helmT = setInterval(() => { const t = performance.timeOrigin + performance.now();
                    if (window.__helmTicks.length < 5000) window.__helmTicks.push(t); }, 20); return 1; })()"""
                now_js = "performance.timeOrigin + performance.now()"
                for s_ in (sB, sC):
                    b.cdp.js(s_, ticker)
                b.cdp.js(sA, "window.__helmTick = setInterval(() => { window.__helmN = (window.__helmN || 0) + 1 }, 50); 1")
                time.sleep(1.0)
                b.cdp.drain()
                b.cdp.send("Debugger.pause", session=sA)
                cur_a = b.cdp.alias.get(sA, sA)
                try:
                    b.cdp.wait_event(lambda e: e.get("method") == "Debugger.paused" and e.get("sessionId") == cur_a,
                                     timeout=10)
                    paused = True
                except TimeoutError:
                    paused = False
                t_pause = b.cdp.js(sA, now_js, timeout=10)   # evaluates fine while paused
                cdp_ms = {}
                for n, s_ in (("B", sB), ("C", sC)):   # what an agent talking to B or C would see
                    t0 = time.monotonic()
                    try:
                        b.cdp.js(s_, "1", timeout=10, retry=False)
                        cdp_ms[n] = round((time.monotonic() - t0) * 1000, 1)
                    except Exception as e:
                        cdp_ms[n] = repr(e)
                time.sleep(args.pause)
                b.cdp.send("Debugger.resume", session=sA)
                t_resume = b.cdp.js(sA, now_js, timeout=10)
                time.sleep(1.5)
                b.cdp.js(sA, "clearInterval(window.__helmTick); 1")
                t2 = {"paused": paused, "pause_ms": round(t_resume - t_pause), "cdp_answer_during_pause_ms": cdp_ms}
                stalls, recov, base = [], [], []
                for n, s_ in (("B", sB), ("C", sC)):
                    ticks = b.cdp.js(s_, "clearInterval(window.__helmT); window.__helmTicks", timeout=10) or []
                    gaps = [(x, y) for x, y in zip(ticks, ticks[1:])]
                    before = [y - x for x, y in gaps if y < t_pause]
                    over = [y - x for x, y in gaps if x < t_resume and y > t_pause]
                    after = [y for y in ticks if y >= t_resume]
                    t2[n] = {"ticks": len(ticks), "max_gap_before_ms": round(max(before), 1) if before else None,
                             "max_gap_over_pause_ms": round(max(over), 1) if over else None,
                             "first_tick_after_resume_ms": round(after[0] - t_resume, 1) if after else None}
                    base.append(t2[n]["max_gap_before_ms"] or 0)
                    stalls.append(t2[n]["max_gap_over_pause_ms"] or 0)
                    recov.append(t2[n]["first_tick_after_resume_ms"] if after else 1e9)
                r["t2_raw"] = t2
                m["t2_paused"] = int(paused)
                m["t2_pause_ms"] = t2["pause_ms"]
                m["t2_tick_gap_before_ms"] = round(max(base), 1)
                m["t2_stall_ms"] = round(max(stalls))
                m["t2_recovery_ms"] = round(max(recov), 1)
                m["t2_cdp_answer_ms"] = max((v for v in cdp_ms.values() if isinstance(v, float)), default=None)
                m["t2_pass"] = int(paused and max(recov) < 1000)
                # 3a. D opens while A's debugger is on
                open_by_handoff(b, [wiki[0] + "#helm-d"], gap=args.load_wait)
                pd = tab_processes(b) or []
                proc_d = next((p_["process"] for p_ in pd if p_["url"].endswith("#helm-d")), None)
                m["t3a_d_joined_a"] = int(P is not None and proc_d == P)
                # 3b. everything detached, D closed, then E. Chromium prefers a foreground
                # process among eligible ones (FindReusableProcessHostForSiteInstance), and D's
                # was the visible tab, so with D open E went to D whatever A's state was. With D
                # gone, A's process is the only same-site candidate: E joins it only if a
                # detached debugger no longer blocks reuse.
                b.cdp.send("Debugger.disable", session=sA)
                for s_ in (sA, sB, sC):
                    b.cdp.send("Target.detachFromTarget", sessionId=b.cdp.alias.get(s_, s_))
                d_tab = next((p_["targetId"] for p_ in b.pages() if p_["url"].endswith("#helm-d")), None)
                if d_tab:
                    b.cdp.send("Target.closeTarget", targetId=d_tab)
                    time.sleep(2)
                r["d_closed"] = bool(d_tab)
                open_by_handoff(b, [wiki[1] + "#helm-e"], gap=args.load_wait)
                pe = tab_processes(b) or []
                proc_e = next((p_["process"] for p_ in pe if p_["url"].endswith("#helm-e")), None)
                m["t3b_e_joined_a"] = int(P is not None and proc_e == P)
                m["t3b_e_joined_d"] = int(proc_d is not None and proc_e == proc_d)
                r["procs_end"] = pe
                # 4. A, B and C intact
                intact = {}
                alive = {p_["targetId"] for p_ in b.pages()}
                for name, t in (("A", A), ("B", B), ("C", C)):
                    if t not in alive:
                        intact[name] = "gone"
                        continue
                    b.cdp.send("Target.activateTarget", targetId=t)
                    time.sleep(1)
                    s_ = b.attach(t)
                    try:
                        got = b.cdp.js(s_, "[window.__helmMark || null, (document.getElementById('helm-sd') || {}).value || null]",
                                       timeout=10)
                        intact[name] = "ok" if got == [marks[name], "kept-" + marks[name]] else f"changed {got}"
                    except Exception as e:
                        intact[name] = repr(e)
                same_proc = [p_["process"] for p_ in pe if any(p_["url"] == q["url"] for q in procs0 or [])]
                r["t4_raw"] = intact
                m["t4_pass"] = int(all(v == "ok" for v in intact.values())
                                   and (P is None or all(x == P for x in same_proc)))
                r.update(host_after=host(), **meta(vname, b))
        except SkipRun:
            pass
        cleanup_profile(profile)
        r["metrics"] = m
        save("sharedebug", vname, r)
        log(f"sharedebug {vname} #{i}: shared {m.get('shared_at_start')} ({m.get('wiki_processes_at_start')} proc), "
            f"t1 {m.get('t1_rtt_attached_ms_max')} ms pass {m.get('t1_pass')}, t2 paused {m.get('t2_paused')} "
            f"stall {m.get('t2_stall_ms')} ms (ticks {m.get('t2_tick_gap_before_ms')} ms before) recovery {m.get('t2_recovery_ms')} ms cdp {m.get('t2_cdp_answer_ms')} ms, t3a D joined A {m.get('t3a_d_joined_a')}, "
            f"t3b E joined A {m.get('t3b_e_joined_a')} / D {m.get('t3b_e_joined_d')}, t4 {r.get('t4_raw')}, "
            f"reconnects {r.get('cdp_reconnects')}")


def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)

    def common(sp, runs=5):
        sp.add_argument("--variants", nargs="+", default=["helium", "helm"])
        sp.add_argument("--runs", type=int, default=runs)
        sp.add_argument("--seed", type=int, default=int(time.time()))
        sp.add_argument("--max-load", type=float, default=None)
        sp.add_argument("--max-wait", type=int, default=900)
        sp.add_argument("--tag", default="adhoc", help="campaign name: results/speed/<tag>/")
        sp.add_argument("--wait-screen", type=int, default=12 * 3600,
                        help="seconds to wait for the screen to be unlocked and awake")
        sp.add_argument("--wait-build", type=int, default=0,
                        help="seconds to wait for another chat's build to finish before each run")
        return sp

    t = sub.add_parser("template")
    t.add_argument("variants", nargs="+")
    t.add_argument("--settle", type=int, default=90)
    t.add_argument("--selfie-timeout", type=int, default=600)
    r = sub.add_parser("record")
    r.add_argument("--variant", default="helium")
    r.add_argument("--passes", type=int, default=2)
    r.add_argument("--force", action="store_true")
    r.add_argument("--only", nargs="+", help="site names to record")
    r.add_argument("--archive", help="output archive (default: the main one)")
    r.add_argument("--list", default="sites", help="sites.json list to record (sites or repeat)")
    common(sub.add_parser("firstrun"), runs=4)
    s = common(sub.add_parser("startup"), runs=15)
    s.add_argument("--mode", choices=["warm", "cold"], default="warm")
    s.add_argument("--gap", type=float, default=2)
    co = common(sub.add_parser("castoff"), runs=5)
    co.add_argument("--pause", type=float, default=1.0, help="seconds on the Cast off step before the click")
    co.add_argument("--timeout", type=float, default=20)
    ns = common(sub.add_parser("ntpsettle"), runs=4)
    ns.add_argument("--opens", type=int, default=8)
    ns.add_argument("--wait", type=float, default=2.5, help="seconds after load before reading")
    ns.add_argument("--settle", type=int, default=20)
    ns.add_argument("--gap", type=float, default=1.5)
    n = common(sub.add_parser("newtab"), runs=4)
    n.add_argument("--tabs", type=int, default=12)
    n.add_argument("--settle", type=int, default=20)
    n.add_argument("--gap", type=float, default=1.5)
    se = common(sub.add_parser("session"), runs=3)
    se.add_argument("--tabs", type=int, default=10)
    se.add_argument("--settle", type=int, default=60)
    se.add_argument("--idle", type=int, default=120)
    se.add_argument("--switches", type=int, default=30)
    li = common(sub.add_parser("longidle"), runs=4)
    li.add_argument("--tabs", type=int, default=10)
    li.add_argument("--early", type=int, default=60, help="seconds after the last visit")
    li.add_argument("--late", type=int, default=360)
    li.add_argument("--window", type=int, default=120)
    sd = common(sub.add_parser("sharedebug"), runs=3)
    sd.add_argument("--settle", type=int, default=15, help="seconds for A, B and C to finish loading")
    sd.add_argument("--pause", type=float, default=3, help="seconds A stays paused at the breakpoint")
    sd.add_argument("--load-wait", type=float, default=10, help="seconds for D and E to load")
    lm = common(sub.add_parser("longmem"), runs=1)
    lm.add_argument("--tabs", type=int, default=30)
    lm.add_argument("--minutes", type=float, default=70)
    lm.add_argument("--every", type=float, default=5)
    lm.add_argument("--at", type=float, nargs="+", help="sample at these minutes (e.g. 1 5 15)")
    lm.add_argument("--name", help="bench name prefix (default longmem; footprint for --at runs)")
    lm.add_argument("--list", default="sites", help="sites.json list: sites, or repeat (same-site tabs)")
    lm.add_argument("--open", choices=["cdp", "handoff"], default="cdp",
                    help="handoff: give each URL to the running browser like a link from another app, "
                         "so the tabs have no DevTools host and can share processes")
    hr = common(sub.add_parser("headroom"), runs=2)
    hr.add_argument("--tabs", type=int, default=30)
    hr.add_argument("--gib", type=float, default=14)
    hr.add_argument("--passes", type=int, default=6)
    hr.add_argument("--gap", type=float, default=5, help="seconds between model passes")
    hr.add_argument("--hold", type=float, default=20, help="seconds to keep the model after its passes")
    hr.add_argument("--settle", type=int, default=60)
    hr.add_argument("--sample", type=float, default=5)
    hr.add_argument("--after", type=float, default=30, help="seconds to watch the browser after the model exits")
    hr.add_argument("--max-swap-gb", type=float, default=10)
    hr.add_argument("--grow", type=float, default=0,
                    help="grow mode: add the model in steps of this many GiB until it stops fitting")
    hr.add_argument("--grow-start", type=float, default=1)
    hr.add_argument("--min-free", type=int, default=0,
                    help="before each arm, wait until macOS reports at least this %% of memory free")
    hr.add_argument("--free-wait", type=int, default=1200)
    hr.add_argument("--max-compressor-gb", type=float, default=0,
                    help="skip an arm if macOS's compressor still occupies more than this after --free-wait")
    hr.add_argument("--grow-max", type=float, default=22)
    hr.add_argument("--grow-slow", type=float, default=3.0,
                    help="a pass slower than this times the best per-GiB pass means it no longer fits")
    hr.add_argument("--timeout", type=float, default=900)
    hr.add_argument("--settle-after-prefs", type=float, default=15,
                    help="seconds between turning on a runtime mode (e.g. AI mode) and starting the model")
    rc = common(sub.add_parser("returncost"), runs=3)
    rc.add_argument("--tabs", type=int, default=4)
    rc.add_argument("--action", choices=["discard", "urgent", "external", "freeze", "none"], default="discard",
                    help="discard = PROACTIVE (Memory Saver's reason), urgent = critical memory pressure, "
                         "external = chrome.tabs.discard")
    rc.add_argument("--wait", type=float, default=5, help="seconds hidden before the action")
    nc = common(sub.add_parser("navchain"), runs=3)
    nc.add_argument("--away", type=int, default=200, help="seconds the chain tab spends in the background")
    nc.add_argument("--backs", type=int, default=3)
    mi = common(sub.add_parser("meminfra"), runs=1)
    mi.add_argument("--tabs", type=int, default=10)
    mi.add_argument("--wait", type=int, default=360)
    gc = common(sub.add_parser("glowcost"), runs=4)
    gc.add_argument("--settle", type=int, default=20)
    pl = common(sub.add_parser("pageload"), runs=4)
    pl.add_argument("--sites", type=int, default=10)
    common(sub.add_parser("speedometer"), runs=3).add_argument("--timeout", type=int)
    common(sub.add_parser("jetstream"), runs=3).add_argument("--timeout", type=int)
    i = common(sub.add_parser("idle"), runs=4)
    i.add_argument("--settle", type=int, default=30)
    i.add_argument("--idle", type=int, default=120)
    args = p.parse_args()
    global TAG
    TAG = getattr(args, "tag", "adhoc")
    with bench_marker(args):
        globals()["cmd_" + args.cmd](args)


# Benchmarks whose numbers are timings (CPU contention changes them), vs memory ones.
TIMING_BENCHES = {"startup", "newtab", "session", "pageload", "speedometer", "jetstream", "idle",
                  "longidle", "navchain", "returncost", "firstrun", "glowcost", "headroom", "ntpsettle", "castoff",
                  "sharedebug"}
MARKER_DIR = Path.home() / "Developer/helm-scratch.noindex/speed/bench.active"


class bench_marker:
    """While a benchmark runs, ~/Developer/helm-scratch.noindex/speed/bench.active/<pid>.json says
    so (bench, timing yes/no, since). Other chats' build gates can check it instead of parsing logs."""
    def __init__(self, args):
        self.args, self.path = args, MARKER_DIR / f"{os.getpid()}.json"

    def __enter__(self):
        if self.args.cmd in ("template", "record"):
            return self
        MARKER_DIR.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps({
            "pid": os.getpid(), "bench": self.args.cmd, "timing": self.args.cmd in TIMING_BENCHES,
            "tag": getattr(self.args, "tag", None), "variants": getattr(self.args, "variants", None),
            "since": time.strftime("%F %T")}) + "\n")
        return self

    def __exit__(self, *exc):
        self.path.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
