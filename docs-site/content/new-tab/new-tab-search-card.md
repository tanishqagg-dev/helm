---
title: New tab search card
kind: setting
synonyms: new tab card, cmd t, ⌘T, arc new tab, little arc, search card, new tab popup, new tab opens a box, turn off new tab card, normal new tab, quick search, spotlight new tab
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > New tabs > ⌘T opens
default: Off. ⌘T opens a new tab page.
helm: Like Arc, ⌘T can open a search card over the page you're on instead of an empty tab. The Arc card under Work like… turns it on.
pref: helium.helm.look.new_tab_card | boolean | false | true opens the search card on ⌘T; false opens a new tab page
related: new-tab-page, command-bar, switch-tabs, customize-helm
order: 0
source: patches/helm/command/new-tab-card.patch
source: webui/pages/command.js
---

With **⌘T opens** set to **Search card**, press ⌘T and a search card opens over the page you're on. Type where you want to go, and Helm opens it in a new tab. Nothing is added until you pick something.

## Use it

1. Press <kbd>⌘T</kbd>, choose **File** > **New Tab**, or click **New Tab** in the sidebar.
2. Type a search or an address in **Search or type a URL**.
3. Press <kbd>⏎</kbd> to open it in a new tab, or <kbd>⌘⏎</kbd> to open it in the tab you're on.
4. To go to a tab that's already open, pick it from the list.
5. Press <kbd>esc</kbd> to close the card.

The selected row fills with your accent colour. Rows that go to a tab you have open say **Switch to tab**, and addresses say **Open**.

## Get an ordinary new tab

- Press <kbd>⏎</kbd> with nothing typed. Helm opens the [[new-tab-page]].
- Or set it back: press <kbd>⌘,</kbd>, click **Toolbar & address**, and under **New tabs**, next to **⌘T opens**, pick **New tab page**.

## Good to know

- The same `>`, `@` and `?` prefixes work here as in the command bar. See [[command-bar]].
- Incognito windows and app windows always open an ordinary new tab.
- The card is the [[command-bar]] in its new tab form, so Helm's actions show up in it too.
