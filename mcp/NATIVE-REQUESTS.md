# Native requests from Helm MCP

What the MCP server (`helm/mcp/`) needs from Helm's native side, for the browser chat that owns the C++ and Helm Core. Each item says what the server does today without it, and what changes once it lands. Ordered by priority.

Everything here was found while testing against the dev build (Chromium 158.0.8127.88) on 2026-11-28.

---

## 1. Crash: `chrome://settings` in a hidden target (bug, small)

`Target.createTarget({ url: 'chrome://settings/', hidden: true })` crashes the whole browser with SIGSEGV in `settings::SettingsUI::SettingsUI(content::WebUI*)`, called from `content::protocol::HiddenTargetManager::CreateHiddenTarget`. A hidden target has no tab and no `Browser`, and the constructor dereferences one. Other WebUI pages (`chrome://bookmarks`, `extensions`, `history`, `downloads`, `password-manager`) work fine as hidden targets.

Any CDP client can crash Helm this way, so it is worth fixing even without the MCP server.

- **Fix:** make `SettingsUI` tolerate a WebContents without a browser (null-check whatever it reads from `chrome::FindBrowserWithTab`), or refuse `hidden: true` for WebUI URLs that need a tab in `HiddenTargetManager`.
- **Today:** the server opens Settings as a short-lived background tab, used only for search engines, and closes it 8 s after the last use. It flashes in the tab strip.
- **After:** Settings opens hidden like the other pages, and the flash goes away.

## 1b. Dev build: `DOMSnapshot.captureSnapshot` crashes the renderer on display-locked content (bug, small)

On pages with display-locked content, `DOMSnapshot.captureSnapshot` hits `DCHECK failed: !node->GetDocument().NeedsLayoutTreeUpdateForNodeIncludingDisplayLocked(*node)` in `InspectorDOMSnapshotAgent::BuildStylesForNode` (`third_party/blink/renderer/core/inspector/inspector_dom_snapshot_agent.cc:748`). Display-locked content means `content-visibility`, `hidden="until-found"` or closed `<details>`. Wikipedia has 24 `hidden=until-found` table rows, so any snapshot there kills the tab's renderer.

Release builds have DCHECKs off, so they don't crash, but they may report stale styles for those nodes.

- **Ask (dev tree):** turn this DCHECK into a DLOG, like the local `compositor_animations.cc:589` change.
- **Ask (proper fix, for upstream or a Helm patch):** wrap the style reads in `BuildStylesForNode` in a `DisplayLockUtilities::ScopedForcedUpdate`.
- **Today:** on DCHECK builds the server reads every element's computed style first (about 31 ms on Wikipedia, under 5 ms on typical pages). That clears the stale state, and DOMSnapshot then passes. If a page crashes anyway, pending commands fail at once with "The page crashed… Reload the tab".

## 2. "Let AI agents control Helm" setting with a remembered approval (feature, medium)

To drive someone's everyday Helm, the server today needs either `--remote-debugging-port` or Chromium 158's approval mode. Approval mode is the `chrome://inspect/#remote-debugging` toggle, the `devtools.remote_debugging.user-enabled` pref, `RemoteDebuggingServerMode::kWithApprovalOnly`, with the port written to `DevToolsActivePort` in the profile. The server supports it with `--attach-user`, but the UX is developer-grade: the toggle is buried in chrome://inspect, and every connection triggers Chromium's generic prompt.

- **Ask:**
  1. Add a Helm Settings switch, "Let AI agents control Helm", that sets `devtools.remote_debugging.user-enabled`. Onboarding's "Connect your AI" step can flip it.
  2. Replace the approval prompt with a Helm one that names the client ("Claude Code wants to control Helm"). Offer **Allow once** / **Always allow this app** / **Deny**.
  3. For "Always", mint a per-client token, store it in the Keychain, and accept it on later connections (e.g. `?token=` on the browser WebSocket path, or a header) without asking again. Revoke it from Settings.
  4. While any agent is connected, show it: the glow wake on driven tabs (design: "glow only for live states") and an "Agent connected — Stop" control.
