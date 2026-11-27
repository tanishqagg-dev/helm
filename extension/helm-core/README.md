# Helm Core

Helm's built-in extension: the Cmd+E command bar, full-page screenshots and distraction hiding. Plain Manifest V3, vanilla JS, no build step, no network requests, no telemetry.

It ships hidden, as a Chromium component extension loaded from the browser's resources.

- Extension ID: `ienkocggofondbjhechjajhknlmkibgg`
- The ID comes from the `key` in `manifest.json` (an RSA-2048 public key). The private key is `helm/extension/keys/helm-core.pem`. It is git-ignored and must stay out of this folder.
- The ID is SHA-256 of the DER public key, first 32 hex digits mapped `0-f` to `a-p`. The test harness checks that Helium computes the same ID.

## What each file does

| File | Role |
| --- | --- |
| `manifest.json` | Permissions, `_execute_action` on Cmd+E, content scripts |
| `popup.html`, `popup.css`, `popup.js` | The command bar (the toolbar popup) |
| `actions.js` | Action registry for the command bar |
| `site.js` | Which pages Helm Core may act on |
| `worker.js` | Service worker: screenshot pipeline, toast port, Hitch hand-off, prehide registration |
| `capture.js` | `chrome.debugger` capture |
| `offscreen.html`, `offscreen.js` | Stitches tiles, holds the PNG and its blob URL |
| `png.js` | Streaming PNG encoder |
| `toast.js` | In-page toast: copies the PNG, offers Send to AI. Injected only after a capture |
| `hitch.js` | The one module that talks to Hitch. Reuse it for future AI actions |
| `hide-rules.js`, `hide.js` | Hide-an-item rules and the picker |
| `prehide.css` | Holds pages that have rules invisible until those rules apply |
| `clean.js` | Auto-clean |
| `content.js` | Routes command-bar requests to `hide.js` and `clean.js` |

## Command bar

Cmd+E (Ctrl+E elsewhere) is the suggested key for `_execute_action`, so it opens the popup on every page, `helium://` pages included. The toolbar button opens the same popup. There is no context menu and there are no per-feature shortcuts.

The search field has focus on open. ↑/↓ (or Ctrl+N/Ctrl+P) move, Enter runs, Esc closes. Matching ranks exact aliases first, then title prefix, every-word prefix (`auto cl`), initials, word prefix, and finally loose subsequence for queries of three or more characters. The footer shows `host · N hidden · M auto-cleaned`.

| Action | Aliases |
| --- | --- |
| Screenshot full page | ss, shot, screenshot, capture, png, image, copy, save |
| Hide an item | pick, hide, focus, distraction, remove, block, zap |
| Show hidden items on this site (then "Hide items again") | show, unhide, reveal, hidden, focus |
| Forget hidden items on this site | reset, clear, forget, unhide |
| Auto-clean on this site: on/off | clean, auto, cookie, banner, popup, consent, focus, toggle |
| Undo auto-clean on this site | clean, undo, restore, cookie, banner |

"Forget hidden items" is one more action than the original list. Without it, nothing in the bar could delete a site's rules.

To add tab, folder or split-view actions, call `registerProvider(context => [...])` in `actions.js`. A provider returns plain action objects; the bar needs no other changes.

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

## Hitch

`hitch.js` is the single place that talks to Hitch, Helm's native companion. It exports `sendToHitch(message)`, `describeHitchError(error)`, `HitchError` and the limits. New AI actions should reuse it with a new `type`.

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
| `nativeMessaging` | Send to AI through Hitch (`company.overboard.hitch`) |
| `offscreen` | Service workers cannot create blob URLs. The offscreen document stitches tiles, makes the blob URL for the download, and holds the PNG for copy and Hitch for 10 minutes |
| `scripting` | Inject the toast after a capture, add content scripts to tabs opened before Helm Core loaded, and register `prehide.css` for sites with rules |
| `storage` | Per-site hidden-item rules and auto-clean settings |
| `host_permissions`: `http://*/*`, `https://*/*` | Hide and auto-clean run at `document_start` on every site, and the capture, toast and prehide need host access. It also makes tab URLs visible, which is how browser pages are recognized |

Not requested: `tabs`, `activeTab`, `contextMenus`, `alarms`, `notifications`.

## Component extension notes (needs C++ in the fork)

- **Toolbar action and Cmd+E.** Helm Core relies on `chrome.action` and `_execute_action`. Chromium keeps component extensions out of the extensions menu, and may also keep them out of the toolbar actions model and the shortcuts page. Check this in the fork. If the action is filtered out, allowlist this ID where `ToolbarActionsModel` and `CommandService` decide which extensions get a toolbar action and a keybinding. Also expect users to have no `helium://extensions/shortcuts` entry for rebinding Cmd+E, because hidden extensions are not listed there.
- **Debugger infobar.** Chromium shows "Helm Core started debugging this browser" while `chrome.debugger` is attached, unless the browser runs with `--silent-debugger-extension-api`. Exempt this ID from that infobar in `chrome/browser/extensions/api/debugger/debugger_api.cc`. In unpacked testing the page saw no viewport change matching an infobar, but I did not inspect the browser window itself.
- **Debugger permission.** `debugger` is available to `extension`-type packages at any location. If the fork restricts it for component extensions, allowlist this ID.
- **Dynamic content scripts.** Chromium clears them when an extension updates. `worker.js` re-registers `prehide.css` on `runtime.onInstalled` and `runtime.onStartup`. Confirm both events fire for the component load in Helm.
- **Native messaging.** Uses the stable ID above; no special handling is needed beyond installing the host manifest.

## Known limits

- Pages that scroll inside an inner container (app shells) are captured at viewport height.
- Lazy-loaded images far below the fold may be blank in the capture.
- During each `captureBeyondViewport` call the page sees resize events: `innerHeight` flips to 1 and back, 12 events on the 30,000 px page. Pages that re-layout on resize could differ slightly; the test page did not.
- Chrome puts both PNG and uncompressed TIFF on the macOS pasteboard, so a 1394 × 60000 capture holds 334 MB of TIFF while it sits there. In testing it landed in about 0.5 s after the copy started. If a copy never finishes, the toast says "Copying…" for up to 60 s and then offers a Copy button; the file is saved either way.
- Cmd+E belongs to Helm. Sites keep Cmd+K (GitHub, Slack, Linear search). Helm takes over Chrome's own Cmd+E ("use selection for find"), and a page that binds Cmd+E itself never sees the key.

## Testing

```sh
cd helm/extension/test
npm install
node verify.mjs            # or: node verify.mjs bar screenshot fixed hitch hide clean size
```

Each run starts `/Applications/Helium.app` with a new `--user-data-dir` under `test/tmp/`, `--load-extension`, a pipe and a `--remote-debugging-port`. It only signals the process it started and deletes the profile afterwards.

- **Cmd+E** is sent as a real accelerator (`Input.dispatchKeyEvent` with `rawKeyDown` and the Meta modifier).
- **Clipboard.** The screenshot flow writes the real macOS clipboard. The harness snapshots the clipboard before each copy and restores it after. Restoring loses data the source app had promised but not yet written. The page is put in CDP focus emulation because the test window is not the frontmost app.
- **Fake Hitch.** The stand-in host lives in a temp folder outside `~/Documents` and is deleted after the check.
- **Results** go to `test/artifacts/results.json`, with the captured PNGs alongside.
