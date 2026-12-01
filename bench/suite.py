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
    urls = [s["url"] for s in SITES["sites"]][:args.tabs]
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
                tabs, info = load_tabs(r["b"], urls)
                tab_switches(r["b"], tabs, len(tabs))
                # Chrome never discards a tab with a DevTools session attached ("Tab is
                # currently using DevTools"), so let go of every tab before the wait.
                detach_all(r["b"], tabs)
                r.update(info=info, t_last=time.monotonic(), samples=[])
            t_start = time.monotonic()
            while True:
                minute = (time.monotonic() - t_start) / 60
                for vname, r in runs.items():
                    mem = memory_snapshot(r["b"], samples=1)
                    r["samples"].append({"minute": round(minute, 2), "mb": mem["bytes"] / 2**20,
                                         "counts": mem["counts"], "pressure": mem["pressure"]})
                log(f"longmem{args.tabs} #{i} min {minute:.0f}: " +
                    ", ".join(f"{v} {r['samples'][-1]['mb']:.0f} MB "
                              f"({r['samples'][-1]['counts'].get('renderer', 0)} renderers)" for v, r in runs.items()))
                if minute >= args.minutes:
                    break
                time.sleep(args.every * 60)
            for vname, r in runs.items():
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
                       **meta(vname, r["b"])}
                res["metrics"] = {
                    "start_memory_mb": s0, "end_memory_mb": s1,
                    "discarded_tabs": sum(1 for t in (states or []) if t.get("state") == DISCARDED),
                    "frozen_tabs": sum(1 for t in (states or []) if t.get("state") == FROZEN)}
                save(f"longmem{args.tabs}", vname, res)
                log(f"longmem{args.tabs} {vname} #{i}: {s0:.0f} -> {s1:.0f} MB, "
                    f"states {[t.get('state') for t in (states or [])]}")
        for r in runs.values():
            cleanup_profile(r["profile"])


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
                     SPEEDOMETER_DONE, SPEEDOMETER_RESULT, args.timeout or 1500)


def cmd_jetstream(args):
    run_browserbench(args, "jetstream", f"http://localhost:{SERVE_PORT}/jetstream-2.2/index.html?report=true",
                     JETSTREAM_DONE, JETSTREAM_RESULT, args.timeout or 2400)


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
    sites = [s for s in SITES["sites"] if not args.only or s["name"] in args.only]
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
    common(sub.add_parser("firstrun"), runs=4)
    s = common(sub.add_parser("startup"), runs=15)
    s.add_argument("--mode", choices=["warm", "cold"], default="warm")
    s.add_argument("--gap", type=float, default=2)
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
    lm = common(sub.add_parser("longmem"), runs=1)
    lm.add_argument("--tabs", type=int, default=30)
    lm.add_argument("--minutes", type=float, default=70)
    lm.add_argument("--every", type=float, default=5)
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
    globals()["cmd_" + args.cmd](args)


if __name__ == "__main__":
    main()
