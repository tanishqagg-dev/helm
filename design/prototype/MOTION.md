# Helm motion and shape spec (prototype v3)

This is the contract between the prototype and the native Chromium chrome.
Every number here comes from `motion.js` and `styles.css`. Where they differ
from this file, the code wins and this file is out of date.

To regenerate the spring table:

```bash
node -e "import('./motion.js').then(M => { for (const [n, s] of Object.entries(M.SPRINGS)) console.log(n, M.springEasing(s).duration, M.fitBezier(s)) })"
```

## Principles

- **Springs for anything that moves through space**: pills, rows, panes,
  panels, overlays and the PiP. Fixed curves are for colour, opacity and
  crossfades.
- **Product timing.** Moves read as done in 150–225 ms (95% of the distance).
  Exits run at about 75% of the entry time and accelerate away.
- **No bounce for its own sake.** Every spring except `bounce` is at least
  ζ 0.81, which overshoots by 1.3% or less. `bounce` is used only for favicons
  and the agent's check mark, where a small landing reads as "arrived".
- **Compositor-only properties**: transform, opacity, filter and clip-path.
  Nothing animates width, height, top, left or grid tracks. A layout change
  happens in one frame and FLIP or morph animates it visually. `will-change`
  is set when an animation starts and cleared when it ends.
- **Reduced motion means crossfades only.** Every helper in `motion.js` drops
  transforms and filters and keeps an opacity fade of at most 160 ms. Idle loops stop. The
  fluid ring becomes a static ring with a gentle opacity breathe.

## Shape: radius tokens

Nested corners follow the rule inner = outer − padding, so concentric corners
stay parallel.

| Token | px | Used for | Derivation |
|---|---|---|---|
| `--r-window` | 24 | Window (macOS 26) | |
| `--r-card` | 16 | Page card, split panes, agent card | 24 − 8 gap |
| `--r-cmd` | 24 | ⌘E bar | |
| `--r-cmd-in` | 16 | ⌘E field, ⌘E rows, ⌘E pills | 24 − 8 padding |
| `--r-pop` | 20 | Popovers, PiP, peeked sidebar | |
| `--r-pop-in` | 12 | Rows and pills inside popovers | 20 − 8 padding |
| `--r-row` | 14 | Sidebar rows and top tabs (34 px tall), hover/selection pills | 24 − 10 sidebar inset |
| `--r-fav` | 18 | Favourites, drawn as squircles (`corner-shape: squircle`) | |
| `--r-zone` | 12 | Split drop zones | 16 − 4 inset |
| `--r-pill` | 999 | Address bar, every icon button (30 px circle), toasts, chips, buttons, kbd keys (7) | full pill |
| Brand mark | 30% + squircle | The glyph-on-glow tile (30 px sidebar, 24 px top bar, 17–18 px small) | app-icon shape |

Natively, `corner-shape: squircle` is a superellipse corner. Skia has no rrect
for it, so draw it with an `SkPath` and fall back to the round radius.

## Spring tokens

| Token | Stiffness | Damping | Mass | ζ | 95% at | Settles (0.1%) | Overshoot | Best-fit cubic-bezier (for `gfx::Tween`) | Fit max error |
|---|---|---|---|---|---|---|---|---|---|
| `snap` | 700 | 50 | 1 | 0.94 | 164 ms | 286 ms | 0.0% | `cubic-bezier(0.257, 0.301, 0.137, 1.072)` | 1.7% |
| `glide` | 420 | 40 | 1 | 0.98 | 223 ms | 415 ms | 0.0% | `cubic-bezier(0.262, 0.388, 0.105, 1.071)` | 2.1% |
| `pop` | 520 | 37 | 1 | 0.81 | 152 ms | 376 ms | 1.3% | `cubic-bezier(0.326, 0.629, 0.075, 1.132)` | 3.4% |
| `toss` | 340 | 32 | 1 | 0.87 | 206 ms | 475 ms | 0.4% | `cubic-bezier(0.303, 0.559, 0.079, 1.113)` | 3.0% |
| `bounce` | 560 | 27 | 1 | 0.57 | 223 ms | 526 ms | 11.3% | `cubic-bezier(0.392, 1.738, 0, 0.865)` (poor fit) | 7.9% |