- **Today:** `helm-mcp --attach-user` reads `DevToolsActivePort` from `~/Library/Application Support/company.overboard.helm` and connects. The user must toggle chrome://inspect themselves and approve every time.
- **After:** a one-tap "Connect your AI" in onboarding, matching the "super easy, no terminal" goal for Hitch.

## 3. Ship the Helm MCP Bridge as a component extension (feature, small)

The server installs a tiny MV3 extension, `helm/mcp/bridge/` (3 files, no background script), over CDP with `Extensions.loadUnpacked`, then opens its page as a hidden target. Through it the server gets `chrome.tabs`, `tabGroups`, `windows`, `bookmarks`, `history`, `downloads`, `browsingData`, `sessions`, `management`, `contentSettings`, `topSites` and `debugger.getTargets` (to map CDP target ids to tab ids). That's how pinning, tab groups, moving tabs, incognito windows, history, downloads history and clearing data work.

The extension has a fixed key, so its id is always `idcnmfnbnnofbakinbcdaimipiiibpdf`.

- **Ask:** register it as a hidden component extension, the same way Helm Core is registered (`components/helm_core`, extstore fixups), from `helm/mcp/bridge/`. Then it is always present, invisible in the extensions menu, and doesn't depend on `Extensions.loadUnpacked`.
- **Why not reuse Helm Core:** Helm Core has `tabs`, `settingsPrivate`, `downloads` and `debugger`, but no `tabGroups`, `bookmarks`, `history`, `browsingData` or `sessions`. Giving its UI code those powers widens what a bug in the command bar can do. A separate, UI-less component keeps least privilege.
- **Today:** the server installs the bridge on first connect. It shows up in the extensions list as "Helm MCP Bridge" (unpacked). Without it (`--no-bridge`), tab groups, pin/mute/zoom, incognito windows, the history and downloads APIs and full browsing-data clearing are unavailable or fall back to WebUI pages.
- **Note:** `Extensions.loadUnpacked` works over the plain WebSocket in this build; it doesn't need `--remote-debugging-pipe` or `--enable-unsafe-extension-debugging`. That's fine while the port is local and already full control, but worth knowing.

## 4. Settings allowlist: the missing Helm prefs (small)

`chrome.settingsPrivate` (via the hidden `chrome://password-manager` page) can read and write 250 prefs, including every `helium.browser.*` pref, `helium.helm.look.app_icon` and `helium.helm.look.compact`.

These Helm prefs are **not** on the allowlist, so agents can't change them:

- `helium.helm.look.vertical_tabs`
- `helium.helm.look.ntp_glow`
- `helium.helm.features.command_bar`
- `helium.helm.features.autoclean`
- `helium.helm.features.auto_pip`
- `helium.helm.ai.client`

- **Ask:** add them to `PrefsUtil::GetAllowlistedKeys()` (`chrome/browser/extensions/api/settings_private/prefs_util.cc`) in a Helm patch, with their types.
- **Today:** `prefs get` on them returns a clear "not on Helm's settings allowlist" error, and `helm_look` covers only the allowlisted ones.

## 5. Logins: the password manager is off, and "Fill for agent" (feature, large)

Helium force-disables Chromium's password manager. `helium-chromium/patches/helium/core/disable-password-manager.patch` adds a policy handler that sets `credentials_enable_service` and `credentials_enable_passkeys` to false "regardless of user or enterprise settings". So in Helm, `chrome.passwordsPrivate.addPassword` fails ("CredentialsEnableService policy is set to false by admin") and autofill never offers anything.

**What the server does today (works, tested):** its own vault in the macOS Keychain. See [LOGINS.md](LOGINS.md).

1. The person adds a login in a terminal with `helm-mcp logins add github.com tanishq`.
2. The agent calls `logins fill`.
3. The person approves in a macOS dialog.
4. The server types the password into the field with `Input.insertText`.
5. Until the page navigates, the server refuses every tool that could read it and scrubs it from all text output.

The agent only sees dots.

