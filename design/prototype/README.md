# Helm UI prototype

A clickable prototype of the Helm window. It's the design spec for the
Chromium views we'll build, so every state is real and interactive, not a
picture. v3 (2026-11-28) makes it rounder, puts the logo up front and moves
everything with one spring-based motion system. `MOTION.md` is the motion and
shape spec for native.

```bash
./capture.sh          # once: rebuild the page captures and favicons (not in git)
node serve.mjs 5517   # http://127.0.0.1:5517/
```

Open `#ui=sidebar&folders=off`, `#ui=top&folders=on`, or add `&ntp` to start on
a new tab.

## Decisions (asked and answered on 2026-11-28)

- **Two layouts, one tab model.** The switcher above the window flips between
  them (and so will onboarding's "Pick your look"):
  - **Sidebar, like Arc:** window controls and back/forward/reload sit at the
    top, then the Helm lockup, then the address pill. Clicking the pill opens
    ⌘E with the URL selected. Below that: the favorites grid, Pinned, a divider
    with Clear, New Tab, and Today (newest first). Spaces are at the bottom.
    There's no toolbar above the page; the page is a full-height card. ⌘S
    hides the sidebar and the left edge peeks it back.
  - **Top bar:** the Helm mark and wordmark in the left corner, a tab strip
    (pinned tabs show as icons), and a toolbar with the address field, site
    actions, downloads and the Agent button.
- **Folders are optional** and off by default. Turned on, they replace Pinned
  in the sidebar and become coloured tab groups in the top bar.
- **AI:** a right panel (⌘J) for Claude Code / Codex / T3 Code through Hitch.
  The new tab page has no AI on it.
- **Material:** ink chrome. The glow appears only when something is live: an
  agent working, the ⌘E bar, split drop zones, the new tab page. It also
  appears as the fluid ring around search fields.
- **v3 (from the user, same day):** "more premium", "more circular", "my logo
  more visible", "a lot of micro-animations", "smoother", plus an animated
  border in our colours around the search bar. The answers to those are
  below.

## What changed in v3

- **Rounder, with one radius system.** The window is 24 px, the page card 16
  (24 − 8 gap), and rows and tabs are 14 px soft pills (24 − 10 inset).
  Icon buttons are circles, the address bar is a full pill, ⌘E is 24 with 16 px
  rows inside, and popovers are 20 with 12 px rows. Toasts are pills and the
  favourites are squircles. The full token table is in `MOTION.md`.
- **The logo has a home.**
  - The sidebar header has a glyph-on-glow mark plus a "helm" wordmark, next
    to the current space.
  - The top bar shows the mark and wordmark in its left corner.
  - The mark breathes a soft glow halo. Its sail flutters on hover, and it
    draws itself in on load. Clicking it opens a new tab.
- **The new tab page is Google-shaped**, matching the extension NTP: the big
  Helm glyph where Google's logo goes, a pill search box ("Search Google or
  type a URL"), shortcut tiles, the boat, and the live brand glow behind it.
- **The hover pill.** One shared highlight springs between rows, tabs, ⌘E
  results, menu items and the switcher, then melts into the selection when
  the pointer leaves.
- **The fluid ring.** A living gradient border in the glow colours sits on the
  address pill, the toolbar field, the ⌘E field and the NTP search. Three
  layers drift at different speeds, so the colour pools instead of spinning.
  It's faint at rest and brighter on hover. Focus thickens it with a bloom and
  a speed burst. Each keystroke sends a surge round it, and submitting
  tightens it in a flash.
- **Everything moves, on the compositor.** Tabs crossfade with a touch of
  depth; new tabs grow out of the New Tab row; closed rows collapse while
  their siblings slide up; panes, the sidebar and the agent panel morph
  instead of re-laying out. The full per-interaction table is in `MOTION.md`.
  `motion.js` does springs, FLIP, the pill and the ring with no dependencies.

## What to try

| Do this | You see |
|---|---|
| Move the pointer down the sidebar or across the top tabs | The hover pill springs from row to row and settles into the selection when you leave. |
| Click a tab | The selection pill glides to it; the page crossfades (the new one arrives, the old one recedes). |
| ⌘T, or click the Helm lockup | A new row grows out of the New Tab row. On the new tab page the mark draws itself in, the search pill rises, the shortcut icons bounce in and the glow fades up. |
| Close a tab (hover, ×) | Its row collapses and the rows below slide up. |
| Hover, then click, the address pill | The fluid ring wakes on hover; click flashes it and ⌘E grows out of the pill. |
| ⌘E, then type | The ⌘E bar blurs into focus with the bloom and a ring burst; every keystroke surges round the ring; ↑ ↓ moves the pill; ↵ flashes and runs. It holds Ask Claude, Helm actions and tab search. |
| ⌘E, then ↵ on "Ask Claude" | The agent reads the GitHub repo and opens sign-in, while a ghost cursor shows where it clicks. The tab row gets a moving glow underline and the page gets a rotating glow rim. Steps slide in and their check marks draw. |
| (continued) | **Needs you.** The rim and the tab row turn Ember. The boat holds up a key, and a card asks to use your saved GitHub password ("Claude only sees dots") with one attention pulse and a breathing Ember glow. Allow once, Always or Deny. |
| Allow once | Helm fills the password, Claude signs in and stars the repo, the step list finishes and the boat celebrates. |
| ⌃2 / ⌃3 / ⌃4, or the split button | Two, three or four panes. Each page glides into its new cell; new panes scale in. Drag the gutters to resize, click a pane to focus it (Signal Blue ring). |
| Drag a tab from the sidebar onto the page | Drop zones fade in and one glowing highlight morphs between them: Split left/right, Stack, Make a 2 × 2 grid, or Replace. |
| ⌘S, or hover the left edge after | The sidebar slides away while the page card widens; the left edge peeks it back as a floating panel. |
| ⌘J | The agent panel slides in and the page card makes room. |
| Shopping → MacBook Air, then any other tab | Auto picture-in-picture: the video flies out of the page into a corner. Drag and let go and it's tossed to the nearest corner with your throw's velocity. |
| Downloads (sidebar footer) | Xcode downloading over 6 parallel connections: segments fill and shimmer, the numbers tick. |
| Sailing – Wikipedia → eye-off button | Pick mode. Hover the banner and click: it folds away and the article slides up. It stays hidden, with Undo. |
| Camera button | Full-page screenshot flash, then "Copied · Saved", plus Send to AI. |
| Press anything | Controls squish on press and spring back; round buttons lean toward the cursor. |

## Design tokens

- **Ink ramp** (OKLCH, hue 275, chroma ≈0.01, from window to pressed):
  0.135 / 0.165 / 0.205 / 0.245 / 0.300 (≈ `#07080B`, `#0D0E12`, `#16171C`,
  `#1F2026`, `#2C2D34`).
- **Text:** Paper (0.965) / 0.80 / 0.66. The faintest text still passes 4.5:1
  on the sidebar.
- **Accent jobs, one each:**
  - Signal Blue: focus and the selected pane.
  - Ember: "needs you".
  - Ok-green: done.
  - The glow (Ember → Flare → Sun → Violet → Signal → cyan): live state and
    the fluid ring only.
- **Type:** Geist 13 px for interface text and Geist Mono for URLs and
  shortcuts, both bundled. The wordmark is Geist 640 at −0.045em.
- **Shape:** window 24, page card 16, ⌘E 24/16, popovers 20/12, rows and tabs
  14, favourites 18 (squircle), icon buttons, the address bar, toasts and chips
  are full pills. Gaps are 8 px around the page and 6 px between split panes.
- **Motion:** five springs plus four fixed curves, all in `MOTION.md`, with
  stiffness/damping/mass and the cubic-bezier equivalent for `gfx::Tween`.
  - snap 700/50 (pills, rows)
  - glide 420/40 (panes, panels)
  - pop 520/37 (overlays, toasts)
  - toss 340/32 (PiP)
  - bounce 560/27 (favicons, check marks only)

  Moves read as done in 150–225 ms. Reduced motion turns everything into
  crossfades and the ring into a static, gently breathing border.

## Frame timing (smoothness proof)

The harness:

- Headless Helium 0.22.4.1 (Chromium 158), a fresh temp profile, 1464 × 924
  at 2× DPR, puppeteer-core with real mouse and keyboard input.
- A `requestAnimationFrame` sampler records every frame, and a
  `long-animation-frame` observer attributes the slow ones.
- Headless runs at a 60 Hz cadence (16.7 ms per frame).
- Raw data: `screens/v3-frame-timing.json`.

Machine: Apple M5, 10 cores. It was not idle: a Chromium compile and other
agents kept the load average at **326–423** throughout (`uptime`). That's
roughly 30–40 runnable threads per core.

| Scenario | Frames | Max (run A, load 326–358) | > 20 ms | Max (run B, load 364–423) | > 20 ms |
|---|---|---|---|---|---|
| Idle, sidebar, 3 s | 202 | 16.8 ms | 0 | 16.8 ms | 0 |
| Hovering down the sidebar | 185 | 16.8 ms | 0 | 16.8 ms | 0 |
| ⌘E: open, type, ↓ ×4, close | 180 | 16.8 ms | 0 | 16.8 ms | 0 |
| Switching tabs (5 clicks) | 168 | 16.8 ms | 0 | 16.8 ms | 0 |
| Split 1 → 2 → 3 → 4 → 1 | 198 | 16.8 ms | 0 | 16.8 ms | 0 |
| Sidebar collapse + expand | 108 | 16.8 ms | 0 | 16.8 ms | 0 |
| Agent panel open + close | 108 | 16.8 ms | 0 | 16.8 ms | 0 |
| Agent flow (run → needs you → allow → done) | 720 | 16.8 ms | 0 | 16.8 ms | 0 |
| New tab page (WebGL glow + ring), 3 s | 203 | 16.8 ms | 0 | 16.8 ms | 0 |
| Typing in the NTP search | 123 | 16.8 ms | 0 | 16.8 ms | 0 |
| Top bar: hovering across tabs | 106 | 16.8 ms | 0 | 33.3 ms | **1** |
| Top bar: switching tabs | 150 | 16.8 ms | 0 | 16.8 ms | 0 |

Run A had **0 of 2,552 frames over 20 ms**. Run B had **1 of 2,541**: a single
dropped frame while hovering the top tabs at load 423, with no long task
attributed, so the OS probably descheduled the renderer.

Fixes made while measuring:

- **New tab page:** the first version stalled 617 ms. The WebGL context setup
  is a 50–70 ms synchronous wait (traced as
  `GetRequestableExtensionsCHROMIUM`), now pre-warmed once at idle and shared.
- **Tab switches and split changes:** these dropped single frames while
  decoding 1920 × 3900 page captures, so the captures now decode
  asynchronously.
- **⌘E first open:** one 83 ms frame didn't reproduce under tracing (no
  main-thread task over 8 ms).
