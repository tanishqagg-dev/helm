---
title: First-run setup
kind: feature
synonyms: setup, onboarding, welcome screen, first launch, first run, getting started, bring your cargo, cast off, start browsing, import and customize, import from arc, arc spaces, arc profiles, arc shutting down, sign-ins from chrome, stay signed in, import cookies, import receipt, skip setup, default browser prompt, suggestions as you type, toolbar in the sidebar, tabs and address in one row
origin: helm
status: shipped
default: Shown the first time Helm opens
pref: helium.helm.setup.arc_imported | boolean | false | true once setup has brought Arc's spaces in
related: helium-services, import-data, spaces, default-browser, default-search-engine, search-suggestions, let-ai-agents-control-helm
order: 0
source: onboarding/helium_onboarding_strings.grdp
source: onboarding/src/lib/onboarding-flow.ts
source: onboarding/src/components/ServicesConsent.svelte
source: onboarding/src/components/helm/ArcRescue.svelte
source: onboarding/src/components/helm/CargoReceipt.svelte
source: onboarding/src/pages/Finish.svelte
source: onboarding/src/pages/SearchEngine.svelte
source: onboarding/src/pages/HelmLook.svelte
source: onboarding/src/lib/progress.ts
source: patches/helm/importer/arc-sidebar-reader.patch
source: patches/helm/importer/sign-ins-from-other-browsers.patch
source: patches/helm/onboarding/setup-browser-api.patch
source: patches/helm/onboarding/cast-off-keys-resume-and-pins.patch
source: patches/helm/onboarding/arc-import-profiles-and-resume.patch
source: patches/helm/onboarding/import-receipt-counts.patch
source: patches/helm/onboarding/default-browser-after-first-page.patch
---

The first time you open Helm, setup asks two or three things and gets out of the way. You can start browsing from the first screen. Everything it sets can be changed later in Settings.

## The steps

| Step | What it does |
|---|---|
| **Welcome aboard** | The **Allow Helm services** switch, then two buttons. **Start browsing** goes straight to the last step. **Import and customize** goes through the steps below. |
| **Bring your cargo** | Optional. Brings bookmarks, history and extensions from another browser, your Arc spaces, and your sign-ins if you want them. **Skip** moves on. |
| **Pick your look** | Tabs in a sidebar or along the top, the compact layout or not, and the new tab's background. |
| **Search engine** | Picks the search engine for the address bar and the new tab, and whether it suggests searches as you type. |
| **Ready to cast off?** | What you chose, and your search engine with **Change**. The new tab behind it names the same engine. **Cast off** opens your first new tab. |

Setup doesn't ask about the default browser. After setup, the first time you open a website, Helm asks with a bar at the top of the page: **Set as default** or **Don't ask me again**. See [[default-browser]].

## Moving around

- Press <kbd>⏎</kbd> to go on and <kbd>⌘[</kbd> to go back. <kbd>esc</kbd> asks "Skip to Cast off?".
- If you quit in the middle, setup picks up where you left off next time, with what it already brought.
- Setup counts as finished only once Helm has saved it. If that fails, setup opens on **Ready to cast off?** next time instead of starting over.
- At **Cast off**, setup fades into your first new tab. Anything you type straight after pressing <kbd>⏎</kbd> lands in its search box.

## Helm services

**Allow Helm services** sits above both Welcome buttons, so you see it before you go on. It covers extension downloads, the !bangs list, uBlock Origin's filter lists and Helm's own updates. Turn it off and Helm stops updating itself, so you'd download new versions yourself. **Details** shows a switch for each service. Nothing connects until you continue, and both buttons keep the switches as you left them. See [[helium-services]].

The search engine doesn't hear from Helm before you continue either: address bar suggestions start only once you've pressed one of the Welcome buttons. See [[search-suggestions]].

## Bring your cargo

1. Click **Find my browsers**. Helm only looks once you say so.
2. Click the import button. It names what it brings, such as **Import bookmarks and history**. **Choose what to bring** picks the kinds of data. If Arc's card is showing, the other browsers are folded under **Your other browsers**. Click it to open them.
3. **What came across** counts what arrived, such as "Chrome (Work): 132 bookmarks and 2,410 pages from history". It also says what had nothing to bring and what Helm couldn't confirm.
4. Click **Continue**, right under the list. **Import from another browser** opens the other browsers again.

If something didn't come across, quit that browser and click **Try again**. It brings only the kinds of data that didn't arrive, never a second copy of the rest.

If macOS will ask for permission, setup says so above the import button. Safari's data is protected, so allow Helm in System Settings first. Saved passwords don't come across from other browsers. See [[import-data]].

### From Arc

The Arc card starts with what it found. Above **Import from Arc** it says what the import does:

- It copies spaces, their pinned tabs and folders, and favourites, from each Arc profile into the Helm profile you're setting up, named in the card. Folders keep their nesting and order. See [[spaces]].
- Open tabs, history, saved passwords, sign-ins and extensions stay in Arc. Arc's history can come from its row under **Your other browsers**, and its sign-ins from **Stay signed in** after the import.
- Arc keeps sign-ins separately for each of its profiles. In Helm, every imported space shares this profile's sign-ins, and the card says so when Arc has more than one profile. Arc's favourites from all its profiles become one set of pinned tabs.

**Import from Arc** stays in view while you scroll through your spaces, which are listed below it, grouped by Arc profile when you have more than one.

Click **Import from Arc**. Your imported Spaces appear in the sidebar. Press <kbd>⌃1</kbd> to <kbd>⌃9</kbd> to switch between them. Imported tabs stay unloaded until you open them.

If setup was interrupted during the import, the card shows which spaces are already in Helm and the button reads **Import the rest**. Running it again never adds a space or favourite twice.

Setup notes that Arc for Mac stops working on 22 December 2026.

### Stay signed in

After an import, **Bring sign-ins** next to a browser keeps you logged in to the sites you use there. This copies the browser's sign-ins, not its saved passwords. It works with Chrome-family browsers, Firefox and Zen.

- For a Chrome-family browser, macOS asks for your Mac's password once.
- You may need to sign in to Google again.

## Pick your look

- **Tabs**: **Sidebar** or **Top**. Under them, one switch for the compact layout. Its name follows the tabs: **Toolbar in the sidebar** moves the toolbar into the sidebar, and **Tabs and address in one row** puts the tabs and the address field in one row on top. The drawing shows the toolbar move.
- **New tab**: **Aurora**, **Plain** or **Paper**. A small **Preview only** picture next to the choices shows your real new tab with that background.
- After an Arc import, setup suggests the sidebar and turns Spaces on. With tabs on top, Spaces are off: each imported space shows as a tab group, and its pinned tabs come back when you turn Spaces on.

## Search engine

Engines are listed by privacy, most private first. The one you pick says **Selected**, and the list scrolls to keep it in view. See [[default-search-engine]].

Above the list, one box names the engine you're using, such as **Search with DuckDuckGo**, with **Suggestions as you type** under it. The switch is on. Its line says what it does: it sends what you type in the address bar to your engine before you press <kbd>⏎</kbd>. Turn it off and the engine gets only what you search for. It's the same setting as **Suggestions from the search engine** in Settings. See [[search-suggestions]].

## Good to know

- Pasting a picture during setup does nothing. Image search starts once you're browsing. See [[image-search-google-lens]].
- AI apps such as Claude Code connect from **Settings** > **System** > **Let AI agents control Helm**, not from setup. When AI features are on, the last step says so in one line. See [[let-ai-agents-control-helm]].
- Setup has no password manager step. The import doesn't bring saved passwords.