**Decision needed (yours or the user's):** keep Helium's choice and make this vault Helm's agent-credential store, or drop the patch and use Chromium's password manager. Either way, the native pieces that would make it robust are:

- **`helmPrivate.fillCredentialForAgent({ tabId, frameId, site, username })`**, a component-only API (like the `chrome.search.getDefault()` patch). It shows the **Ember "needs you"** sheet anchored to the tab: "Claude wants to sign in to github.com as tanishq — Allow once / Always for this site / Deny". On allow, it fills through the normal autofill driver and marks the fields as agent-filled.
- **Redaction in the browser, not just in the server.** While an agent-filled secret is in a frame, a DevTools session filter replaces the secret in everything sent to agent sessions: `Runtime` results, DOM attributes and values, `Network` post data, console messages. The server's own checks already do this for its tools, but a browser-side filter also covers any other CDP client the agent might reach.
- **Mark agent sessions.** The token from request 2 tells Helm which CDP sessions belong to agents, so the filter and the Ember UI apply only to them.

## 6. Turn WebMCP on by default (small, high value)

Chromium 158 has WebMCP: pages register tools with `document.modelContext.registerTool(...)` (or declaratively with `<form toolname>`), and the `WebMCP` CDP domain lists and invokes them. The Blink runtime feature is still `status: "experimental"`. The server passes `--enable-blink-features=WebMCP,DeclarativeWebMCP` to the Helms it launches, and the `webmcp` tool lists and calls site tools (tested: a todo page's `add_todo` tool, end to end).

- **Ask:** enable `WebMCP` and `DeclarativeWebMCP` by default in Helm, so the user's everyday Helm offers site tools to their agents too. Helm could also show a small "this site has agent tools" hint.
- **Today:** works only in Helms the server launched.

## 7. Agent tabs shouldn't be throttled (medium)

Agents mostly work in background tabs. In the Helm it launches, the server turns off background throttling (`--disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows`). In the user's everyday Helm it can't, and background tabs freeze timers and `requestAnimationFrame`.

- **Ask:** treat a tab with an attached agent session like a tab playing audio: no timer throttling, no freezing or discarding, and keep it painting (e.g. `WebContents::IncrementCapturerCount(..., stay_hidden=true)` while an agent session is attached, or a lifecycle-unit exemption).
- **Today:** fine in launched Helms. Attached-mode screenshots still work, because `Page.captureScreenshot` forces a frame.

## 8. Show what the agent is doing (feature, medium)

The design has the glow wake on the tab row and a rim on the page while an agent works, plus Ember for "needs you". The server knows exactly when it acts on a tab.

- **Ask:** a tiny component-only API, e.g. `chrome.helmAgent.setTabState(tabId, 'working' | 'idle' | 'needs-you')`, callable from the bridge (request 3). The server would set `working` around every action and `needs-you` for login approvals and open dialogs.
- **Today:** nothing visible. The user only sees pages change.

## 9. Search engines without Settings (small)

`chrome.search.getDefault()` already exists for component extensions (`patches/helm/search/search-get-default-api.patch`).

- **Ask:** add `chrome.search.listEngines()` and `chrome.search.setDefault(id)` the same way. Then `search_engines` doesn't need request 1's background tab at all.

---

## Things that are fine as they are (for the record)

- **Approval-mode attach** (`--attach-user`): `/json` returns 404 in that mode, so the server reads `DevToolsActivePort` and connects to the browser WebSocket path directly.
- **Debug port on the default profile:** non-Google builds skip Chrome 136's default-profile check, so `--remote-debugging-port` works on Helm's normal profile too.
- **The bridge copy:** `Extensions.loadUnpacked` from a folder under `~/Documents` triggers macOS's "access your Documents folder" prompt, and the call hangs until it's answered. The server copies the bridge to `~/Library/Application Support/Helm MCP/bridge` first.
- **Dev build speed:** the component build takes about 4 s to start each new renderer process (it loads ~500 dylibs) when the Mac is busy. That shows up as slow first loads in new tabs and cross-site navigations, not in the server. Release builds don't have this.