- **Split changes:** the longest main-thread task under tracing is a 26 ms
  commit when a new pane's page image first uploads.

## Not smooth yet, honestly

- **Under heavier load, single frames still drop** (one at load 423, above).
  Zero over 20 ms held in run A but not in run B.
- **Headless only.** These numbers are a 60 Hz headless cadence. I didn't
  measure a real 120 Hz window, to keep your Helium windows untouched. The
  rAF sampler also sees only main-thread frames. The compositor animations
  (rings, rims, WAAPI moves) would keep moving through a main-thread hitch.
- **Page cards stretch their corners while they morph** (split, sidebar,
  agent panel): the radius scales with the box for about 150 ms. Native
  should animate the clip rrect instead (`MOTION.md`).
- **Tab widths in the top strip jump** when a tab opens or closes. Positions
  slide (FLIP), but widths don't animate, because that would mean animating
  layout. Chrome's tab strip animates bounds natively, which is the right
  call there.
- **Text in the page captures squeezes during a sidebar or panel morph.** It
  scales with the card's width, where a real page would reflow at the end.
- **The brand mark's draw-in and sail flutter animate SVG paths.** Those run
  on the main thread; they're tiny and once-only, but not compositor work.
- **The agent rim is a large rotating layer** masked to a 1.5 px ring.
  It's cheap on the M5, but native should stroke a sweep-gradient rrect
  instead.