The fixed curves:

| Token | Curve | Used for |
|---|---|---|
| `outQuint` | `cubic-bezier(0.22, 1, 0.36, 1)` | Crossfades, colour, opacity |
| `outExpo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Blooms and glows |
| `exit` | `cubic-bezier(0.4, 0, 1, 1)` | Everything leaving |
| `inOut` | `cubic-bezier(0.65, 0, 0.35, 1)` | Ghost-cursor travel, the banner fold |

The durations are press 90 ms, fast 150 ms, base 220 ms and slow 360 ms.

### How to use these in Chromium

- **Fire-and-forget moves** (open, close, enter, exit, FLIP) use the settle
  duration and the bezier. `ui::LayerAnimator` only takes a
  `gfx::Tween::Type`, so add one `Tween::Type` per token that evaluates
  `gfx::CubicBezier(x1, y1, x2, y2).Solve(t)`. The nearest stock curve for
  `glide` and `snap` is Material's emphasized decelerate, `ACCEL_20_DECEL_100`
  = (0.2, 0, 0, 1). It's close but starts slower; prefer the fitted curve.
- **Bounce** is a poor bezier fit (overshoot, then settle). Use the
  `linear()` points from `M.springEasing(SPRINGS.bounce).points`, which is 34
  points, as keyframes, or tick the analytic spring.
- **Interruptible moves** (the hover pill, PiP toss, a drop zone highlight)
  must keep their velocity when retargeted. Port `springAt()` from
  `motion.js`, a 20-line analytic damped oscillator, and drive it from a
  `ui::CompositorAnimationObserver` tick. On each retarget, read the current
  value and velocity, then restart from there. I didn't find a spring curve in
  `ui/gfx/animation`. If you use `LayerAnimator` with
  `IMMEDIATELY_ANIMATE_TO_NEW_TARGET` instead, the move starts from the
  current value with zero velocity. That's acceptable, but fast hovers feel a
  little stickier.
- **CSS side** (WebUI, NTP): `motion.js` publishes `--spring-<name>` as a CSS
  `linear()` easing and `--spring-<name>-d` as its duration, so transitions
  use the exact spring.

## The hover pill (the signature interaction)

One shared highlight per list, used in sidebar rows, top tabs, the ⌘E list,
popover menus and the prototype's segmented switcher.

**Two pills per list.** Both sit under the row content; rows have transparent
backgrounds.

| Pill | Fill (OKLCH → sRGB) | Follows |
|---|---|---|
| Selection | `oklch(0.232 0.011 275)` ≈ `#1C1D23` (sidebar/tabs); `--ink-3` in ⌘E and menus | The focused item |
| Hover | `oklch(0.172 0.009 275)` ≈ `#0F1014` (sidebar/tabs); `--ink-2` in menus | The pointer |

In split view, tabs that are visible in a non-focused pane get a static 3.5%
white wash instead of a pill.

**Geometry.**

- The target is the item's layout rect in list coordinates, measured from
  `offsetLeft`/`offsetTop`, so in-flight transforms don't count.
- The height is the row height (34 px for rows and tabs, 42 px in ⌘E, 38 px in
  menus).
- The radius is min(token, h/2): 14 for rows, 16 for ⌘E, 12 for menus, full
  for the switcher.

**Drawing.** The pill is three opaque layers, so every frame is transform
only and the radius never stretches:

```
left cap   : w = 2r, h, radius r      transform = translate(x, y)
middle     : w = 100, h, no radius     transform = translate(x + r, y) · scaleX((width − 2r) / 100)   (origin 0,0)
right cap  : w = 2r, h, radius r      transform = translate(x + width − 2r, y)
```

