---
title: Search from the new tab page
kind: feature
synonyms: new tab search box, search bar on new tab, recent searches, calculator, clear search history on new tab, slash to search, new tab suggestions
origin: helm
status: shipped
path: helm://newtab
default: Searches with your default search engine
related: image-search-google-lens, new-tab-page, default-search-engine, search-suggestions
order: 4
source: webui/pages/newtab.js
source: patches/helm/ntp/native-new-tab-page.patch
source: patches/helm/ntp/ntp-council-round2.patch
source: patches/helm/search/site-search-aliases.patch
source: patches/helm/ntp/new-tab-search-bangs.patch
---

The box on the new tab page searches with the same engine as the address bar, opens sites you type, and shows suggestions as you type.

## What it does

- Type words and press <kbd>⏎</kbd> to search with your default search engine. The box names it: "Search Google or type a URL".
- Type an address such as `github.com` to go straight there.
- Type a sum such as `12*7` and the first suggestion is the answer.
- Type a site-search keyword, a space and your words, such as `bing.com cats`, to search that site. See [[site-search-shortcuts]].
- Bangs work here too: `!w lighthouse` or `lighthouse !w` searches Wikipedia, and `!w` alone opens it. See [[bangs]].
- Click the empty box, or press <kbd>Tab</kbd> or <kbd>↓</kbd> in it, to see your last five searches. Each has a remove button. They don't open by themselves when a new tab opens.
- The first suggestion is what <kbd>⏎</kbd> does: open the address you typed, or search for it. Your open tabs come next, one row per address, marked **Switch to tab**. Sites are marked **Open**. A destination never shows twice.
- Suggestions come from your history and, when [[search-suggestions]] is on, from the search engine.
- Paste or drop a picture to search with it. See [[image-search-google-lens]].
- Press <kbd>/</kbd> anywhere on the page to jump to the box.

## Good to know

- The box follows the engine set in **Settings** > **Search engine**. See [[default-search-engine]].
- Recent searches stay on this Mac. Helm keeps the last eight.
- You can attach up to 10 files, but only pictures can be searched for now. Other files show "Helm searches with images. Other files can't be searched yet."
