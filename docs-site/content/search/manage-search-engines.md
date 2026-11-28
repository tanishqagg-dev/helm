---
title: Manage search engines
synonyms: edit search engine, remove search engine, delete search engine, search engine list, list of search engines, make default, deactivate search engine, activate shortcut, inactive shortcuts, other search engines, extension search engine, change search engine shortcut
origin: chromium
status: shipped
path: helm://settings/searchEngines
menu: Settings > Search engine > Manage search engines and site search
default: Google is the default
related: default-search-engine, add-search-engine, site-search-shortcuts, search-shortcut-key
order: 40
source: chrome/browser/resources/settings/search_page/search_page.html.ts:88
source: chrome/browser/resources/settings/search_page/search_engines_page.html.ts
source: chrome/browser/resources/settings/search_page/search_engine_entry.html.ts:64
source: chrome/browser/ui/webui/settings/settings_ui.cc:698
source: chrome/browser/ui/search_engines/keyword_editor_controller.cc:129
---

The **Manage search engines and site search** page lists every search engine and shortcut Helm knows. From there you can make one the default, change its name, shortcut or address, turn it off, or delete it.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Click **Manage search engines and site search**.
4. Find the engine. The filter field at the top of the page narrows every list.
5. To change its name, shortcut or address, click the pencil button (**Edit**), make your changes and click **Save**.
6. For anything else, click the **More actions** button (⋮) next to it and choose **Make default**, **Deactivate** or **Delete**.

## What's on the page

| Section | What it holds |
|---|---|
| **Search engines** | Engines you can use as the default, each with its shortcut. **Add** creates a new one. |
| **Site search** | Shortcuts for searching one site or part of Helm, like `@tabs`. **Add** creates a new one. |
| **Inactive shortcuts** | Saved engines whose shortcut is turned off. Click **Activate** to use one. |
| **Extensions** | Engines added by extensions. Only shown when an extension has added one. |

## Good to know

- **Delete** opens a **Delete search engine** dialog. Click **Delete** again to confirm.
- You can't delete the engine that's currently the default. Make another one the default first.
- The built-in `@bookmarks`, `@history` and `@tabs` shortcuts can't be deleted.
- The keyboard shortcut choice at the top of the page is covered in [[search-shortcut-key]].
