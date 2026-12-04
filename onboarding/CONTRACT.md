# Helm onboarding: browser contract

This is what the onboarding page (`chrome://setup`, built from this folder into
`components/helium_onboarding`) expects from the browser. It's forked from
Helium's onboarding, and every message Helium's page sent still goes out
unchanged. Helm adds new prefs and one optional `chrome.send` message,
`finishOnboarding`, which is only sent when the browser opts in (see
"Immersive first run").

## How pref names work (read this first)

`OnboardingMessageHandler` (Helium's `patches/helium/core/onboarding-page.patch`)
puts `kHeliumPrefPrefix` (`"helium."`) in front of every name it receives:

- `setPref(name, value)` writes `helium.` + `name`, and rejects the call if
  that pref isn't registered or the value has the wrong type.
- `getPrefs` and the `helium-prefs-changed` event return every registered pref
  that starts with `helium.`, with the prefix removed.

So when the page sends `helm.ai.client`, the pref the browser has to register
is **`helium.helm.ai.client`**. If you register exactly the names in the table
below, the existing handler works as it is. Change observers come for free
too: the handler watches every `helium.*` pref it finds when it's created.

If you'd rather store them as plain `helm.*`, the handler has to learn a
second prefix. Tell me and I'll change the page to match.

## New prefs

> **The owner's rework (2026-12-03):** Pick your look writes its prefs with
> `setPref` again, as before track 9: `browser.layout`, `helm.look.compact`,
> the `bg` of `helm.ntp.settings` and, after an Arc import,
> `helm.spaces.enabled`. It no longer sends `helmApplyPreset`. Setup writes
> no `helm.features.*` and no `helm.look.ntp_glow`. Your AI writes
> `helm.ai.client` as `"claude"`, `"codex"` or `"none"` from the apps the user
> connects. See "The owner's rework" at the end.

All are profile prefs. "Stored as" is the name to register in C++.

| Page sends | Stored as | Type | Default | Values | Set on |
|---|---|---|---|---|---|
| `helm.ai.client` | `helium.helm.ai.client` | string | `"none"` | `"none"`, `"claude"`, `"codex"`, `"t3code"` | Connect your AI |
| `helm.features.autoclean` | `helium.helm.features.autoclean` | bool | `true` | | Not written (see below) |
| `helm.features.auto_pip` | `helium.helm.features.auto_pip` | bool | `true` | | Pick a few tricks |
| `helm.features.command_bar` | `helium.helm.features.command_bar` | bool | `true` | | Pick a few tricks |
| `helm.look.vertical_tabs` | `helium.helm.look.vertical_tabs` | bool | `false` | | Not written (see below) |
| `helm.look.compact` | `helium.helm.look.compact` | bool | `true` | | Pick your look, sidebar only |
| `helm.look.ntp_glow` | `helium.helm.look.ntp_glow` | bool | `true` | | Not written (see below) |
| `helm.ntp.settings` | `helium.helm.ntp.settings` | dict | `{}` | the new tab's options | Pick your look writes `bg`: `"aurora"`, `"plain"` or `"paper"`, keeping every other key |
| `helm.spaces.enabled` | `helium.helm.spaces.enabled` | bool | `false` | | Pick your look, after an Arc import |
| `helm.ai.enabled` | `helium.helm.ai.enabled` | bool | `true` | | Never written; read for Cast off's AI line (see "AI features off") |

What each one means:

- **`helm.ai.client`**: which assistant the user wants to steer Helm through
  Hitch. Picking one is the whole setup on this page: one tap, no commands.
  The page only records the pick. It doesn't install, launch or connect
  anything, because Hitch doesn't exist yet, and it says so ("Coming soon").
  The copy promises that Hitch will do the rest with one approval and no
  terminal, so Hitch should read this pref and connect that client itself.
  `"none"` means the user hasn't picked one or chose "No AI for now".
- **`helm.features.autoclean`**: no longer written. Helm Core stopped
  injecting clean.js (e8c4de3); uBlock's annoyance lists now hide cookie
  banners and nags, always on. "Pick a few tricks" shows this as a
  "Cleaner pages" card marked "Always on", with no switch. The pref can stay
  registered.
- **`helm.features.auto_pip`**: picture-in-picture starts when the user leaves
  a tab with a playing video.
- **`helm.features.command_bar`**: the ⌘E (Ctrl+E) command bar. It moved off ⌘K so sites keep their own ⌘K.
- **`helm.look.vertical_tabs`**: no longer written; `browser.layout` carries
  the layout (below). Nothing reads it, so it can be unregistered.
- **`helm.look.compact`**: the vertical layout's compact sidebar (the toolbar
  moves into the sidebar). Defaults to on. Setup offers and writes it only
  while vertical tabs are chosen, and the switch starts from the value
  `getPrefs` returns. Compact with top tabs is layout 1, not this pref.
- **`helm.look.ntp_glow`**: no longer written. The new tab's background is
  `bg` in `helm.ntp.settings` (below).
- **`helm.ntp.settings`**: the new tab page's own options, the dict its
  Customize panel keeps (`webui/pages/newtab.js`, `SETTINGS_PREF`). Pick your
  look reads it from `getPrefs`, sets `bg` to `"aurora"`, `"plain"` or
  `"paper"` and writes the whole dict back with every other key kept. Before
  the user picks, an absent or `"auto"` `bg` shows as what the new tab draws
  now (Plain with `helm.look.style` 1, Paper in light mode, Aurora in dark),
  and nothing is written.
