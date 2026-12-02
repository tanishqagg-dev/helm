"""Shared plumbing for Helm's speed suite (suite.py).

Everything heavy (app copies, profiles, WPR archives, benchmark sources) lives
in ~/Developer/helm-bench.noindex, outside iCloud Drive and Spotlight. Only the
harness and small JSON results live in the helm repo.
"""
import ctypes as C
import ctypes.util
import json
import math
import mmap
import os
from pathlib import Path
import queue
import random
import re
import shutil
import signal
import socket
import statistics
import subprocess
import threading
import time
from urllib.request import ProxyHandler, build_opener

import websocket

BENCH = Path.home() / "Developer/helm-bench.noindex"
APPS = BENCH / "apps"
PROFILES = BENCH / "profiles"
LOGS = BENCH / "logs"
SRC = BENCH / "src"
WPR_DIR = BENCH / "wpr"
REPO_BENCH = Path(__file__).resolve().parent
RESULTS = REPO_BENCH / "results" / "speed"
HTTP = build_opener(ProxyHandler({}))

# name -> app bundle. "helium" is a ditto copy of /Applications/Helium.app so cold-start
# page-cache eviction never touches the user's own running Helium.
BROWSERS = {
    "helium": APPS / "Helium.app",
    "helm": APPS / "Helm.app",                      # release-type Helm build
    "helm-dev": Path.home() / "Developer/helm/build/src/out/Default/Helm.app",
    # Release Helm with the RAM council's first patches (fewer saved frames, AI mode), 2026-12-01.
    "helm-ram": APPS / "Helm-ram.app",
    "helm-share": APPS / "Helm-share.app",
    "helm-ntp": APPS / "Helm-ntp.app",
    "helm-ntp2": APPS / "Helm-ntp2.app",
    "helm-ntp3": APPS / "Helm-ntp3.app",
    "helm-ntp4": APPS / "Helm-ntp4.app",
    "helm-castoff": APPS / "Helm-castoff.app",
    # Helium re-signed ad-hoc (like local and CI Helm builds), to isolate signing costs.
    "helium-adhoc": APPS / "Helium-adhoc.app",
}

# Same for every browser and every run. --use-mock-keychain keeps a copied or
# freshly built app from ever raising a Keychain prompt.
COMMON_SWITCHES = [
    "--no-first-run", "--no-default-browser-check", "--use-mock-keychain",
    "--window-size=1440,950", "--window-position=0,25",
]
# Onboarding done, so startup lands on the new tab page like a returning user.
BASE_PREFS = {"helium": {"completed_onboarding": True},
              "browser": {"has_seen_welcome_page": True}}
BASE_LOCAL_STATE = {"internal_only_uis_enabled": True}


def binary_of(app):
    app = Path(app)
    exe = app / "Contents/MacOS"
    names = [p for p in exe.iterdir() if p.is_file() and os.access(p, os.X_OK)]
    if len(names) != 1:
        raise RuntimeError(f"can't pick the executable in {exe}: {names}")
    return names[0]


def framework_of(app):
    fw = next((Path(app) / "Contents/Frameworks").glob("* Framework.framework"))
    return fw / fw.name.replace(".framework", "")


def app_version(app):
    out = subprocess.run(["/usr/bin/defaults", "read", str(Path(app) / "Contents/Info.plist"),
                          "CFBundleShortVersionString"], capture_output=True, text=True)
    return out.stdout.strip()


# --- rusage --------------------------------------------------------------------------
class RUsageV6(C.Structure):
    _fields_ = [("uuid", C.c_ubyte * 16)] + [(n, C.c_uint64) for n in (
        "user_time system_time pkg_idle_wkups interrupt_wkups pageins wired_size "
        "resident_size phys_footprint proc_start_abstime proc_exit_abstime child_user_time "
        "child_system_time child_pkg_idle_wkups child_interrupt_wkups child_pageins "
        "child_elapsed_abstime diskio_bytesread diskio_byteswritten cpu_time_qos_default "
        "cpu_time_qos_maintenance cpu_time_qos_background cpu_time_qos_utility "
        "cpu_time_qos_legacy cpu_time_qos_user_initiated cpu_time_qos_user_interactive "
        "billed_system_time serviced_system_time logical_writes lifetime_max_phys_footprint "
        "instructions cycles billed_energy serviced_energy interval_max_phys_footprint "
        "runnable_time flags user_ptime system_ptime pinstructions pcycles energy_nj "
        "penergy_nj secure_time_in_system secure_ptime_in_system neural_footprint "
        "lifetime_max_neural_footprint interval_max_neural_footprint").split()] + [
        ("reserved", C.c_uint64 * 9)]


