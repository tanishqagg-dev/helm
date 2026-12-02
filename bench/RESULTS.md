# Helm vs Helium: speed

Living record for the performance work (performance chat, "Helm speed"). Every number here
comes from `suite.py` runs whose raw JSON is in `results/speed/<campaign>/`, and
`report.py <campaign>` regenerates each table. Part 2 below is the earlier RAM-flag study.

## The suite

| benchmark | what is measured | how |
|---|---|---|
| startup, warm and cold | process creation → first paint of the startup new tab (`Startup.LoadTime.ProcessCreateToApplicationStart` + `Startup.FirstWebContents.NonEmptyPaint3`), window first paint, CPU and energy in the first 10 s | Chrome's own startup histograms, read over CDP 3 s after launch. Cold: every file of the app bundle and profile is evicted from the page cache first (`msync(MS_INVALIDATE)`, what `vmtouch -e` does) |
| new tab | Cmd+T path (`Target.createTarget chrome://newtab/`, which goes through `Navigate()` like Cmd+T) → first contentful paint, load event, CPU per open | 12 opens per session; the first open after launch is reported separately |
| tab switch | `Browser.Tabs.TotalSwitchDuration3` (switch → frame presented), and in-page visible + 2 frames | 30 switches over 10 replayed pages |
| page load | 10 real sites, replayed from one Web Page Replay archive: load event, FCP, LCP, CPU per load (all processes, including uBlock's), requests made | cold visit then repeat visit, fresh profile per run, a discarded warm-up navigation first |
| memory | sum of `phys_footprint` over every process of the instance, 60 s after loading 10 or 30 replayed tabs (1 foreground) | median of 3 samples |
| idle CPU, wakeups, energy | 120 s idle window: CPU time, interrupt + package-idle wakeups, `ri_energy_nj` (CPU energy the kernel bills to each process) summed over the instance | with 10 tabs open, and with only the new tab page |
| Speedometer 3.1, JetStream 2.2 | official scores | served locally from the WebKit repos (`release/3.1`, `JetStream2.2` branches) |

Rules that apply to every run:
- Every run starts from a clone of a warmed template profile (launched once for 90 s so uBlock
  has compiled its lists, then once more). Fresh profiles spend about 2.7 s of CPU on uBlock's
  first-run list compilation, which would swamp startup numbers.
- Variants run interleaved in a new random order each round. Every result records the 1-minute
  load average and whether another chat's build was running; runs wait up to 30 min for a build
  to finish and up to 5 min for load < 12.
- Same switches for every variant: `--no-first-run --no-default-browser-check --use-mock-keychain
  --window-size=1440,950 --disable-backgrounding-occluded-windows`. The last one stops
  "the user's own window happens to cover the benchmark window" from deciding whether a run
  paints. Replay runs add WPR's host-resolver rules, its certificate SPKI and `--disable-quic`.
- Verdicts: a difference is called real only if the bootstrap 95% CI of the median ratio
  excludes zero **and** Mann-Whitney p < 0.05. Everything else is "noise", whatever the median says.
- Helium is a `ditto` copy of `/Applications/Helium.app` (0.22.4.1, Chromium 158.0.8127.88) in
  `~/Developer/helm-bench.noindex/apps/`, so cold-start cache eviction never touches the user's
  running Helium. Heavy files (apps, profiles, WPR archive, benchmark sources) live in
  `~/Developer/helm-bench.noindex/`.

Machine: Apple M5 (4 performance + 6 efficiency cores), 24 GB, macOS 27. It is shared with two
other chats' Chromium builds and with iCloud and Spotlight daemons, so timing noise is high.
Memory and CPU-time numbers are the sturdier ones.

## RAM track: benchmarks for "low footprint all the time" (2026-12-01)

The owner runs local AI models on this Mac. CPU and GPU share one memory pool, so every MB the browser
holds is an MB a model can't use. The council (`design/council.nosync/ram-*.md`) proposes ideas, the
browser chat builds the ones that pass, and these benchmarks judge them (`campaign.sh <tag>
"helium helm" footprint10 footprint30 returncost headroom`):

- **`footprint10` / `footprint30`** (`suite.py longmem --at 1 5 15 --name footprint`): replayed tabs,
  each visited once, then sampled at 1, 5 and 15 min. Reports total `phys_footprint` and the split
  by process group (renderer, GPU, browser, extension, utility), plus renderer counts. Every variant
  runs at the same time, under the same host conditions.
- **`headroom`** (`suite.py headroom`): one browser with 30 tabs, or none (control). Then a stand-in
  model (`ballast.c`, built to `~/Developer/helm-bench.noindex/bin/ballast`) allocates and writes
  `--gib` (default 14) of anonymous memory, like Metal buffers holding weights, and reads all of it
  `--passes` times. That's bandwidth-bound like a token step, so compressed or swapped pages make it
  slow. Every 5 s it records macOS free, compressor, swap, swap-ins and pressure level, and the
  browser's footprint **and resident size**. Footprint still counts pages macOS has compressed;
  resident shows what's really in RAM. It runs again for 30 s after the model exits. Headline numbers:
  - model load time and median pass time, against the no-browser control;
  - how much of the model stayed resident;
  - swap and compressor growth;
  - browser memory before, at its lowest, and after.

  It stops the model early if swap grows past `--max-swap-gb` (10).

  **Correction (2026-12-02):** until 58dc5c8 the model wasn't a model. It wrote 8 random bytes per
  512 and left the rest zero, which macOS compressed about 60:1, so the first headroom run
  (`ram-headroom`) never saw memory pressure. The fixed-size mode is also hard to read, because what
  is free depends on everything else running. **`headroom --grow`** (`campaign.sh … headroom-grow`)
  replaces it: the model grows from 4 GiB in 0.5 GiB steps until it stops fitting. At each size it
  waits 2 s, reads how much stayed resident, then does two read passes. It fits if at least 97% stayed
  resident and the second pass is within 3× the speed of the first sizes. The headline is the largest
  model that fits next to each browser, against no browser.
- **`returncost-<action>`** (`suite.py returncost --action external|discard|urgent|freeze|none`): local
  test pages (served with byte-range support, as a real media server would) with state: scrolled
  3000 px, text typed into an input and a textarea, a video seeked to 5 s and paused. Then hidden,
  "shrunk" through chrome://discards' Mojo interface, and brought back. Reports time from activation
  to a visible, complete page, and the share of tabs whose scroll, input, textarea and video
  position survived.

Found while building it (Helium and Helm alike):
- A **proactive** discard (Memory Saver's reason) and even an **urgent** one (critical memory
  pressure) are refused for these tabs: "Tab has form interactions", "The user has edited the tab's
  content", "recently visible". Chrome won't throw away typed text.
- An **external** discard (`chrome.tabs.discard`) is forced. Scroll position, the input and the
  textarea come back through Chrome's own form-state restore (an `autocomplete=off` field doesn't
  come back), but **the video position is lost** (5 s → 0). A local page reloads in about 110 ms.

### RAM baseline: release Helm (15:01 build) vs Helium (campaign `ram-baseline`, 2026-12-01)

Memory with replayed tabs, each visited once, n = 2, both browsers running at the same time:

| | Helium | Helm |
|---|---|---|
| 10 tabs at 1 / 5 / 15 min | 1,934 / 1,861 / 1,768 MB | 2,024 / 1,852 / 1,769 MB |
| 30 tabs at 1 / 5 / 15 min | 3,822 / 3,729 / 3,673 MB | 3,969 / 3,829 / 3,792 MB |
| 30 tabs at 15 min, by process group: renderer, GPU, browser, extension, utility | 3,091 / 238 / 173 / 100 / 71 MB | 3,142 / 299 / 177 / 104 / 70 MB |

Renderers hold **82%** of the browser's memory at 30 tabs, so the RAM ideas have to work on renderers.
Helm's own extra is small (+3% at 30 tabs, mostly the GPU process, +61 MB at 15 min).

Return cost (local pages, n = 3 × 4 tabs):

| action | back to visible and complete | scroll / input / textarea / video kept |
|---|---|---|
| forced discard (`external`) | ~100 ms | 100% / 100% / 100% / **0%** |
| freeze | ~25 ms | all 100% |
| none (hidden only) | ~22 ms | all 100% |

### RAM flag runs on release Helm (council item 20, campaign `ram-flags`, 2026-12-01/02)

No builds: each flag rides on release Helm, both arms side by side for memory and interleaved for
timing. n = 2 per arm for memory runs. With two runs per arm the Mann-Whitney p can't get below about
0.25, so none of these can pass the verdict rule. Read them as "no sign of a saving" or "consistent
direction", not as proof.