- **Fast typing in ⌘E** re-renders the result list on every keystroke. The
  pill retargets smoothly, but rows don't animate in and out between queries
  yet.
- **The first new tab within ~2 s of launch** (before the glow has warmed up)
  shows the CSS poster first, and the WebGL glow fades in ~0.8 s later.

## QA

Screens are in `screens/` (local only):

- `v3-*.png`: both layouts with and without folders, the NTP in both, ⌘E open,
  split three and four, the agent Needs-you and done states, drop zones,
  the split menu, downloads, hide-distractions, sidebar peek, a tossed PiP,
  and the NTP with reduced motion.
- `v3-ring-*.png`: fluid-ring close-ups at 2× (address bar rest and hover,
  ⌘E focus and idle, NTP idle, focus and typing).
- `v3-cast-*.mp4`: 60 fps screencasts of the sidebar, ⌘E, split, panels,
  agent, NTP and PiP.

`window.__helm` exposes the state and the main actions for scripted QA. A
fresh headless Helium profile reloads tabs opened in its first ~2.5 s (its
bundled content blocker starting up), so QA scripts should wait a few seconds
after launch before loading the prototype.

## Files

| File | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js` | The window: state, rendering, every interaction |
| `motion.js` | The motion system: spring math (`linear()` and bezier fits), WAAPI helpers, FLIP and morph, the hover pill, magnetic hover, number ticks, the fluid ring, the brand glyph |
| `MOTION.md` | The motion and shape spec for native: tokens, per-interaction table, pill and ring construction |
| `glow.js` | WebGL renderer for `assets/glow.json` (36 Gaussian blobs fitted to the icon glow); one shared instance |
| `icons.js` | 57 Lucide icons, inlined |
| `vendor/mascot/` | Paper Boat controller and states, from `brand/mascot-svg` |
| `serve.mjs` | Static server (handles the space in the folder path; serves `/` as HTML) |
| `capture.sh` | Rebuilds `assets/pages` and `assets/favicons` |
| `screens/` | QA screenshots, screencasts and frame timings (local only) |

## Not real yet

- Spaces switching, settings, history and back/forward only show toasts. NTP
  search shows a toast unless it matches an open site.
- The agent runs one scripted task (star the repo) on page captures. Real
  agents arrive with Hitch over MCP.
- Page coordinates (the GitHub buttons, the login fields, the Wikipedia
  banner) match the captures from 2026-11-28.