_libproc = C.CDLL("/usr/lib/libproc.dylib", use_errno=True)
_libproc.proc_pid_rusage.argtypes = (C.c_int, C.c_int, C.POINTER(RUsageV6))
_libproc.proc_pid_rusage.restype = C.c_int


class _Timebase(C.Structure):
    _fields_ = [("numer", C.c_uint32), ("denom", C.c_uint32)]


_libc = C.CDLL(ctypes.util.find_library("c"), use_errno=True)
_tb = _Timebase()
_libc.mach_timebase_info(C.byref(_tb))
TICK_NS = _tb.numer / _tb.denom   # rusage times are mach absolute-time ticks


def rusage(pid):
    u = RUsageV6()
    return u if _libproc.proc_pid_rusage(pid, 6, C.byref(u)) == 0 else None


def usage_dict(u):
    return {"cpu_ns": (u.user_time + u.system_time) * TICK_NS,
            "idle_wakeups": u.pkg_idle_wkups, "interrupt_wakeups": u.interrupt_wkups,
            "energy_nj": u.energy_nj, "billed_energy_nj": u.billed_energy,
            "footprint": u.phys_footprint, "resident": u.resident_size, "pageins": u.pageins,
            "instructions": u.instructions, "start": u.proc_start_abstime}


# --- processes -----------------------------------------------------------------------
def process_rows():
    out = subprocess.check_output(["ps", "-axww", "-o", "pid=,ppid=,command="], text=True)
    rows = []
    for line in out.splitlines():
        pid, ppid, cmd = line.split(maxsplit=2)
        rows.append((int(pid), int(ppid), cmd))
    return rows


def process_kind(pid, root, cmd):
    if pid == root:
        return "browser"
    if "crashpad_handler" in cmd:
        return "crashpad"
    t = re.search(r"(?:^| )--type=([^ ]+)", cmd)
    t = t[1] if t else "other"
    if t == "renderer":
        return "extension" if re.search(r"(?:^| )--extension-process(?: |$)", cmd) else "renderer"
    if t == "gpu-process":
        return "gpu"
    if t == "utility":
        sub = re.search(r"--utility-sub-type=([^ ]+)", cmd)
        return "utility:" + (sub[1].split(".")[-1] if sub else "?")
    return t


# --- page cache ----------------------------------------------------------------------
_libc.mmap.restype = C.c_void_p
_libc.mmap.argtypes = (C.c_void_p, C.c_size_t, C.c_int, C.c_int, C.c_int, C.c_longlong)
_libc.msync.argtypes = (C.c_void_p, C.c_size_t, C.c_int)
_libc.munmap.argtypes = (C.c_void_p, C.c_size_t)
_libc.mincore.argtypes = (C.c_void_p, C.c_size_t, C.c_char_p)
MS_INVALIDATE, PROT_READ, MAP_SHARED = 0x0002, 0x01, 0x0001
PAGE = mmap.PAGESIZE


def _map_each(root, fn):
    total = 0
    for dirpath, _, files in os.walk(root):
        for name in files:
            p = os.path.join(dirpath, name)
            try:
                if os.path.islink(p):
                    continue
                size = os.path.getsize(p)
                if size == 0:
                    continue
                fd = os.open(p, os.O_RDONLY)
            except OSError:
                continue
            try:
                addr = _libc.mmap(None, size, PROT_READ, MAP_SHARED, fd, 0)
                if addr in (None, C.c_void_p(-1).value):
                    continue
                try:
                    total += fn(addr, size)
                finally:
                    _libc.munmap(addr, size)
            finally:
                os.close(fd)
    return total