| run | change | result |
|---|---|---|
| #7 | MemoryCacheStrongReference total 200 → 15 MB | 30 tabs at 5 min 3,645 vs 3,667 MB: no saving |
| #2 | MemoryCoordinatorZeroLimit | 30 tabs −3.0% at 5 min, −1.7% at 10 min; GPU −13% early; no speed cost (page load, tab switch, idle all noise). Ships inside AI mode only |
| #3 | Memory Saver coordinator policy (on Memory Saver aggressive) | n = 4: −13 / −61 / −26 MB at 1 / 5 / 10 min, −34 MB at 15 min (n = 2). All of it is GPU purging earlier (−54 / −46 MB at 1 / 5 min, level from 10 min). Speed noise. Below the 80 MB standing bar |
| #6 | HideDelegatedFrameHostMac | +21 MB at 6 min (+0.6%): no saving |
| #1 | ScalableFrameEviction off | +13 MB at 6 min: no saving, keep it on |
| #5 | BFCache 2 entries, 180 s TTL | after 200 s away: 898 → 525 MB (−42%), renderers 6 → 3; back navigation 35 → 104 ms because nothing came back from BFCache (100% → 0%) |
| #4 / 4b | same-site process sharing for every site (`ProcessPerSiteForDSE` off) | 12 tabs, 4 sites × 3, n = 2: 1,735 MB at 5 min (Chromium default, 15 renderers) → 1,570 MB at threshold 2 (11 renderers, −9.5%) → 1,374 MB at threshold 5 (7 renderers, −20.8%). Renderer memory 991 → 642 MB (−35%), about 45 MB per tab that joins a process. The first #4 run was invalid (next section) |

### Same-site process sharing: what it depends on (Chromium 158 source, checked 2026-12-01)

- `ProcessPerSiteUpToMainFrameThreshold` is on by default, but `ProcessPerSiteForDSE` (also on by default
  on desktop) limits it to the default search engine's pages. Run #4 shared nothing for that reason.
- A process won't take a new main frame if any frame in it has a DevTools agent host
  (`IsBelowReuseResourceThresholds`). A host is created by listing targets (`Target.getTargets`,
  `/json/list`, `chrome.debugger.getTargets`) or by `Target.createTarget`, not only by attaching. It
  lives until the tab closes, and the "ever attached" switch is set when it's created. Helm's MCP
  server turns on target discovery when it connects (`mcp/src/browser/helm.ts:160`), which puts a host
  on every tab.
- Tabs opened with `window.open` (even with noopener) never get the reuse policy: their navigation
  reuses the popup's blank SiteInstance (`SiteIsolation.MainFrameProcessReuse.BlockReason2` records
  nothing). Tabs handed to the running browser, like a link from another app, do. `longmem --open
  handoff` opens tabs that way. In a smoke run, 12 tabs from 4 sites ran in 4 processes (7 renderers)
  instead of 14 renderers.
- With tabs already sharing, a debugger on one tab (`sharedebug`, step 4c, 3 runs each with
  `MainFrameProcessReuseAllowDevToolsAttached` on and off, the same in all 6):
  - the other tabs still answer CDP in 0.9 to 2.0 ms;
  - a 3.0 s breakpoint pause stalls their own timers for 3.02 s, and they tick again within about
    20 ms of resume, while CDP calls to them still answer in under 1 ms;
  - a tab opened while the debugger is attached never joins its process, and neither does a tab
    opened after detaching (the host outlives the detach). That later tab joins another host-free
    same-site process with the override on (3/3), and never with it off (0/3);
  - nothing reloads or loses form text.

### The browser chat's RAM patches (fe819b6 + 1c80ff9 = `helm-ram`), 30 tabs, n = 2

| | 1 min | 5 min | 15 min |
|---|---|---|---|
| release Helm → helm-ram, total | 3,964 → 3,893 MB | 3,972 → 3,829 MB | 3,806 → 3,750 MB |
| release Helm → helm-ram, GPU process | 399 → 289 MB | 493 → 381 MB | 289 → 255 MB |
| Helium → helm-ram, total | 3,954 → 3,876 MB | 3,839 → 3,751 MB | 3,741 → 3,797 MB |
| Helium → helm-ram, GPU process | 402 → 304 MB | 385 → 303 MB | 257 → 305 MB |

The patches take 55 to 140 MB off release Helm, all in the GPU process. Against Helium, helm-ram is 2%
lower early and 1.5% higher at 15 min, when Helium's GPU process has purged and helm-ram's hasn't.

**The glow's GPU cost is not WebGL (correction).** GPU memory after 20 pointer moves on the new tab page
(`glowcost`, n = 4 each, 2026-12-02):

| | +3 s | +15 s |
|---|---|---|
| release Helm, WebGL glow | +148 MB | +107 MB |
| helm-ram, CPU-canvas glow | +181 MB | +107 MB |

An earlier note blamed the WebGL context for +68 MB. That figure was the whole pointer-move delta, and
moving the glow to a CPU canvas didn't change it. The CSS arms (`ram-glow2`, helm-ram, n = 4 each,
every difference clears the rule) found the source:

| new tab page | GPU +3 s | GPU +15 s |
|---|---|---|
| normal | +82 MB | +66 MB |
| no `breathe` animation on `.aurora` | +46 MB | +5 MB |
| no radial mask on the aurora canvas | +50 MB | +18 MB |
| neither | +21 MB | −17 MB |
| glow off (`bg: plain`) | 0 | −2 MB |
| reduced motion (glow asleep, no breathe) | 0 | −2 MB |

The breathe loop holds the cost that persists. The mask adds to it.

**Helm's GPU gap to Helium at 15 min** (`ram-gpugap`, 30-tab pairs against plain helm-ram, n = 2 per
switch, n = 8 for helm-ram): GPU process at 15 min with tabs on top 280 → 243 MB (−13%), with solid
material 280 → 263 MB (−6%). Native frame materials off (280 MB) and Helm motion off with effects 0
(283 MB) change nothing. None of the four moves total memory beyond ±1%.

### Built: same-site sharing and the canvas glow (`helm-share`, campaign `ram-share`, 2026-12-02)

out/Release with same-site-tabs-share.patch (5bdc417): `ProcessPerSiteForDSE` off, threshold 5,
`MainFrameProcessReuseAllowDevToolsAttached` on, and the per-process check asks `IsAttached()` instead of
whether an agent host exists. Also the canvas-drawn glow (9b406b0, bbab69c). Compared against helm-ram,
the build before them:

| | helm-ram | helm-share | |
|---|---|---|---|
| 12 same-site tabs (4 sites × 3), total at 5 min (n = 2) | 1,424 MB, 15 renderers | 1,116 MB, 7 renderers | **−21.6%** |
| same, renderer memory at 5 min | 972 MB | 653 MB | −33% |
| page load geomean, 10 sites (n = 4) | 315 ms | 318 ms | noise |
| tab switch, 10 tabs (n = 3) | 57.3 ms | 55.6 ms | noise |
| new tab first paint (n = 4) | 77.1 ms | 79.5 ms | noise |
| CPU per new tab (n = 4) | 299 ms | 282 ms | −5.6%, real |
| GPU 15 s after pointer moves on the new tab page (n = 4) | 282 MB (+68) | 203 MB (−12) | **−28%** |

New tab page GPU process after 20 pointer moves, every arm on its own build, n = 4 each
(`ram-share`, glowcost):

| new tab page | GPU +3 s | GPU +15 s | GPU at 15 s |
|---|---|---|---|
| old CSS glow (helm-ram) | +82 MB | +68 MB | 282 MB |
| canvas glow (helm-share, as shipped) | +30 MB | −12 MB | 203 MB |
| glow off (`bg: plain`) | 0 | −2 MB | 201 MB |
| reduced motion | 0 | −2 MB | 216 MB |
| Look › Motion Subtle (still glow, bbab69c) | 0 | −2 MB | 219 MB |
| Look › Motion Off | 0 | −2 MB | 219 MB |

The canvas glow briefly costs 30 MB while it's active. Once it settles it costs what no glow costs.

