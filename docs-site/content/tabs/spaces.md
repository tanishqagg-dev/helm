---
title: Spaces
kind: setting
synonyms: pin to space, move tab to space, rename space, space colour, spaces, arc spaces, workspaces, separate sets of tabs, work and personal tabs, switch space, space dots, profiles of tabs, tab workspaces, ctrl 1
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Spaces
default: Off
helm: Like Arc's Spaces: each folder becomes its own set of tabs, and you switch between them.
pref: helium.helm.spaces.enabled | boolean | false | true turns your folders into spaces
related: tab-groups, vertical-tabs, open-sites-in-a-profile, archive-unused-tabs, clear-todays-tabs
order: 6
source: patches/helm/tabs/peek-from-pins-and-spaces-switch.patch
source: patches/helm/tabs/spaces-model.patch
source: patches/helm/ui/track6-spaces-folders.patch
source: patches/helm/ntp/start-page-from-a-bookmarks-folder.patch
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
source: patches/helm/tabs/presets-turn-spaces-off.patch
---

With Spaces on, each folder in the sidebar becomes a space with its own tabs, and one space shows at a time. Use one for work and one for home, and switch between them.

## Turn Spaces on

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, turn on **Spaces**. It shows with tabs in the sidebar.

Tabs that aren't in a folder go into a new space.

## Switch spaces

- Click a dot at the foot of the sidebar. Each dot is a space, in its colour, and the current one has a ring. **+** makes a new space.
- Swipe sideways with two fingers on the sidebar.
- Press <kbd>⌃1</kbd> to <kbd>⌃9</kbd> to go to a space, or <kbd>⌃⌥→</kbd> and <kbd>⌃⌥←</kbd> for the next and previous one.

The window takes the space's colour as you switch.

## Rename or recolour a space

Right-click its dot at the foot of the sidebar, then type a name and pick a colour.

## Pin pages to a space

Right-click a tab and choose **Pin to this space**. Pinned pages stay at the top of the space, above a thin line. Close one and it comes back the next time you switch to that space. **Unpin from this space** takes it off.

## Move a tab to another space

Right-click the tab and choose **Move to space**, then a space, or **New space**. **Move to a new space** does the same in one step. If you move the tab you're on, you stay in your space on its next tab; if it was the space's only tab, you go with it.

## Good to know

- New tabs open in the space you're in.
- Going to a tab in another space, with <kbd>⌃Tab</kbd>, the <kbd>⌘T</kbd> search card or the command bar, switches to that space.
- A space opens at the tab you used last there.
- **Clear** and **Archive unused tabs** only act on the space you're in, and leave its pinned pages alone.
- Turning Spaces off keeps your folders as they are. Incognito windows never have spaces.
- Spaces only works with tabs in the sidebar. Switching to any other layout turns it off, and each space stays a folder with its tabs. The **Helm**, **Chrome** and **Safari** cards in [[presets|Work like…]] turn it off too.
- While Spaces is on, the folder commands become space commands: **New space**, **Next space**, **Previous space**, **Close space** and **New tab in this space**. The command bar (<kbd>⌘E</kbd>) lists each once, plus **Go to space** for each space in the window.
- The folder keys follow: <kbd>⌘⌃X</kbd> and <kbd>⌘⌃Z</kbd> go to the next and previous space, and <kbd>⌘⌃P</kbd> makes a new space. Give any of them other keys in **Keyboard & commands** > **Shortcuts**.