def evict(*roots):
    """Drop files from the unified buffer cache (vmtouch -e does the same on macOS)."""
    for r in roots:
        _map_each(r, lambda a, s: _libc.msync(a, s, MS_INVALIDATE) or 0)


def resident_bytes(*roots):
    def count(addr, size):
        n = (size + PAGE - 1) // PAGE
        vec = C.create_string_buffer(n)
        if _libc.mincore(addr, size, vec) != 0:
            return 0
        return sum(1 for b in vec.raw if b & 1) * PAGE
    return sum(_map_each(r, count) for r in roots)


# --- host load -----------------------------------------------------------------------
def load_avg():
    return os.getloadavg()


_cg = C.CDLL("/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics")
_cg.CGMainDisplayID.restype = C.c_uint32
_cg.CGDisplayIsAsleep.argtypes = [C.c_uint32]
_cg.CGDisplayIsAsleep.restype = C.c_bool


def screen_state():
    """macOS stops compositing app windows while the screen is locked or the display is
    asleep: pages stop painting, rAF stops, and paint-based benchmarks hang or lie."""
    locked = "<true/>" in subprocess.run(
        ["/usr/sbin/ioreg", "-n", "Root", "-d1", "-a"], capture_output=True, text=True
    ).stdout.split("IOConsoleLocked", 1)[-1][:40]
    return {"locked": locked, "display_asleep": bool(_cg.CGDisplayIsAsleep(_cg.CGMainDisplayID()))}


def host_snapshot():
    pressure = subprocess.run(["sysctl", "-n", "kern.memorystatus_vm_pressure_level"],
                              capture_output=True, text=True).stdout.strip()
    return {"load": [round(x, 2) for x in os.getloadavg()], "pressure": int(pressure or 0),
            "t": time.time(), **screen_state()}


def wait_quiet(max_load=None, timeout=900, log=print):
    """Wait (bounded) until the 1-minute load average drops below max_load."""
    if not max_load:
        return host_snapshot()
    start = time.monotonic()
    while os.getloadavg()[0] > max_load and time.monotonic() - start < timeout:
        time.sleep(10)
    snap = host_snapshot()
    if snap["load"][0] > max_load:
        log(f"  host still busy (load {snap['load'][0]}) after {timeout}s; running anyway")
    return snap


