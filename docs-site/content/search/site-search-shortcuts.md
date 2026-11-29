---
title: Site search shortcuts
synonyms: keyword search, search keywords, search shortcuts, search one site from the address bar, tab to search, @tabs, @history, @bookmarks, search open tabs, search my history, search my bookmarks, search YouTube from address bar, search Wikipedia from address bar, custom keyword, quick search
origin: chromium
status: shipped
path: helm://settings/searchEngines
menu: Settings > Search engine > Manage search engines and site search > Site search > Add
default: @bookmarks, @history and @tabs
related: search-shortcut-key, bangs, manage-search-engines, add-search-engine, address-bar-history-bookmarks
order: 60
source: chrome/browser/resources/settings/search_page/search_engines_page.html.ts:89
source: components/search_engines/template_url_starter_pack_data.cc:95
source: components/search_engines/template_url_data_util.cc:525
source: components/search_engines/template_url_data.cc:164
source: chrome/browser/ui/search_engines/keyword_editor_controller.cc:129
source: patches/helm/search/site-search-aliases.patch
---

A shortcut searches one site, or your own tabs, history or bookmarks, straight from the address bar. Type the shortcut, press <kbd>Space</kbd> or <kbd>Tab</kbd>, then type what you're looking for.

## Use a shortcut

1. Click the address bar, or press <kbd>⌘L</kbd>.
2. Type the shortcut, for example `@tabs`.
3. Press <kbd>Space</kbd> or <kbd>Tab</kbd>. The address bar shows which site or list you're searching.
4. Type your search and press <kbd>⏎</kbd>.

## Add your own

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Click **Manage search engines and site search**.
4. Next to **Site search**, click **Add**.
5. Fill in **Name**, **Shortcut** (for example `yt`) and **URL with %s in place of query** (for example `https://www.youtube.com/results?search_query=%s`).
6. Click **Add**.

## Built-in shortcuts

| Shortcut | Searches |
|---|---|
| `@bookmarks` | Your bookmarks |
| `@history` | Your browsing history |
| `@tabs` | Your open tabs |

## Good to know

- The same keywords work in the new tab page's search box and in the command bar (<kbd>⌘E</kbd>): type `bing.com cats` and the first row names the site. See [[command-bar]].
- Every search engine in the list has a shortcut too, such as `duckduckgo.com` or `bing.com`. Type one and press <kbd>Tab</kbd> to search with that engine once.
- Shortcuts are saved in lowercase.
- To use only <kbd>Tab</kbd>, so a space after a word never switches engines, see [[search-shortcut-key]].
- For `!w`-style shortcuts that work anywhere in your search, see [[bangs]].
- The built-in shortcuts can't be deleted, but you can turn them off with **Deactivate**. See [[manage-search-engines]].
