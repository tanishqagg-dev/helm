---
title: Search suggestions
synonyms: turn off suggestions, turn off search suggestions, stop suggestions, search predictions, autocomplete searches, suggestions while typing, Google suggestions, query suggestions, address bar suggestions, omnibox suggestions, stop sending what I type, typing sent to Google
origin: chromium
status: shipped
path: helm://settings/search
menu: Settings > Search engine > Address bar > Suggestions from the search engine
default: On
helm: Helm turns this on. Helium leaves it off.
pref: search.suggest_enabled | boolean | true | true = ask the search engine for suggestions as you type, false = never ask
related: address-bar-history-bookmarks, default-search-engine, add-search-engine
order: 20
source: chrome/browser/resources/settings/search_page/search_page.html.ts:96
source: chrome/browser/profiles/profile.cc:330
source: patches/helm/search/google-default.patch
---

As you type in the address bar, Helm sends the text to your default search engine and lists the searches it suggests. Turn this off and nothing leaves your Mac until you press <kbd>⏎</kbd>.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Under **Address bar**, turn **Suggestions from the search engine** off. Turn it on to get suggestions back.

## Good to know

- Incognito windows never ask the search engine for suggestions, whatever this switch says.
- Suggestions from your own history and bookmarks have their own switches: see [[address-bar-history-bookmarks]].
- Suggestions come from whichever engine is the default. An engine you add yourself only gives suggestions if you fill in its suggestions URL: see [[add-search-engine]].