The caps overlap the middle, which hides anti-aliasing seams. The parts must
be opaque. In views, that's three `ui::Layer`s (one `LAYER_SOLID_COLOR` middle
and two small textured caps, or solid layers with
`SetRoundedCornerRadius`) animated with transform elements, which run on the
compositor thread. A simpler equivalent is one solid-colour layer with rounded
corners whose bounds are animated. Bounds animation ticks on the UI thread,
but it's a tiny layer.

**Motion.**

- x, y and width are three independent `snap` springs. They're analytic and
  keep their velocity when retargeted.
- **Pointer enters a list:** if the hover pill has been hidden for more than
  260 ms, it appears directly on the item (no travel) and fades in over 90 ms.
  Otherwise it springs from where it is.
- **Pointer moves to another item:** retarget the springs; the velocity
  carries over.
- **Pointer leaves the list:** the hover pill springs toward the selected item
  while fading out over 160 ms. It visually merges into the selection.
- **Selection changes** (click, ⌃1–4, ↑↓ in ⌘E): the selection pill springs to
  the new item. The first time it's shown, it jumps.
- **List reflows** (a tab opens or closes, a folder expands): re-measure both
  pills after layout and retarget. The rows FLIP with the same `snap` spring,
  so the pill and its row travel together.
- `will-change: transform` is on the three parts only while they're moving.

## Fluid ring (the search-field signature)

It's on the sidebar address pill, the top-bar address field, the ⌘E field and
the NTP search pill. It's built by `motion.js` `FluidRing`.

**Layers.** Each is a 192 px bitmap drawn once on a canvas, scaled up and
rotated on the compositor. Colour stops are sampled around the icon glow in
`assets/glow.json` (ring r = 0.46), then reordered so the warm and cool halves
meet through violet:
`#F82E21 → #FA8608 → #FFC21A → #FA8608 → #C44A4C → #9157E9 → #3B1AD2 → #0330F9 → #00C8FF → #7B3BFF → #A558BC → #F82E21`.

| Layer | What | Size | Pivot | Speed |
|---|---|---|---|---|
| `base` | Full spectrum conic | 1.05 × field diagonal | Centre | 16 s/turn, clockwise |
| `pool` | Two soft lobes (Signal→cyan, Flare→Ember), `plus-lighter`, 55% | 1.4 × diagonal | 44% / 56% (orbits) | 9.5 s/turn, counter-clockwise |
| `spark` | Two thin white-hot arcs, `plus-lighter` | 1.4 × diagonal | 57% / 45% (orbits) | 6.2 s/turn, clockwise |
| `comet` ×2 | One bright arc, used only for keystroke surges | 1.02 × diagonal | Centre | On demand |

The off-centre pivots and the three speeds (16 / 9.5 / 6.2 s, not multiples
of each other) mean the colour pools and drifts instead of visibly spinning.

**Construction, back to front.**

1. **Bloom**: `base` and `pool` again, clipped to the field shape, then
   `blur(12–16px)`.
2. **Edge**: a hairline base of `oklch(1 0 0 / .07)` plus the layers, clipped
   to the field shape.
3. **Inner fill B**: opaque, inset 2.25 px.
4. **Inner fill A**: opaque, inset 1 px.
5. The field's content.

The ring is whatever the fills leave uncovered. Fading fill A out thickens the
ring from 1 px to 2.25 px with no geometry change. Natively: an `SkPaint` with
an `SkShader::MakeSweepGradient` stroked along the field's rrect, rotating the
shader matrix per frame, works too. The layered version exists to keep the
browser's main thread out of it.

**States.** These are CSS custom properties on the field: `--fr-i`, `--fr-a`,
`--fr-bloom` and `--fr-bs`.

