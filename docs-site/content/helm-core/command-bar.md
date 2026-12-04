---
title: Command bar
kind: feature
synonyms: search only actions, search only tabs, command bar prefix, command palette, cmd e, ⌘E, quick actions, quick commands, vivaldi quick commands, search open tabs, find a tab, switch tab by name, spotlight for tabs, raycast, arc command bar, launcher, helm bar, run a command, search history, search bookmarks, calculator, reopen closed tab by name, find a setting, tabs in other windows, command bar sources
origin: helm
status: shipped
menu: Settings > Keyboard & commands > Keyboard shortcuts > Command bar
default: On, opens with ⌘E
path: helm://settings/keyboard
related: ai-features, new-tab-search-card, full-page-screenshot, hide-distractions, agent-panel, switch-tabs, keyboard-shortcuts
order: 1
pref: helium.helm.features.command_bar | boolean | true | false turns ⌘E off. Settings and the Work like… cards set it.
pref: helium.helm.commands.sources | list | [] | The sources in your order, each {"id", "on"}. Ids: calculator, go, tabs, windows, actions, bookmarks, history, closed, settings. Empty is Helm's order with every source on; a source the list leaves out is on, after the rest. go is always on.
source: patches/helm/command/native-command-bar.patch
source: webui/pages/command.js
source: webui/pages/command.html
source: patches/helm/core/free-cmd-e-cmd-j.patch
source: patches/helm/keyboard/every-command-sets-import.patch
source: patches/helm/search/site-search-aliases.patch
source: patches/helm/command/sources-and-group-by-site.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
source: patches/helm/media/apples-player.patch
source: patches/helm/command/quick-command-sources.patch
source: patches/helm/settings/command-bar-and-chains-settings.patch
source: webui/pages/calc.js
source: webui/pages/settings-index.js
source: patches/helm/command/command-bar-says-what-return-does.patch
source: patches/helm/command/quickwins-command-bar-and-settings.patch
---

Press ⌘E in any Helm window to open the command bar near the top of the window. One box opens addresses, searches the web, finds tabs in every window, bookmarks, history, closed tabs and Settings pages, does sums, and runs Helm's commands and your [[command-chains]].

## Steps

1. Press <kbd>⌘E</kbd>.
2. Type an address, a search, part of a tab's title, a sum such as `12*7`, or a command such as `screenshot`.
3. Pick a row with <kbd>↑</kbd> and <kbd>↓</kbd>, then press <kbd>⏎</kbd>. <kbd>⌘⏎</kbd> opens an address, search, bookmark or history page in a new tab instead.
4. Press <kbd>esc</kbd> to close the bar.

## What's in it

Each kind of result is a source, shown under its own heading:

| Source | Shows |
|---|---|
| **Calculator** | The answer to a sum, such as 84 for `12*7`. It knows <kbd>+</kbd> <kbd>-</kbd> <kbd>*</kbd> <kbd>/</kbd> <kbd>^</kbd>, × and ÷ and brackets. <kbd>⏎</kbd> copies the answer. |
| **Go** | What you typed, read the way the address bar reads it. An address opens; anything else searches with your default search engine, and the row says so, such as **Search Google for “helm test”**. |
| **Tabs** | The tabs in this window that match, each marked **Switch to tab**, with its Space's name when Spaces are on (**Switch to tab in Work**). A tab you renamed shows your name, with the page's title after it, and either finds it. <kbd>⏎</kbd> switches to the tab. |
| **Other windows** | Matching tabs in your other windows, marked with the window they're in, named after its front tab (**Switch to tab in window “Inbox”**). <kbd>⏎</kbd> brings that window forward on the tab. |
| **Actions** | Helm's actions, Chromium's commands, your presets and your command chains. With nothing typed, the bar lists **Suggested** actions. |
| **Bookmarks** | Bookmarks whose name or address match. |
| **History** | Pages you visited that match. They show a moment after you stop typing, so the first results never wait for them. |
| **Recently closed** | Tabs and windows you closed. <kbd>⏎</kbd> brings one back. |
| **Settings** | Settings pages for what you typed, such as `vertical tabs` or `cookies`. <kbd>⏎</kbd> opens the page in Settings. |

A page that's already open shows once, as its tab, not again under Bookmarks or History. Tabs open on exactly the same address show once too, as the one you used most recently, marked **2 open**. Tabs with the same title on the same site show their paths instead of the site, such as `/docs/alpha.html`, so you can tell them apart. Recently closed does the same.

The first row is highlighted, so <kbd>⏎</kbd> opens it:

