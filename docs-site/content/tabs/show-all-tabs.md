---
title: Show all tabs
kind: feature
synonyms: tab overview, all tabs grid, expose tabs, tab grid, see all my tabs, safari tab overview, shift cmd backslash
origin: helm
status: shipped
menu: ⇧⌘\
default: ⇧⌘\
related: switch-tabs, spaces, keyboard-shortcuts
order: 13
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
source: patches/helm/ui/track6-spaces-folders.patch
---

Press ⇧⌘\ to see the window's tabs as a grid of pictures over the window. Pick one to go to it.

## Steps

1. Press <kbd>⇧⌘\</kbd>.
2. Move with the arrow keys, then press <kbd>⏎</kbd>, or click a tab.
3. Press <kbd>esc</kbd>, click outside the grid, or press <kbd>⇧⌘\</kbd> again to close it.

## Good to know

- Each card shows a picture of the tab and its title. Until Helm has taken a picture, the card shows the tab's icon and address instead, so cards for the same site are easy to tell apart. Sleeping tabs aren't woken for it.
- With [[spaces]] on, the grid shows your favourites and the tabs in the space you're in.
- In **Keyboard & commands** > **Shortcuts** it's called **Show all tabs**, and you can give it other keys.