# --- CDP -----------------------------------------------------------------------------
class CDP:
    """One browser-level websocket; page sessions use flatten mode (sessionId)."""

    def __init__(self, url, timeout=30):
        self.url = url
        self.next_id = 0
        self.pending = {}
        self.events = queue.Queue()
        self.lock = threading.Lock()
        self.attached = {}    # original sessionId -> targetId (re-attached after a reconnect)
        self.alias = {}       # original sessionId -> current sessionId
        self.reconnects = 0
        self._connect(timeout)

    def _connect(self, timeout=30):
        self.ws = websocket.create_connection(self.url, timeout=timeout, suppress_origin=True,
                                              enable_multithread=True)
        self.ws.settimeout(None)  # the reader blocks; quiet periods are not errors
        self.closed = False
        self.reader = threading.Thread(target=self._read, args=(self.ws,), daemon=True)
        self.reader.start()

    def _reconnect(self):
        """Something on this Mac drops browser DevTools websockets every few seconds to a
        minute (since 2026-11-30; plain loopback TCP is unaffected). Reconnect and re-attach
        every tab session we still hold, keeping the caller's original session ids."""
        with self.lock:
            if not self.closed:
                return
            try:
                self.ws.close(timeout=0)
            except Exception:
                pass
            self._connect()
            self.reconnects += 1
        for orig, target in list(self.attached.items()):
            try:
                new = self._send_raw("Target.attachToTarget", None, 30,
                                     targetId=target, flatten=True)["sessionId"]
                self.alias[orig] = new
            except Exception:
                self.attached.pop(orig, None)

    def _read(self, ws):
        while not self.closed and ws is self.ws:
            try:
                raw = ws.recv()
            except Exception:
                if ws is self.ws:
                    self.closed = True
                    for slot in list(self.pending.values()):
                        slot.put({"error": {"message": "websocket closed"}})
                return
            if not raw:
                continue
            msg = json.loads(raw)
            msg["_t"] = time.time()
            if "id" in msg and msg["id"] in self.pending:
                self.pending.pop(msg["id"]).put(msg)
            elif "method" in msg:
                self.events.put(msg)

    def close(self):
        self.closed = True
        try:
            self.ws.close(timeout=0)
        except Exception:
            pass

    def _send_raw(self, method, session, timeout, **params):
        with self.lock:
            self.next_id += 1
            mid = self.next_id
            slot = queue.Queue()
            self.pending[mid] = slot
            msg = {"id": mid, "method": method, "params": params}
            if session:
                msg["sessionId"] = session
            try:
                self.ws.send(json.dumps(msg))
            except Exception:
                self.pending.pop(mid, None)
                self.closed = True
                raise ConnectionError("websocket closed")
        try:
            reply = slot.get(timeout=timeout)
        except queue.Empty:
            raise TimeoutError(f"{method} timed out")
        if "error" in reply:
            if reply["error"].get("message") == "websocket closed":
                raise ConnectionError("websocket closed")
            raise RuntimeError(f"{method}: {reply['error'].get('message')}")
        return reply.get("result", {})

    def send(self, method, session=None, timeout=60, retry=True, **params):
        """retry=False for calls whose timing matters: a dropped socket then raises
        ConnectionError instead of silently re-running the call later."""
        for attempt in range(3):
            if self.closed:
                self._reconnect()
            try:
                result = self._send_raw(method, self.alias.get(session, session), timeout, **params)
            except ConnectionError:
                if not retry or attempt == 2:
                    raise
                continue
            if method == "Target.attachToTarget" and "sessionId" in result:
                self.attached[result["sessionId"]] = params.get("targetId")
            if method == "Target.detachFromTarget":
                orig = next((o for o, cur in self.alias.items() if cur == params.get("sessionId")),
                            params.get("sessionId"))
                self.attached.pop(orig, None)
            return result

    def drain(self):
        out = []
        while True:
            try:
                out.append(self.events.get_nowait())
            except queue.Empty:
                return out

    def wait_event(self, pred, timeout=30, keep=None):
        """Return the first event matching pred; non-matching events go to keep (list)."""
        deadline = time.monotonic() + timeout
        while True:
            left = deadline - time.monotonic()
            if left <= 0:
                raise TimeoutError("event wait timed out")
            try:
                ev = self.events.get(timeout=left)
            except queue.Empty:
                raise TimeoutError("event wait timed out")
            if pred(ev):
                return ev
            if keep is not None:
                keep.append(ev)

    def js(self, session, expression, await_promise=False, timeout=60, retry=True):
        r = self.send("Runtime.evaluate", session=session, timeout=timeout, retry=retry,
                      expression=expression, returnByValue=True, awaitPromise=await_promise)
        if "exceptionDetails" in r:
            d = r["exceptionDetails"]
            raise RuntimeError(d.get("exception", {}).get("description") or d.get("text"))
        return r.get("result", {}).get("value")


# --- browser -------------------------------------------------------------------------
def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def write_profile(profile, prefs=None, local_state=None):
    default = profile / "Default"
    default.mkdir(parents=True, exist_ok=True)
    p = default / "Preferences"
    cur = json.loads(p.read_text()) if p.exists() else {}
    p.write_text(json.dumps(deep_merge(deep_merge(cur, BASE_PREFS), prefs or {})))
    ls = profile / "Local State"
    cur = json.loads(ls.read_text()) if ls.exists() else {}
    ls.write_text(json.dumps(deep_merge(deep_merge(cur, BASE_LOCAL_STATE), local_state or {})))


