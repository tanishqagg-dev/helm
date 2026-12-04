---
title: Spaces
kind: setting
synonyms: delete space, remove space, close space, space editor, space icon, space emoji, pin to space, move tab to space, rename space, space colour, spaces, arc spaces, workspaces, separate sets of tabs, work and personal tabs, switch space, space dots, space name, reorder spaces, pinned folders, new folder, rename folder, move folder, spaces after restart, spaces and logins, profiles of tabs, tab workspaces, ctrl 1
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Layout > Spaces
default: Off
helm: Like Arc's Spaces: each folder becomes its own set of tabs, and you switch between them.
pref: helium.helm.spaces.enabled | boolean | false | true turns your folders into spaces
pref: helium.helm.spaces.icons | dictionary | {} | Each Space's emoji by its Space ID; a Space without one shows its colour dot
related: space-rules, rename-tabs, tab-groups, vertical-tabs, open-sites-in-a-profile, archive-unused-tabs, clear-todays-tabs
order: 6
source: patches/helm/tabs/peek-from-pins-and-spaces-switch.patch
source: patches/helm/tabs/spaces-model.patch
source: patches/helm/ui/track6-spaces-folders.patch
source: patches/helm/ntp/start-page-from-a-bookmarks-folder.patch
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
source: patches/helm/tabs/presets-turn-spaces-off.patch
source: patches/helm/tabs/closed-spaces-reopen-whole.patch
source: patches/helm/tabs/space-editor-speaks-spaces.patch
source: patches/helm/tabs/spaces-in-top-bar-and-folders.patch
source: patches/helm/tabs/spaces-named-switcher.patch
source: patches/helm/tabs/spaces-editable-folders.patch
source: patches/helm/tabs/spaces-survive-relaunch.patch
source: patches/helm/tabs/space-rules-icons-and-ids.patch
---

With Spaces on, each folder in the sidebar becomes a space with its own tabs, and one space shows at a time. Use one for work and one for home, and switch between them.

## Turn Spaces on

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs** in the sidebar.
2. Under **Layout**, turn on **Spaces**. It shows with tabs in the sidebar.

Tabs that aren't in a folder go into a new space.

## Switch spaces

- The space you're in shows by name at the top of the sidebar, after the sidebar button: its colour, its name and **⌄**. Click it for the Space menu, which lists every space with a check by the one you're in.
- When the top bar has room, a dot for each space follows the name. Click a dot to go to that space. **+** makes a new space.
- Swipe sideways with two fingers on the sidebar.
- Press <kbd>⌃1</kbd> to <kbd>⌃9</kbd> to go to a space, or <kbd>⌃⌥→</kbd> and <kbd>⌃⌥←</kbd> for the next and previous one. The Space menu shows the keys that work now, including any you changed.

In a narrow sidebar the dots go first, then the name, leaving the colour and **⌄**. Narrower still, the switcher moves to the top of **»** (**More toolbar buttons**) as **Switch Space · Personal**.

The window takes the space's colour as you switch.

## Rename, recolour or reorder a space

Click the space's name, then choose **Rename or recolour Personal…** to type a name and pick a colour. Right-clicking the name or a dot does the same. **Move Personal up** and **Move Personal down** change the order of the spaces, their dots and their <kbd>⌃</kbd> numbers.

The editor that opens is headed **Space**. Under the name, colours and icons it has:

- **New tab in this Space**.
- **Sites that open here…** (see below).
- **Move to new window**, when the window has tabs outside this space.
- **Delete Space…**, which asks first and says what happens: the space's tabs close, and <kbd>⌘⇧T</kbd> brings them back. If those are all the window's tabs, the window stays open with a new tab.

With Spaces off, the same editor is Chromium's tab group editor, with its group commands.

## Give a space an icon

In **Rename or recolour Personal…**, the row under the colours holds the icons. Click an emoji, or type any emoji in **Other** (<kbd>⌃⌘Space</kbd> opens the emoji picker). The icon takes the place of the space's dot, by its name at the top of the sidebar, in its dot and in the Space menu. Click the dot at the start of the row to go back to the colour dot.

