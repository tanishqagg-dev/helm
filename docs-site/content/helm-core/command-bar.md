---
title: Command bar
kind: feature
synonyms: search only actions, search only tabs, command bar prefix, command palette, cmd e, ⌘E, quick actions, search open tabs, find a tab, switch tab by name, spotlight for tabs, raycast, arc command bar, launcher, helm bar, run a command
origin: helm
status: shipped
menu: Settings > Keyboard & commands > Keyboard shortcuts > Command bar
default: On, opens with ⌘E
path: helm://settings/keyboard
related: ai-features, new-tab-search-card, full-page-screenshot, hide-distractions, agent-panel, switch-tabs, keyboard-shortcuts
order: 1
pref: helium.helm.features.command_bar | boolean | true | false turns ⌘E off. Settings and the Work like… cards set it.
source: patches/helm/command/native-command-bar.patch
source: webui/pages/command.js
source: webui/pages/command.html
source: patches/helm/core/free-cmd-e-cmd-j.patch
source: patches/helm/keyboard/every-command-sets-import.patch
source: patches/helm/search/site-search-aliases.patch
source: patches/helm/command/sources-and-group-by-site.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
source: patches/helm/media/apples-player.patch
---

Press ⌘E in any Helm window to open the command bar near the top of the window. One box opens addresses, searches the web, finds your tabs and runs Helm's actions.

## Steps

1. Press <kbd>⌘E</kbd>.
2. Type an address, a search, part of a tab's title, or an action such as `screenshot`.
3. Pick a row with <kbd>↑</kbd> and <kbd>↓</kbd>, then press <kbd>⏎</kbd>. <kbd>⌘⏎</kbd> opens an address or search in a new tab instead.
4. Press <kbd>esc</kbd> to close the bar.

## What's in it

- **Go**: what you typed, read the way the address bar reads it. An address opens; anything else searches with your default search engine.
- **Tabs**: the tabs in this window that match. <kbd>⏎</kbd> switches to the tab. A tab whose title or site is exactly what you typed comes first, above **Go**.
- **Actions**: Helm's actions and Chromium's commands. With nothing typed, the bar lists **Suggested** actions.

### Search one source

Start what you type with a symbol to search one kind of thing:

| Start with | Shows |
|---|---|
| `>` | Actions only |
| `@` | Your open tabs only |
| `?` | A web search for the rest, even if it looks like an address (`?example.com` searches for it) |

The line under the field says which one is on, such as "Actions only · delete > for everything".

### Helm's actions

| Action | What it does |
|---|---|
| **Screenshot full page** | Saves the whole page as a PNG and copies it. See [[full-page-screenshot]]. |
| **Hide an item on this page** | Opens uBlock Origin's picker. What you pick stays hidden. See [[hide-distractions]]. |
| **Remove an item until reload** | Opens uBlock Origin's zapper. Removed items come back when you reload. |
| **Agent panel** | Opens the [[agent-panel]] (<kbd>⌘J</kbd>). |
| **Open in Apple's player** | Opens the page in a window built on Apple's WebKit, the engine Safari uses. See [[apples-player]]. |
| **Group tabs by site** | Puts loose tabs into a folder per site. See [[group-tabs-by-site]]. |
| **Toolbar in the sidebar** or **Toolbar above the page** | Moves the toolbar into the sidebar, or back above the page. Only with tabs in the sidebar. See [[compact-sidebar]]. |
| **Make Helm yours** | Opens **Look** in Settings. See [[customize-helm]]. |
| **App icon:** name | Switches the app icon. See [[app-icon]]. |
| **Turn on AI mode: free memory for local models** | Makes room for a model running on your Mac. Shows as **Turn off AI mode** while it's on. See [[ai-mode]]. |

### Every other command

The bar also lists every command from **Settings** > **Keyboard & commands** > **Shortcuts**, such as New tab, Reopen closed tab, Bookmark this tab, Print, Zoom in, Developer tools and Task manager, plus each of your presets. To switch layouts, use **Tabs in the sidebar**, **Tabs on top**, **Tabs and address in one row** or **Tabs on top when needed**. See [[browser-layouts]]. Each row shows its shortcut as you've set it, and you can run any of them by name.

### Search one site

Type a site-search keyword, a space and your words, such as `bing.com cats`, and the first row names the site it will search. The keywords are the ones in **Settings** > **Search engine**. See [[site-search-shortcuts]].

## Good to know

- In Chrome on the Mac, <kbd>⌘E</kbd> is **Edit** > **Find** > **Use Selection for Find**. Helm took the shortcut off that menu item so the bar can have it. Websites keep <kbd>⌘K</kbd> for their own search.
- You can't change the bar's key yet: it isn't listed on Helm's keyboard shortcuts page. If you give <kbd>⌘E</kbd> to an extension at helm://extensions/shortcuts, the extension gets it instead.
- The two hiding actions only show while uBlock Origin is on.
- **Agent panel** and the AI mode rows only show while **AI features** is on in **Settings** > **System**. See [[ai-features]].
- To turn ⌘E off, press <kbd>⌘,</kbd>, click **Keyboard & commands**, and under **Keyboard shortcuts** turn off **Command bar**. Its line says which key opens it now. **Toolbar & address** > **New tabs** links there too.
- With **⌘T opens** set to **Search card**, <kbd>⌘T</kbd> opens the same bar as a search card for new tabs. See [[new-tab-search-card]].
