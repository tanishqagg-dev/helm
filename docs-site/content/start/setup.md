---
title: First-run setup
kind: feature
synonyms: setup, onboarding, welcome screen, first launch, first run, getting started, bring your cargo, cast off, use defaults, import from arc, arc spaces, arc shutting down, sign-ins from chrome, import cookies, connect claude code, connect codex, connect cursor, claude desktop, your ai, three tricks, skip setup
origin: helm
status: shipped
default: Shown the first time Helm opens
pref: helium.helm.ai.client | string | "none" | The first AI app you connected in setup ("claude" or "codex"), which Hitch reads
pref: helm.ai.connections | dictionary | {} | Exactly what setup wrote to each AI app's settings, so Undo and Disconnect remove only that | local
related: helium-services, import-data, presets, connect-your-ai, let-ai-agents-control-helm, bangs, default-browser
order: 0
source: onboarding/helium_onboarding_strings.grdp
source: onboarding/src/components/ServicesConsent.svelte
source: onboarding/src/pages/ConnectAI.svelte
source: onboarding/src/lib/progress.ts
source: patches/helm/importer/arc-sidebar-reader.patch
source: patches/helm/importer/sign-ins-from-other-browsers.patch
source: patches/helm/onboarding/setup-browser-api.patch
source: patches/helm/onboarding/ai-connect.patch
source: patches/helm/onboarding/cast-off-keys-resume-and-pins.patch
---

The first time you open Helm, setup walks you through seven steps in about a minute. Everything it sets can be changed later in Settings.

## The steps

| Step | What it does |
|---|---|
| **Welcome aboard** | **Set up Helm** starts. **Use defaults** skips straight to the last step. The **Allow Helm services** switch is here too. |
| **Bring your cargo** | Brings bookmarks, history, search engines and extensions from your other browsers, your Arc spaces, and your sign-ins if you want them. |
| **Pick your look** | Makes Helm work like Helm, Chrome, Arc or Safari. |
| **Your AI** | Connects the AI apps you already use to Helm. |
| **Three tricks** | Try a bang, split view and sleeping tabs. |
| **A few defaults** | Default browser, search engine and password manager. |
| **Ready to cast off?** | A summary of what you chose. **Cast off** opens your first new tab. |

## Moving around

- Press <kbd>⏎</kbd> to go on and <kbd>⌘[</kbd> to go back. <kbd>esc</kbd> asks "Skip to Cast off?".
- If you quit in the middle, setup picks up where you left off next time.
- At **Cast off**, setup fades into your first new tab. Anything you type straight after pressing <kbd>⏎</kbd> lands in its search box.

## Helm services

**Allow Helm services** is on by default. **Details** shows each service: the !bangs list, extension downloads and updates, uBlock Origin's filter lists, automatic updates and spell check dictionaries. Nothing runs until you continue, and both Welcome buttons keep the switches as you left them. See [[helium-services]].

## Bring your cargo

1. Click **Find my browsers**. Helm only looks once you say so.
2. Click **Bring everything from** the browser, or **Choose what to bring** to pick profiles and items.
3. **What came across** lists what arrived. If a browser didn't come across, quit it and click **Try again**.

macOS hides some browsers from other apps. Safari's data is protected, so allow Helm in System Settings to bring it over. Passwords don't come across. See [[import-data]].

### From Arc

The Arc card lists your spaces. Click **Import from Arc**.

- Each Arc space becomes a Helm space, with its pinned tabs in Arc's order. Tabs in Arc's folders come across in place, without the folder. See [[spaces]].
- Arc's favourites become pinned tabs.
- Imported tabs stay unloaded until you open them. Press <kbd>⌃1</kbd> to <kbd>⌃9</kbd> to switch spaces.
- You can import from Arc once.
- Setup notes that Arc for Mac stops working on 22 December 2026.

### Sign-ins

Tick **Also bring your sign-ins from** a browser to stay signed in to the sites you use there. It works with Chrome-family browsers, Firefox and Zen.

- For a Chrome-family browser, macOS asks for your Mac's password once. Sign-ins are the only thing that asks.
- You may need to sign in to Google again.

## Pick your look

The four **Work like…** cards are Helm, Chrome, Arc and Safari. Setup picks one to match what you imported, and **Preview new tab** shows your first new tab before you go on. Picking **Helm**, **Chrome** or **Safari** after an Arc import turns Spaces off, and your Arc spaces stay as folders with their tabs. See [[presets]].

## Your AI

- If Hitch is on your Mac, setup changes nothing. Hitch brings Helm's tools to the AI apps it runs.
- Otherwise, under **Connect Helm to**, pick **Claude Code**, **Codex**, **Claude Desktop** or **Cursor**, then click **Connect**. Helm adds its MCP server to each app's settings, and nothing else. See [[helm-mcp]].
- **Undo** takes back exactly what Helm wrote. So does **Disconnect** in **Settings** > **System**, under **Let AI agents control Helm**. See [[let-ai-agents-control-helm]].
- **No AI for now** connects nothing.
- Under **Extension packs**, **Install ChatGPT** adds OpenAI's ChatGPT in a side panel. Helm asks you to confirm each extension.

## A few defaults

- **Make Helm my default** or **Not now**. macOS asks you to confirm. See [[default-browser]].
- Search engines are listed by privacy, most private first. See [[default-search-engine]].
- Helm has no built-in password manager, so setup offers to install one from the Web Store: Proton Pass, Bitwarden, 1Password, Dashlane, iCloud Passwords or KeePassXC.

## Good to know

- Connecting AI apps needs Node.js 22 or newer on your Mac. Helm finds it from Homebrew, Volta, nvm, mise or asdf, with no Terminal step.
- The files Helm edits are `~/.claude.json` (Claude Code), `~/.codex/config.toml` (Codex), `~/Library/Application Support/Claude/claude_desktop_config.json` (Claude Desktop) and `~/.cursor/mcp.json` (Cursor). Entries you wrote yourself are never touched.
- **Three tricks** has a live bang box: type `!yt cats` to see what it would search. Bangs work in the address bar, the new tab page and the <kbd>⌘T</kbd> card. See [[bangs]].