| State | When | Edge colour | Ring width | Bloom opacity | Bloom scale | Rotation |
|---|---|---|---|---|---|---|
| `rest` | Address bars, not hovered | 0.16 | 1 px | 0 | 0.97 | Paused (static colour, no frames produced) |
| `idle` | ⌘E open, NTP; or a focused field after a quiet spell | 0.50 (NTP 0.62) | 1 px | 0.14 (NTP 0.18) | 0.98 | 0.6× (NTP 0.51×) |
| `hover` | Pointer over the field | 0.85 | ≈1.6 px (fill A at 50%) | 0.30 | 1.0 | 1× |
| `focus` | Field gains focus | 1.0 | 2.25 px | 0.62 | 1.035 | Burst, then 1× |

The transitions are: edge colour 260 ms `outQuint`, ring width 260 ms
`outQuint`, bloom opacity 380 ms `outQuint`, and bloom scale on the `glide`
spring.

- **Focus burst**: playback rate 3.4× → 2.5× → 1.8× → 1.35× → 1× at 0 / 120 /
  260 / 420 / 620 ms. It uses `updatePlaybackRate`, so the angle never jumps.
- **Settle**: ⌘E stays focused while open, so after 1.4 s without typing it
  calms to `idle`. The NTP calms after 2.4 s. Typing wakes it back to `focus`.
- **Keystroke**: a comet sweeps 200° from a random angle in 720 ms
  `outQuint`. Its opacity goes 0 → 1 (by 18%) → 0. Two comets alternate, so
  fast typing overlaps them. The bloom adds +0.22 opacity for 520 ms.
- **Submit**: one tightening flash.
  - The edge goes to brightness(1.9) saturate(1.2) at full opacity and eases
    back over 420 ms.
  - Fill A is forced off (thick ring) for the first 35%.
  - The bloom jumps to 0.95 at scale 1.14 and pulls in to its state value
    over 460 ms `outExpo`.
- **Hidden** (off screen, tab hidden or `display: none`): every layer
  animation pauses.
- **Reduced motion**: no rotation, comets or bursts. The edge opacity breathes
  0.7 ↔ 1 over 3.6 s. State changes are crossfades.

## Per-interaction table

