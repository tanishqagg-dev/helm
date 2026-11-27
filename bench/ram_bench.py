#!/usr/bin/env python3
"""Helm memory/speed benchmark for Helium on macOS.

Launches an isolated Helium instance per run (fresh --user-data-dir under
bench/tmp, its own --remote-debugging-port), loads 10 public pages in 10 tabs,
settles, and measures the summed phys_footprint of every process in that
instance only. Never touches other Helium instances.
"""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
import copy
import ctypes as C
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import random
import re
import shutil
import signal
import socket
import statistics
import subprocess
import tempfile
import time
from urllib.parse import urlparse
from urllib.request import build_opener, ProxyHandler

import websocket

ROOT = Path(__file__).resolve().parent
RESULTS = ROOT / "results"
TMP = ROOT / "tmp.nosync"  # iCloud Drive syncs ~/Documents; ".nosync" opts this folder out
BINARY = Path("/Applications/Helium.app/Contents/MacOS/Helium")
FRAMEWORK = BINARY.parents[1] / "Frameworks/Helium Framework.framework/Helium Framework"
SPEEDOMETER = "https://browserbench.org/Speedometer3.1/"
UBLOCK_ID = "blockjmkbacgjkknlgpkjjiijinjdanf"
WINDOW = "--window-size=1440,950"

# name -> (url, required host suffix of the final URL, regex the title must match)
# Stack Overflow (Cloudflare 403 challenge) and Amazon (503) were dropped after the pilot.
PAGES = {
    "wikipedia": ("https://en.wikipedia.org/wiki/History_of_the_Internet", "wikipedia.org", r"internet"),
    "github": ("https://github.com/torvalds/linux", "github.com", r"torvalds/linux"),
    "youtube": ("https://www.youtube.com/watch?v=jNQXAC9IVRw", "youtube.com", r"zoo"),
    "reddit": ("https://www.reddit.com/r/programming/", "reddit.com", r"programming"),
    "guardian": ("https://www.theguardian.com/international", "theguardian.com", r"guardian"),
    "python": ("https://docs.python.org/3/library/asyncio.html", "python.org", r"asyncio"),
    "mdn": ("https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array",
            "mozilla.org", r"array"),
    "bsky": ("https://bsky.app/profile/bsky.app", "bsky.app", r"bsky\.app|bluesky"),
    "maps": ("https://www.google.com/maps", "google.com", r"google maps"),
    "news": ("https://apnews.com/", "apnews.com", r"ap news|associated press"),
}
CHALLENGE = re.compile(
    r"just a moment|attention required|access denied|are you a robot|captcha|"
    r"verify (you are|that you're) (a )?human|unusual traffic|something went wrong|"
    r"request (was )?blocked|forbidden|pardon our interruption|robot or human|"
    r"security check|checking your browser|enable javascript and cookies|"
    r"too many requests|service unavailable|bad gateway|page not found|"
    r"before you continue|consent", re.I)
CHALLENGE_URL = re.compile(r"challenge|jsc_token|captcha|__cf_chl", re.I)
BASE_PREFS = {"helium": {"completed_onboarding": True}}
# Unlocks chrome://discards (Helium hides internal debug pages by default). UI-only switch.
BASE_LOCAL_STATE = {"internal_only_uis_enabled": True}
HTTP = build_opener(ProxyHandler({}))


# SDK sys/resource.h: UUID followed by 35 uint64_t fields in rusage_info_v4.
class RUsageV4(C.Structure):
    _fields_ = [
        ("uuid", C.c_ubyte * 16),
        ("prior_fields", C.c_uint64 * 7),
        ("phys_footprint", C.c_uint64),
        ("start_abstime", C.c_uint64),
        ("remaining_fields", C.c_uint64 * 26),
    ]


RUSAGE = C.CDLL("/usr/lib/libproc.dylib", use_errno=True).proc_pid_rusage
RUSAGE.argtypes = (C.c_int, C.c_int, C.POINTER(RUsageV4))
RUSAGE.restype = C.c_int


def rusage(pid):
    usage = RUsageV4()
    return usage if RUSAGE(pid, 4, C.byref(usage)) == 0 else None  # RUSAGE_INFO_V4


def shell(*args):
    return subprocess.check_output(args, text=True).strip()


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def deep_merge(base, extra):
    out = copy.deepcopy(base)
    for key, value in (extra or {}).items():
        if isinstance(value, dict) and isinstance(out.get(key), dict):
            out[key] = deep_merge(out[key], value)
        else:
            out[key] = copy.deepcopy(value)
    return out


def process_rows():
    rows = []
    for line in shell("ps", "-axww", "-o", "pid=,ppid=,pgid=,command=").splitlines():
        pid, parent, group, command = line.split(maxsplit=3)
        rows.append((int(pid), int(parent), int(group), command))
    return rows