def deep_merge(a, b):
    out = dict(a)
    for k, v in (b or {}).items():
        out[k] = deep_merge(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else v
    return out


class Browser:
    """A browser instance we own: fresh or copied profile, our own CDP port.

    Cleanup only ever signals processes whose (pid, start time) we recorded as
    descendants of the binary we launched, or that carry our --user-data-dir.
    """

    def __init__(self, name, profile, switches=(), urls=(), log_name=None, env=None,
                 cdp_timeout=180):
        self.name = name
        self.app = BROWSERS[name]
        self.binary = binary_of(self.app)
        self.profile = Path(profile)
        self.switches = list(switches)
        self.urls = list(urls)
        self.log_path = LOGS / (log_name or f"{name}-{int(time.time()*1000)}.log")
        self.env = env or {}
        self.cdp_timeout = cdp_timeout
        self.proc = None
        self.cdp = None
        self.seen = {}

    def start(self, poll_delay=0.0):
        self.port = free_port()
        args = [str(self.binary), f"--user-data-dir={self.profile}",
                f"--remote-debugging-port={self.port}", *COMMON_SWITCHES, *self.switches,
                *self.urls]
        LOGS.mkdir(parents=True, exist_ok=True)
        self.log = self.log_path.open("w")
        tmp = BENCH / "tmp"
        tmp.mkdir(exist_ok=True)
        self.t_launch = time.time()
        self.proc = subprocess.Popen(args, stdout=self.log, stderr=self.log,
                                     start_new_session=True, cwd=str(BENCH),
                                     env={**os.environ, "TMPDIR": str(tmp) + "/", **self.env})
        if poll_delay:
            time.sleep(poll_delay)
        deadline = time.monotonic() + self.cdp_timeout
        while time.monotonic() < deadline:
            if self.proc.poll() is not None:
                raise RuntimeError(f"{self.name} exited {self.proc.returncode}; see {self.log_path}")
            try:
                with HTTP.open(f"http://127.0.0.1:{self.port}/json/version", timeout=2) as r:
                    self.version = json.load(r)
                if not self._owns_port():
                    raise RuntimeError(f"port {self.port} is not ours")
                self.cdp = CDP(self.version["webSocketDebuggerUrl"])
                return self
            except (OSError, ValueError):
                time.sleep(0.05)
        raise RuntimeError(f"{self.name}: CDP did not come up; see {self.log_path}")

    def _owns_port(self):
        q = subprocess.run(["/usr/sbin/lsof", "-nP", "-a", "-p", str(self.proc.pid),
                            f"-iTCP:{self.port}", "-sTCP:LISTEN", "-Fp"],
                           capture_output=True, text=True)
        return f"p{self.proc.pid}" in q.stdout.splitlines()

    def __enter__(self):
        return self.start()

    def __exit__(self, *_):
        self.stop()

    # processes we own, with rusage
    def owned(self):
        if not self.proc:
            return []
        root = self.proc.pid
        rows = process_rows()
        alive = {root} if self.proc.poll() is None else set()
        for pid, _, _ in rows:
            if pid in self.seen:
                u = rusage(pid)
                if u and u.proc_start_abstime == self.seen[pid]:
                    alive.add(pid)
        prof = str(self.profile)
        changed = True
        while changed:
            changed = False
            for pid, ppid, cmd in rows:
                if pid in alive:
                    continue
                if ppid in alive or f"--user-data-dir={prof}" in cmd or f"--database={prof}" in cmd:
                    alive.add(pid)
                    changed = True
        out = []
        for pid, _, cmd in rows:
            if pid not in alive:
                continue
            u = rusage(pid)
            if u is None:
                continue
            self.seen[pid] = u.proc_start_abstime
            d = usage_dict(u)
            d.update(pid=pid, kind=process_kind(pid, root, cmd))
            out.append(d)
        return out

    def totals(self):
        procs = self.owned()
        tot = {k: sum(p[k] for p in procs) for k in
               ("cpu_ns", "idle_wakeups", "interrupt_wakeups", "energy_nj", "footprint")}
        tot["procs"] = procs
        return tot

    def stop(self):
        if not self.proc:
            return
        try:
            self.owned()
            if self.proc.poll() is None and self.cdp:
                try:
                    self.cdp.send("Browser.close", timeout=5)
                except Exception:
                    pass
            if self.cdp:
                self.cdp.close()
            for sig in (signal.SIGTERM, signal.SIGKILL):
                try:
                    self.proc.wait(timeout=8)
                except subprocess.TimeoutExpired:
                    pass
                for p in self.owned():
                    u = rusage(p["pid"])
                    if u and u.proc_start_abstime == p["start"]:
                        try:
                            os.kill(p["pid"], sig)
                        except ProcessLookupError:
                            pass
            self.proc.wait(timeout=10)
            deadline = time.monotonic() + 8
            while self.owned() and time.monotonic() < deadline:
                time.sleep(0.1)
        finally:
            self.log.close()
            self.proc = None

    # --- CDP helpers
    def reconnect(self):
        """Force a reconnect (sessions are re-attached by the CDP client)."""
        self.cdp.closed = True
        self.cdp._reconnect()
        return self.cdp

    def pages(self):
        return [t for t in self.cdp.send("Target.getTargets")["targetInfos"] if t["type"] == "page"]

    def attach(self, target_id):
        return self.cdp.send("Target.attachToTarget", targetId=target_id, flatten=True)["sessionId"]

    def histograms(self, query="", delta=False):
        r = self.cdp.send("Browser.getHistograms", query=query, delta=delta)
        return {h["name"]: h for h in r.get("histograms", [])}


def hist_values(h):
    """Expand a CDP histogram into (lower bound) samples; exact for single-sample histograms."""
    vals = []
    for b in h.get("buckets", []):
        vals += [b["low"]] * b["count"]
    return vals


def hist_mean(h):
    return h["sum"] / h["count"] if h and h.get("count") else None


# --- profiles ------------------------------------------------------------------------
def clone_profile(template, dest):
    if dest.exists():
        shutil.rmtree(dest)
    subprocess.run(["/bin/cp", "-Rc", str(template), str(dest)], check=True)  # APFS clone
    for lock in ("SingletonLock", "SingletonSocket", "SingletonCookie", "RunningChromeVersion"):
        try:
            (dest / lock).unlink()
        except (FileNotFoundError, IsADirectoryError):
            pass
    return dest


# --- stats ---------------------------------------------------------------------------
def med(xs):
    xs = [x for x in xs if x is not None]
    return statistics.median(xs) if xs else None


def quart(xs):
    xs = sorted(x for x in xs if x is not None)
    if len(xs) < 2:
        return (xs[0], xs[0]) if xs else (None, None)
    q = statistics.quantiles(xs, n=4, method="inclusive")
    return q[0], q[2]


def mann_whitney_p(a, b):
    """Two-sided Mann-Whitney U p-value (normal approximation with tie correction)."""
    a = [x for x in a if x is not None]
    b = [x for x in b if x is not None]
    n1, n2 = len(a), len(b)
    if n1 < 2 or n2 < 2:
        return None
    allv = sorted([(v, 0) for v in a] + [(v, 1) for v in b])
    ranks = [0.0] * len(allv)
    i = 0
    ties = 0.0
    while i < len(allv):
        j = i
        while j + 1 < len(allv) and allv[j + 1][0] == allv[i][0]:
            j += 1
        r = (i + j) / 2 + 1
        for k in range(i, j + 1):
            ranks[k] = r
        t = j - i + 1
        ties += t ** 3 - t
        i = j + 1
    r1 = sum(r for r, (_, g) in zip(ranks, allv) if g == 0)
    u1 = r1 - n1 * (n1 + 1) / 2
    mu = n1 * n2 / 2
    n = n1 + n2
    sigma = math.sqrt(n1 * n2 / 12 * ((n + 1) - ties / (n * (n - 1))))
    if sigma == 0:
        return 1.0
    z = max(0.0, abs(u1 - mu) - 0.5) / sigma
    return min(1.0, math.erfc(z / math.sqrt(2)))


def bootstrap_ratio_ci(a, b, iters=4000, seed=1):
    """95% CI of median(b)/median(a) - 1 by resampling."""
    a = [x for x in a if x is not None]
    b = [x for x in b if x is not None]
    if len(a) < 2 or len(b) < 2:
        return None
    rng = random.Random(seed)
    out = []
    for _ in range(iters):
        ma = statistics.median(rng.choices(a, k=len(a)))
        mb = statistics.median(rng.choices(b, k=len(b)))
        if ma:
            out.append(mb / ma - 1)
    out.sort()
    return out[int(0.025 * len(out))], out[int(0.975 * len(out))]


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=1))
    tmp.replace(path)
