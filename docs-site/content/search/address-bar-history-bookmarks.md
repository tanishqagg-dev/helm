---
title: History and bookmarks in address bar suggestions
synonyms: local suggestions, hide history in address bar, stop showing visited sites, hide bookmarks in address bar, address bar remembers sites, turn off URL autocomplete, stop autocompleting addresses, omnibox history, show browsing history, show bookmarks, private suggestions
origin: helium
status: shipped
path: helm://settings/search
menu: Settings > Search engine > Address bar > Local suggestions
default: Both on
pref: helium.omnibox.autocomplete.history_enabled | boolean | true | false = no suggestions from browsing history
pref: helium.omnibox.autocomplete.bookmark_enabled | boolean | true | false = no suggestions from bookmarks
related: search-suggestions, site-search-shortcuts
order: 30
source: chrome/browser/resources/settings/search_page/search_page.html.ts:106
source: components/omnibox/browser/omnibox_prefs.cc:35
source: components/omnibox/browser/history_url_provider.cc:496
source: components/omnibox/browser/history_quick_provider.cc:67
source: components/omnibox/browser/bookmark_provider.cc:56
source: patches/helm/omnibox/title-and-site-columns.patch
---

Two switches decide whether the address bar suggests pages from your browsing history and from your bookmarks while you type. Both read only data stored on your Mac.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Under **Address bar**, find **Local suggestions**.
4. Turn **Show browsing history** or **Show bookmarks** off.

## Good to know

- In the suggestion list, a page's title is on the left and its site (like `github.com`) sits in its own column on the right. For a page that's already open in a tab, the column says **Switch to tab**. Long titles are cut short first.
- With **Show browsing history** off, the address bar also stops finishing addresses you've visited before as you type them.
- Turning a switch off hides suggestions only. Your history and bookmarks stay where they are.
- The `@history` and `@bookmarks` shortcuts read the same sources, so they find nothing while the matching switch is off. See [[site-search-shortcuts]].
