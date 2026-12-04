---
title: Rename a tab or pin
kind: feature
synonyms: rename tab, rename pin, rename pinned tab, custom tab name, custom tab title, change tab title, tab nickname, name a tab, label a tab, arc rename tab, reset tab name, double click tab title
origin: helm
status: shipped
menu: Right-click a tab in the sidebar > Rename…
default: Tabs show their page's title
related: vertical-tabs, pinned-tabs, spaces, command-bar
order: 13
source: patches/helm/tabs/preview-click-and-tab-names.patch
source: patches/helm/command/quickwins-command-bar-and-settings.patch
source: webui/pages/command.js
---

Give a tab or a pin your own name. The sidebar shows your name instead of the page's title, which is handy for pages whose titles change, say nothing useful or all look the same.

## Steps

1. In the sidebar, double-click the tab's title, or right-click the tab and choose **Rename…**. For the tab you're on, you can also press <kbd>⌘E</kbd> and choose **Rename this tab**.
2. Type the name.
3. Press <kbd>⏎</kbd> to keep it, or <kbd>Esc</kbd> to leave the name as it was. Clicking somewhere else keeps what you typed.

To go back to the page's own title, right-click the tab and choose **Reset name** (in <kbd>⌘E</kbd>, **Reset this tab's name**), or clear the name and press <kbd>⏎</kbd>.

## Good to know

- A page pinned in a Space keeps its name in that Space, even after you close its tab or quit Helm. See [[spaces]].
- Any other tab keeps its name until you close it. Helm saves it with your windows, so it comes back when Helm reopens them.
- A pinned tile has no title to type over, so **Rename…** opens a small box instead.
- The page's own title still shows on the tab's hover card, before the site, and in the command bar (<kbd>⌘E</kbd>), where you can find the tab by either name. See [[command-bar]].
- **Rename…** is in the tab menu only while tabs are in the sidebar. See [[vertical-tabs]].