def process_kind(pid, root, command):
    if pid == root:
        return "browser"
    if "crashpad_handler" in command:
        return "crashpad"
    kind = re.search(r"(?:^| )--type=([^ ]+)", command)
    if kind and kind[1] == "renderer":
        if re.search(r"(?:^| )--extension-process(?: |$)", command):
            return "extension"
        return "renderer"
    if kind and kind[1] == "gpu-process":
        return "gpu"
    if kind and kind[1] == "utility":
        return "utility"
    return "other"


def utility_subtype(command):
    match = re.search(r"--utility-sub-type=([^ ]+)", command)
    return match[1] if match else None


class CDP:
    def __init__(self, url, timeout=22):
        self.ws = websocket.create_connection(url, timeout=timeout, suppress_origin=True)
        self.last_id = 0

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.ws.close(timeout=0)

    def call(self, method, **params):
        self.last_id += 1
        self.ws.send(json.dumps({"id": self.last_id, "method": method, "params": params}))
        while True:
            message = json.loads(self.ws.recv())
            if message.get("id") == self.last_id:
                if "error" in message:
                    raise RuntimeError(f"{method}: {message['error']}")
                return message.get("result", {})

    def js(self, expression, await_promise=False):
        result = self.call("Runtime.evaluate", expression=expression, returnByValue=True,
                           awaitPromise=await_promise)
        if "exceptionDetails" in result:
            details = result["exceptionDetails"]
            text = details.get("exception", {}).get("description") or details.get("text")
            raise RuntimeError(text or "JavaScript exception")
        return result.get("result", {}).get("value")


