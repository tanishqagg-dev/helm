---
title: Trim the right-click menus
kind: setting
synonyms: right click menu, context menu, tab menu, page menu, remove menu items, hide inspect, shorter menu, declutter right click, customise context menu, hide menu items
origin: helm
status: shipped
path: helm://settings/keyboard
menu: Settings > Keyboard & commands > Menus
default: Every item shown
pref: helium.helm.menus.tab_hidden | list | [] | Tab menu items to hide, by name (new_tab, reload, duplicate, pin, mute, folders, split, move_window, copy_url, read_later, send, close_others, discard, pinned_url)
pref: helium.helm.menus.page_hidden | list | [] | Page menu items to hide, by name (navigation, save_page, print, cast, translate, qr_code, send_to_devices, reading_mode, view_source, inspect, open_link_tab, open_link_window, open_link_private, open_link_profile, split_link, preview_link, web_panel, save_link, copy_link_text, read_later_link, image, search_image, search_selection, emoji)
related: mac-menu-wording, shift-right-click, preview-link, tab-groups, web-panels
order: 27
source: patches/helm/settings/hide-menu-items.patch
---

Take items you never use out of the menu you get when you right-click a tab or a page. Untick them and the menus get shorter.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands** in the sidebar.
2. Under **Menus**, untick items in **Tab menu** (right-clicking a tab) or **Page menu** (right-clicking a page, a link, an image or selected text).
3. Tick an item again to bring it back.

## What you can hide

| Menu | Items |
|---|---|
| **Tab menu** | New tab below, Reload, Duplicate, Pin or unpin, Mute site, Folders, Spaces, Split view, Move to another window, Copy link, Add to reading list, Send to your devices, Close other tabs and tabs below, Free up memory, Pinned tab address |
| **Page menu** | Back, forward and reload; Save page as; Print; Cast; Translate; QR code for this page; Send to your devices; Open in reading mode; View page source; Inspect; Open link in new tab, new window, private window, as another profile or in split view; Preview link; Open in side panel (the page or a link, see [[web-panels]]); Save link as; Copy link text; Add link to reading list; Image: open, save, copy address; Search for an image; Search for the selection; Emoji and symbols |

## Good to know

- **Close tab** always stays in the tab menu.
- **Folders** hides **Add tab to group** and **Remove from group** while Spaces is off, and a pinned page's **Move to folder** while it's on. **Spaces** hides **Move to space**, **Move to a new space**, **Pin to this space** and **Unpin from this space** while Spaces is on. Each leaves the other alone. See [[spaces]].
- Dividers left at the top or bottom of a menu, or two in a row, are removed for you.
- You can't reorder items yet.
- On a site that replaces the right-click menu, hold <kbd>⇧</kbd> while you right-click to get Helm's. See [[shift-right-click]].
