---
title: Add a search engine
kind: task
synonyms: custom search engine, add my own search engine, add SearXNG, add Perplexity, add ChatGPT search, search URL with %s, custom search URL, suggestions URL, use a search engine that isn't listed, new search engine
origin: chromium
status: shipped
path: helm://settings/searchEngines
menu: Settings > Search engine > Manage search engines and site search > Search engines > Add
default: -
related: default-search-engine, manage-search-engines, site-search-shortcuts, search-suggestions
order: 50
source: chrome/browser/resources/settings/search_page/search_engines_page.html.ts:58
source: chrome/browser/resources/settings/search_page/search_engines_page.ts:252
source: chrome/browser/resources/settings/search_page/search_engine_edit_dialog.html.ts:22
source: chrome/browser/resources/settings/search_page/search_engine_edit_dialog.ts:133
---

Add any engine that has a results page address, and Helm makes it your default when you save it. You need the address of its results page with `%s` where your search words go.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Click **Manage search engines and site search**.
4. Next to **Search engines**, click **Add**.
5. In **Name**, type what you want to call it.
6. In **Shortcut**, type a short word to call it from the address bar.
7. In **URL with %s in place of query**, paste the results address, for example `https://search.example.com/?q=%s`.
8. To get suggestions from it as you type, fill in **Suggestions URL with %s in place of query**. You can leave it empty.
9. Click **Add as default**.

## Good to know

- To find the address, search the site for a word like `helmtest`, copy the results page's address, and replace `helmtest` with `%s`.
- To add an engine without making it the default, use **Add** next to **Site search** instead. See [[site-search-shortcuts]].
- The suggestions field is a Helium addition. Without it, an engine you add gives no suggestions in the address bar.
