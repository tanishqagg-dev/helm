---
title: Default search engine
synonyms: change search engine, switch search engine, search engine, search provider, set Google as default, make Google default again, use DuckDuckGo, use Bing, Ecosia, Kagi, Brave Search, Startpage, Qwant, address bar search, omnibox search, search with, default search
origin: chromium
status: shipped
path: helm://settings/search
menu: Settings > Search engine > Change
default: Google
helm: Helm starts with Google and lists it first. Helium starts with DuckDuckGo.
related: manage-search-engines, add-search-engine, search-suggestions, site-search-shortcuts, image-search-google-lens, reset-settings
order: 10
source: chrome/browser/resources/settings/search_page/search_page.html.ts:29
source: chrome/browser/resources/settings/search_page/search_engine_list_dialog.html.ts:53
source: components/search_engines/template_url_prepopulate_data.cc:362
source: third_party/search_engines_data/resources/definitions/regional_settings.json:137
source: third_party/search_engines_data/resources/definitions/prepopulated_engines.json:175
source: patches/helm/search/google-default.patch
source: patches/helm/search/search-get-default-api.patch
---

The default search engine is the one Helm uses when you type a search into the address bar. It also handles image searches you start from a web page.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Next to the engine's name, click **Change**.
4. Pick an engine in the list.
5. Click **Set as Default**.

## Good to know

- The list has Google, DuckDuckGo, Ecosia, Microsoft Bing, Qwant, Kagi, Startpage and Brave Search.
- To go back to Google, pick **Google** in the same list. [[reset-settings]] also puts Google back.
- An engine that isn't in the list has to be added first. See [[add-search-engine]], which can make it the default in one go.
- If an extension has set your search engine, the page names the extension and the **Change** button is turned off. Turn the extension off to choose again.
- The new tab page's search box follows this setting. Pasted pictures go to Google Lens unless your engine has its own image search: see [[image-search-google-lens]].