| Trigger | What moves | Curve | Duration |
|---|---|---|---|
| Hover a row, tab, ⌘E row or menu item | Hover pill (x, y, width) | `snap` spring, keeps velocity | 164 ms to 95% |
| Select a tab | Selection pill to the new row/tab | `snap` | 164 ms |
| | New page in: opacity 0→1, scale 1.012→1 (it arrives) | `outQuint` | 240 ms |
| | Old page under it: scale 1→0.985 (it recedes), then removed | `outQuint` | 240 ms |
| New tab (⌘T, lockup, row) | New row grows out of the New Tab row: translateY −34→0, scaleY 0.6→1, fade | `pop` | 376 ms |
| | Rows below slide down (FLIP) | `snap` | 286 ms |
| | NTP mark draws: outline trace, then fill | `inOut` 760 ms, then fill 300 ms at +600 ms | ≈ 900 ms, once |
| | NTP search pill rises: translateY 10→0, scale 0.98→1 | `pop`, delay 90 ms | 376 ms |
| | Shortcut icons bounce in: scale 0.5→1 | `bounce`, stagger 34 ms from 180 ms | 526 ms each |
| | Shared WebGL glow canvas moves in and fades in over the CSS poster | `outQuint` at +120 ms | 600 ms |
| Close a tab | Ghost row: fade, translateX −10, scaleY 0.7 | `exit` | 170 ms |
| | Siblings slide up (FLIP) | `snap` | 286 ms |
| Expand a folder | Children: translateY −8→0 and fade | `pop`, stagger 32 ms (max 8) | 376 ms |
| | Guide line: scaleY 0→1 | `outQuint` | 300 ms |
| | Chevron rotates 90°; rows below FLIP | `snap` | 286 ms |
| Collapse a folder | Children: translateY −6 and fade; rows below FLIP up | `exit` / `snap` | 120 / 286 ms |
| ⌘S collapse | Sidebar: translateX 0→−28, fade | `exit` | 190 ms |
| | Page card morphs to the full width; page counter-scaled (width-fit) | `glide` | 415 ms |
| ⌘S expand | Sidebar: translateX −28→0, fade (20 ms delay); card morphs back | `glide` | 415 ms |
| Peek (left edge) | Sidebar overlay: translateX −18→0, scale 0.98→1, fade | `pop` / exit 150 ms `exit` | 376 ms |
| ⌘J agent panel | Panel: translateX 48→0, fade; page card morphs | `glide` | 415 ms |
| | Top bar: toolbar buttons and tabs FLIP on x; URL pill morphs (content not scaled) | `glide` | 415 ms |
| | Close: translateX 0→48, fade | `exit` | 200 ms |
| ⌃1–4, split menu, drop | Panes that stay: translate + scale to the new cell; page width-fit; the NTP keeps its size | `glide` | 415 ms |
| | New panes: scale 0.94→1, fade, delay 60 ms | `glide` | 415 ms |
| | Removed panes: scale 0.94, fade, in place | `exit` | 170 ms |
| | Gutters fade in, delay 240 ms | linear-ish | 200 ms |
| Drag a tab over the page | Zone outlines: scale 0.97→1, fade, stagger 30 ms | `outQuint` | 200 ms |
| | Highlight morphs between zones (clip-path inset + evenodd ring path) | four `snap` springs | 164 ms |
| | Glow on the highlight ring rotates | linear | 3 s/turn |
| ⌘E open | Box: scale 0.9→1 from the opener's centre, blur 10→0 px, fade | `pop` | 376 ms |
| | Bloom: scale 0.6→1, opacity 0→0.5 | `outExpo` | 700 ms |
| | Rows: translateY 6→0, fade, stagger 16 ms | `pop` | 376 ms |
| | Scrim fade; field ring focus burst | `outQuint` | 200 ms |
| ⌘E ↑ ↓ or hover | Selection pill | `snap` | 164 ms |
| ⌘E ↵ | Ring flash; the box closes at +150 ms | see ring | 420 ms |
| ⌘E esc or click-out | Box: scale 0.97, blur 4 px, fade; bloom and scrim fade | `exit` | 150 ms |
| Pointer over ⌘E | Bloom leans toward the cursor (≤ 18 × 12 px) | `outQuint` | 900 ms |
| Popover open | Scale 0.9→1 from the anchor's centre, fade; items translateY 4→0, stagger 22 ms | `pop` | 376 ms |
| Popover close | Scale 0.96, fade | `exit` | 130 ms |
| Toast in | Pill: translateY 18→0, scale 0.88→1 from bottom centre, fade; older toasts FLIP up | `pop` | 376 ms |
| Toast out | translateY 6, scale 0.94, fade; the rest FLIP | `exit` / `pop` | 150 ms |
| Auto-PiP (leave a playing tab) | Video flies from the page rect to the corner: translate + uniform scale k→1, opacity 0.25→1 | `glide` | 415 ms |
| PiP toss (release a drag) | Corner = position + velocity × 0.14 s; 2D spring with the release velocity | `toss` | 206 ms to 95% |
| PiP close | Scale 0.9, translateY 12, fade | `exit` | 160 ms |
| Agent step added | Row: translateY 10→0, fade; previous connector line scaleY 0→1 | `pop` / `glide` | 376 / 415 ms |
| Agent step done | Check mark strokes in; the circle lands at scale 0.6→1 | `outQuint` 340 ms (+60 ms) / `bounce` | ≈ 400 ms |
| Needs you | Card: translateY 12→0, scale 0.97→1; one Ember pulse ring (scale 1→1.07, opacity 0.9→0) at +280 ms | `pop` / `outExpo` 760 ms | once |
| | Ember glow behind the card breathes: opacity 0.35↔1, scale 0.97↔1.02 | `inOut` | 2.8 s alternate, loops |
| | Page rim turns solid Ember; inner glow breathes | `inOut` | 1.6 s alternate |
| Agent working | Page rim: conic glow rotates; inner glow breathes | linear / `inOut` | 5 s/turn / 2.4 s |
| | Row and tab wake underline slides | linear translateX | 1.8 s loop |
| | Ghost cursor travels; the click squishes it (0.82) plus a ripple | `inOut` / `outQuint` | 640 / 260 / 560 ms |
| Page loads (first paint, agent navigation, tile click) | Favicon: scale 0.4–0.55→1, fade, stagger 22 ms on first paint | `bounce` | 526 ms |
| Blocked-tracker badge | Number ticks from the old value | quartic ease-out | 520 ms |
| Downloads | Segment fill scaleX (500 ms updates, so linear); shimmer slides per segment | linear / `inOut` | 520 ms / 1.5 s loop, stagger 140 ms |
| | Bytes, speed and minutes tick (popover open only) | quartic ease-out | 460 ms |
| Brand mark, idle | Halo breathes: opacity 0.32↔0.72, scale 0.84↔1.06 | `inOut` | 5.6 s alternate, loops |
| Brand mark, hover | Sail flutters (skewY / scaleX keyframes around the mast foot); halo speeds up | `outQuint` | 900 ms |
| Brand mark, load | Outline draws in, then fills | as NTP | once |
| Press any control | scale 1→0.93 on down; spring back on release | `outQuint` 90 ms / `pop` | 376 ms |
| Magnetic hover (icon buttons, favourites, tiles) | translate toward the cursor × 0.18, ≤ 3 px | `outQuint` | 260 ms |
| Reload | Icon spins 360°; page crossfades | `outQuint` | 560 / 240 ms |
| Screenshot | White flash 0.85→0; the card squeezes 0.992→1 | `outQuint` / `pop` | 420 ms |
| Hide a banner | Banner folds (rotateX 0→−80°, fade); the content below slides up (FLIP) | `inOut` 300 ms / `glide` | 300 + 415 ms |
| Switch layout (sidebar ↔ top bar) | Page card morphs; chrome slides in (translateY −8 or translateX −16) | `glide` | 415 ms |
| NTP search focus | Glow brightens 1→1.14 and surges; veil lifts to 0.82 | per-frame ease (0.06) / `outQuint` | 600 ms |