- **`helm.spaces.enabled`**: Spaces. They need tabs in the sidebar. After an
  Arc import, Pick your look suggests the sidebar and turns Spaces on with
  it; picking Top turns them off again.
- **`helm.ai.enabled`**: Settings > System > AI features, the one switch for
  every AI feature in Helm. Setup never writes it. It reads it from
  `getPrefs` (and `helium-prefs-changed`); see "AI features off" at the end.

Pages write each value the moment the user changes it, as Helium's toggles do.
"Use defaults" on the first screen writes none of these, so the defaults
registered in C++ are what most people end up with. The defaults in the table
are my picks; check them before you register anything.

Example registration:

```cpp
registry->RegisterStringPref("helium.helm.ai.client", "none");
registry->RegisterBooleanPref("helium.helm.features.autoclean", true);
registry->RegisterBooleanPref("helium.helm.features.auto_pip", true);
registry->RegisterBooleanPref("helium.helm.features.command_bar", true);
registry->RegisterBooleanPref("helium.helm.look.compact", true);
registry->RegisterBooleanPref("helium.helm.look.ntp_glow", true);
```

The page copes with a build that hasn't registered them yet. It keeps the
user's choices locally, falls back to the defaults above (`HELM_DEFAULTS` in
`src/lib/browser/prefs.ts`), logs a warning when `setPref` is rejected, and
carries on. Nothing breaks, but nothing is saved either until the prefs exist.

### Tab layout goes through Helium's own pref

"Pick your look" also writes Helium's existing layout pref, so the choice
applies at once with no new C++: `setPref("browser.layout", n)`, stored as
`helium.browser.layout` (integer). Helm sends 0 for top tabs, 1 for top tabs
plus compact mode, and 2 for vertical tabs. It never sends 3 (dynamic).

The step's one compact switch changes meaning with the layout:

- Top tabs: "Compact mode" switches between layout 0 and 1. It doesn't touch
  `helm.look.compact`.
- Vertical tabs: "Compact sidebar" writes `helm.look.compact`. Layout stays 2.

So picking compact top tabs and later moving to vertical never turns on the
compact sidebar. If the user tries vertical and goes back to top tabs, the
step restores their top-tab compact choice. Helm doesn't send
`browser.vertical_right_aligned` yet, since there's no right-hand sidebar
option in the step. The step starts from the current `browser.layout`
(2 shows as Sidebar, anything else as Top). After an Arc import it suggests
Sidebar instead, and writes layout 2 and `helm.spaces.enabled` when the user
moves on with it or touches the step's Tabs controls.

## Existing calls (unchanged)

`getPrefs`, `setPref`, `acceptLatestSchema`, `getProfileName`,
`setProfileName`, `getExtensions`, `installExtension`,
`openFilesAndFoldersSettings` (macOS), `importData`, `setAsDefaultBrowser`,
plus the search-engine, default-browser and import-data proxies in
`src/lib/cr/` (`getSearchEnginesList`, `setDefaultSearchEngine`,
`requestDefaultBrowserState`, `initializeImportDialog`, …). Listeners:
`helium-prefs-changed`, `search-engines-changed`,
`browser-default-state-changed`, `import-data-status-changed`,
`extension-state-changed`.

Existing prefs keep their behaviour, with one change from track 9: there's no
services step any more, so `services.user_consented` is set by either Welcome
button ("Set up Helm" or "Use defaults"), with the services switches exactly
as Welcome shows them. `completed_onboarding` is set at Cast off only (see
"Launch review" for when setup counts as done). Setup no longer offers
password managers, so it never installs one. Helium's importer doesn't bring
saved passwords or autofill at all (`DetectSourceProfilesWorker` strips both
from every profile), so the import step offers them only if a browser ever
reports them.

## Load-time data