Debugger behaviour on the build (`sharedebug`, 3 runs): tabs share before any DevTools use; with A's
debugger on, B and C answer in about 1 ms; a 3 s pause in A stalls B and C for 3 s, then they recover
at once; D, opened while A is attached, gets its own process; nothing reloads or loses form text.
**After the detach, a new same-site tab joins A's own process** on helm-share. Release Helm with the
same flags and no `IsAttached()` change never lets it join (`ram-share2`, D closed first, because
Chromium prefers a foreground process and D's was visible).

### New tab page: when it stops moving (`ntpsettle`, campaign `ram-ntp`, 2026-12-02)

The owner said new tabs felt flashy and slow. First paint was already ahead of Helium, so `ntpsettle`
measures the end instead. It records the last finite CSS animation, transition or Web Animation end,
in ms since navigation start, ignoring infinite loops. Three Release builds, interleaved, n = 4 each:

| | 07:58 (helm-share) | 13:43 (01cc46e: no slate flash, cached glow still, 120 ms fade) | 13:48 (537e036: no height transition before load) |
|---|---|---|---|
| page stops moving | 1,116 ms | 1,120 ms | **386 ms (−65%)** |
| CPU per new tab | 273 ms | 274 ms | **167 ms (−39%)** |
| new tab first paint | 70.3 ms | 70.5 ms | 78.0 ms (noise) |
| new tab load event | 32.4 ms | 34.5 ms | 38.7 ms (+6 ms, real) |

Every new tab ran a 1.1 s height transition on `.aurora`, because the search box's autofocus lands
after the first frame and `body:has(.box:focus-within)` makes the glow taller. 537e036 lets the height
ease only after `body.primed`, 400 ms after load. The slate pre-paint flash that 01cc46e fixes happens
before the renderer paints, so these numbers can't see it.

471d6eb (pre-paint colour matches the look, boot.js in `<head>`), interleaved with 537e036 after 14:26,
n = 4 each: settle 384 vs 392 ms on the default look, 394 vs 397 ms on Plain; load event 42.5 vs
42.2 ms; first paint 82.4 vs 74.7 ms (noise, p = 0.35); CPU per new tab 191 vs 191 ms. Nothing new
moves, and Plain settles like the default look. Load-event times run higher in this session than in
the 13:51 one (about 42 vs 39 ms for the same 537e036 build), so compare within a session.

4091700 (whole page in its first frame), interleaved with 471d6eb, n = 4 each: settle **587 vs 379 ms**
on Aurora and **593 vs 380 ms** on Plain, so later, not earlier. Listing the events by name shows why:
`aurora-fade` on `.aurora` runs 30 → 375 ms, also on Plain where the aurora isn't shown. Then a new
`ring-settle` on `.box.in` (the search box) runs about 430 → 590 ms, after autofocus lands once
`body.primed` is set. First paint 72.4 vs 74.7 ms, load event 41.5 vs 40.3 ms, CPU per new tab 188 vs
173 ms (all noise).

### Headroom: no valid run yet

`ram-headroom` used a compressible model (see the correction above). `ram-headroom2` (grow mode,
2026-12-02 03:41) started 34 s after 30-tab memory runs ended. Before every arm, 5 GB was in swap and
the compressor held 7.5 to 15 GB, so even with no browser a 4 GiB model stayed only 48 to 64% resident.
Every arm "fit 0 GiB", which describes the Mac, not the browsers. Headroom now waits for 50% free
memory before each arm and starts at 1 GiB (9b86bca).

`ram-headroom3` (2026-12-03 00:56–01:16, quiet window, helm-share) failed the same way for a deeper
reason. Even with no browser, a 1 GiB model was only 1 to 2% resident 2 s after it was written. The 50%
gate used `kern.memorystatus_level`, which isn't free RAM. Before every arm, physical free was about
130 MB, the compressor held 12 to 13 GB (no browser) or 17 to 18 GB (browser arms), and swap was 6 GB.
This Mac's everyday load (several agent chats' dev servers and builds, apps, the owner's own Helium)
already fills its 24 GB, so no browser leaves a model any headroom here. Headroom now also needs the
compressor below 3 GB and skips the arm otherwise (857129a).

What the model actually loses is the browser's footprint. With 30 tabs on 30 different sites, measured
just before the model in both runs: Helium 3,925 / 3,982 MB, helm-share 3,882 / 3,865 MB (−1 to −3%),
helm-share with AI mode 3,850 / 3,909 MB. With same-site tabs, helm-share's sharing takes another 21%
off (see `ram-share`). Getting a "model fits N GiB" number needs a session with the other dev workloads
closed, which is the owner's call.

## Helium vs Helm, release builds (campaigns `final` and `sign`, 2026-12-01)

Helm: local `out/Release` (official, PGO, ThinLTO) built at 03:03 from the shared tree (repo
d10f276 plus the other chats' work in progress then). Helium: 0.22.4.1. Both start from a template
whose uBlock loads its compiled cache. Variants interleaved, quiet Mac (load average 4 to 11), screen
unlocked and the display held awake (`caffeinate -d`). Verdict rule as above (bootstrap CI excludes
zero and p < 0.05).

### Headline: memory after tabs sit for an hour (`longmem30`)

30 replayed tabs, each visited once, then untouched. Both browsers ran at the same time; the
harness detaches DevTools from every tab, because Chrome won't discard a tab DevTools is attached to.

| minutes untouched | Helium | Helm | Helm vs Helium |
|---|---|---|---|
| 0 | 3,768 MB | 4,161 MB | +10% |
| 30 | 3,593 MB | 3,626 MB | +1% |
| 55 | 3,613 MB | 3,674 MB | +2% |
| **60** | **3,601 MB** (39 renderers) | **884 MB** (8 renderers) | **−75%** |
| **70** | **3,600 MB** | **882 MB** | **−76%** |

At 70 minutes Helium had 25 tabs frozen and none discarded; Helm had 28 of 29 background tabs
discarded. Cause: Memory Saver is on by default in both (`memory-saving-by-default.patch`, Medium),
and Helm's `memory-saver-default-1h.patch` makes Medium discard after 1 hour instead of Chromium's
4 hours. Honest limits:
- The gap exists between hours 1 and 4. At 4 hours Helium discards too.
- A discarded tab reloads when you go back to it (median 673 ms, p90 1.9 s in the earlier study).
- n = 1 per browser. It's a deterministic timer: a 10-tab run showed the same step (1,768 → 700 MB
  at minute 60, Helium flat), but that run's lifecycle readout failed, so only the 30-tab run counts.

### Everything else (n per browser in brackets)

| metric | Helium | Helm | Helm vs Helium | verdict |
|---|---|---|---|---|
| new tab → painted (FCP) (4) | 90 ms | 82 ms | −10% [−15, −8] | **better** |
| new tab → load event (4) | 54 ms | 33 ms | −39% [−42, −36] | **better** |
| first new tab after launch → painted (4) | 130 ms | 88 ms | −32% [−47, −9] | **better** |
| CPU per new tab (4) | 149 ms | 414 ms | +178% | **worse** (GPU process 26 → 261 ms) |
| warm start → new tab painted (12) | 659 ms | 714 ms | +8% | noise |
| cold start → window painted (9) | 509 ms | 713 ms | +40% | **worse** (signing, below) |
| CPU in first 10 s, warm (12) | 1.42 s | 2.20 s | +55% | **worse** (GPU process 0.20 → 0.83 s) |
| energy in first 10 s, warm (12) | 4.64 J | 5.53 J | +19% | **worse** |
| page load, geomean of 10 sites (4) | 427 ms | 371 ms | −13% [−37, +22] | noise |
| CPU per page load (4) | 1.58 s | 1.48 s | −6% | noise (p = 0.06) |
| requests, 10 sites (4) | 972 | 971 | 0% | Helm's annoyance lists block nothing extra here |
| Speedometer 3.1 (7, 9) | 59.6 | 59.7 | +0.2% | noise |
| JetStream 2.2 (5) | 629 | 626 | −0.5% | noise |
| memory, 10 tabs (3) | 1,576 MB | 1,598 MB | +1% | noise |
| memory, 30 tabs (3) | 3,478 MB | 3,489 MB | +0.3% | noise |
| idle, 30 tabs: CPU / power (3) | 13.6% / 95.5 mW | 13.3% / 94.8 mW | −2% / −1% | noise |
| tab switch, 30 tabs (3) | 61.9 ms | 59.1 ms | −4% | noise |
| idle 6 to 8 min after visiting 10 tabs (4) | 9.64%, 31.6 mW | 9.63%, 31.8 mW | 0% | noise |
| first run: uBlock ready (4) | 1.47 s | 1.25 s | −15% | noise (lists now bundled) |
| idle, new tab page only (4) | 0.65%, 6.1 mW | 0.27%, 2.1 mW | −58% / −65% | noise (one Helm run at 3.7%) |
| memory, new tab page only (4) | 258 MB | 273 MB | +6% | **worse** |

Ten-tab tab-switch times are left out: they swing between about 60 and 600 ms depending on whether the
target tab was frozen, which depends on timing more than on the browser.

### Why Helm starts slower: the ad-hoc signature (campaign `sign`)

A copy of Helium re-signed ad-hoc (`codesign --force --deep -s -`, no hardened runtime), which is
how local and CI Helm builds are signed, measured against Helium and Helm (12 warm and 9 cold runs each):

| | Helium (Developer ID, notarized) | same Helium, ad-hoc | Helm (ad-hoc) |
|---|---|---|---|
| pre-main, warm (median, range) | 26 ms (25–32) | 109 ms (81–354) | 82 ms (78–495) |
| warm start → new tab painted | 678 ms | 770 ms (**+13.5%**, p = 0.002) | 732 ms |
| cold start → new tab painted | 690 ms | 779 ms (**+12.9%**) | 742 ms |
| CPU, first 10 s | 1.56 s | 1.56 s | 2.28 s |

Against ad-hoc Helium, Helm's startup paint is level: −4.9% warm (CI [−17, +12], p = 0.47) and
−4.7% cold (CI [−29, +3], p = 0.22), both noise. Its CPU in the first 10 s is +47% (the new tab
page's GPU work, fixed since; see below). So the startup-paint gap to the real Helium is the
signing: Developer ID plus notarization (listed in the README under "Before a public release").
The extra CPU is separate: it's the new tab page's GPU work (next section).

### What's being fixed

- **The new tab page's GPU cost** (browser chat): the intro animations animated `filter: blur()` on
  the tiles, the logo and the glow. On 2026-12-01 they became opacity/transform only, with the WebGL
  glow starting on first interaction (f5e8892) and the uBlock annoyance lists bundled. Re-measured
  below once out/Release has them.
- **Signing:** needs an Apple Developer ID (the user's decision).

### New tab after the blur removal (campaign `ntpfix`, out/Release rebuilt 2026-12-01 12:55)

The animated `filter: blur()` on tiles and attachments is gone. The host was busier than in `final`
(Helium's own numbers rose about 50%), so read the ratios:

| metric (n = 4; startup n = 12) | Helium | Helm | Helm vs Helium |
|---|---|---|---|
| new tab → painted (FCP) | 138 ms | 99 ms | **−28%, better** |
| new tab → load event | 106 ms | 57 ms | **−46%, better** |
| GPU process per new tab | 51 ms | 306 ms | ×6 |
| idle power, new tab page only | 0.7 mW | 0.6 mW | **−22%, better** |
| memory, new tab page only | 322 MB | 399 MB | +24%, worse |
| GPU process CPU, first 10 s after launch | 0.41 s | 1.93 s | ×4.7 |

Isolation: with `prefers-reduced-motion: reduce` emulated before the navigation (the page turns its
animations off), Helm's GPU per new tab drops from 888 to 66 ms and its renderer from 298 to 59 ms,
level with Helium (39 to 56 ms GPU). So the remaining cost is the glow's intro and breathe transforms
animating a layer with a static `blur(18px)` plus SVG `url(#glow-tint)` filter. An SVG filter isn't
composited, so it's re-rendered every frame. Next fix (browser chat): blur and tint in the shader and
poster, so the glow layer animates on the compositor.

### New tab with a filter-free glow (campaign `ntpfix2`, 3f125e0, 2026-12-01 14:16)

Blur and tint now live in the shader and the still image, with no CSS or SVG filter left. GPU per
new tab: 306 → 246 ms (Helium 47 ms). Launch GPU in the first 10 s: 1.93 → 1.12 s (Helium 0.49 s).
FCP −28% and load event −30% vs Helium, both still better. Bisected on release Helm by inserting CSS
12 to 15 ms after navigation (DevTools' new-document scripts don't run on chrome:// pages); GPU
process CPU per new tab, 6 opens each:

| Helm variant | GPU | renderer |
|---|---|---|
| as shipped | 754 ms | 319 ms |
| no animations at all | 212 ms | 132 ms |
| no animations on `.aurora` only | 254 ms | 155 ms |
| only `.aurora` animating | 797 ms | 307 ms |
| no `mask-image` on the glow | 798 ms | 354 ms |
| `.aurora` hidden | 136 ms | 169 ms |
| Helium, as shipped | 29 ms | 116 ms |

About 500 ms is the glow's 1.8 s intro (`aurora-in`). Animating any full-window layer makes Viz
composite the whole window every frame (about 216 frames at 120 Hz), whatever the effects are. The
fix is duration or area, which is a design call (sent to the browser chat).

### New tab with a 0.35 s glow intro (campaign `ntpfix3`, 2b3a7b8, 2026-12-01 15:01)

`aurora-in` went from 1.8 s (with a 0.2 s delay) to 0.35 s. GPU process CPU per new tab, counted over
2.5 s after load so the whole animation is in the window (the `newtab` benchmark's 0.6 s window
under-counted the old long intro):

| | before (1.8 s intro) | after (0.35 s intro) |
|---|---|---|
| Helm, as shipped | 754 ms | **264 ms (−65%)** |
| Helm, all animations off | 212 ms | 291 ms (same, within noise: animations no longer cost anything) |
| Helium | 29 ms | 32 ms |

`ntpfix3`, interleaved: FCP 88.6 vs 125 ms (**−29%**), load event 59.7 vs 88.5 ms (**−33%**), first new
tab after launch 100 vs 154 ms (**−35%**), idle power on the new tab page −11%, all real. Memory with
only the new tab page open: +16%, worse. GPU in the first 10 s after launch: 1.93 s (ntpfix) → 1.12 s
(ntpfix2) → 0.86 s (Helium 0.48 s). The roughly 230 ms per new tab that's left is the static page.
About 80 ms of it is compositing the full-window glow layer (a large masked quad). The image itself is
already small: glow-poster.png and the tint are 384×112, scaled up by CSS. Since paint time is ahead
of Helium, it stays as it is (browser chat, b1e1e19 sets the intro to 360 ms on the motion tokens).

### Against the brief: where 50% was and wasn't possible

- **Reached: memory with tabs left open past an hour, −76% with 30 tabs.** That comes from Helm's own
  Memory Saver setting, not from any engine change.
- **New tab:** paints 29% sooner, loads 33% sooner, first new tab 35% sooner (all real). Its GPU
  cost fell 65% after the intro fix but is still above Helium's (compositing the full-window glow layer).
- **Not reachable with the same engine:** Speedometer, JetStream, page load, tab switch, and memory or
  idle with tabs that aren't yet an hour old. All are within ±2 to 4%, which is what the same Chromium
  158 with the same PGO profile predicts.
- Every flag-level idea tried on Helium's own binary (candidates 1 to 4 below) either did nothing
  measurable or traded smoothness for power (Energy Saver, −42% idle power at 30 fps).

## Baseline: Helium 0.22.4.1 (campaign `baseline`, 2026-11-28, load average 7 to 12)

No release-grade Helm build existed yet, so the baseline is Helium alone, interleaved with the
first candidate (below). The only local Helm build is the dev component build with DCHECKs,
which takes 7.3 s to paint at startup and isn't comparable.

| metric | Helium median | n |
|---|---|---|
| warm start → new tab painted | 456 ms | 12 |
| warm start → window painted | 373 ms | 12 |
| cold start → new tab painted | 732 ms | 9 |
| cold start → window painted | 624 ms | 9 |
| new tab → painted (FCP) | 90 ms | 4 sessions × 11 |
| first new tab after launch → painted | 109 ms | 4 |
| tab switch → frame shown | 59.5 ms | 3 × 30 |
| page load, geomean of 10 sites | 494 ms (FCP 229, LCP 374) | 4 |
| CPU per page load, geomean | 2121 ms | 4 |
| memory, 10 tabs | 1652 MB (17 renderers) | 3 |
| idle, 10 tabs | 11.3% CPU, 190 wakeups/s, 50.5 mW | 3 |
| idle, new tab page only | 1.03% CPU, 52 wakeups/s, 5.3 mW, 362 MB | 4 |
| Speedometer 3.1 | 58.3 | 3 |
| JetStream 2.2 | 424 | 3 |

Where Helium's warm start goes (histogram medians): about 20 ms dyld and framework load, 150 ms
`BrowserMainRunnerImpl::Initialize`, 40 to 90 ms first profile, 75 ms `LaunchBrowser`, then the
new tab page: navigation starts at about 210 ms, commits at about 280 ms and paints at about
340 ms. Helm's own new tab page can only win on that last stretch, so I don't expect a 50%
startup win.

Idle with 10 tabs (Wikipedia in front): renderers 6.4% CPU, GPU process 4.9% CPU with
114 wakeups/s, everything else under 0.3%.

## First release-grade Helm vs Helium: launch and first run (2026-11-29)

Helm: local `out/Release` (official + PGO + ThinLTO, `--thinlto-jobs=4`) from the shared tree.
Framework 248.4 MB against Helium's 248.2 MB. It's ad-hoc signed, without hardened runtime.
Helium is 0.22.4.1, Helm is on Helium 0.22.5.1, and both are Chromium 158.0.8127.88.

What the comparison found and got fixed:

| finding | numbers | status |
|---|---|---|
| New tab page started WebGL (glow) at launch | launch-window GPU 1.46 s vs Helium 0.21 s; +20% memory at 15 s | fixed by the browser chat (f5e8892): still poster until you interact. Memory at 15 s now +2 to 3% |
| Helm Core's service worker starts at launch | 16 MB, about 60 ms CPU, on alternate launches of the same profile (1 and 3, not 2) | `onStartup`/`onInstalled` removed; the alternation is reported to the browser chat |
| uBlock first run waited on downloading 3 AdGuard annoyance lists | allReadyAfter 10.2 s vs Helium 1.1 s (fresh profile, services consent unset in both) | lists now bundled in uBO's assets (browser chat). Re-measured below |

`firstrun` (campaign `firstrun`): fresh profile, first launch, release builds, n = 4, interleaved:

| metric | Helium | Helm | difference |
|---|---|---|---|
| uBlock ready to filter (its own `allReadyAfter`) | 3.85 s | 5.69 s | **+48% [+26, +87], p = 0.03, worse** |
| uBlock CPU, first 30 s | 5.2 s | 7.0 s | +34%, worse |
| all CPU, first 30 s | 9.2 s | 14.3 s | +56%, worse (GPU process 0.67 → 4.0 s) |

The remaining first-run gap is compiling 2.5 MB more filters, plus Helm's launch-window GPU work. On
relaunch, once uBlock's compiled cache exists, it's 320 ms against 273 ms. From 7 to 27 s after a
warm launch the two are level: new tab page 1.6 to 1.9% CPU in both, about:blank about 0.9% in both. So
Helm has no lasting idle cost, only launch-window work. The harness fix behind the
relaunch numbers: templates now wait until uBlock has written its compiled cache (it does that
53 s after the last list change). Before that, every Helm run recompiled all filters (+0.85 s CPU).

## Candidate 1: Chrome's field-trial performance features (`finch_bundles.py`)

Helium builds with `disable_fieldtrial_testing_config=true` and has no variations seed, so none
of what Google ships to Chrome-on-Mac through Finch reaches it. Of 1,089 studies in Chromium
158's `fieldtrial_testing_config.json`, 533 have a Mac experiment, and 520 of the features they
turn on are off by default in code. I picked 112 performance and resource features (startup
deferral, V8 Turbolev, Sparkplug+ and IC work, GPU and memory trims, idle-wakeup inhibition,
DNS and QUIC racing), each with its study's own params. I left out everything that talks to a
Google service, UI swaps, and preloading of pages the user hasn't opened. None of the 112 is
switched off by a Helium or ungoogled-chromium patch.

Tested on Helium's own release binary as `--enable-features=…` (`helium+finch`), interleaved
with plain Helium:

| metric | Helium | Helium + all bundles | difference |
|---|---|---|---|
| warm start → new tab painted | 456 ms | 448 ms | −1.8% [−30, +45], noise |
| cold start → new tab painted | 732 ms | 756 ms | +3.3% [−9, +15], noise |
| new tab → painted | 90 ms | 104 ms | +15% [−43, +56], noise |
| page load, geomean | 494 ms | 550 ms | +11% [−38, +46], noise |
| memory, 10 tabs | 1652 MB | 1701 MB | +2.9% [−1, +4], noise |
| idle CPU, 10 tabs | 11.3% | 9.7% | −14% [−19, −4], p = 0.08, noise |
| idle CPU power, 10 tabs | 50.5 mW | 29.4 mW | −42% [−45, +26], noise |
| JetStream 2.2 | 424 | 410 | −3.3% [−48, +31], noise |
| Speedometer 3.1 | 58.3 | 59.7 (1 of 3 runs finished) | **hung in 2 of 3 runs** |

Verdict so far: **not shippable as one bundle.** Nothing improved beyond noise, and something in
it hangs Speedometer (two runs never finished in 25 minutes). The idle-power hint is the only
lead, so the power sub-bundle gets its own A/B with more runs. The bundles are kept as variants
(`helium+startup`, `+renderer`, `+gpu`, `+memory`, `+power`, `+net`).

## Candidate 2: freeze background tabs sooner (campaign `freezing`, 2026-11-29)

Helium already turns Chromium's `InfiniteTabsFreezing` on (`helium/core/infinite-tab-freezing.patch`):
a background tab is frozen once it's outside the 5 most recently used tabs and hasn't been visible
for 5 minutes. Frozen tabs thaw for 5 s every minute, and anything audible, using WebRTC or devices,
holding locks, or with notification permission is never frozen.

New benchmark `longidle`: 10 replayed tabs loaded, each visited once (like a user reading them), then
left alone. Idle CPU, wakeups and energy are measured 1 to 3 minutes and 6 to 8 minutes after the last
visit, and each tab's lifecycle state is read from chrome://discards in a background tab.

| metric (n = 4 each) | Helium | freeze-sooner: 2 protected tabs, 1 min | Finch power bundle |
|---|---|---|---|
| idle CPU, 1 to 3 min | 12.5% | 11.8% (−5%, noise) | 12.0% (−4%, noise) |
| idle CPU, 6 to 8 min | 10.6% | 10.4% (−2%, noise) | 9.6% (−9%, noise) |
| wakeups, 6 to 8 min | 179/s | 176/s (−2%, noise) | 171/s (−5%, noise) |
| CPU power, 6 to 8 min | 34.6 mW | 33.4 mW (−3%, noise) | 33.9 mW (−2%, noise) |
| memory at 8 min | 1834 MB | 1670 MB (−9%, noise) | 1760 MB (−4%, noise) |
| background tabs frozen at 8 min | 6 of 9 | 9 of 9 (in the runs that recorded it) | 6 of 9 |

Verdict: **not shipped.** Freezing 3 more tabs changes nothing measurable, and the power bundle
doesn't either. Where the idle CPU actually goes: the GPU process uses about 7% of it at about
115 wakeups/s, roughly one per frame of this 120 Hz display. A trace shows the renderer compositor
getting 60 BeginFrames/s and ticking animations: the visible page itself is animating. Idle cost
with tabs open is set by what the visible page animates, which is the same for every browser.
The browser lever left is frame rate (candidate 3).

## Candidate 3: cap frame rate when nobody needs it (campaign `energysaver`, 2026-11-29)

Chromium's Energy Saver caps every frame sink at 30 fps (`content::StartThrottlingAllFrameSinks`;
Helium adds `--energy-saver-fps-limit`) and puts V8 into battery-saver mode. Helium ships it in its
default "below 20% battery" state, so on AC power it never runs. Forced on through Local State
(`performance_tuning.battery_saver_mode.state = 3`) on Helium's own binary, `longidle`, n = 4 each:

| metric | Helium | Helium, Energy Saver on | difference |
|---|---|---|---|
| idle CPU power, 6 to 8 min | 49.0 mW | 28.4 mW | **−42% [−54, −21], p = 0.03, real** |
| idle CPU power, 1 to 3 min | 49.1 mW | 30.2 mW | **−38% [−50, −25], p = 0.03, real** |
| idle wakeups, 6 to 8 min | 175/s | 161/s | **−8% [−10, −7], real** |
| idle CPU, 6 to 8 min | 7.3% | 5.3% | −28% [−44, −3], p = 0.06, noise |
| memory at 8 min | 1929 MB | 1833 MB | −5%, noise |

Where it comes from (medians, 6 to 8 min): GPU process 30.6 → 17.9 mW, renderers 16.5 → 10.2 mW. The
GPU process still wakes about 115 times a second: its display link keeps ticking at 120 Hz and
drops the extra frames, which is a further lever.

The cost is real: 30 fps for everything, including scrolling and video, whenever it's on. So
it's **not shipped as a default**. The shippable form is a Helm policy that caps only while nobody
is using the browser (no input for a few seconds, no media playing) and lifts the cap on the next
input. That needs the user's decision on the trade-off and a Helm patch; the 42% above is its ceiling.

## Candidate 4: the Finch GPU sub-bundle alone (campaign `gpubundle`, 2026-11-29)

I tested it because the full Finch bundle had hinted at −42% idle power, and the power sub-bundle
alone showed nothing. The bundle has 10 features, including `CADisplayLinkInGpu`, Graphite draw-list
layers and command-buffer slicing. Clean runs: Helium 7.0%, 8.3% and 9.6% idle CPU at 6 to 8 min
(43 to 52 mW); GPU bundle 7.0% and 7.2% (43 mW). No clear effect. **Not shipped.** It's also the
likely source of the full bundle's Speedometer hangs. I couldn't isolate that, because the bisect
ran into a locked screen (next section).

## Lesson: a locked screen invalidates paint-based numbers

At about 05:24 on 2026-11-29 the Mac locked its screen (display sleep after 120 minutes with
nobody at it). macOS stops compositing app windows then: pages stop painting, `requestAnimationFrame`
stops, and every Speedometer run hung, plain Helium included. Idle GPU work dropped for reasons that
have nothing to do with the browser. Those runs are in `results/speed-invalid/screen-locked-2026-11-29/`
and aren't used anywhere. Every run now waits for an unlocked, awake screen
(`hb.screen_state()`: `IOConsoleLocked`, `CGDisplayIsAsleep`) and records the screen state. All the
campaigns above ran before 05:24 with the display on (`pmset -g log` shows no display events
between 18:00 and 05:24).

# Part 2. Helium memory flags: what actually saves RAM (2026-11-27/28)

Measured 2026-11-27/28 for Helm's built-in defaults. Raw JSON for every run is in `results/`; `analyze.py` regenerates every table below from it (`results/summary-main.json`).

## Read this first

- **Memory numbers are solid. Speed numbers are not.** The Mac was shared with other heavy work for the whole session: iCloud Drive sync (`fileproviderd`, `bird`), Spotlight and other agents. Load average swung between 10 and 290, outside processes used 5 to 8 of the 10 cores, swap was 46 of 47 GB full, and macOS memory pressure flipped between "normal" and "warn". Footprint is a count of pages a process owns, so CPU load barely moves it. Page-load timing and Speedometer were both taken under this load, and I label them that way below.
- Repeat 3 is incomplete. Between about 02:27 and 02:43 IST, iCloud "Desktop & Documents" sync was switched off and back on, so `~/Documents` was briefly an empty fresh folder. The run in progress (`main-web-03-baseline`) lost its results directory and the campaign stopped. iCloud merged everything back; files I wrote during that window landed in iCloud's backup folder, and I copied my own files back. Most configs therefore have n=2; `pa-sort-active` and `no-ublock` have n=3. A long local Chromium compile was due to start, so I did not restart the campaign.
- "MB" here means MiB (2^20 bytes).

## Bottom line for Helm

1. **Only tab discarding saves a lot, and no flag in this build can make it happen sooner.** With 7 of 9 background tabs discarded, the instance dropped from 1923 MB to 1224 MB (−699 MB, −36%; runs 1186 and 1262 against 1923 and 1924). The cost is reload-on-return: a median of 673 ms to get a background tab back, p90 1.9 s and worst case 6.2 s, against 100 ms (p90 313 ms) when tabs stay alive. In 158 the Memory Saver timer is hard-coded to 2 h, 4 h or 6 h, and turning Memory Saver on changed nothing in the first 6 minutes (+0 MB). Getting this saving in normal use needs a source patch in Helm (details under "How the discard timer was shortened").
2. **Keep uBlock Origin on.** Its own extension process is 92 MB (82 to 114 across 31 runs). Turning it off still costs +201 MB in total (median 2129 against 1927; runs 1844, 2129 and 2147) and adds 7 to 10 renderer processes, mostly ad and tracker iframes isolated into their own processes. The 1844 run makes this "noise" under the strict rule, but 2 of 3 runs sit far above every baseline run.
3. **Helium already ships the two cheap wins.** Background-tab freezing (`InfiniteTabsFreezing`) is on by default in this build: 6 to 7 of 9 background tabs were FROZEN in the plain baseline, and `--disable-features=InfiniteTabsFreezing` left all 9 active. Page preloading is already off: `net.network_prediction_options` is 2, enforced by uBO and still 2 with uBO disabled.
4. **No other single flag beat the noise.** At settle, every flag landed between −28 and +48 MB on a total of about 1930 MB, while the same config's two or three runs differ by 20 to 180 MB. Shipping any of these as a "memory saver" would be claiming something I couldn't measure.

### Ranked recommendation

| rank | change | how | measured RAM effect | measured speed cost | verdict |
|---|---|---|---|---|---|
| 1 | Discard background tabs much sooner than 2 h | Source patch to `MemorySaverModePolicy::GetTimeBeforeDiscardForCurrentMode()`, plus Memory Saver on by default (Local State prefs below) | −699 MB (−36%) once 7 of 9 tabs are discarded | Returning to a discarded tab reloads it: median 673 ms, p90 1.9 s, max 6.2 s (vs 100 / 313 / 499 ms) | real; the cost is the reload |
| 2 | Keep uBO enabled (current default) | nothing to change | Turning it off: +201 MB, +7 to 10 renderers | Turning it off: second-visit load +37% (noise under the rule; timing unreliable on this host) | keep |
| 3 | Keep `InfiniteTabsFreezing` (current default) | nothing to change | Turning it off: −126 MB at settle (noise; runs 1711 and 1891) | not measurable here | keep; the lower median with it off is noise (runs 1711 and 1891 against 1909 and 1946: an 18 MB gap inside its own 180 MB spread) |
| 4 | `MemoryPurgeOnFreeze` | `--enable-features=MemoryPurgeOnFreeze` | −40 MB (−2%) in the 9-background-tab phase; runs 1793 and 1973 against 1923 and 1924 | none measurable | **noise**; reasonable but unproven |
| - | All other tested flags | - | within noise | - | do not ship as memory savers |

**Exact strings.** My recommended default flag set is empty: nothing beyond Helium's current defaults earned a place. If Helm wants the one plausible but unproven candidate:

```
--enable-features=MemoryPurgeOnFreeze
```

Memory Saver is a pref, not a feature flag. To ship it on and set to aggressive, seed Local State:

```json
{"performance_tuning": {"high_efficiency_mode": {"state": 2, "aggressiveness": 2}}}
```

On its own this does nothing for 2 hours per tab; the saving in rank 1 needs the timer patch.

## Machine, build, method

- **Machine.** Mac17,3, Apple M5 (10 cores), 24 GB RAM, macOS 27.0 (26A5368g), on AC power at 100%, Low Power Mode off. The main display is 1470×956 points.
- **Browser.** `/Applications/Helium.app`, Helium 0.22.4.1, `Chrome/158.0.8127.88` (the ungoogled-chromium-based fork). The user's own running Helium was never touched.
- **Isolation.** Every run used a fresh `--user-data-dir` under `bench/tmp.nosync/` (the `.nosync` suffix keeps iCloud Drive from uploading temp profiles), its own `--remote-debugging-port` checked with `lsof` to belong to our PID, and `--window-size=1440,950`. Cleanup kills only processes whose start time matches ones we launched, then deletes the profile. Two seeded prefs: `helium.completed_onboarding=true` (skips the chrome://setup tab) and Local State `internal_only_uis_enabled=true` (Helium hides chrome://discards otherwise; UI only).
- **Workload.** 10 tabs: Wikipedia ("History of the Internet"), GitHub `torvalds/linux`, YouTube "Me at the zoo" (muted, then paused, with re-pause on any play event), Reddit `r/programming`, The Guardian international front, docs.python.org asyncio, MDN `Array`, bsky.app `@bsky.app`, Google Maps, and AP News. Tab 1 (Wikipedia) stays in the foreground; the other 9 are created as background tabs. Pages load 5 at a time over CDP `Page.navigate`, waiting for `loadEventEnd`.
- **Bad pages are detected and never counted.** A page is invalid when there's a navigation error, a non-2xx main-document status, a redirect off the expected host, a challenge or error title (Cloudflare "Just a moment", "Access denied", captcha, "Something went wrong" and similar) or a title that doesn't match the expected page. The pilot's Stack Overflow (403 Cloudflare challenge) and Amazon (503) were replaced with MDN and AP News. eBay (403) and Ars Technica (405 "confirm you are human") were tried and rejected. An invalid page is reloaded up to twice, as a user would. If it stays bad, the run is thrown away and redone with a fresh profile; two runs were rejected for GitHub 504s and are kept as `*-rejected*.json`. Before each run, a pre-flight GETs every site and waits while any returns 5xx. GitHub repo pages returned 504 or 500 from this network for about 30 minutes in total while githubstatus.com showed green. Reddit served a JS challenge on all 34 first visits and then redirected to the real page; that counts for memory (the content is real) and is excluded from timing.
- **Settle and memory.** 45 s after the last page load, total memory is the **sum of `ri_phys_footprint` (`proc_pid_rusage`, `RUSAGE_INFO_V4`, via ctypes) over every process in that instance**: the browser, GPU, utility, renderer and extension helpers, and its crashpad handler, found by parent PID, process group and `--user-data-dir`. It is never RSS. Each value is the median of 3 samples 2 s apart. Process types come from `--type=` and `--extension-process`.
- **Second-visit navigation timing.** After the settle snapshot, every URL is opened again in a fresh foreground tab of the same instance (warm HTTP cache), one at a time. The harness records Navigation Timing `responseStart`, `domContentLoadedEventEnd` and `loadEventEnd`. Loads that error, are challenged, or don't reach `loadEventEnd` within 40 s are dropped (16 of 340). Per config, the summary is the geometric mean over pages of (config median / baseline median).
- **Background phase** (configs marked bg). Starting after the second visits, 1 foreground and 9 background tabs sit for 240 s, with a memory sample every 30 s. By the final snapshot the 9 tabs have been hidden for about 5.5 to 6 minutes, past Chrome's 5-minute intensive-throttling grace period. Then tab states are read from chrome://discards and each background tab is reactivated, timing from `Target.activateTarget` to visible with `readyState=complete`.
- **Order and repeats.** Configs are shuffled within each repeat (seeded), so slow drifts in host load spread across configs.
- **Noise rule.** A difference counts only if the config's runs and baseline's runs don't overlap at all **and** the gap between the closest runs is wider than either group's own spread. Everything else is labeled **noise** whatever its median says. At n=2 this is deliberately strict, because non-overlap alone happens by chance 1 time in 3.

## Feature names: verified against this binary

Every feature, feature parameter and switch I used was confirmed with `strings -a ".../Helium Framework.framework/Helium Framework"` before each campaign (`validate_features()`; full list in `results/verified-features.json` and `results/feature-grep-158.txt`). In 158, `BASE_FEATURE(kName, ...)` stores the literal `kName` and the runtime name is `Name`, so a hit on `kSpareRendererForSitePerProcess` verifies `SpareRendererForSitePerProcess`.

- **Confirmed and used:** `SpareRendererForSitePerProcess`, `InfiniteTabsFreezing` (+ `num_protected_tabs`), `MemoryPurgeOnFreeze`, `IntensiveWakeUpThrottling` (+ `grace_period_seconds`), `PartitionAllocMemoryReclaimer` (+ `interval`), `PartitionAllocAdaptiveMemoryReclaimInterval`, `LowerPAMemoryLimitForNonMainRenderers`, `PartitionAllocSortActiveSlotSpans`, `PartitionAllocLargeEmptySlotSpanRing`, `PartitionAllocAdjustSizeWhenInForeground`, `Prerender2`, `DsePreload2`, `OmniboxDuiPrerendering`, `SearchPrefetchServicePrefetching`, `SearchNavigationPrefetch`, `OmniboxSearchPrefetchOnEnterKeyDown`, `NetworkContextPrefetch`, `PreloadTopChromeWebUI`, `ReclaimPrepaintTilesWhenIdle`, `ReclaimOldPrepaintTiles`.
- **Missing from this build, dropped:** `AggressiveSkiaGpuResourcePurge`, `HighEfficiencyModeTimeBeforeDiscard` (the old discard-timer param), `QuickIntensiveWakeUpThrottlingAfterLoading`, `ReduceGpuPriorityOnBackground`, `SpareRendererProcessPriority`, `V8EfficiencyModeTiering`, `V8LowMemoryModeForSubframes`, `V8MemoryReducerForSmallHeaps`, `PartitionAllocMakeSchedulerLoopQuarantinePurgeNoOp`, and any `time_before_discard` param. `kStopInBackground` is absent as an identifier; the feature exists under its legacy literal `stop-in-background`, which I did not test.
- **Previous agent's configs I corrected.** `--disable-extensions` does **not** unload uBO: it's a component extension, and its background page was still running. The no-uBO run instead turns uBO off through `chrome.management.setEnabled(id, false)` from chrome://extensions, the same toggle a user has. Its "search-preload-off" pref (`network_prediction_options=2`) is already Helium's state. Its `InfiniteTabsFreezing:num_protected_tabs/2` was testing something Helium already enables.
- **Excluded by design:** anything that weakens site isolation, the sandbox, or caps renderer process count.

## Results: settled state (10 tabs, 45 s after load)

Baseline: **1927 MB** median (1909 and 1946). Across all 31 uBO-on runs: median 1927, range 1711 to 2029, standard deviation 61 MB. The baseline breakdown is renderers 1252, GPU 424, browser 104, uBO extension 94 and utility 53 MB, across 22 to 23 processes: 15 to 16 renderers, 1 extension, 1 GPU, 4 utility and the browser (the crashpad handler is matched by `--database=` but was not seen running in these runs).

Navigation-timing columns are second-visit deltas against baseline. **All of them were taken under heavy host load and are not trustworthy** (see the next section).

| config | exact switches | n | median MB | delta vs baseline | runs | RAM verdict | renderers / ext / util / total | responseStart | DCL | load | nav verdict | Speedometer 3.1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | (none) | 2 | 1927 | - | 1909, 1946 | - | 15.5 / 1 / 4 / 22.5 | - | - | - | - | not measured |
| freeze-off | `--disable-features=InfiniteTabsFreezing` | 2 | 1801 | −126 (−6.5%) | 1711, 1891 | noise | 15.5 / 1 / 4 / 22.5 | +24% | +91% | +94% | noise | - |
| memory-saver-forced | Local State Memory Saver aggressive (+ forced discard in the bg phase) | 2 | 1900 | −28 (−1.4%) | 1862, 1937 | noise | 15 / 1 / 4 / 22 | +114% | +84% | +92% | noise | - |
| pa-reclaim-1s | `--enable-features=PartitionAllocMemoryReclaimer:interval/1s` | 2 | 1902 | −25 (−1.3%) | 1838, 1966 | noise | 15 / 1 / 4 / 22 | +9% | +31% | +37% | noise | not measured |
| memory-saver-aggressive | Local State `performance_tuning.high_efficiency_mode` state 2, aggressiveness 2 | 2 | 1906 | −22 (−1.1%) | 1887, 1924 | noise | 15.5 / 1 / 4 / 22.5 | −2% | −4% | −6% | noise | not measured |
| pa-lower-nonmain | `--enable-features=LowerPAMemoryLimitForNonMainRenderers` | 2 | 1925 | −2 (−0.1%) | 1897, 1953 | noise | 16 / 1 / 4 / 23 | +101% | +92% | +75% | "worse" (host load, see below) | 31.8 ± 3.9 (n=1, invalid window) |
| webui-preload-off | `--disable-features=PreloadTopChromeWebUI` | 2 | 1932 | +4 (+0.2%) | 1878, 1986 | noise | 16 / 1 / 4 / 23 | +22% | +49% | +73% | "worse" (host load) | - |
| spare-off | `--disable-features=SpareRendererForSitePerProcess` | 2 | 1934 | +7 (+0.4%) | 1883, 1985 | noise | 15 / 1 / 4 / 22 | +18% | +114% | +137% | noise | - |
| pa-sort-active | `--enable-features=PartitionAllocSortActiveSlotSpans` | 3 | 1943 | +16 (+0.8%) | 1854, 1943, 1968 | noise | 16 / 1 / 4 / 23 | +2% | −7% | −5% | noise | - |
| tile-reclaim | `--enable-features=ReclaimPrepaintTilesWhenIdle,ReclaimOldPrepaintTiles` | 2 | 1943 | +16 (+0.8%) | 1911, 1976 | noise | 15.5 / 1 / 4 / 22.5 | 0% | +10% | +7% | noise | - |
| preload-off | `--disable-features=Prerender2,DsePreload2,OmniboxDuiPrerendering,SearchPrefetchServicePrefetching,SearchNavigationPrefetch,OmniboxSearchPrefetchOnEnterKeyDown,NetworkContextPrefetch` | 2 | 1951 | +23 (+1.2%) | 1920, 1981 | noise | 15.5 / 1 / 4 / 22.5 | +64% | +100% | +98% | noise | - |
| pa-small-ring | `--disable-features=PartitionAllocLargeEmptySlotSpanRing,PartitionAllocAdjustSizeWhenInForeground` | 2 | 1952 | +24 (+1.3%) | 1942, 1962 | noise | 16 / 1 / 4 / 23 | −6% | +25% | +23% | noise | - |
| pa-adaptive-reclaim | `--enable-features=PartitionAllocAdaptiveMemoryReclaimInterval` | 2 | 1957 | +29 (+1.5%) | 1926, 1987 | noise | 15.5 / 1 / 4 / 22.5 | +17% | +13% | +9% | "worse" (host load) | - |
| freeze-purge | `--enable-features=MemoryPurgeOnFreeze` | 2 | 1964 | +36 (+1.9%) | 1927, 2001 | noise | 16 / 1 / 4 / 23 | +44% | +107% | +127% | noise | - |
| throttle-30s | `--enable-features=IntensiveWakeUpThrottling:grace_period_seconds/30` | 2 | 1976 | +48 (+2.5%) | 1922, 2029 | noise | 16 / 1 / 4 / 23 | +18% | +40% | +32% | "worse" (host load) | - |
| no-ublock | (uBO turned off via chrome.management) | 3 | 2129 | +201 (+10.4%) | 1844, 2129, 2147 | noise (2 of 3 runs far above) | 25 / 0 / 4 / 31 | +8% | +34% | +37% | noise | - |

Process counts: no flag changed the settled renderer count beyond the ±1 that baseline itself shows, except turning uBO off (+7 to 10).

**Idle cost, 8 s after launch with one blank tab.** `spare-off` runs with 1 renderer instead of 2 (314 and 335 MB against baseline's 330 and 340), so the spare renderer costs roughly 10 to 25 MB while idle (n=2; the other 27 runs' median at this point is 345 MB with 2 renderers). Once pages are open the spare doesn't change the total measurably. `webui-preload-off` showed no idle difference (346 and 349 MB, 2 renderers).

## Results: 10 tabs, 9 in the background for about 6 minutes

The background snapshot is taken 240 s after the second visits, when the 9 tabs have been hidden for about 5.5 to 6 minutes.

| config | n | median MB | delta vs baseline | runs | verdict | renderers left | frozen / discarded (of 9) | reactivation median / p90 / max |
|---|---|---|---|---|---|---|---|---|
| baseline | 2 | 1923 | - | 1923, 1924 | - | 15, 16 | 6/0, 7/0 | 100 / 313 / 499 ms |
| memory-saver-forced | 2 | **1224** | **−699 (−36.4%)** | 1186, 1262 | **real** | 8, 8 | 1/7, 1/7 | 673 / 1920 / 6198 ms |
| freeze-purge | 2 | 1883 | −40 (−2.1%) | 1793, 1973 | noise | 16, 16 | 7/0, 4/0 | 156 / 368 / 435 ms |
| memory-saver-aggressive | 2 | 1924 | +0 (0.0%) | 1885, 1962 | noise | 15, 16 | 6/0, 6/0 | 227 / 616 / 653 ms |
| throttle-30s | 2 | 1985 | +62 (+3.2%) | 1949, 2021 | noise | 16, 16 | 6/0, 6/0 | 285 / 523 / 927 ms |

- **Memory saver aggressive (real timer).** Over 6 minutes nothing was discarded, because the timer is 2 h (`MemorySaverModePolicy::GetTimeBeforeDiscardForCurrentMode`: aggressive 2 h, medium 4 h, conservative 6 h, from the 158 source in `sources/`).
- **How the discard timer was shortened.** No flag or pref does it in 158: the `HighEfficiencyModeTimeBeforeDiscard` param is gone, and the pref `performance_tuning.high_efficiency_mode.time_before_discard_in_minutes` is cleared at startup by `MigrateMultiStateMemorySaverModePref` and never read. Instead, at the start of the background phase, the harness clicks **[Proactive Discard]** on every hidden https tab in chrome://discards. That calls `discardById(id, PROACTIVE)`, the same `DiscardReason::PROACTIVE` that the Memory Saver timer callback uses. So it's equivalent to the timer expiring about 2.5 to 3 minutes after the tabs were hidden. The same eligibility rules apply: in each run, 2 of the 9 tabs refused ("Tab is updating favicon or title in the background", usually YouTube and Bluesky) and stayed alive, and 1 of those was frozen.
- **Reactivation cost.** Discarded tabs reload when you return to them: median 673 ms, p90 1.9 s, worst 6.2 s. Frozen-only tabs come back in 100 to 300 ms. Reactivation times are wall-clock and were also measured under host load.
- **What to patch in Helm.** In `chrome/browser/performance_manager/policies/memory_saver_mode_policy.cc`, `GetTimeBeforeDiscardForCurrentMode()` returns `base::Hours(2/4/6)`. Shortening it (for example 30 to 60 minutes for aggressive) and shipping Memory Saver on by default is the only change in this study with a large, measured saving. I measured the steady state after discarding, not any particular timer value.

## Speed: what was measured and how much to trust it

**Sequential navigation timing doesn't separate flag effects from host load.**
- Per-run geometric-mean second-visit `loadEventEnd` ranged from 735 to 2788 ms across all runs (3.8×) and correlated with host load average (r = 0.6, n = 31).
- The clearest proof is a built-in A/A pair. `memory-saver-aggressive` and `memory-saver-forced` launch the same browser with the same prefs and follow the same steps through the second visits; the forced discards happen only afterwards. Their load-time deltas still came out at −6% and +92%.
- The four configs that technically passed the noise rule as "worse" (`pa-lower-nonmain`, `webui-preload-off`, `pa-adaptive-reclaim`, `throttle-30s`) have no plausible way to slow a foreground navigation. `throttle-30s` only touches pages hidden for more than 30 s, and `webui-preload-off` only touches browser UI. They are host-load artifacts.
- So these numbers support neither "no slowdown" nor "slowdown" for any flag.

**Speedometer 3.1.** The plan was a headed, focused run, interleaving baseline with the three distinct launch configs that had the largest median settled saving: `memory-saver-aggressive` (which covers both memory-saver configs, since Speedometer is a single tab), `pa-reclaim-1s` and `pa-lower-nonmain`, with 3 runs each. The quiet-machine gate never passed on this host, so I started it with the gate disabled and the load logged per run.

**No valid Speedometer comparison exists.**
- One run completed: `pa-lower-nonmain`, 31.8 ± 3.9 (02:30 to 02:36 IST, load average 40 to 108, outside processes using about 7 cores). That window is one the coordinator flagged as invalid for speed (01:30 to 03:00), and there is no baseline score to compare against.
- The second run (`memory-saver-aggressive`) stalled at test 35 of 580 after 14 minutes. Its profile directory disappeared from under it during the iCloud toggle. I aborted it (`results/speed-speedometer-01-memory-saver-aggressive-stalled.json`).
- To run it properly on a quiet machine (load average under about 10), from `bench/`, with the default quiet gate (no outside process at or above 70% CPU, under 300% total):

```
.venv/bin/python ram_bench.py --mode speedometer --campaign speed --repeats 3 --configs baseline memory-saver-aggressive pa-reclaim-1s pa-lower-nonmain
.venv/bin/python analyze.py main speed
```

`bench/pair_bench.py` is ready but was not run before the compile. It runs baseline and a candidate at the same time, side by side, alternating second visits page by page, with an A/A control. That design cancels host drift and is the right way to measure navigation cost on a shared machine. I recommend it for any candidate Helm still cares about (`spare-off`, `MemoryPurgeOnFreeze`, a shorter discard timer) once the Mac is quiet (load average under about 10).

## Which conclusions still hold despite the load

- **Holds:** every memory conclusion (footprint isn't CPU-bound). That covers the −699 MB from discarding, +201 MB without uBO, uBO's own 92 MB, no single flag beating ±40 MB noise at settle, Memory Saver alone doing nothing for 2 h, and Helium already freezing background tabs and disabling preloading. One caveat: macOS memory pressure flipped between normal and warn (recorded per snapshot in the later runs), and Chromium purges a little on moderate pressure, which adds noise but would not create a 700 MB effect.
- **Holds, with load caveat:** reactivation costs (discarded tabs reload, frozen tabs don't). Absolute milliseconds are inflated by load; the ordering (discarded ≫ frozen) is mechanical.
- **Does not hold:** any navigation-timing delta, for or against a flag. The main campaign's second visits ran from 00:12 to 02:27 IST, with host load average 10 to 290 throughout, which includes the 01:30 to 03:00 stretch flagged as invalid. There is no Speedometer comparison at all. "Without slowing browsing" is therefore unverified for every flag. The one speed cost I can state is mechanical: a discarded tab reloads when you return to it.

## Files

- `ram_bench.py`: harness (web mode and speedometer mode), feature verification, pre-flight, page validation, discards.
- `configs.json`: exact configs. `analyze.py`: tables and noise rule. `pair_bench.py`: paired A/B design (not yet run). `ublock_relaunch.py`: uBO first-launch vs relaunch footprint (not yet run). `probe.py`: page and uBO-off probes.
- `results/main-web-RR-<config>.json`: one file per run (all processes with footprints, per-page first and second visit, timelines, chrome://discards states, reactivation). `*-rejected*.json`: runs thrown out for errored pages. `main-web-03-baseline-crashed.json`: the run lost when ~/Documents was swapped out. `main-console.log` and `speed-console.log`: harness output (the tail of `speed-console.log` went to the backup folder). `speed-speedometer-RR-<config>.json`: Speedometer runs. `summary-main.json`: everything aggregated. `results/previous-agent/`: the earlier pilot, kept but not used.
- `sources/`: Chromium 158 sources used to confirm defaults (`158-*` files fetched at tag 158.0.8127.88).
