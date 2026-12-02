---
title: What Helm changes from Chrome
kind: reference
synonyms: differences from chrome, helm vs chrome, helm vs helium, what's different, helm features, why helm, defaults, changelog
origin: helm
status: shipped
related: open-settings, helm-pages, command-bar, agent-panel
order: 2
source: README.md
source: patches/series
---

Helm is Chromium with Helium's changes on top, plus Helm's own. This page lists everything Helm does differently from Helium, with the page that covers it.

## Look and layout

| Change | Page |
|---|---|
| Tabs live in a sidebar by default. Helium and Chrome put them on top. | [[vertical-tabs]] |
| The sidebar holds the address bar and buttons too, by default. | [[compact-sidebar]] |
| Arc-style sidebar: New Tab pill at the top, newest tabs first, **Clear**, and swipe to close. | [[vertical-tabs]], [[clear-todays-tabs]] |
| With a colour picked, the window is a soft gradient of it. | [[accent-colour]] |
| **Work like…** sets Helm up like Chrome, Arc, Safari or a focus mode in one step, and you can try it before keeping it. | [[presets]] |
| Helm starts in Graphite, a cool grey-blue, as a soft Tonal theme. Helium starts in plain grey. | [[accent-colour]] |
| <kbd>⌘T</kbd> opens a search card over the page, like Arc. | [[new-tab-search-card]] |
| Settings has a page per topic for Helm's look: Look, Sidebar & tabs, Toolbar & address, Motion, New tab page, Keyboard & commands, Website content. | [[customize-helm]] |
| Six app icons to pick from. | [[app-icon]] |
| Rounder chrome: a pill address bar, bigger corners on tabs, menus and dialogs. Pick Round, Standard or Sharp. | [[rounder-corners]] |
| The address bar gets a ring in your accent colour when you click in. | [[address-ring]] |
| Dark mode uses Helm's ink colours. | [[light-and-dark]] |
| In the sidebar, pinned tabs are filled tiles and tab groups look like folders. | [[pinned-tabs]], [[tab-groups]] |
| Its own new tab page, in the shape of google.com, with no AI on it. | [[new-tab-page]] |

## Search

| Change | Page |
|---|---|
| Google is the default search engine. Helium uses DuckDuckGo. | [[default-search-engine]] |
| Search suggestions are on. Helium turns them off. | [[search-suggestions]] |
| Pasting a picture into the address bar searches with Google Lens. | [[image-search-google-lens]] |

## Video, downloads and memory

| Change | Page |
|---|---|
| Sites can't block picture-in-picture. | [[picture-in-picture]] |
| Protected video (Widevine) comes from Google only after you turn on **Play protected content**, or click **Install** when a site asks. It's off by default. | [[site-protected-content]] |
| Netflix opens in Apple's player, a window built on Safari's engine, where it plays. | [[apples-player]] |
| A playing video pops out when you switch tabs. | [[auto-picture-in-picture]] |
| Big downloads use 6 connections at once. Chrome uses 3, and leaves it off on the Mac. | [[download-speed]] |
| Background tabs sleep after 1 hour. Chrome waits 4. | [[memory-saver]] |
| New tabs appear about 29% sooner than in Helium. | [[how-helm-stays-fast]] |
| AI mode empties Helm's caches while a model runs on your Mac. | [[ai-mode]] |

## Privacy and blocking

| Change | Page |
|---|---|
| Crash reports are off and Helm doesn't ask. Helium asks. | [[crash-reports]] |
| uBlock Origin also blocks pop-up overlays, app banners and other annoyances. | [[block-ads]] |

## Helm's own tools

| Change | Page |
|---|---|
| <kbd>⌘E</kbd> opens the command bar. | [[command-bar]] |
| <kbd>⌘J</kbd> opens the agent panel for your own AI. | [[agent-panel]] |
| An MCP server lets Claude Code, Codex, Cursor and other agents use Helm and change its settings. | [[helm-mcp]] |
| Setup brings your browsers' data, Arc spaces and sign-ins, and connects your AI apps to Helm. | [[setup]] |
| **Let AI agents control Helm** in Settings, with a prompt before each app connects and a Stop button while one does. | [[let-ai-agents-control-helm]] |
| WebMCP is on, so sites can offer tools to your agents. | [[webmcp]] |
| Full-page screenshots, and hiding parts of pages, from the command bar. | [[full-page-screenshot]], [[hide-distractions]] |
| The Chrome Web Store says **Add to Helm**. | [[install-extensions]] |

## Under the hood

- Helm's pages use `helm://` addresses, like helm://settings. `chrome://` addresses still work. See [[helm-pages]].
- Helm keeps its profile in `~/Library/Application Support/company.overboard.helm`, apart from Helium's and Chrome's.
- Helm updates itself. See [[updates]].