## Implementation notes for native

- **FLIP and morph.** Change layout in one frame, then animate from the old
  rect: transform = translate(Δx, Δy) · scale(old/new) → identity.
  - Page content gets the counter transform scale(1, sx/sy) (width-fit), so a
    reflowed page grows or shrinks smoothly instead of squashing.
  - The NTP (fixed layout) gets scale(1/sx, 1/sy), so it keeps its size.
  - Corner radii stretch with the box while it moves (at most 2× for ~150 ms).
    Natively, animate the clip rrect instead and the corners stay true.
- **Exits are ghosts.** Removed rows, panes and toasts stay where they were
  (absolutely positioned) while they fade, so siblings can FLIP under them.
- **The NTP's WebGL glow** costs 50–70 ms of synchronous context setup on the
  main thread. There's one shared context, created at idle right after
  start-up. Its canvas moves into whichever new tab page opens and fades in
  over 600 ms above a CSS poster of the same palette. Opening a new tab never
  pays for the setup. If the first new tab opens before the pre-warm has run,
  the setup waits until the arrival motion is done (~820 ms).
- **Page captures decode asynchronously** (`decoding="async"`). The crossfade
  starts with the new page at opacity 0, so a page that isn't decoded yet is
  never seen, and the decode can't hold a frame. Natively the equivalent is
  not blocking the tab-switch animation on the first paint of the new tab.

## Measured smoothness

See "Frame timing" in `README.md` for the numbers, the machine load and what
isn't smooth yet.