Spaces brought over from Arc keep their Arc emoji.

## Sites that open in a space

Click the space's name, then **Sites that open here…**, to choose sites whose links always open in that space. See [[space-rules]].

## Pin pages to a space

Right-click a tab and choose **Pin to this space**. Pinned pages stay at the top of the space, above a thin line. Close one and it comes back the next time you switch to that space. **Unpin from this space** takes it off. You can also drag a tab above the line to pin it, or a pinned page below the line to unpin it.

Double-click a pinned page's title, or right-click it and choose **Rename…**, to give it your own name. The name stays with the pin in that space, after it closes and after you quit Helm. See [[rename-tabs]].

## Folders in a space

Pinned pages can sit in folders, and folders in folders, as in Arc. Click a folder to open or close it.

- Right-click a folder for **Rename…**, **New folder inside**, **Move to** (**Top level** or another folder) and **Remove folder, keep pages**.
- Drag a folder or a pinned page to move it. A line shows where it will land, and a ring shows the folder it will go into. Past the last page in a folder, move the pointer left to drop it outside the folder.
- From the keyboard, <kbd>↑</kbd> and <kbd>↓</kbd> go to the row above or below. On a folder, <kbd>Return</kbd> or <kbd>Space</kbd> opens and closes it, <kbd>←</kbd> and <kbd>→</kbd> close and open it, and <kbd>Delete</kbd> removes the folder but keeps its pages. On a pinned page, <kbd>←</kbd> goes to its folder and <kbd>Delete</kbd> unpins it; its tab stays open below the line.

## Move a tab to another space

Right-click the tab and choose **Move to space**, then a space, or **New space**. **Move to a new space** does the same in one step. If you move the tab you're on, you stay in your space on its next tab; if it was the space's only tab, you go with it.

## Good to know

- New tabs open in the space you're in.
- Going to a tab in another space, with <kbd>⌃Tab</kbd>, the <kbd>⌘T</kbd> search card or the command bar, switches to that space.
- A space opens at the tab you used last there, after a restart too.
- A space you closed (**Close space**, <kbd>⌃⌘W</kbd> or **Delete Space…**) comes back with <kbd>⌘⇧T</kbd>, or from **History** > **Recently Closed**: every tab in its place with its back and forward history, under its name, colour and icon, with its pinned pages and sites. Helm switches to it, and the space you were in stays as it was. Reopening one of its tabs from **Recently Closed** brings the space back with that tab, and the rest join it if you reopen them too.
- Closing a space's last tab keeps the space, with a new tab in it.
- Each space keeps an ID of its own, so after a crash, choosing **Restore** in **Restore pages?** doesn't bring a space back twice, even if you imported from Arc again in between. Importing from Arc again finds the spaces it brought before and adds only what's missing.
- Your spaces come back after you quit and reopen Helm, with their pinned pages, folders (open or closed) and tabs. Turning Spaces on sets **Settings** > **On startup** to **Continue where you left off**, unless you've already chosen something else there. With another choice, Helm starts without your spaces' tabs.
- Spaces share your profile's sign-ins, cookies and history: a site you're signed in to in one space is signed in in all of them. For separate sign-ins, use a separate profile.
- **Clear** and **Archive unused tabs** only act on the space you're in, and leave its pinned pages alone.
- Turning Spaces off keeps your folders as they are. Incognito windows never have spaces.
- Spaces only works with tabs in the sidebar. Switching to any other layout turns it off, and each space stays a folder with its tabs. The **Helm**, **Chrome** and **Safari** cards in [[presets|Work like…]] turn it off too.
- While Spaces is on, the folder commands become space commands: **New space**, **Next space**, **Previous space**, **Close space** and **New tab in this space**. The command bar (<kbd>⌘E</kbd>) lists each once, plus **Go to space** for each space in the window.
- The folder keys follow: <kbd>⌘⌃X</kbd> and <kbd>⌘⌃Z</kbd> go to the next and previous space, and <kbd>⌘⌃P</kbd> makes a new space. Give any of them other keys in **Keyboard & commands** > **Shortcuts**.
