# Helm Core

Helm's built-in extension: the Cmd+E command bar, the new tab page, the agent panel (Cmd+J), full-page screenshots and distraction hiding. Plain Manifest V3, vanilla JS, no build step, no remote code, no analytics. The new tab page goes online only when you search: suggestions once you type (you can turn them off), the search itself, and an image upload to Google Lens when you press Enter. Everything else makes no network requests.

It ships hidden, as a Chromium component extension loaded from the browser's resources.

- Extension ID: `ienkocggofondbjhechjajhknlmkibgg`
- The ID comes from the `key` in `manifest.json` (an RSA-2048 public key). The private key is `helm/extension/keys/helm-core.pem`. It is git-ignored and must stay out of this folder.
- The ID is SHA-256 of the DER public key, first 32 hex digits mapped `0-f` to `a-p`. The test harness checks that Helium computes the same ID.

## What each file does

| File | Role |
| --- | --- |
| `manifest.json` | Permissions, `_execute_action` on Cmd+E, `toggle-agent` on Cmd+J, the new tab override, the side panel, content scripts |
| `ui.css` | Design tokens and shared controls from the prototype (ink ramp, accents, type, buttons, chips), plus the shared hover pill and fluid ring styles |
| `motion.js` | Helm's motion system, shared by all three surfaces: springs as CSS `linear()` easings, WAAPI helpers, FLIP, the hover pill, the fluid ring |
| `fonts/` | Geist and Geist Mono, subset to Latin (SIL OFL, `OFL.txt`) |
| `icons.js` | The Lucide icons the UI draws |
| `vendor/mascot.js`, `vendor/mascot-states.js` | The Paper Boat controller and the 10 states Helm Core uses, from `brand/mascot-svg` |
| `glow.js`, `glow.json` | The live WebGL Helm glow and its fitted spec; colour palettes (Helm, Ocean, Sunset, Mono), the light-mode version, still mode, swatches and snapshots |
| `popup.html`, `popup.css`, `popup.js` | The command bar (the toolbar popup) |
| `actions.js` | Action registry for the command bar's Helm group |
| `ask.js` | Hands text to the agent panel and opens it |
| `newtab.html`, `newtab.css`, `newtab.js` | The new tab page: layout, looks, the mark, the crossfade |
| `ntp-boot.js` | Runs before the new tab's first paint and sets the saved look, so it never flashes the default |
| `ntp-settings.js` | New tab settings (`chrome.storage.sync`), engines, shortcuts storage, the local photo (IndexedDB) and its contrast scrims |
| `ntp-search.js` | The search pill: suggestions, keyboard, search by image (paste, drop, camera button, image links) and the Lens hand-off |
| `ntp-tiles.js` | Shortcut tiles: most visited or your own, add/edit/remove with Undo, magnetic hover |
| `ntp-customize.js`, `ntp-customize.css` | The Customize panel, loaded on the first pencil click |
| `panel.html`, `panel.css`, `panel.js` | The agent side panel |
| `demo.js` | The panel's demo mode (scripted, touches no pages) |
| `agent.js` | Worker side of the agent panel: the Hitch session, state, "Always" approvals |
| `site.js` | Which pages Helm Core may act on; address detection; favicons |
| `worker.js` | Service worker: screenshot pipeline, toast port, Hitch hand-off, prehide registration, agent port, Cmd+J |
| `capture.js` | `chrome.debugger` capture |
| `offscreen.html`, `offscreen.js` | Stitches tiles, holds the PNG and its blob URL |
| `png.js` | Streaming PNG encoder |
| `toast.js` | In-page toast: copies the PNG, offers Send to AI. Injected only after a capture |
| `hitch.js` | The one module that talks to Hitch. Reuse it for future AI actions |
| `hide-rules.js`, `hide.js` | Hide-an-item rules and the picker |
| `prehide.css` | Holds pages that have rules invisible until those rules apply |
| `clean.js` | Auto-clean |
| `content.js` | Routes command-bar requests to `hide.js` and `clean.js` |
| `LICENSES.txt` | Notices for Lucide (ISC), Phosphor (MIT, in the boat's props) and the fonts |

`helm/extension/tools/vendor.mjs` refreshes the copied files (boat states, glow spec, icons, and with `fonts`, the font subsets). It is not a build step: its output is checked in.

The shipped files total 502,727 bytes on 2026-11-28 (budget 520 KB, raised from 400 KB for the v3 new tab): the boat states are 130 KB, the fonts 34 KB, and the new tab's own files about 152 KB (`motion.js` is shared with the bar and the panel). This README (about 46 KB) is not shipped; with it the folder is about 549 KB. `dev.sh` turns every file except this README into a pak resource; `patches/helm/core` reserves 60 resource ids for them, and Helm Core uses 48.

## Command bar

Cmd+E (Ctrl+E elsewhere) is the suggested key for `_execute_action`, so it opens the popup on every page, `helium://` pages included. The toolbar button opens the same popup. There is no context menu.

It is the prototype's ⌘E bar (`helm/design/prototype`): ink box, the glow bloom behind it, three groups and a footer. Since v3 it shares the new tab's shapes and motion: a 28 px box, the field as a pill with the fluid ring round it (60% intensity, a small surge per keystroke), and the selection drawn by one highlight pill that springs from row to row (`motion.js` `hoverPill`). The box drops in on a spring and the rows arrive a beat apart.

- **Ask.** "Ask Claude to do something in this tab", or `Ask Claude: “<query>”` once you type. Enter opens the agent panel in this window and hands it the query (`ask.js`). The row's icon is the Paper Boat (`still`), loaded after the bar's first render so it never slows the bar down.
- **Helm.** The actions below. When the query matches an action, Helm moves above Ask, as in the prototype.
- **Tabs.** Fuzzy search over every open tab (`chrome.tabs`), by title, host or a part of the host. With no query it lists the four most recently used tabs. Enter switches to the tab and focuses its window.

The search field has focus on open. ↑/↓ (or Ctrl+N/Ctrl+P) move, Enter runs, Esc closes. Matching ranks exact aliases first, then title prefix, every-word prefix (`auto cl`), initials, word prefix, and finally loose subsequence for queries of three or more characters. The footer shows the Helm glyph, `host · N hidden · M auto-cleaned`, and the key hints.

| Action | Aliases |
| --- | --- |
| Screenshot full page | ss, shot, screenshot, capture, png, image, copy, save |
| Hide an item | pick, hide, focus, distraction, remove, block, zap |
| Show hidden items on this site (then "Hide items again") | show, unhide, reveal, hidden, focus |
| Forget hidden items on this site | reset, clear, forget, unhide |
| Auto-clean on this site: on/off | clean, auto, cookie, banner, popup, consent, focus, toggle |
| Undo auto-clean on this site | clean, undo, restore, cookie, banner |
| Agent panel (⌘J) | agent, ai, claude, codex, t3, hitch, panel |
| Forget "Always" sign-in approvals (only when some exist) | forget, always, approvals, password, permission, agent, revoke |

"Forget hidden items" is one more action than the original list. Without it, nothing in the bar could delete a site's rules.

**No split view.** Chromium 158 gives extensions only a read-only `tabs.Tab.splitViewId` and `tabs.SPLIT_VIEW_ID_NONE`. There is no call to create, change or leave a split, so the prototype's Split view rows are left out. They need a browser-side command in the fork.

To add folder or other actions, call `registerProvider(context => [...])` in `actions.js`. Actions run straight from the key or click handler; anything that needs the user gesture (such as `chrome.sidePanel.open`) must be called before the first `await`.

## New tab page

`chrome_url_overrides.newtab` is `newtab.html`. It is a search page in the shape of google.com: the Helm mark where Google's logo would be, one search pill, and shortcut tiles under it, like Chrome's new tab page. There is no AI on this page. Enter searches the web; what the results page shows (Google's AI overview included) is the search engine's business.

### Layout

- **The mark.** The sail-h on its glow tile (a 31% squircle showing the glow in the current palette, the app icon's look) next to the "helm" wordmark in Geist 700. The tile is `clamp(56px, 11vh, 84px)`. A blurred copy of the glow breathes behind it (5.6 s), the glow inside drifts (16 s), and the sail is its own path: on load it fills out from the mast on a spring, and on hover it flutters. Logo style in Customize: Wordmark (tile plus name), Glyph (a bigger tile alone) or None.
- **The pill.** 52 px tall, fully round (radius 26), `min(620px, 80%)` wide, its top edge at `42vh − 20.1px`: exactly where the old "Where to?" pill was, because setup's last frame is drawn to match it. A magnifier, the field, a clear button once you type, and a camera button for search by image.
- **The fluid ring.** A line of light round the pill in the glow's colours (Ember, Flare, Sun, Violet, Signal Blue, cyan, remapped through the current glow palette so they always match the background). Two conic layers counter-rotate at 9 s and 14 s and a third drifts over 23 s, inside a square stretched to the pill's shape so colour travels evenly round it; a mask keeps a 1.5 px band, and a blurred 3.5 px copy is the bloom. Idle: calm. Hover: brighter. Focus: 2.25 px, the bloom rises, the flow runs 2.6× for 0.9 s and settles at 1.5×. Typing: a small surge of light runs along it (at most every 140 ms). An image attached: one bright sweep all the way round. Submit: it tightens and flashes once. Only transforms animate, the animations pause while the tab is hidden, and reduced motion leaves a still gradient ring.
- **Tiles.** Up to five per row, one or two rows (Customize). Each is a 68 px squircle (radius 23) with the site's icon from the browser's favicon cache, or a coloured letter when the cache has none, and the title under it. Hover: the squircle leans toward the cursor (up to 5 px and 7°), lifts 3 px and casts a soft shadow; press squishes it to 0.94. Most visited tiles have ✕ to hide a site (with Undo); your own tiles have a menu with Edit and Remove (with Undo), and an Add shortcut tile while there is room. Tiles stagger in when the page opens and slide (FLIP) when the list changes.
- **Corners.** The Paper Boat sails at the bottom left (96 px box, 32 px from the left, 18 px from the bottom). The round Customize button (pencil) is at the bottom right. An optional clock and greeting sit top left; each digit rolls when it changes.
- **Fast.** `ntp-boot.js` runs before the first paint and sets the saved look from a `localStorage` copy of the settings, so the page never flashes the default look. The default glow's first frame ships as a 0.75 KB WebP in `newtab.css` and other looks save theirs after the first visit, so the glow is on the first paint before WebGL starts. The shortcut list is cached too. The Customize panel and its CSS load on the first pencil click. On 2026-11-28 the median first paint was 56 ms over five fresh tabs (see Testing).

### Searching

- Enter opens anything address-like (`site.js` `addressFor`) in this tab and searches everything else with the engine picked in Customize: Google (default), DuckDuckGo, Bing, Brave, or Browser default (`chrome.search.query`, whatever engine Helm's settings use; in a fresh Helium profile that was DuckDuckGo). The placeholder names the engine: "Search Google or type a URL".
- `/` focuses the pill from anywhere on the page, as on google.com, and so does typing with nothing focused.
- **Suggestions** appear in a floating card under the pill once you type, never before. Requests are debounced (120 ms), aborted when you keep typing, cached for the session, and sent with no cookies and no referrer (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`). Endpoints: Google `www.google.com/complete/search?client=chrome` (the one Chrome's address bar uses; navigational results show the site's icon), DuckDuckGo `duckduckgo.com/ac/?type=list`, Bing `www.bing.com/osjson.aspx`, Brave `search.brave.com/api/suggest`. Browser default has none, because extensions can't see that engine's suggest URL. Your own shortcuts that match show first, and an address shows an "Open" row. ↑/↓ move a highlight pill that springs between rows and put the row's text in the pill; Enter goes; Esc closes, then clears.
- **This does not match the address bar out of the box.** Helium turns address-bar suggestions off by default (`search.suggest_enabled` registered `false` in `helium-chromium/patches/inox-patchset/modify-default-prefs.patch`). The new tab has its own switch, "Suggestions while typing" in Customize, on by default because that is what was asked for. To make the two agree, either flip that pref's default in the fork or turn this switch off by default.

### Search by image (Google Lens)

- Ways in: paste an image (Cmd+V) anywhere on the page, including a screenshot copied straight to the clipboard (Cmd+Ctrl+Shift+4) or an image copied from a web page or Finder; drag an image file or an image from another page onto the page (the pill turns into the drop target); click the camera button to pick a file; or paste an image link (`https://….jpg`, `.png`, `.webp` and so on, hosts that only serve images such as `images.unsplash.com`, and `data:image/…` URLs).
- The pill shows the image as a chip: a round thumbnail with its size, or a link chip with the host, plus ✕. Backspace at the start of the field also removes it. The chip pops in, a scan line passes over the thumbnail while it waits, and the ring sweeps once. The placeholder becomes "Add words to your search".
- Nothing about the image leaves the Mac until Enter. Then the page builds a hidden `<form method="post" enctype="multipart/form-data">` with the file in the field `encoded_image` and submits it in this tab to `https://lens.google.com/v3/upload?ep=ccm&re=df&s=4&st=<now>`. Those are the parameters Chromium's own "Search image with Google Lens" sends (`components/lens/lens_url_utils.cc`). Words you typed go along as `&q=`, which makes it a multisearch. Lens answers 303 with its results page on `www.google.com/search?…&udm=26` (`udm=24&lns_mode=mu&q=…` with words). Verified end to end on 2026-11-28, see Testing.
- Better than google.com's own box: paste works anywhere on the page, not only in a Lens dialog; drag from another tab works; image links become chips; words and image go together in one Enter; and images larger than 2000 px or 6 MB are downscaled locally (JPEG 0.9) before upload, so a 5K screenshot uploads in a fraction of the time. Formats Lens may not take (SVG, AVIF, HEIC where the browser can decode them) are converted.
- Image links: on Enter the page fetches the image itself (no cookies, no referrer, 8 s timeout, at most 20 MB) and uploads it like a pasted one, so words can go with it and pictures behind a login or on `localhost` still work. If that fetch fails, it opens `https://lens.google.com/uploadbyurl?url=…` instead, where Lens fetches the image and the words are dropped. No thumbnail is loaded for a link before Enter.
- Image search always uses Google Lens, whatever the engine; the Customize panel says so.

### Customize

The pencil opens a panel that grows out of the button on a spring (scale from the button's centre with a clearing blur, sections arriving a beat apart) while the page slides 180 px left to stay centred. Every option applies at once and is saved to `chrome.storage.sync` under `ntp` (your own shortcuts under `ntp:shortcuts`, hidden most-visited sites under `ntp:hidden`). Esc, ✕ or a click outside closes it.

| Option | Choices |
| --- | --- |
| Appearance | System (default), Light, Dark. Light and dark apply to the pill, menus and panel; text on the background follows the background |
| Background | Glow in Helm (default), Ocean, Sunset or Mono, with Motion: Live or Still. Solid: Ink/Paper, Midnight/Mist, Graphite/Fog, Harbor/Sea glass (each a pair: the first in dark mode, the second in light). Your photo |
| Shortcuts | On/off; Most visited or My shortcuts (seeded from what is showing the first time); 1 or 2 rows |
| Search engine | Google, DuckDuckGo, Bing, Brave, Browser default; "Searching with an image always uses Google Lens."; Suggestions while typing on/off |
| On the page | Logo: Wordmark, Glyph, None; Clock and greeting; Paper Boat |
| Reset to default | Restores every setting. Your shortcuts and photo stay stored |

- **Glow palettes** remap the fitted glow with a 3×3 matrix whose columns say what the fit's red, green and blue become, so the blob layout stays the brand's. Light mode turns each pixel's hue into a tint on Paper as strong as it was saturated.
- **Your photo** is downscaled to the screen's size (at most 3200 px, JPEG 0.86) and stored in this profile's IndexedDB only, never synced; a 32 px preview in `localStorage` paints first while it loads. On upload the page measures the photo where text will sit (the centre, the clock corner, the button corner) and picks light or dark text, whichever needs less scrim. The scrim (black under light text, Paper under dark text) is sized per region so text keeps 4.5:1 against the brightest (or darkest) tenth of the photo there, after your Dim (0–70%). A photo picked on another device falls back to the glow.
- **Crossfades.** A change of background is never a cut: the old one is flattened into a ghost layer (the glow copied off its canvas, a colour, or a photo with its scrim) that fades out over 400 ms, while the pill, text and panel colours transition over the same 400 ms.

### From setup

Setup ends on a copy of this page's first frame and then loads `chrome://newtab/#from=setup&theme=dark` (plus `&glow=off` if the user turned the glow off). With `from=setup` the page:

1. Draws the final layout at once: no canvas fade, no sail fill, no mark entrance.
2. Focuses the search field.
3. Animates in only the shortcut tiles (staggered, starting 60 ms in).
4. With `theme=dark`, paints its first frame dark whatever the Mac's appearance, then, two frames after the browser's first-paint entry, blends to the user's theme with the 400 ms crossfade. This is never saved.
5. With `glow=off`, starts on plain Ink and saves Background: Solid, Ink (the user's choice in setup).
6. Removes the fragment after a second, so a reload doesn't replay the hand-off.

The new tab can't read setup's `helium.helm.look.ntp_glow` pref (no extension API), which is why the hand-off URL carries it.

## Motion system (`motion.js`)

Shared by the new tab, the ⌘E bar and the agent panel. No dependencies (15 KB, no GSAP).

- **Springs.** `spring({ stiffness, damping, mass })` simulates a damped spring once and writes it out as a CSS `linear()` easing plus the time it takes to settle. `installSprings()` puts the four Helm uses on `:root` as `--spring-<name>` and `--spring-<name>-ms`, so CSS transitions move like springs too: snappy (520/40, settles in 432 ms; highlights, presses), smooth (220/28, 580 ms; surfaces, panels, tiles), pop (380/19, 800 ms with a small overshoot; chips, menus, the toast), soft (120/17).
- **`animate()`** is WAAPI with a spring, `will-change` set only while it runs. Under reduced motion it drops anything that moves and keeps a 150 ms crossfade.
- **`flip()`** and **`stagger()`** for layout changes and entrances.
- **`hoverPill()`**: one highlight element that springs between rows or buttons, for the pointer and the keyboard. It is the signature interaction across the three surfaces: the new tab's suggestions and tile menu, the ⌘E bar's selection, and the agent panel's header buttons, idle ideas and Needs-you buttons. Positions are measured in the container's own pixels, so it stays right while a parent is scaled.
- **`ring()`**: the fluid line round a field (see New tab page). Intensity 1 on the new tab, 0.6 in the ⌘E bar, 0.55 round the agent composer.
- Everything animates `transform`, `opacity` or `filter` only. The `motion` check measured no frame over 20 ms in any scripted interaction (see Testing).

## Agent panel

`side_panel.default_path` is `panel.html`: the prototype's right panel, in the browser's side panel.

- **Shape and motion.** Rounded like the new tab: a 24 px body, a 24 px composer with the fluid ring round it (55% intensity; it thickens on focus, surges as you type and flashes on send), a round Send button, and the shared hover pill gliding between the header's buttons, the idle ideas and the Needs-you buttons. The Needs-you card and the idle view arrive on springs.
- **Open and close.** Cmd+J (Ctrl+J elsewhere) is the `toggle-agent` command: it opens the panel in the current window, or closes it if it is showing there (`chrome.sidePanel.close`, Chrome 141+). The bar's Ask row and the "Agent panel" action also open it (the new tab page has no AI since v3). Text from the bar is passed through `chrome.storage.session` (`agent:ask`) and lands in the composer; if Hitch is ready, it is sent at once.
- **Header.** "Agent" and `<agent> via Hitch · your subscription`, Stop while a task runs, Close.
- **Hero.** The boat (64 px) with the task and its status line. Boat states: `listening` (ready, eyes follow the cursor), `thinking`, `working`, `permission` (needs you), `done` then `celebrate` 1.4 s later, `shy` (you said no), `still` (stopped or failed), `sleeping` (no Hitch).
- **Steps.** A list with run (spinning, Signal), wait (hand, Ember), done (check, Ok-green, or a key once a password was filled) and error marks.
- **Needs you.** The one Ember element: "<agent> wants to sign in to <site> as <user> with your saved password", the fine print, and Allow once / Always for <site> / Deny. The panel announces it through a live region but does not move focus to it, so an Enter meant for the composer can never approve a password. Tab reaches the buttons.
- **Composer.** "Tell Claude what to do in this tab…", a chip for the tab the agent would work in (favicon and host), the model name from Hitch, and Send. Enter sends, Shift+Enter adds a line.
- **No Hitch.** The sleeping boat, "Connect Claude Code, Codex or T3 Code with Hitch", a line on what Hitch is, Check again, and the missing host's name. Send stays disabled; typed text is kept.
- **Demo mode.** `panel.html?demo`, or type `/demo` in the composer (`/demo off` to leave). It replays the prototype's scripted task, star the helm repo on GitHub, with every state and the Needs-you card, as a fake Hitch inside the panel (`demo.js`). It never opens, reads or clicks a page. `?demo=3` plays three times faster; `&manual` waits for you to start it.

The service worker owns the Hitch connection (`agent.js`), so a task keeps running while the panel is hidden, and the panel shows where it is when it comes back. Panels talk to the worker over `chrome.runtime.connect({ name: 'agent' })` and receive a state snapshot after every change.

## Agent protocol (Hitch)

Version 1. One long-lived native port, `chrome.runtime.connectNative('company.overboard.hitch')`, with Chrome's usual framing (32-bit native-endian length, then UTF-8 JSON). The worker opens it when a panel opens and closes it when the last panel closes and no task is running. An open native port also keeps the MV3 service worker alive during a task.

Helm Core to Hitch:

| `type` | Fields | When |
| --- | --- | --- |
| `hello` | `protocol: 1`, `client: "helm-core"`, `version` | First message on every connection |
| `task` | `id` (UUID), `prompt` (≤ 4000 chars), `tab: { id, url, title }` (`url` only for http(s) pages, else `""`) | The user sends a task |
| `permission_answer` | `id` (the request's), `task`, `decision`: `"allow_once"`, `"always"` or `"deny"` | The user answered the card, a stored "Always" answered it, or the request was refused |
| `stop` | `task` | The user pressed Stop. A pending request is answered `deny` first |

Hitch to Helm Core:

| `type` | Fields | Effect |
| --- | --- | --- |
| `hello` | `protocol`, `agent` (display name, ≤ 60), `model` (≤ 40) | The panel becomes ready. No reply within 5 s shows "Hitch didn't answer" |
| `status` | `task`, `phase`: `"thinking"` or `"working"`, `text` (≤ 140) | Status line and boat |
| `step` | `task`, `id` (≤ 64), `status`: `run`, `wait`, `done` or `error`, `text` (≤ 300), `detail` (≤ 200) | Adds or updates the step with that `id` (at most 200) |
| `permission` | `id`, `task`, `kind: "password"`, `origin`, `username` (≤ 200) | Shows the Needs-you card |
| `done` | `task`, `ok`, `summary` (≤ 1000), `error` (≤ 140) | Ends the task. The summary's first sentence is shown in bold |
| `error` | `message` (≤ 300) | A running task fails with this message |

Example of a password request and its answer:

```json
{ "type": "permission", "id": "perm-1", "task": "7c0e…", "kind": "password", "origin": "https://github.com", "username": "octo" }
{ "type": "permission_answer", "id": "perm-1", "task": "7c0e…", "decision": "allow_once" }
```

Rules:

- **The password never travels.** No message in either direction has a field for a secret. A request names a site and a username; the reply is only the decision. Helm Core can't read saved passwords (no extension can), and it keeps only the fields listed above: anything else in a Hitch message is dropped before it reaches the panel or storage. The test host adds a `password` field to its request and checks that it shows up nowhere.
- **Filling is the browser's job, and it isn't built yet.** After `allow_once` or `always`, Helm itself has to type the saved password into the page, on a page whose origin matches `origin`. That needs the fork's password manager. Today Helm Core sends the decision and nothing is filled, so Hitch must not assume the field was typed.
- **Only `kind: "password"` exists.** Other kinds, and origins that aren't https (or http on `localhost`/`127.0.0.1`), are answered `deny` without asking.
- **"Always"** is stored in `chrome.storage.local` under `agent:always` as `"<origin> <username>"` (the last 50). A later request for the same pair is answered `always` without the card. The command bar's "Forget "Always" sign-in approvals" clears the list.
- Messages for another task id are ignored, as are unknown `type`s. Control characters are stripped and lengths are capped as listed.
- If the port closes mid-task, the task fails with "Hitch disconnected" and its running steps turn to errors.

## Screenshot

The command bar sends `{ type: 'screenshot', tabId }` to the worker and closes. Then:

1. `chrome.debugger.attach`, then `Runtime.evaluate` records the scroll position and scrolls to the top. With `captureBeyondViewport`, Chromium draws the whole document at the current scroll offset and does not resize the viewport. Fixed and sticky elements are therefore drawn once, inside the viewport rectangle at that offset. Capturing from the top puts headers once, at the top.
2. `Page.getLayoutMetrics` gives `cssContentSize`. The image is `round(size × devicePixelRatio)` pixels.
3. `Page.captureScreenshot` runs with `captureBeyondViewport: true` and a clip, in bands of at most 8192 device rows and 8192 columns, and at most 12 M pixels so a band's PNG stays under the 64 MiB message limit.
4. The scroll position is restored and the debugger detached, before any stitching.
5. The offscreen document decodes tiles with WebCodecs `ImageDecoder` and streams rows into `png.js`, which writes one PNG with the Up filter and `CompressionStream('deflate')`. A canvas is not used. In testing, `drawImage`/`getImageData` shifted channel values by 1, which changed the pixels and made the 30,000 px test page's PNG 38 MB instead of 0.5 MB.
6. `chrome.downloads` saves `host-YYYYMMDD-HHMMSS.png`. The toast copies the PNG to the clipboard from the page. Chrome only lets a focused document write images, and the offscreen document never has focus. `clipboardWrite` is what lets the page write without a fresh click. The toast lives in a closed shadow root and reads "Copied · Saved", with Send to AI. It dismisses after about 5 s, or waits while hovered.

Pages that are not http(s), plus the Chrome Web Store, get "Helm Core can't act on browser pages." in the command bar footer, and their actions are disabled.

## Hide distractions

### Hide an item

The picker highlights the element under the pointer. Click or Enter hides it, ↑ widens the selection to the parent, ↓ narrows it back, and Esc ends. Several items can be hidden in one session. Words and links climb to their enclosing block. Iframes ignore the pointer while picking, so their container is what gets selected.

Rules are stored per origin in `chrome.storage.local` under `hide:<origin>`. Each rule is `{ kind, selector, fingerprint }`:

- The selector prefers a stable `id`, then `data-*`, `aria-*` or `role` attributes, then a `tag:nth-of-type` path anchored on the nearest ancestor that has one of those. Class names are never used. Ids and values that look generated are skipped: React `:r1:` ids, UUIDs, long digit runs, short letter-digit hashes such as `x7Fk2`, and state attributes such as `aria-expanded` or `data-state`.
- The fingerprint is `{ tag, width, height, text }`, with size rounded to 8 px and the first 60 characters of text. When the selector stops matching, or a path now points at a different element, the rule follows the fingerprint instead.

Rules are applied by an adopted stylesheet, with ids boosting specificity. A throttled `MutationObserver` re-resolves them: leading edge, at least 100 ms apart, and slower on pages where resolving is expensive. Because the storage read is async, `worker.js` registers `prehide.css` as a dynamic content script for origins that have rules. It holds the page invisible until the rules are in, measured at 22 ms (3 frames) on the test page. If `hide.js` never runs, a CSS animation shows the page after 600 ms anyway.

### Auto-clean

Auto-clean is on by default. It hides cookie and consent banners, newsletter and signup modals, "open in app" banners, and floating mini video players. Every candidate must be `position: fixed` or `sticky`, visible, cover at least 25% of the viewport or touch an edge, and carry a text or attribute signal: OneTrust, Didomi, Cookiebot, TrustArc, Quantcast/`qc-cmp`, Usercentrics, `sp_message`, "accept all", "subscribe" next to an email field, "open in app", and similar.

Mini players are small fixed boxes near a corner that contain a `<video>` or a known player iframe. They are shown again as soon as they stop being fixed (when they dock back into the page).

Auto-clean never touches:

- anything containing a password field, card fields, or a Stripe, Braintree, PayPal or Adyen frame;
- checkout or payment text;
- `<header>`, `<nav>`, or anything with more than 8 links;
- anything holding focus, or that the reader pressed, typed in or focused during this page load;
- video containers covering 25% or more of the viewport, or a video playing with sound;
- fullscreen and picture-in-picture elements;
- anything with more than 600 descendants.

When a removed modal had locked scrolling, overflow on `<html>`/`<body>` and the `position: fixed` body trick are undone and the scroll offset restored, unless another large fixed layer is still up. Settings live in `clean:<origin>` as `{ off, allow }`. "Undo auto-clean" restores this page's items and scroll lock and adds them to `allow`, so this site keeps them from then on. The footer count is the number of items hidden on the current page.

uBlock Origin's annoyance lists are the first line of defense. These heuristics are deliberately narrow and English-only. They skip shadow DOM and iframes, and leave banners that are not fixed or sticky.

## Hitch: screenshot hand-off

`hitch.js` is the single place that talks to Hitch, Helm's native companion. It exports `sendToHitch(message)` for one-shot hand-offs, `openHitchSession()` for the agent protocol above, `describeHitchError(error)`, `HitchError` and the limits. New AI actions should reuse it.

- Transport: `chrome.runtime.connectNative('company.overboard.hitch')`, one message per connection. Chrome's native messaging framing: a 32-bit length in native byte order (little-endian on Apple silicon and Intel), then UTF-8 JSON.
- Request, Helm Core to Hitch, exactly these keys:

  ```json
  {
    "type": "screenshot",
    "url": "https://example.com/article",
    "title": "Article title",
    "pngBase64": "iVBORw0KGgoAAAANSUhEUgAA...",
    "width": 1394,
    "height": 60000
  }
  ```

  | Key | Type | Meaning |
  | --- | --- | --- |
  | `type` | string | Always `"screenshot"` for this action |
  | `url` | string | Tab URL when the capture started |
  | `title` | string | Tab title when the capture started |
  | `pngBase64` | string | The PNG file bytes, standard base64 with padding, no `data:` prefix |
  | `width`, `height` | integer | PNG size in device pixels |

- Reply, Hitch to Helm Core, within 20 s: `{ "ok": true }` on success, or `{ "ok": false, "error": "human-readable reason" }`. Helm Core then disconnects. Extra reply fields are ignored.
- Limits: Chrome refuses messages to a host above 64 MiB, so PNGs above about 48 MB are not sent, and the toast says "Too large to send to Hitch". Replies from a host are capped at 1 MB by Chrome.
- Errors shown in the toast: host missing gives "Hitch isn't installed yet"; origin not allowed gives "Hitch doesn't allow Helm yet"; no reply gives "Hitch didn't answer"; a `{ ok: false }` reply shows its `error`.
- Host manifest: `company.overboard.hitch.json` with `"type": "stdio"` and `"allowed_origins": ["chrome-extension://ienkocggofondbjhechjajhknlmkibgg/"]`. Chromium reads `<user data dir>/NativeMessagingHosts/` (verified with a throwaway `--user-data-dir`).
- Install the host executable outside `~/Documents`, `~/Desktop` and `~/Downloads`. Chromium disclaims macOS privacy responsibility for native hosts. In testing, a host script under `~/Documents` was found but never started ("Native host has exited."). The same script ran from `/tmp`, with or without spaces in the path.

## Permissions

| Permission | Why |
| --- | --- |
| `clipboardWrite` | Copy the PNG automatically. The copy runs in the page (a content script) after the capture, when the page has no user activation. Without this permission Chrome leaves that write pending forever; with it, a 1394 × 60000 image landed on the pasteboard in 0.4 to 0.5 s in testing |
| `debugger` | `Page.getLayoutMetrics`, `Page.captureScreenshot` with `captureBeyondViewport`, and `Runtime.evaluate` to scroll to the top and back. Attached only for the capture itself |
| `downloads` | Save the PNG as `host-YYYYMMDD-HHMMSS.png` |
| `favicon` | Site icons on the new tab's shortcut tiles and suggestions, the bar's tab rows and the panel's tab chip, read from the browser's favicon cache (`/_favicon/`). Nothing is fetched |
| `nativeMessaging` | Send to AI and the agent panel, through Hitch (`company.overboard.hitch`) |
| `offscreen` | Service workers cannot create blob URLs. The offscreen document stitches tiles, makes the blob URL for the download, and holds the PNG for copy and Hitch for 10 minutes |
| `scripting` | Inject the toast after a capture, add content scripts to tabs opened before Helm Core loaded, and register `prehide.css` for sites with rules |
| `search` | The new tab's "Browser default" engine (`chrome.search.query`) |
| `sidePanel` | The agent panel |
| `storage` | Per-site hidden-item rules and auto-clean settings; `storage.session` to hand text to the panel; the agent's "Always" approvals |
| `tabs` | The bar's tab search needs every tab's title and URL, `helium://` pages included, which host access alone doesn't give. Also the panel's tab chip and the tab sent with a task |
| `topSites` | The new tab's Most visited shortcuts |
| `host_permissions`: `http://*/*`, `https://*/*` | Hide and auto-clean run at `document_start` on every site, and the capture, toast and prehide need host access. It also makes tab URLs visible, which is how browser pages are recognized. The new tab's suggestion requests and its fetch of a linked image (on Enter) rely on it too, so they needed no new host permissions |

`chrome_url_overrides` and `commands` need no permission.

Not requested: `activeTab`, `history`, `bookmarks`, `contextMenus`, `alarms`, `notifications`, `clipboardRead` (search by image reads pasted images from the paste event itself), `privacy`. `sessions` was dropped in v3 with the recently-closed row.

## Component extension notes (needs C++ in the fork)

- **Toolbar action and Cmd+E.** Helm Core relies on `chrome.action` and `_execute_action`. Chromium keeps component extensions out of the extensions menu, and may also keep them out of the toolbar actions model and the shortcuts page. Check this in the fork. If the action is filtered out, allowlist this ID where `ToolbarActionsModel` and `CommandService` decide which extensions get a toolbar action and a keybinding. Also expect users to have no `helium://extensions/shortcuts` entry for rebinding Cmd+E, because hidden extensions are not listed there.
- **Debugger infobar.** Chromium shows "Helm Core started debugging this browser" while `chrome.debugger` is attached, unless the browser runs with `--silent-debugger-extension-api`. Exempt this ID from that infobar in `chrome/browser/extensions/api/debugger/debugger_api.cc`. In unpacked testing the page saw no viewport change matching an infobar, but I did not inspect the browser window itself.
- **Debugger permission.** `debugger` is available to `extension`-type packages at any location. If the fork restricts it for component extensions, allowlist this ID.
- **Dynamic content scripts.** Chromium clears them when an extension updates. `worker.js` re-registers `prehide.css` on `runtime.onInstalled` and `runtime.onStartup`. Confirm both events fire for the component load in Helm.
- **Native messaging.** Uses the stable ID above; no special handling is needed beyond installing the host manifest.
- **New tab override.** Tested only as an unpacked extension, where Helium used `newtab.html` for Cmd+T and `chrome://newtab`. Check that the component load keeps the override, and that no "new tab page changed" bubble appears for it.
- **New tab focus.** Chromium usually gives a new tab's focus to the omnibox. In the unpacked test, the search pill had focus after Cmd+T, but the test window was never the frontmost app; check it with a real Cmd+T in the fork.
- **Side panel.** Check that a hidden component extension's panel still opens through `chrome.sidePanel.open` and Cmd+J. It may not be listed in the side panel's own menu.
- **Cmd+J and Cmd+E on a real keyboard.** In tests both shortcuts reach Helm Core before the page: a page that binds them never sees them. The tests send the keys through the browser's shortcut handling, not through macOS, so the Mac main menu was not exercised. Chromium's Edit › Find menu has "Use Selection for Find" (⌘E) and "Jump to Selection" (⌘J; the string is in Helium 158's locale pak). If a physical key press goes to the menu instead, drop those two key equivalents in the fork's main menu builder.
- **Split view** has no extension API in Chromium 158 (see Command bar).

## Known limits

- Pages that scroll inside an inner container (app shells) are captured at viewport height.
- Lazy-loaded images far below the fold may be blank in the capture.
- During each `captureBeyondViewport` call the page sees resize events: `innerHeight` flips to 1 and back, 12 events on the 30,000 px page. Pages that re-layout on resize could differ slightly; the test page did not.
- Chrome puts both PNG and uncompressed TIFF on the macOS pasteboard, so a 1394 × 60000 capture holds 334 MB of TIFF while it sits there. In testing it landed in about 0.5 s after the copy started. If a copy never finishes, the toast says "Copying…" for up to 60 s and then offers a Copy button; the file is saved either way.
- Cmd+E belongs to Helm. Sites keep Cmd+K (GitHub, Slack, Linear search). Helm takes over Chrome's own Cmd+E ("use selection for find"), and a page that binds Cmd+E itself never sees the key. The same holds for Cmd+J (Chrome's "jump to selection"; Downloads on Windows and Linux).
- The agent panel's password approval only carries the decision. Nothing fills the password until the fork adds it (see Agent protocol).
- Most visited sites come from Chromium's top sites, which update from history on their own schedule, so a new profile can show none for a while. The row then shows a single Add shortcut tile; adding one switches to My shortcuts.
- The Lens upload endpoint (`lens.google.com/v3/upload`, field `encoded_image`) is what Chromium itself uses but it is not a documented API. If Google changes it, search by image breaks until `ntp-search.js` follows. `test/lens-live.mjs` checks it for real.
- A brand-new profile with no Google cookies gets Google's "unusual traffic" page (`/sorry/`, HTTP 429) for every search from this test Mac, Lens or not, even with DevTools detached. After one visit to google.com the same profile searches normally. Real users will rarely hit this, but a first-ever search from a fresh profile might.
- The suggestion request is made with `credentials: 'omit'`; the test can't independently show the Cookie header is absent, because CDP's Fetch interception doesn't expose cookies even for a request that does include them (the control request in `ntp` shows `null` too).
- The new tab's suggestions are on by default while Helium's address bar suggestions are off by default (see New tab page).
- Image links are fetched by the page on Enter (no cookies, no referrer) to upload them like a pasted image; that request goes to the image's own host.

## Testing

```sh
cd helm/extension/test
npm install
node verify.mjs            # everything
node verify.mjs bar hide clean barstyle ntp ntplooks motion panel demo agent size   # all but the clipboard checks
node lens-live.mjs         # opt-in, needs the network: a pasted image really opens Lens results
node lens-live.mjs "a poster"   # the same with words (multisearch)
node record.mjs            # the interactions video, artifacts/ntp-v3-interactions.mp4
```

Each run starts `/Applications/Helium.app` with a new `--user-data-dir` under `test/tmp.nosync/` (so iCloud never uploads a profile), `--load-extension`, a pipe, a `--remote-debugging-port` and a 1280 × 860 window. It only signals the process it started and deletes the profile afterwards. No check reads or writes the real clipboard except `screenshot`, `fixed` and `hitch`: pastes are synthetic `ClipboardEvent`s with their own `DataTransfer`, and drops go through CDP `Input.dispatchDragEvent`.

| Check | What it proves |
| --- | --- |
| `bar` | Cmd+E opens the bar, ranking, ↑/↓/Esc, browser pages, a page that binds Cmd+E |
| `screenshot`, `fixed`, `hitch` | Full-page capture, stitching, copy, save, Send to AI (these write the real clipboard) |
| `hide`, `clean` | Hide an item and auto-clean |
| `barstyle` | Ask / Helm / Tabs groups, the boat, Geist, tab search and switching. Screenshots `bar.png`, `bar-tabs.png`, `bar-ask.png` |
| `ntp` | First paint over five fresh tabs and three Cmd+T tabs; no network request before typing; the pill exactly where setup draws it; address vs search with each engine (requests intercepted and cancelled); suggestions only after typing, debounced, none when switched off (answered locally); the keyboard highlight; paste an image anywhere, an image link, Backspace, drop a file; Enter sends a multipart POST with `encoded_image` to `lens.google.com/v3/upload` (intercepted); add, edit, remove and Undo shortcuts; every Customize option and Reset; the setup hand-off (`#from=setup`, `glow=off`) |
| `ntplooks` | Every background (glow live and still, Ocean, Sunset, Mono, the four solid pairs, in dark and light, and photos: bright, dusk, bright dimmed 60%) shot twice, with and without text, so the contrast of the wordmark (3:1), tile labels and clock (4.5:1) is measured against the real pixels behind them. Close-ups of the ring at idle and focus, tile hover, suggestions, the image chip and the Customize panel, dark and light. `ntp-v3-*.png` |
| `motion` | rAF frame times and main-thread time (CDP `Performance.getMetrics`) while idle, hovering tiles and the mark, typing, moving the highlight, pasting an image, opening Customize, crossfading backgrounds and closing; fails on any frame over 20 ms. Reduced motion: still ring, no mark entrance, one still glow frame |
| `panel` | Cmd+J opens and closes the panel, a page that binds Cmd+J never sees it, the Hitch-missing state, Ask Claude from the bar, the Agent panel action. `panel-hitch-missing.png` |
| `demo` | Every boat state, the Needs-you card and all three buttons, keyboard access to the card. `panel-demo-*.png` |
| `agent` | With the stand-in host: hello, a task, a password request round trip (`allow_once`), the planted `password` field dropped, "Always" stored and reused, Forget. `panel-hitch-*.png` |
| `size` | Total under 520 KB, and `helm/utils/helm_core_gn.py` on a copy lists every file and fits the 60 reserved ids |

- **Shortcuts** are sent as real accelerators (`Input.dispatchKeyEvent` with `rawKeyDown` and the Meta modifier). They pass through the browser's shortcut table, not through macOS menus.
- **Clipboard.** The screenshot flow writes the real macOS clipboard. The harness snapshots the clipboard before each copy and restores it after. Restoring loses data the source app had promised but not yet written. The page is put in CDP focus emulation because the test window is not the frontmost app.
- **Fake Hitch.** `hitch-host.mjs` answers screenshots and speaks the agent protocol. It lives in a temp folder outside `~/Documents` and is deleted after the check.
- **Lens, for real.** `lens-live.mjs` launches its own throwaway profile with a DevTools port, lets it visit google.com once (a cookie-less profile gets Google's bot check for every search), pastes a generated 320 × 200 image, schedules Enter, disconnects DevTools completely while the page talks to Google, then reconnects to read the final URL and title. Results in `artifacts/lens-live.json` and `ntp-v3-lens-result.png`.
- **Recording.** `record.mjs` runs headless because a screencast of a visible window crashed Helium 158's browser process when interaction started (SIGSEGV on the main thread, four times on 2026-11-28).
- **Results** go to `test/artifacts/results.json`, with the screenshots alongside.