- When a tab, bookmark, history page or closed tab has exactly the title or address you typed, it comes first, and the **Go** row is right under it, one <kbd>↓</kbd> away.
- Otherwise a command that matches closely comes first, then **Go**, then the rest in your order. With no close command, **Go** leads.

Everything is looked up on your Mac. Nothing you type in the bar is sent anywhere until you open or search it.

### Choose and order the sources

1. Press <kbd>⌘,</kbd> and click **Keyboard & commands**.
2. Under **Command bar**, turn a source off with its switch, or move it with the up and down arrows.
3. To go back to Helm's order with every source on, click **Reset**.

**Go** can move but can't be turned off.

### Search one source

Start what you type with a symbol to search one kind of thing:

| Start with | Shows |
|---|---|
| `>` | Actions only |
| `@` | Your open tabs only, in every window |
| `?` | A web search for the rest, even if it looks like an address (`?example.com` searches for it) |

The line under the field says which one is on, such as "Actions only · delete > for everything".

### Helm's actions

| Action | What it does |
|---|---|
| **Screenshot full page** | Saves the whole page as a PNG and copies it. See [[full-page-screenshot]]. |
| **Hide an item on this page** | Opens uBlock Origin's picker. What you pick stays hidden. See [[hide-distractions]]. |
| **Remove an item until reload** | Opens uBlock Origin's zapper. Removed items come back when you reload. |
| **Agent panel** | Shows or hides the [[agent-panel]] (<kbd>⌘J</kbd>). |
| **Open in Apple's player** | Opens the page in a window built on Apple's WebKit, the engine Safari uses. See [[apples-player]]. |
| **Group tabs by site** | Puts loose tabs into a folder per site. See [[group-tabs-by-site]]. |
| **Rename this tab** | Lets you type a name over the tab's title in the sidebar. **Reset this tab's name** brings back the page's title. See [[rename-tabs]]. |
| **Sleep this tab** | Unloads the tab you're on and brings another to the front. It loads again when you go back to it. See [[memory-saver]]. |
| **Dark page for** site | Turns the site you're on dark, or back (**Turn off dark page on** site). See [[page-filters]]. |
| **Toolbar in the sidebar** or **Toolbar above the page** | Moves the toolbar into the sidebar, or back above the page. Only with tabs in the sidebar. See [[compact-sidebar]]. |
| **Make Helm yours** | Opens **Look** in Settings. See [[customize-helm]]. |
| **App icon:** name | Switches the app icon. See [[app-icon]]. |
| **Turn on AI mode: free memory for local models** | Makes room for a model running on your Mac. Shows as **Turn off AI mode** while it's on. See [[ai-mode]]. |

### Every other command

The bar also lists every command from **Settings** > **Keyboard & commands** > **Shortcuts**, such as New tab, Reopen closed tab, Bookmark this tab, Print, Zoom in, Developer tools and Task manager, plus each of your presets and each command chain, listed as **Chain:** and its name. To switch layouts, use **Tabs in the sidebar**, **Tabs on top**, **Tabs and address in one row** or **Tabs on top when needed**. See [[browser-layouts]]. Each row shows its shortcut as you've set it, and you can run any of them by name.

### Search one site

Type a site-search keyword, a space and your words, such as `bing.com cats`, and the first row names the site it will search: **Search Bing for “cats”**. The keywords are the ones in **Settings** > **Search engine**. See [[site-search-shortcuts]].

## Good to know

- In Chrome on the Mac, <kbd>⌘E</kbd> is **Edit** > **Find** > **Use Selection for Find**. Helm took the shortcut off that menu item so the bar can have it. Websites keep <kbd>⌘K</kbd> for their own search.
- To change the bar's key, find **Command bar** in **Settings** > **Keyboard & commands** > **Shortcuts**. See [[change-keyboard-shortcuts]]. If you give <kbd>⌘E</kbd> to an extension at helm://extensions/shortcuts, the extension gets it instead.
- The calculator copies with <kbd>⏎</kbd> and leaves the bar open, so you can see "Copied". Press <kbd>esc</kbd> to close it.
- The new tab search card (<kbd>⌘T</kbd>) keeps to addresses, searches, this window's tabs and actions.
- The two hiding actions only show while uBlock Origin is on.
- **Agent panel** and the AI mode rows only show while **AI features** is on in **Settings** > **System**. See [[ai-features]].
- To turn ⌘E off, press <kbd>⌘,</kbd>, click **Keyboard & commands**, and under **Keyboard shortcuts** turn off **Command bar**. Its line says which key opens it now. **Toolbar & address** > **New tabs** links there too.
- With **⌘T opens** set to **Search card**, <kbd>⌘T</kbd> opens the same bar as a search card for new tabs. See [[new-tab-search-card]].