Unchanged: `platform` (string) and `showMacImportPermissionNotice` (bool), plus
the localized strings. Helm adds `helmImmersiveSetup` (bool, see "Immersive
first run"), and for track 9 `helmSetupApi` (int) and `helmNewTabPreview`
(bool), see the Track 9 section.

## Hand-off to the new tab page

> **Superseded by track 9.** Setup no longer draws a copy of the new tab.
> Cast off shows the real new tab in a frame (`#preview&s=<look>`), and the
> browser crossfades setup's last frame into the real tab
> (`#from=setup&s=<look>`). The `theme=dark` and `glow=off` parameters and
> `NTP_PLACEHOLDER` are gone. See "Cast off" in the Track 9 section. The
> text below is history.

Setup doesn't cut to the new tab. Its last frame is a copy of the new tab
page's first frame: `helm/extension/helm-core/newtab.*`, v3, the
google.com-style page. It copies these, with the page's own formulas:

- the brand glow, plain (no vignette or grain), under the page's veil; with
  "Glow on new tabs" off, solid Ink `oklch(0.135 0.008 275)` and no veil
- the Helm badge (glow tile, sheen, glyph) and the "helm" wordmark:
  `--logo-size: clamp(56px, 11vh, 84px)`, laid out like `.logo`
- the search pill at `--box-top: max(calc(42vh - 20.1px), calc(var(--logo-size) + 72px))`,
  `min(620px, 80%)` wide, 52 px tall: focused (magnifier tilted, caret,
  fluid ring in its focus state), placeholder "Search Google or type a URL",
  the Lens camera
- an empty 108 px tile row 34 px under the pill (the page staggers its tiles in)
- the boat, 96 px, 32 px from the left and 18 px from the bottom, on its
  `sailing` pose, and the Customize button, 46 px, 20 px from the corner

Measured in Helium at 1440 × 900 against the real page (dark), the badge,
wordmark, pill, boat and Customize button land on the same pixels. Then the
page loads **`chrome://newtab/#from=setup&theme=dark`**, plus `&glow=off` when
the user turned the glow off. The v3 page already skips its entrance for the
mark, focuses the search, staggers only the tiles and reads `glow=off`.

Still needed from the new tab page:

1. **Theme.** Setup is always dark, but the new tab follows the system theme
   by default, so on a light-mode Mac the cut shows. Please read
   `theme=dark` from the hash: paint the first frame dark, then blend to the
   user's theme with the page's 400 ms crossfade, without saving anything.
2. **Search engine.** Onboarding has a "Pick a search engine" step, but the
   new tab always says and uses Google. Someone who picks DuckDuckGo will
   see "Search Google" on their first new tab. Either the new tab follows
   the default engine (then `NTP_PLACEHOLDER` needs the engine name as a
   placeholder) or the step should explain that the new tab searches Google.
   This is a product decision for Tanishq, not a layout fix.
3. **Strings.** Setup's copy of the placeholder is `NTP_PLACEHOLDER` in
   `helium_onboarding_strings.grdp`. If the page's wording changes, change it
   there too.

## Immersive first run

Wired on both sides. The browser half is
`patches/helm/onboarding/immersive-setup.patch` (commit a69e8d3): it sets
`helmImmersiveSetup` only in the window it made immersive, handles
`finishOnboarding` with one URL argument (falling back to `chrome://newtab`),
and reveals the chrome when the new tab first paints, or after 1.5 s. The
original request follows, for reference.

You chose to have first run take over the whole window, with Helm's sidebar
and toolbar sliding in at the very end. The browser needed to:

1. Open `chrome://setup` in a window without the sidebar and toolbar, so the
   page fills it (keep the traffic lights).
2. Set the load-time boolean `helmImmersiveSetup` to `true` for that page.
3. Register one new message, **`finishOnboarding`** (one argument: the URL to
   open, `chrome://newtab/#from=setup&theme=dark`, plus `&glow=off` when
   the glow is off). When it arrives, navigate the tab to
   that URL. When the new tab paints its first frame, animate the chrome in:
   the sidebar slides in from the left, the toolbar drops in from the top
   (60 ms later), and the page area shrinks from the full window to the page
   frame (radius 0 → 10 px, 8 px gaps). Use 560 ms with ease-out-quint
   (`cubic-bezier(0.22, 1, 0.36, 1)`). With reduced motion, skip the slide
   and crossfade in 150 ms.

The page only sends `finishOnboarding` when `helmImmersiveSetup` is true.
That matters: an unregistered `chrome.send` message is a hard error in
current Chromium, so never set the flag without registering the handler.
Without the flag the page navigates itself, exactly as before.

`src/lib/dev/reveal-chrome.ts` is a dev-only mock of step 3, built from the
prototype's tokens (sidebar 264 px, toolbar 46 px). Run `pnpm dev`, open
`http://127.0.0.1:5199/?immersive` and finish setup to see it; add `&slow` to
play it at quarter speed. The mock is never part of a production build.

## Import: browser work needed

Importing is now one tap. The step lists every detected profile in one list,
puts the likeliest one first and preselects it, and the main button ("Bring
everything from Chrome") imports every kind of data that profile has in one
`importData` call: bookmarks, history, search engines and extensions
(Helium's `import_dialog_extensions`; Chrome-family browsers offer only
bookmarks, history and extensions, and no profile offers passwords or
autofill, see "Existing calls"). Per-type checkboxes sit
behind "Choose what to bring". Importing starts on that tap, with live
progress; it no longer happens on Next, and Next waits while it runs. Finding
browsers is still one consent tap first ("Find my browsers"), as in Helium.

What the current importer can't tell or do, and what would fill each gap.
The page already uses every field below if `initializeImportDialog` starts
returning it:

| Gap | What I need from the browser | What the page does today |
|---|---|---|
| Which profile was used last | `lastUsed` (ms since epoch) on each `BrowserProfile`, from the profile folder's mtime | Sorts by it if present; otherwise Chrome, Arc, Brave, Edge, Safari, Firefox, Helium, then the rest |
| How much there is | `counts` on each profile: `{ bookmarks, history, savedPasswords, autofillFormData, searchEngine, extensions }` | Shows counts if present; otherwise the kinds of data the profile has. Real counts also need plural-aware strings, which I'll add when they exist |
| Profile avatar and display name | `avatar` (an image URL the page may load) and the profile's display name, from the browser's Local State | Shows the browser's icon and the importer's profile name |
| Progress per data type | Done (launch review): `helm-import-item-changed`, see "Import receipt" in the last section | Ticks each type as it lands and counts it in the receipt. Without it, every type follows its profile's single status |
| Opening Full Disk Access for Safari | A way to open Privacy & Security → Full Disk Access (a new message, or an argument to `openFilesAndFoldersSettings`) | "Open System Settings" calls `openFilesAndFoldersSettings`, which opens Files and Folders |

Not importable at all yet, shown in the step as one line marked "Coming
soon":

- **Open tabs and windows.** Chromium's importer doesn't read another
  browser's session files. It would need a session reader per browser
  (Chrome-family `Sessions/`, Safari's `LastSession.plist`, Firefox's
  `sessionstore`).
- **Sign-ins and cookies.** The importer doesn't move cookies, and moving
  another browser's encrypted cookie store is a security decision, not just
  plumbing. Needs your call before any work.
- **Arc spaces and sidebar.** Arc keeps them in `StorableSidebar.json`. Mapping
  spaces to Helm's spaces and pinned tabs to its sidebar needs a dedicated
  Arc importer.

Extensions come across through Helium's own `import_dialog_extensions` path,
which downloads them through Helm services. If the user turned services or
the extension proxy off, the page leaves extensions out of the import and
shows them as unavailable in "Choose what to bring".

## Strings

All copy goes through `helium_onboarding_strings.grdp` and
`util/generate-i18n.mts`, as before. Message IDs keep the
`IDS_HELIUM_ONBOARDING_` prefix; it's an internal identifier and the
generator needs it. Regenerating `helium_onboarding_localized_strings.h` picks
up the new messages automatically.

New messages: `INTRO_SKIP`, `PROGRESS_LABEL`, `WELCOME_TAGLINE`, everything
under `AI_*` (including `AI_READY`, which takes the client name as `$1`),
`FEATURES_*`, `LOOK_*` and `NTP_*` (copies of the new tab page's own strings,
see "Hand-off to the new tab page"). User-facing "Helium" is now "Helm".
The partner badge went with the password manager step.

Product names (Claude, Codex, T3 Code, Hitch) live in
`src/pages/ConnectAI.svelte` and are not translated.

## Assets added

| File | What | License |
|---|---|---|
| `src/fonts/Geist-Variable.subset.woff2` | Geist, Latin subset | SIL OFL 1.1 (`src/fonts/OFL.txt`) |
| `src/fonts/GeistMono-Variable.subset.woff2` | Geist Mono, ASCII subset | SIL OFL 1.1 |
| `src/lib/glow/glow.json` | Copy of `helm/resources/helm/glow.json` | Helm |
| `public/favicon.png` | 64 px Helm icon from `resources/helm/branding/app_icon/raw.png` | Helm |

The two AI logos (`src/assets/ai/`) left with Your AI in the launch review.

The Paper Boat mascot and `util/vendor-mascot.mts` were removed in track 9
(the owner's F6 call: no boat on the steps). Restore them from git if it comes
back.

The OFL needs the license to travel with the fonts. For about:credits, add a
`README.chromium` entry for Geist (https://github.com/vercel/geist-font) next
to the onboarding.

If the glow is refitted, copy the new `glow.json` over the one in
`src/lib/glow/`. The onboarding keeps its own copy so it still builds once it
has been moved to `components/helium_onboarding`.

No new npm dependencies. `@fontsource-variable/instrument-sans` was removed,
so regenerate the node_modules tarball (`util/generate-package-tarball.sh`).

## Size

Production build: 686 KB raw, 271 KB after the brotli compression `BUILD.gn`
applies in the `.pak` (measured before track 9 removed the Paper Boat). That
covers both fonts, the AI logos and Helium's browser and search-engine
icons. The password-manager icons are no longer bundled. No network
requests, remote assets or analytics.

## Before a public release

1. **Privacy and terms links.** Welcome still links to
   `helium.computer/privacy` and `/terms` (`src/lib/links.ts`), because Helm
   has no policies of its own yet. Replace them. Welcome also doesn't name
   who runs Helm services; add that once it's decided.
2. **Helm services.** The services step now calls them "Helm services", as
   asked. The default origin is still Helium's (`services.helium.imput.net`,
   see the Helm README), so the wording only becomes true once Helm runs its
   own instance or changes the default.
3. Your AI, its Hitch copy, the AI logos and the extension packs left setup
   with the launch review (they're in git history).

## Working on it

```bash
pnpm install
pnpm dev        # polyfilled chrome.send, all prefs fake
pnpm check
pnpm build
```

Dev builds expose `__helm` (glow engine, boat, intro phase), `__launch` (the
launch timeline; set `timeScale` or `paused`) and `__go('ConnectAI')` (jump to
a step). They are stripped from production builds.

Dev URL flags: `?ntp` shows the new tab frames (Pick your look's preview,
Cast off's backdrop) with a stand-in page, `src/lib/dev/ntp-mock.html`, since
`chrome://new-tab-page` can't load in dev. `?arc`, `?arc-partly` (one space
already came across), `?arc-imported`, `?itemevents` (the browser's per-item
import events, with counts) and `?importfail` fake the browser's answers; see
`src/lib/chrome-send-polyfill.ts`.

Credit: built on [Helium](https://github.com/imputnet/helium)'s onboarding by
imput, GPL-3.0.

## Track 9 (2026-12-02): new messages

UI council track 9 (`design/council.nosync/track9-consensus.md`) reorders
setup into seven screens: Welcome → Bring your cargo → Pick your look → Your
AI → Tricks → Defaults → Cast off. (The owner's rework splits Defaults back
into Default browser and Search engine and drops the password manager; see
the last section.) These messages back it. The browser
registers all of them together and advertises them with the load-time integer
**`helmSetupApi`** (1). The page must check `helmSetupApi >= 1` before sending
any of them (an unregistered `chrome.send` is a hard error) and fall back
quietly when it's missing: no Arc card, no sign-ins row, the AI step shows
only "No AI for now" and the extension packs, the bangs demo uses its
built-in table, and Pick your look writes only the prefs `setPref` can.

All are `cr.sendWithPromise(name, ...args)`. None reads anything before the
user asks: the Arc preview and sign-in sources are fetched only after "Find my
browsers", the AI status only when Your AI is shown.

### Bring your cargo

**`helmGetArcPreview()`** → `ArcPreview | null`. `null` when Arc isn't
installed or its sidebar can't be read.

```ts
type ArcPreview = {
  spaces: {
    id: string;
    title: string;          // "" when the user never named it
    icon: string;           // an emoji, or ""
    color: string;          // CSS colour, or ""
    pins: number;           // pinned tabs, folders included
    folders: number;
    firstPins: string[];    // up to 4 titles, in Arc's order
  }[];                      // in Arc's order
  favourites: number;       // Arc's top favourites, every profile
  totals: { spaces: number; pins: number; folders: number };
  stopsOn: string;          // "2026-12-22": Arc for Mac stops working
  imported: boolean;        // this profile already brought Arc in (P1)
  // API 2 adds profiles, destination, copies, leaves, alreadyHere and, per
  // space, profile and alreadyHere: see "Arc import" in the last section.
};
```

**`helmImportArc()`** → `{ spaces, pins, folders, favourites }` (numbers) or
`{ error: string }`. Makes each Arc space a Helm space with its pinned tabs
and folders (pinned tabs load only when opened), and Arc's favourites become
Helm favourites. One call; no per-space choice. Spaces turn on with the sidebar
on Pick your look, not here (they work only with the sidebar). The profile pref
`helium.helm.setup.arc_imported` records it once everything is in the window.
Since API 2 a second call is safe and returns no error: see "Arc import" in
the last section.

**`helmGetSignInSources()`** → `SignInSource[]`, for "Also bring your
sign-ins", asked separately from the import:

```ts
type SignInSource = {
  id: string;               // opaque, pass it back
  browser: string;          // "Chrome", "Arc", "Firefox", …
  profile: string;          // the profile's display name
  asksPassword: boolean;    // macOS asks once for the browser's Keychain key
};
```

**`helmImportSignIns(id)`** → `{ imported: number, skipped: number, sites: number }` or
`{ error: "denied" | "unreadable" | "unsupported" }`. Copies that profile's
cookies, so the user stays signed in to sites. `imported` and `skipped`
count cookies; `sites` counts the sites (registrable domains) they belong to,
which is what the page shows. Ids are stable across restarts
(`<browser>:<profile folder>`). `"denied"` means the user
pressed Deny on macOS's Keychain prompt. Google sign-ins don't survive the
copy (their sessions are device-bound); the page says "You may need to sign
in to Google again."

### Pick your look

> **Not sent since the owner's rework.** Pick your look writes its few prefs
> with `setPref` (see "The owner's rework"). The browser can keep the
> handler for Settings or drop it from setup; nothing here depends on it.

**`helmApplyPreset(values)`** → `{ applied: number, rejected: string[] }`.
`values` is a `{ prefName: value }` object with the full pref names
(`helium.browser.layout`, `browser.show_home_button`, …), as in Settings'
`BUILTIN_PRESETS` (`chrome/browser/resources/settings/appearance_page/helm_look_page.ts`).
Each goes through Settings' own allowlist and type check, so the page can't
write anything Settings couldn't. The page's copy of the four built-in
presets (`src/lib/presets.ts`) was deleted with the rework.

### Your AI

> **Not sent since the launch review.** Your AI left first run; Settings >
> System has "Let AI agents control Helm" and lists apps setup connected
> earlier. The browser still registers these messages.

**`helmGetAIStatus()`** →

```ts
type AIStatus = {
  hitch: { installed: boolean; running: boolean };
  mcp: { available: boolean; reason: "" | "no-node" | "no-server" };
  apps: {
    id: "claude-code" | "codex" | "claude-desktop" | "cursor";
    name: string;           // "Claude Code", …
    installed: boolean;
    connected: boolean;     // Helm's MCP entry is in its settings
  }[];
};
```

With Hitch installed, Helm writes nothing to the apps' settings: Hitch brings
Helm's tools to every AI it runs. The step says so and offers only the
extension packs.

**`helmConnectAI(ids)`** → `{ connected: string[], failed: { id, error }[] }`.
Adds Helm's MCP server to each named app's settings, and nothing else. The
page names every app before the one approval that sends this. The browser
keeps a receipt of exactly what it wrote.

**`helmDisconnectAI(ids)`** → `{ disconnected: string[], failed: { id, error }[] }`.
Undo: removes exactly what `helmConnectAI` wrote, from the receipt. Settings
has the same undo.

Extension packs need no new message: the page installs each extension with
the existing `installExtension(id)`, which shows Chromium's own consent for
each one. The packs are listed in `src/lib/ai-packs.ts`.

### Tricks

> **Not sent since the launch review.** The tricks left first run; the
> command bar and picture-in-picture are on by default and live in Settings.

**`helmResolveBang(text)`** → `{ bang, name, query, host } | null`. What the
address bar would do with `text` ("!yt cats" → `{ bang: "!yt", name:
"YouTube", query: "cats", host: "www.youtube.com" }`), from the same bang list
the address bar uses. `null` when `text` has no bang the browser knows. Never
navigates. Bangs need Helm services' "!bangs list"; when `services.bangs` or
`services.enabled` is off, the demo says the address bar won't do it until
they're on.

### Cast off

Load-time boolean **`helmNewTabPreview`**: the setup page may show
`chrome://new-tab-page/#preview&s=<look>` in an iframe (the browser allows
that frame for `chrome://setup` only). It must be the new tab page's own
host: `chrome://newtab` is rewritten to it only for a tab's own navigation,
and in a frame it's an error page. Since the owner's rework, setup loads the
frame as soon as Pick your look opens and keeps it across steps (App.svelte),
so "Preview new tab" and Cast off show it at once. `<look>` is
`encodeURIComponent(JSON.stringify(settings))`, where `settings` is
`helm.ntp.settings` from `getPrefs` with the `bg` chosen on Pick your look
(kept locally too, so the frame follows the choice even if `setPref` is
rejected). The page reads `s` only when it loads, and a src that differs only
after the `#` wouldn't reload the frame, so each new look gets a new frame. A framed WebUI page gets no
`chrome.send` and its storage is partitioned, so it can't read them itself.
The URL also carries `&engine=<url-encoded name>`, the default search
engine's name from `getSearchEnginesList`, and a new engine is a new frame
too (launch review round 2, finding 2). Without it the framed page can't ask
the browser and its box says "Search Google" whatever setup chose. The new
tab page's `boot.js` seeds `helm.engine` from it in preview mode.
In preview mode the new tab page draws its real first frame (background,
logo, search field) from that look, takes no input or focus, saves nothing
and runs no entrance. Cast off shows it full-bleed behind its last card, so
the browser's 250 ms crossfade from setup's last frame lands on the same
pixels.

`finishOnboarding`'s URL is `chrome://newtab/#from=setup&s=<look>`, with
the same `<look>`: on first run the new tab hasn't saved the look yet, and
this way its first frame already has it.

**`helmTypedAhead(text)`** (no reply): from Cast off's Return until the page
goes away, the keys typed, held in `lib/handoff.ts`: plain text and
Backspace only, never with ⌘ or ⌃; composition or a click drops them; a
trailing `\n` means Return was typed after the text. The browser keeps the
latest text on the tab for 5 s, and the new tab (opened `#from=setup`)
takes it once: it puts it in front of anything typed since, in one change,
and submits when it ends in `\n`. Setup also keeps one invisible pixel
changing for 300 ms after Cast off, so the browser's read-back of its last
frame resolves on the next frame.

## The owner's rework (2026-12-03)

> **Partly superseded by the launch review** (last section): the flow is
> shorter, Default browser left setup, and the thumbnails are drawings.

The owner's feedback on track 9: the translucent look was better, and the
flow felt like "password manager and browser and presets". So:

### Flow

Eight screens at most: Welcome → Bring your cargo → Pick your look → Your
AI → Tricks → Default browser → Search engine → Cast off. The step indicator
counts the steps actually shown:

- **Default browser** is skipped when Helm can't be the default
  (`canBeDefault` false, disabled by policy, or an unknown error) or already
  is. Once the user has seen the step it stays in the count, so making Helm
  the default there doesn't shorten "Step 6 of 8" under them; the step then
  says "Helm is your default browser." The two buttons and the settle on
  window refocus are unchanged.
- **Search engine** is skipped when `getSearchEnginesList` returns nothing.
- A setup interrupted on the old Defaults step reopens on Default browser.

The password manager step is gone: no list, no `installExtension` for
password managers, no strings. The import still brings saved passwords.

### Pick your look

Two plain choices instead of the four "Work like…" cards, each with small
pictures:

- **Tabs**: Sidebar (`browser.layout` 2) or Top (0), and one Compact switch
  whose meaning follows the layout, as in "Tab layout goes through Helium's
  own pref": with Top it's layout 1 against 0, with Sidebar it's
  `helm.look.compact`.
- **New tab**: Aurora, Plain or Paper, written as `bg` into
  `helm.ntp.settings` (every other key kept). Each choice shows a small live
  picture of the new tab: with `helmNewTabPreview`, the real
  `chrome://new-tab-page/#preview&s=<look with that bg>` in a frame laid out
  at the window's size and scaled down; without it, a drawing in the new
  tab's own swatch colours. The thumbnails exist only while the step is on
  screen. "Preview new tab" shows App's frame, already loaded with the chosen
  look.

After an Arc import the step suggests Sidebar and turns Spaces on with it
(`helm.spaces.enabled` true), because Spaces need the sidebar; picking Top
turns Spaces off. Cast off's summary says what was picked in plain words:
"Tabs in the sidebar · Aurora new tab". Everything is written with
`setPref` the moment it changes, except the Arc suggestion, which is written
when the user moves on with it.

### What the browser needs to check

No new messages. Three things to confirm:

1. `setPref("helm.ntp.settings", {...})` must accept a dictionary value for
   `helium.helm.ntp.settings` (so far it has only had booleans, integers and
   strings from setup), and `getPrefs` must return it as an object. If the
   handler can't take a dict yet, the page logs a warning, still shows the
   choice and still passes it to the new tab in `#from=setup&s=…`, so the
   new tab saves it on first run.
2. `helium.helm.spaces.enabled` must be registered (the Arc preset already
   wrote it).
3. Pick your look can show four `chrome://new-tab-page` frames at once (the
   kept preview and three thumbnails). If that's too heavy, tell me and the
   thumbnails can go back to drawings.

### Glass

Every step's card, list, the step indicator and the footer are translucent
glass again: `backdrop-filter: blur(28px) saturate(1.5) brightness(0.94)`
over a light tint (`rgb(12 12 17 / 0.16)` for cards, `/ 0.42` for the
indicator and footer), with a hairline edge and a faint text shadow. The
glow still dims under each card (its scrim), and the scrim now moves to the
new step as the sail sets off, so a card's text is never over undimmed
water. The sail wipe's mask moved from the page onto each card: a masked
page cut the card's glass off from the liquid, so its blur dropped out until
the wipe ended.

Measured in the dev build at 1280 × 820, reading the glow's own pixels under
each card while stirring the water and surging it, then applying the blur,
filter and tint: the worst body text (`--secondary`, 78% paper) is 6.9:1
(Welcome), 8.2 to 8.9:1 on the other steps; the worst `--tertiary` is 5.4:1;
headings 10.4:1 or better. Cast off over the new tab preview has no scrim,
so its card takes a 72% tint there (about 5.7:1 over Paper's white). Without
WebGL (a still glow, no scrim) and with Reduce transparency the tint goes up
to 58% and 86%.

## AI features off (2026-12-03)

Settings > System > **AI features** (`helium.helm.ai.enabled`, a profile
pref, default `true`) turns off every AI feature in Helm: AI mode, AI apps
controlling Helm, agent tab states, the agent panel and WebMCP. `getPrefs`
returns it as `helm.ai.enabled`, like every `helium.*` pref. The page treats
a missing value as on (`aiEnabled` in `src/lib/browser/prefs.ts`).

Since the launch review, setup has no Your AI step and Welcome no longer
mentions agents, so the switch changes one thing in setup. When it's
`false`, Cast off leaves out its quiet line about AI apps ("AI apps like
Claude Code can use Helm too. Turn that on in Settings › System."). Nothing
in setup connects or installs anything either way. The AI agent's earlier
handling (skipping Your AI, and Welcome's `WELCOME_TAGLINE_NO_AI` and
`WELCOME_BODY_NO_AI` messages) went with those steps.

Setup can't turn AI features on or off, and doesn't need any new message.
In the dev server, `?pref.helm.ai.enabled=false` shows the off case on Cast
off.


## Launch review (2026-12-03, `review-sol/REVIEW.md`)

### Flow

Welcome → Bring your cargo (optional) → Pick your look → Search engine →
Cast off. Your AI, Tricks and Default browser left first run:

- **Start browsing** on Welcome goes straight to Cast off, which shows the
  search engine ("Search with DuckDuckGo · Change") and starts browsing on
  Return. **Import and customize** starts the short path. "Change" opens the
  Search engine step on its own; Next or Back there return to Cast off.
- **Default browser.** Setup doesn't ask. `finishOnboarding` starts a small
  observer in `onboarding_handler.cc`
  (`HelmAskDefaultAfterFirstPage`): the first time the window's active tab
  commits an http(s) page, it calls Chromium's `ShowDefaultBrowserPrompt`, the
  default-browser infobar, which already skips policy-managed browsers, a Helm
  that's already the default and users who declined too often. It honours
  `--no-default-browser-check` and Helium's `kHeliumDefaultBrowserRejected`
  ("Don't ask again"). If the user quits before opening a page, Chromium's own
  check at the next launch asks instead.
- **AI apps**: Cast off has one quiet line, only while AI features are on:
  "AI apps like Claude Code can use Helm too. Turn that on in Settings ›
  System."
- A setup interrupted on a step that's gone reopens on Search engine.

### Welcome and Helm services

The services switch sits above both buttons, so neither accepts anything the
user hasn't seen. Its line says what it covers and, when it's off, plainly
what that costs: "Off: Helm won't update itself, so you'd download new
versions yourself." Both buttons still set `services.user_consented` with the
switches as shown. The legal links (`src/lib/links.ts`) still point at
Helium's policies: see "Before a public release".

### Cast off counts only when the browser says so

Cast off keeps setup's saved progress until `setPref("completed_onboarding",
true)` resolves (it tries twice). If it never does, setup still hands off to
the new tab, and next time it reopens on Cast off with its receipt, instead
of starting over.

### Import receipt

The browser's import handler (`BraveImportDataHandler`) now sends, for each
kind of data an import asks for:

```ts
cr.addWebUiListener("helm-import-item-changed", (e: {
  item: "import_dialog_bookmarks" | "import_dialog_history"
      | "import_dialog_saved_passwords" | "import_dialog_autofill_form_data"
      | "import_dialog_search_engine" | "import_dialog_extensions";
  status: "inProgress" | "succeeded" | "unknown";
  count?: number;   // with "succeeded": how many the import wrote
}) => …);
```

- `inProgress` and `succeeded` come from the importer's `ImportItemStarted`
  and `ImportItemEnded`. `count` comes from a counting `ProfileWriter`
  (`HelmImportCounter`): bookmarks with a valid address, history rows, saved
  passwords (only while the password manager is on, as ProfileWriter drops
  them otherwise), autofill entries, and search engines actually added (Helm
  drops ones it already has). Extensions install through their own importer
  and have no count.
- `unknown` comes once the import ends, for every kind it asked for that
  never ended. Chrome's importer, for example, brings only bookmarks, history
  and extensions.
- The events arrive before `import-data-status-changed` reports the profile's
  result.

The receipt says, per profile: what arrived, with counts ("Chrome (Work): 7
bookmarks and 8 pages from history"), what had nothing to bring (count 0),
what Helm couldn't confirm (`unknown`), and what failed (the import failed
before it ended). "Try again" imports only the unconfirmed and failed kinds,
never a kind that already arrived. `ReceiptEntry` (`src/lib/progress.ts`)
keeps `counts`, `empty` and `unknown` through a restart.

Development only: with `--helm-setup-home=<folder>` (non-official builds),
the importer's own detection finds just the fixture Chrome under
`<folder>/Library/Application Support/Google/Chrome`, never the user's
browsers (`importer_list.cc`), so the real importer and these events can be
tested on fixtures.

### Arc import

`helmSetupApi` is 2. `ArcPreview` adds:

```ts
type ArcPreview = {
  // …everything above, plus:
  profiles: { dir: string; name: string; spaces: number; favourites: number }[];
                            // Arc's profiles, the default first; `name` from
                            // Arc's Local State, "" when it doesn't say
  destination: string;      // the Helm profile everything goes into, by name
  copies: string[];         // "spaces", "pinnedTabs", "folders", "favourites"
  leaves: string[];         // "history", "passwords", "signIns", "openTabs"
  alreadyHere: { spaces: number; favourites: number };
};
// and each space adds `profile` (its Arc profile's directory) and
// `alreadyHere` (it's in this window from an earlier import).
```

The card groups spaces by Arc profile when there's more than one, and says
what comes across (spaces, their pinned tabs and folders, favourites), what
stays in Arc (history, saved passwords, sign-ins; history and sign-ins can
come from Arc's row and the sign-ins offer) and where it goes: "This Helm
profile, Tanishq, takes everything from Arc's 2 profiles (Personal and Work).
Their spaces share its sign-ins." Favourites from every Arc profile still
pool into Helm's one set, each page once; the card says so instead of
mapping profiles.

`helmImportArc()` is idempotent. A space whose group is already in the window
(same name, and the same Pinned section or a tab on its first page) isn't
added again; its Pinned section is filled in if it went missing. Favourites
already pinned are skipped, as before. It returns what's in Helm from Arc
afterwards, plus what it added and what it found:

```ts
{ spaces, pins, folders, favourites,
  added: { spaces, favourites }, alreadyHere: { spaces, favourites } }
```

`helium.helm.setup.arc_imported` is set only after the import finishes. When
some spaces are already here, the card says "1 of 3 spaces are already in
Helm from an earlier try" and its button reads "Import the rest".

### Pick your look

The three new tab choices are drawings in the new tab's own swatch colours,
the guaranteed first paint, and always distinct. Next to them, a small frame
of the real new tab (`#preview&s=<look>`, plus `&still` with Reduce Motion)
labelled "Preview only" follows the choice. The full-screen "Preview new
tab" detour is gone. App's frame still loads from this step for Cast off's
backdrop, so two new tab frames exist at most. After an Arc import the step
says "Your imported Spaces appear in the sidebar", or, with tabs on top, that
each space shows as a tab group and its pins come back with Spaces.

### Search engine

The heading sits above the list and takes focus on entry; only the list
scrolls. Rows are shorter, and the chosen one says "Selected" with a tick, not
only the paper fill.

### Glass

The card's tint went from 0.16 to 0.26. Dense rows (profiles, receipt, Arc
spaces, look choices, search engines) sit on `--row-fill`, a darker, steadier
`rgb(8 8 12 / 0.4)`. Lists no longer fade their text at the edges: a hairline
with a soft shadow marks an edge with more beyond it.

## Privacy pass (2026-12-04)

### Search suggestions

Address bar and new tab suggestions send what the user types to the search
engine, so the browser sends none until setup's Welcome step is passed
(`helium.services.user_consented`, set by either button there) or setup is
done (`helium.completed_onboarding`). The check is in
`ChromeAutocompleteProviderClient::SearchSuggestEnabled`, the new tab
handler's suggest request and the search engine preconnector.

The Search engine step shows a switch under the list, "Suggestions as you
type", with "Sends what you type in the address bar to <engine>, before you
press Return." (off: "Off. <engine> gets only what you search for."). It is
Settings' own pref, `search.suggest_enabled`, default on, read with
**`helmReadPrefs(names)`** each time the step shows and written with
`helmApplyPreset({"search.suggest_enabled": bool})`, both through Settings'
allowlist. `helmSetupApi` is 3; with less, the switch is hidden.

### Pick your look

The compact switch's name follows the tabs: "Toolbar in the sidebar" with
tabs in the sidebar, "Tabs and address in one row" with tabs on top
(`look.compactSidebarName`, `look.compactTopName`). The descriptions are
unchanged.
