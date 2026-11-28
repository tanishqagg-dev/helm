---
title: Space or Tab starts a shortcut search
synonyms: keyword mode, tab to search, space switches search engine, stop space from triggering shortcut, keyboard shortcut for site search, typing a word switches engine by mistake, space key, tab key
origin: chromium
status: shipped
path: helm://settings/searchEngines
menu: Settings > Search engine > Manage search engines and site search > Keyboard shortcut
default: Space or Tab
pref: omnibox.keyword_space_triggering_enabled | boolean | true | true = Space or Tab, false = Tab only
related: site-search-shortcuts, manage-search-engines
order: 70
source: chrome/browser/resources/settings/search_page/search_engines_page.html.ts:23
source: components/omnibox/browser/omnibox_prefs.cc:23
---

Pick the key that turns a shortcut in the address bar into a search of that site. Choose **Tab** if a space after a word keeps switching you to a site search you didn't want.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Click **Manage search engines and site search**.
4. Under **Keyboard shortcut**, pick **Space or Tab** or **Tab**.

## Good to know

- With **Tab**, a space after a shortcut is just a space. To search the `yt` site, type `yt`, press <kbd>Tab</kbd>, then type `cats`.
- Shortcuts themselves are listed in [[site-search-shortcuts]].