class Browser:
    def __init__(self, switches, log, prefs=None, local_state=None, profile=None):
        # profile: reuse a caller-owned directory (for relaunch probes); the caller deletes it.
        self.fixed_profile = profile
        self.switches = switches
        self.log = log
        self.prefs = deep_merge(BASE_PREFS, prefs)
        self.local_state = deep_merge(BASE_LOCAL_STATE, local_state)
        self.proc = None
        self.seen = {}

    def __enter__(self):
        if self.fixed_profile:
            self.temp = None
            self.profile = Path(self.fixed_profile)
        else:
            self.temp = tempfile.TemporaryDirectory(prefix="profile-", dir=TMP)
            self.profile = Path(self.temp.name)
        default = self.profile / "Default"
        if not default.exists():
            default.mkdir(parents=True)
            (default / "Preferences").write_text(json.dumps(self.prefs))
            (self.profile / "Local State").write_text(json.dumps(self.local_state))
        try:
            with socket.socket() as sock:
                sock.bind(("127.0.0.1", 0))
                port = sock.getsockname()[1]
            self.root_url = f"http://127.0.0.1:{port}"
            self.args = [str(BINARY), f"--user-data-dir={self.profile}",
                         f"--remote-debugging-port={port}", WINDOW, *self.switches, "about:blank"]
            with self.log.open("w") as log:
                self.proc = subprocess.Popen(
                    self.args, start_new_session=True, stdout=log, stderr=log,
                    env={**os.environ, "TMPDIR": str(TMP) + "/"}, cwd=ROOT,
                )
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                if self.proc.poll() is not None:
                    raise RuntimeError(f"Helium exited with {self.proc.returncode}; see {self.log}")
                try:
                    version = self.get("/json/version")
                    # Cleanup must never send Browser.close to an unowned endpoint.
                    if not self._owns_listening_port(port):
                        raise RuntimeError(f"CDP port {port} is not owned by our browser")
                    self.version = version
                    return self
                except OSError:
                    time.sleep(.2)
            raise RuntimeError(f"CDP startup timed out; see {self.log}")
        except BaseException:
            self.__exit__()
            raise

    def _owns_listening_port(self, port):
        query = subprocess.run(
            ["/usr/sbin/lsof", "-nP", "-a", "-p", str(self.proc.pid),
             f"-iTCP:{port}", "-sTCP:LISTEN", "-Fp"],
            capture_output=True, text=True,
        )
        return f"p{self.proc.pid}" in query.stdout.splitlines()

    def get(self, path):
        with HTTP.open(self.root_url + path, timeout=3) as response:
            return json.load(response)

    def browser_cdp(self):
        return CDP(self.version["webSocketDebuggerUrl"])

    def targets(self):
        return self.get("/json/list")

    def tabs(self):
        return {t["id"]: t for t in self.targets() if t["type"] == "page"}

    def connect(self, tab_id, timeout=22):
        return CDP(self.tabs()[tab_id]["webSocketDebuggerUrl"], timeout=timeout)

    def new_tab(self, background=True, url="about:blank"):
        with self.browser_cdp() as cdp:
            return cdp.call("Target.createTarget", url=url, background=background)["targetId"]

    def close(self, tab_id):
        with self.browser_cdp() as cdp:
            cdp.call("Target.closeTarget", targetId=tab_id)

    def activate(self, tab_id):
        with self.browser_cdp() as cdp:
            cdp.call("Target.activateTarget", targetId=tab_id)

    def owned(self, with_commands=False):
        if self.proc is None:
            return []
        root = self.proc.pid
        rows = process_rows()
        living = {root} if self.proc.poll() is None else set()
        for pid, _, _, _ in rows:
            if pid in self.seen:
                usage = rusage(pid)
                if usage and usage.start_abstime == self.seen[pid]:
                    living.add(pid)
        while True:
            expanded = {
                pid for pid, parent, group, command in rows
                if parent in living or (group == root and self.proc.poll() is None)
                or f"--user-data-dir={self.profile}" in command
                or f"--database={self.profile}/" in command
            }
            if expanded <= living:
                break
            living.update(expanded)
        owned = []
        for pid, _, _, command in rows:
            if pid not in living:
                continue
            usage = rusage(pid)
            if usage is None:
                continue
            self.seen[pid] = usage.start_abstime
            entry = {"pid": pid, "kind": process_kind(pid, root, command),
                     "bytes": usage.phys_footprint, "start_abstime": usage.start_abstime}
            sub = utility_subtype(command)
            if sub:
                entry["subtype"] = sub
            owned.append(entry)
        return owned

    def memory(self):
        processes = self.owned()
        if not any(p["kind"] == "browser" for p in processes):
            raise RuntimeError("Browser disappeared before memory sample")
        by_kind = Counter()
        for p in processes:
            by_kind[p["kind"]] += p["bytes"]
        return {"timestamp": timestamp(), "bytes": sum(p["bytes"] for p in processes),
                # macOS: 1 normal, 2 warn (Chromium: MODERATE), 4 critical. Other apps drive this.
                "system_pressure": int(shell("sysctl", "-n", "kern.memorystatus_vm_pressure_level")),
                "system_swap_used": shell("sysctl", "-n", "vm.swapusage"),
                "counts": dict(Counter(p["kind"] for p in processes)),
                "bytes_by_kind": dict(by_kind),
                "extension_bytes": by_kind.get("extension", 0),
                "processes": processes}

    def memory_median(self, samples=3, gap=2.0):
        """Median-of-N footprint snapshot, to damp single-sample GC/purge spikes."""
        taken = []
        for i in range(samples):
            if i:
                wait_alive(self, gap)
            taken.append(self.memory())
        ordered = sorted(taken, key=lambda m: m["bytes"])
        chosen = dict(ordered[len(ordered) // 2])
        chosen["sample_bytes"] = [m["bytes"] for m in taken]
        chosen["sample_pressure"] = [m["system_pressure"] for m in taken]
        return chosen

    def __exit__(self, *_):
        try:
            if self.proc is not None:
                # Capture children before requesting exit, then catch detached survivors.
                self.owned()
                if self.proc.poll() is None and hasattr(self, "version"):
                    try:
                        with self.browser_cdp() as cdp:
                            cdp.call("Browser.close")
                    except (OSError, RuntimeError, websocket.WebSocketException):
                        pass
                for sig in (signal.SIGTERM, signal.SIGKILL):
                    try:
                        self.proc.wait(timeout=4)
                    except subprocess.TimeoutExpired:
                        pass
                    for proc in self.owned():
                        usage = rusage(proc["pid"])
                        if usage and usage.start_abstime == proc["start_abstime"]:
                            try:
                                os.kill(proc["pid"], sig)
                            except ProcessLookupError:
                                pass
                self.proc.wait(timeout=5)
                deadline = time.monotonic() + 5
                while self.owned() and time.monotonic() < deadline:
                    time.sleep(.1)
                if self.owned():
                    raise RuntimeError("An owned browser process survived cleanup")
        finally:
            if self.temp:
                self.temp.cleanup()


NAV_INFO = """(() => {
  const t = performance.getEntriesByType('navigation')[0];
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  return {url: location.href, title: document.title, readyState: document.readyState,
    visibility: document.visibilityState, discarded: document.wasDiscarded,
    textLength: (document.body?.innerText || '').length,
    text: (document.body?.innerText || '').trim().slice(0, 240),
    fcp: fcp ? fcp.startTime : null,
    timing: t ? Object.fromEntries([
      'responseStart', 'domContentLoadedEventEnd', 'loadEventEnd',
      'responseStatus', 'transferSize', 'encodedBodySize', 'type', 'name'
    ].map(key => [key, t[key]])) : null};
})()"""

MEDIA = """(() => {
  if (!window.__helmPause) {
    const pause = v => { v.muted = true; v.pause(); };
    window.__helmPause = () => [...document.querySelectorAll('video')].forEach(pause);
    document.addEventListener('play', event => {
      if (event.target instanceof HTMLVideoElement) pause(event.target);
    }, true);
  }
  window.__helmPause();
  return [...document.querySelectorAll('video')].map(v => ({
    paused: v.paused, muted: v.muted, readyState: v.readyState
  }));
})()"""


def validate(name, info):
    """Return None for a genuine page, or a reason string for errors/challenges."""
    if info.get("error"):
        return info["error"]
    url, host, title_re = PAGES[name]
    timing = info.get("timing") or {}
    status = timing.get("responseStatus")
    if status is not None and status != 0 and not 200 <= status < 300:
        return f"http {status}"
    final_host = urlparse(info.get("url") or "").hostname or ""
    if not (final_host == host or final_host.endswith("." + host)):
        return f"redirected to {final_host}"
    title = info.get("title") or ""
    if CHALLENGE.search(title):
        return f"challenge/error title: {title!r}"
    if not re.search(title_re, title, re.I):
        return f"unexpected title: {title!r}"
    return None


def navigate(browser, tab, name, url, timeout=40, media=False):
    start = time.monotonic()
    try:
        with browser.connect(tab) as cdp:
            navigation = cdp.call("Page.navigate", url=url)
            if navigation.get("errorText"):
                return {"error": navigation["errorText"], "requested_url": url, "name": name}
            while True:
                info = cdp.js(NAV_INFO)
                timing = info.get("timing") or {}
                if info.get("url") != "about:blank" and timing.get("loadEventEnd", 0) > 0:
                    break
                if time.monotonic() - start >= timeout:
                    info["load_timeout"] = True
                    break
                time.sleep(.2)
            info["wall_ms"] = round((time.monotonic() - start) * 1000)
            if media:
                media_deadline = time.monotonic() + 7
                while True:
                    info["media"] = cdp.js(MEDIA)
                    if info["media"] or time.monotonic() >= media_deadline:
                        break
                    time.sleep(.3)
            info.update(requested_url=url, name=name)
    except (OSError, RuntimeError, websocket.WebSocketException) as exc:
        info = {"error": str(exc), "requested_url": url, "name": name}
    info["invalid"] = validate(name, info)
    # A solved interstitial (e.g. Reddit's js_challenge redirect) serves the real page, so it
    # still counts for memory, but its timing includes the challenge: never use it for speed.
    info["challenged"] = bool(CHALLENGE_URL.search(info.get("url") or ""))
    return info


def disable_ublock(browser):
    """Turn uBlock Origin off the way a user would (chrome://extensions toggle)."""
    tab = browser.new_tab(background=False, url="chrome://extensions/")
    try:
        time.sleep(2)
        with browser.connect(tab) as cdp:
            cdp.js(f"""new Promise((res, rej) => chrome.management.setEnabled('{UBLOCK_ID}', false,
                () => chrome.runtime.lastError ? rej(chrome.runtime.lastError.message) : res(1)))""",
                   await_promise=True)
            info = cdp.js(f"new Promise(r => chrome.management.get('{UBLOCK_ID}', r))", await_promise=True)
            if info.get("enabled"):
                raise RuntimeError("uBlock Origin is still enabled")
    finally:
        browser.close(tab)


def wait_alive(browser, seconds):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        if browser.proc.poll() is not None:
            raise RuntimeError("Helium exited during wait")
        time.sleep(min(1.0, max(0.0, deadline - time.monotonic())))


def refresh_ids(browser, ids):
    """Discarding swaps a tab's WebContents, so its CDP target id changes. Re-map by host."""
    targets = browser.tabs()
    taken = {tab for tab in ids.values() if tab in targets}
    for name, tab in list(ids.items()):
        if tab in targets:
            continue
        host = PAGES[name][1]
        for target_id, target in targets.items():
            target_host = urlparse(target.get("url") or "").hostname or ""
            if target_id not in taken and (target_host == host or target_host.endswith("." + host)):
                ids[name] = target_id
                taken.add(target_id)
                break
    return ids


def tab_state(browser, ids):
    refresh_ids(browser, ids)
    targets = browser.tabs()
    return {name: {key: targets.get(tab, {}).get(key) for key in ("id", "url", "title")}
            for name, tab in ids.items()}


DISCARDS_INFO = """(async () => {
  const tab = document.querySelector('discards-main')?.shadowRoot?.querySelector('discards-tab');
  if (!tab || !tab.discardsDetailsProvider_) return null;
  const {infos} = await tab.discardsDetailsProvider_.getTabDiscardsInfo();
  return infos.map(i => ({id: i.id, url: i.tabUrl?.url, title: i.title, state: i.state,
    visibility: i.visibility, loadingState: i.loadingState, canDiscard: i.canDiscard,
    cannotDiscardReasons: i.cannotDiscardReasons, canFreeze: i.canFreeze,
    cannotFreezeReasons: i.cannotFreezeReasons, discardCount: i.discardCount,
    discardReason: i.discardReason, isAutoDiscardable: i.isAutoDiscardable}));
})()"""

DISCARD_CLICK = """((protectedUrl) => {
  const root = document.querySelector('discards-main').shadowRoot
    .querySelector('discards-tab').shadowRoot;
  return [...root.querySelectorAll('tbody tr')].filter(row =>
      row.querySelector('.tab-url-cell')?.innerText.startsWith('https://')
      && row.querySelector('.tab-url-cell')?.innerText !== protectedUrl)
    .flatMap(row => {
      const button = [...row.querySelectorAll('.actions-cell [data-id]')]
        .find(el => el.innerText.includes('Proactive Discard') && !el.hasAttribute('disabled'));
      if (!button) return [];
      button.click();
      return [row.querySelector('.tab-url-cell').innerText];
    });
})"""


def discards(browser, foreground, force=False):
    """Read chrome://discards state; with force, PROACTIVE-discard every hidden https tab.

    PROACTIVE is the same DiscardReason that MemorySaverModePolicy's timer uses, so a
    forced discard is equivalent to the Memory Saver timer expiring early.
    Run this only after a memory snapshot: the WebUI page adds a renderer.
    """
    protected_url = browser.tabs()[foreground]["url"]
    tab = browser.new_tab(background=False, url="chrome://discards/")
    out = {}
    try:
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            with browser.connect(tab) as cdp:
                try:
                    infos = cdp.js(DISCARDS_INFO, await_promise=True)
                    rows = cdp.js("""(() => {
                      const r = document.querySelector('discards-main')?.shadowRoot
                        ?.querySelector('discards-tab')?.shadowRoot;
                      return (r?.querySelectorAll('tbody tr') || []).length; })()""")
                except RuntimeError:
                    infos, rows = None, 0
                if infos and rows >= 10:
                    out["before"] = infos
                    if force:
                        out["discarded_urls"] = cdp.js(DISCARD_CLICK + "(" + json.dumps(protected_url) + ")")
                        time.sleep(1.5)
                        out["after"] = cdp.js(DISCARDS_INFO, await_promise=True)
                    return out
            time.sleep(.3)
        out["error"] = "chrome://discards did not populate"
        return out
    finally:
        browser.close(tab)
        browser.activate(foreground)


def atomic_json(path, data):
    pending = path.with_suffix(".tmp")
    pending.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    pending.replace(path)


# "Busy host" gate for Speedometer: any single outside process at or above BUSY_TOP % of a
# core, or all outside processes together at or above BUSY_TOTAL %. Overridable from the CLI.
BUSY_TOP, BUSY_TOTAL = 70.0, 300.0


def external_cpu(browser):
    owned = {p["pid"] for p in browser.owned()}
    usage = []
    for line in shell("ps", "-axww", "-o", "pid=,pcpu=,comm=").splitlines():
        pid, percent, command = line.split(maxsplit=2)
        if int(pid) not in owned and int(pid) != os.getpid():
            usage.append((float(percent), Path(command).name))
    usage.sort(reverse=True)
    total = sum(percent for percent, _ in usage)
    return {"timestamp": timestamp(), "total_core_percent": round(total, 1),
            "largest": usage[:6], "load_average": os.getloadavg(),
            "busy": (bool(usage) and usage[0][0] >= BUSY_TOP) or total >= BUSY_TOTAL}


def web_trial(browser, args, config, result, save):
    wait_alive(browser, 4)
    if config.get("disable_ublock"):
        disable_ublock(browser)
    wait_alive(browser, 4)
    initial = list(browser.tabs())
    result["blank"] = browser.memory()
    result["initial_targets"] = [
        {key: target.get(key) for key in ("url", "type", "title")} for target in browser.targets()
    ]
    result["ublock_loaded"] = any(UBLOCK_ID in (t.get("url") or "") for t in browser.targets())
    ids = {}
    save()
    # The first workload tab stays in the foreground; the other nine are background tabs.
    for name in PAGES:
        tab = browser.new_tab(background=bool(ids))
        if not ids:
            for extra in initial:
                browser.close(extra)
        ids[name] = tab
    result["first_visit"] = {}
    with ThreadPoolExecutor(max_workers=5) as pool:
        visits = {
            pool.submit(navigate, browser, ids[name], name, url, args.timeout, name == "youtube"): name
            for name, (url, _, _) in PAGES.items()
        }
        for visit in as_completed(visits):
            result["first_visit"][visits[visit]] = visit.result()
    # An errored/challenged page is reloaded (up to twice) like a user would; if it stays bad
    # the run is aborted early and redone with a fresh profile.
    for name, (url, _, _) in PAGES.items():
        for retry in range(2):
            if not result["first_visit"][name]["invalid"]:
                break
            result.setdefault("first_visit_retries", []).append(
                {"page": name, "reason": result["first_visit"][name]["invalid"]})
            time.sleep(5)
            result["first_visit"][name] = navigate(browser, ids[name], name, url, args.timeout,
                                                   name == "youtube")
    result["invalid_pages"] = {n: v["invalid"] for n, v in result["first_visit"].items() if v["invalid"]}
    if result["invalid_pages"]:
        save()
        raise RuntimeError(f"pages still invalid after reloads: {result['invalid_pages']}")
    result["loaded_at"] = timestamp()
    save()
    wait_alive(browser, args.settle)
    result["settled"] = browser.memory_median()
    result["settled_targets"] = tab_state(browser, ids)
    result["external_cpu_settled"] = external_cpu(browser)
    save()
    print(f"  settled {result['settled']['bytes'] / 2**20:.0f} MiB "
          f"{result['settled']['counts']} invalid={list(result['invalid_pages'])}", flush=True)

    # Second visit of every page in a fresh foreground tab (warm HTTP cache, same instance).
    foreground = ids[next(iter(PAGES))]
    result["second_visit"] = {}
    for name, (url, _, _) in PAGES.items():
        tab = browser.new_tab(background=False)
        try:
            result["second_visit"][name] = navigate(browser, tab, name, url, args.timeout)
        finally:
            browser.close(tab)
    browser.activate(foreground)
    save()

    if not config.get("background"):
        return
    # Background phase: 1 foreground + 9 background tabs for args.background seconds.
    phase_start = time.monotonic()
    result["background_phase_started"] = timestamp()
    if config.get("force_discard"):
        result["forced_discard"] = discards(browser, foreground, force=True)
        save()
    result["timeline"] = []
    while True:
        elapsed = time.monotonic() - phase_start
        sample = browser.memory()
        result["timeline"].append({"t": round(elapsed, 1), "bytes": sample["bytes"],
                                   "counts": sample["counts"], "pressure": sample["system_pressure"]})
        remaining = args.background - (time.monotonic() - phase_start)
        if remaining <= 8:
            break
        wait_alive(browser, min(30, remaining - 6))
    wait_alive(browser, max(0, args.background - 4 - (time.monotonic() - phase_start)))
    result["background"] = browser.memory_median()
    result["background_targets"] = tab_state(browser, ids)
    print(f"  background {result['background']['bytes'] / 2**20:.0f} MiB "
          f"{result['background']['counts']}", flush=True)
    save()
    result["discards_after_background"] = discards(browser, foreground)
    save()
    # Cost of coming back to each background tab (reload if discarded, unfreeze if frozen).
    result["reactivation"] = {}
    refresh_ids(browser, ids)
    for name, tab in ids.items():
        if tab == foreground:
            continue
        start = time.monotonic()
        info = {}
        try:
            browser.activate(tab)
            with browser.connect(tab, timeout=10) as cdp:
                while True:
                    info = cdp.js(NAV_INFO)
                    if (info.get("visibility") == "visible" and info.get("readyState") == "complete"
                            and (info.get("timing") or {}).get("loadEventEnd", 0) > 0):
                        break
                    if time.monotonic() - start > args.timeout:
                        info["error"] = "activation timeout"
                        break
                    time.sleep(.1)
                if name == "youtube":
                    cdp.js(MEDIA)
        except (OSError, RuntimeError, KeyError, websocket.WebSocketException) as exc:
            info = {"error": repr(exc)}
        info["activation_to_ready_ms"] = round((time.monotonic() - start) * 1000)
        info["invalid"] = validate(name, info) if not info.get("error") else info["error"]
        result["reactivation"][name] = info
    save()


def activate_owned_app(pid):
    # NSRunningApplication addresses the PID, even if another Helium is open.
    C.CDLL("/System/Library/Frameworks/AppKit.framework/AppKit")
    objc = C.CDLL("/usr/lib/libobjc.A.dylib")
    objc.objc_getClass.argtypes = [C.c_char_p]
    objc.objc_getClass.restype = C.c_void_p
    objc.sel_registerName.argtypes = [C.c_char_p]
    objc.sel_registerName.restype = C.c_void_p
    message = C.cast(objc.objc_msgSend, C.c_void_p).value
    get_app = C.CFUNCTYPE(C.c_void_p, C.c_void_p, C.c_void_p, C.c_int)(message)
    activate = C.CFUNCTYPE(C.c_bool, C.c_void_p, C.c_void_p, C.c_ulong)(message)
    app = get_app(objc.objc_getClass(b"NSRunningApplication"),
                  objc.sel_registerName(b"runningApplicationWithProcessIdentifier:"), pid)
    if app:
        activate(app, objc.sel_registerName(b"activateWithOptions:"), 0)


def speed_trial(browser, args, result, save):
    wait_alive(browser, 6)
    initial = browser.tabs()
    tab = browser.new_tab(background=False)
    for extra in initial:
        browser.close(extra)
    with browser.connect(tab) as cdp:
        cdp.call("Page.navigate", url=SPEEDOMETER)
    deadline = time.monotonic() + 45
    info = {}
    while time.monotonic() < deadline:
        with browser.connect(tab) as cdp:
            info = cdp.js(NAV_INFO)
        if (info.get("timing") or {}).get("loadEventEnd", 0) > 0:
            break
        time.sleep(.3)
    result["navigation"] = info
    result["external_cpu"] = []
    save()
    if (info.get("timing") or {}).get("responseStatus") != 200:
        raise RuntimeError(f"Speedometer page load failed: {info}")
    quiet_deadline = time.monotonic() + 240
    streak = 0
    while time.monotonic() < quiet_deadline:
        cpu = external_cpu(browser)
        result["external_cpu"].append(cpu)
        streak = streak + 1 if not cpu["busy"] else 0
        if streak == 3:
            break
        wait_alive(browser, 5)
    if streak < 3:
        save()
        raise RuntimeError("Host was busy for the full Speedometer quiet window")
    activate_owned_app(browser.proc.pid)
    time.sleep(1.5)
    with browser.connect(tab) as cdp:
        cdp.call("Page.bringToFront")
        start = cdp.js("""(() => ({
          width: innerWidth, height: innerHeight, visibility: document.visibilityState,
          focus: document.hasFocus(), ready: !!globalThis.benchmarkClient,
          title: document.title
        }))()""")
        result["viewport"] = start
        save()
        if start["width"] < 850 or start["height"] < 650 or not start["ready"]:
            raise RuntimeError(f"Speedometer needs a loaded page and 850x650 viewport: {start}")
        if start["visibility"] != "visible" or not start["focus"]:
            activate_owned_app(browser.proc.pid)
            time.sleep(2)
            start.update(cdp.js("({visibility: document.visibilityState, focus: document.hasFocus()})"))
            if start["visibility"] != "visible":
                save()
                raise RuntimeError("Speedometer window is not visible")
        cdp.js("document.querySelector('.start-tests-button').click()")
    result["speedometer_started"] = timestamp()
    cpu_start = len(result["external_cpu"])
    result["speedometer_observations"] = []
    deadline = time.monotonic() + 900
    while time.monotonic() < deadline:
        wait_alive(browser, 10)
        with browser.connect(tab) as cdp:
            status = cdp.js("""(() => ({
              score: document.querySelector('#result-number')?.textContent.trim(),
              ci: document.querySelector('#confidence-number')?.textContent.trim(),
              visibility: document.visibilityState, focus: document.hasFocus(),
              done: !!globalThis.benchmarkClient?._hasResults
            }))()""")
            result["speedometer_observations"].append({**status, "timestamp": timestamp()})
            if len(result["speedometer_observations"]) % 3 == 0 or status["done"]:
                result["external_cpu"].append(external_cpu(browser))
                save()
            if not status["done"]:
                continue
            if not re.fullmatch(r"[0-9]+(?:[.][0-9]+)?", status["score"] or ""):
                raise RuntimeError(f"Speedometer did not produce a numeric score: {status}")
            result["speedometer"] = {
                "display_score": float(status["score"]), "display_ci": status["ci"],
                "iterations": cdp.js("benchmarkClient._measuredValuesList.map(x => x.score)"),
                "valid_visibility": all(o["visibility"] == "visible"
                                        for o in result["speedometer_observations"]),
                "valid_focus": all(o["focus"] for o in result["speedometer_observations"]),
                "observed_busy": any(e["busy"] for e in result["external_cpu"][cpu_start:]),
            }
            save()
            print(f"  Speedometer {status['score']} {status['ci']}", flush=True)
            return
    raise RuntimeError("Speedometer did not finish in 900 seconds")


def environment():
    return {
        "hardware": shell("sysctl", "hw.model", "hw.memsize", "machdep.cpu.brand_string"),
        "os": shell("sw_vers"),
        "power": shell("pmset", "-g", "batt"),
        "load_average": os.getloadavg(),
        "memory_pressure_level": shell("sysctl", "-n", "kern.memorystatus_vm_pressure_level"),
        "memory_free_percent": shell("sysctl", "-n", "kern.memorystatus_level"),
    }


UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36"


def preflight(max_wait=3600):
    """Wait while any workload site is down (5xx or timeout) so outages don't burn runs.
    4xx from this non-browser client is ignored: bot filters often 403 plain HTTP."""
    from urllib.request import Request
    from urllib.error import HTTPError
    start = time.monotonic()
    while True:
        down = {}
        for name, (url, _, _) in PAGES.items():
            try:
                with HTTP.open(Request(url, headers={"User-Agent": UA}), timeout=20) as r:
                    r.read(1024)
            except HTTPError as exc:
                if exc.code >= 500:
                    down[name] = exc.code
            except Exception as exc:  # timeouts, resets
                down[name] = type(exc).__name__
        if not down:
            return
        if time.monotonic() - start > max_wait:
            print(f"  preflight: still down after {max_wait}s: {down}; running anyway", flush=True)
            return
        print(f"  {timestamp()} preflight: down {down}; waiting 60s", flush=True)
        time.sleep(60)


def configs():
    return json.loads((ROOT / "configs.json").read_text())


def switches_for(config):
    out = list(config.get("switches", []))
    if config.get("enable"):
        out.append("--enable-features=" + ",".join(config["enable"]))
    if config.get("disable"):
        out.append("--disable-features=" + ",".join(config["disable"]))
    return out


def framework_strings():
    with subprocess.Popen(["strings", "-a", str(FRAMEWORK)], stdout=subprocess.PIPE) as proc:
        found = {line.rstrip().decode("ascii", errors="ignore") for line in proc.stdout}
        if proc.wait():
            raise RuntimeError("strings failed")
    return found


def validate_features(selected):
    """Every feature, feature param and switch must exist as a literal in this build."""
    wanted = {}
    for name, config in selected.items():
        for spec in config.get("enable", []) + config.get("disable", []):
            feature, _, params = spec.partition(":")
            feature = feature.split("<")[0].strip("*")
            wanted.setdefault(("feature", feature), set()).add(name)
            keys = params.split("/")[0::2] if params else []
            for key in keys:
                wanted.setdefault(("param", key), set()).add(name)
        for switch in config.get("switches", []):
            wanted.setdefault(("switch", switch.lstrip("-").split("=")[0]), set()).add(name)
    if not wanted:
        return {}
    strings = framework_strings()
    found, missing = {}, {}
    for (kind, item), users in wanted.items():
        literal = next((c for c in (item, "k" + item) if c in strings), None)
        key = f"{kind}:{item}"
        if literal:
            found[key] = literal
        else:
            missing[key] = sorted(users)
    atomic_json(RESULTS / "verified-features.json",
                {"framework": str(FRAMEWORK), "found": found, "missing": missing})
    if missing:
        raise ValueError(f"Missing in this build: {missing}")
    print(f"Verified {len(found)} feature/param/switch literals", flush=True)
    return found


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--configs", nargs="+")
    parser.add_argument("--repeats", type=int, default=3)
    parser.add_argument("--first-repeat", type=int, default=1)
    parser.add_argument("--settle", type=float, default=45)
    parser.add_argument("--background", type=float, default=300,
                        help="Length of the 9-background-tab phase in seconds")
    parser.add_argument("--timeout", type=float, default=40)
    parser.add_argument("--mode", choices=("web", "speedometer"), default="web")
    parser.add_argument("--campaign", default="main")
    parser.add_argument("--seed", type=int, default=8127)
    parser.add_argument("--retries", type=int, default=1,
                        help="Extra attempts when a page errors or shows a challenge")
    parser.add_argument("--busy-top", type=float, default=BUSY_TOP)
    parser.add_argument("--busy-total", type=float, default=BUSY_TOTAL)
    args = parser.parse_args()
    globals().update(BUSY_TOP=args.busy_top, BUSY_TOTAL=args.busy_total)
    if not re.fullmatch(r"[A-Za-z0-9_-]+", args.campaign):
        parser.error("invalid campaign name")
    all_configs = configs()
    selected = {name: all_configs[name] for name in (args.configs or all_configs)}
    RESULTS.mkdir(exist_ok=True)
    TMP.mkdir(exist_ok=True)
    with (ROOT / ".bench.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        validate_features(selected)
        rng = random.Random(args.seed + args.first_repeat)
        for repeat in range(args.first_repeat, args.first_repeat + args.repeats):
            order = list(selected)
            rng.shuffle(order)
            for name in order:
                config = selected[name]
                stem = f"{args.campaign}-{args.mode}-{repeat:02}-{name}"
                path = RESULTS / f"{stem}.json"
                if path.exists() and json.loads(path.read_text()).get("status") == "complete":
                    continue
                for attempt in range(1 + args.retries):
                    if args.mode == "web":
                        preflight()
                    print(f"{timestamp()} {stem} attempt {attempt + 1}", flush=True)
                    result = {"status": "running", "config": name, "repeat": repeat,
                              "attempt": attempt + 1, "mode": args.mode,
                              "started_at": timestamp(), "machine": environment(),
                              "busy_gate": {"top": BUSY_TOP, "total": BUSY_TOTAL},
                              "protocol": {"config": config, "switches": switches_for(config),
                                           "base_prefs": BASE_PREFS, "base_local_state": BASE_LOCAL_STATE,
                                           "window": WINDOW,
                                           "settle_seconds": args.settle,
                                           "background_seconds": args.background,
                                           "timeout_seconds": args.timeout,
                                           "pages": {n: u for n, (u, _, _) in PAGES.items()}}}

                    def save():
                        atomic_json(path, result)

                    save()
                    try:
                        with Browser(switches_for(config), RESULTS / f"{stem}.log",
                                     config.get("prefs"), config.get("local_state")) as browser:
                            result.update(version=browser.version["Browser"], launch=browser.args)
                            if args.mode == "web":
                                web_trial(browser, args, config, result, save)
                            else:
                                speed_trial(browser, args, result, save)
                        result["status"] = "complete"
                    except KeyboardInterrupt:
                        result.update(status="interrupted")
                        raise
                    except Exception as exc:  # keep the campaign going; record the failure
                        result.update(status="failed", error=repr(exc))
                        print(f"  FAILED {exc!r}", flush=True)
                    finally:
                        result["finished_at"] = timestamp()
                        save()
                    if result["status"] == "complete" and not result.get("invalid_pages"):
                        break
                    # Keep the bad attempt for the record, then retry with a fresh profile.
                    bad = RESULTS / f"{stem}-rejected{attempt + 1}.json"
                    path.replace(bad)
                    log = RESULTS / f"{stem}.log"
                    if log.exists():
                        log.replace(RESULTS / f"{stem}-rejected{attempt + 1}.log")
                    print(f"  rejected: {result.get('invalid_pages') or result.get('error')}", flush=True)
                    time.sleep(10)


def interrupted(_sig, _frame):
    raise KeyboardInterrupt


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, interrupted)
    signal.signal(signal.SIGHUP, interrupted)
    main()
