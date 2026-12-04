---
title: Search suggestions
synonyms: suggestions as you type, turn off suggestions, turn off search suggestions, stop suggestions, search predictions, autocomplete searches, suggestions while typing, Google suggestions, query suggestions, address bar suggestions, omnibox suggestions, stop sending what I type, typing sent to Google
origin: chromium
status: shipped
path: helm://settings/search
menu: Settings > Search engine > Address bar > Suggestions from the search engine
default: On, once you're past the first screen of setup
helm: Helm turns this on. Helium leaves it off. Helm sends nothing until you've passed setup's Welcome screen, and setup's Search engine step has the same switch.
pref: search.suggest_enabled | boolean | true | true = ask the search engine for suggestions as you type, false = never ask
related: address-bar-history-bookmarks, default-search-engine, add-search-engine
order: 20
source: chrome/browser/resources/settings/search_page/search_page.html.ts:96
source: chrome/browser/profiles/profile.cc:330
source: patches/helm/search/google-default.patch
source: patches/helm/search/suggestions-wait-for-setup.patch
source: chrome/browser/autocomplete/chrome_autocomplete_provider_client.cc
source: onboarding/src/pages/SearchEngine.svelte
---

As you type in the address bar, Helm sends the text to your default search engine and lists the searches it suggests. Turn this off and nothing leaves your Mac until you press <kbd>⏎</kbd>.

Helm asks nothing of the search engine before you've passed the Welcome screen of setup, whatever this switch says. Setup's **Search engine** step shows the same switch, **Suggestions as you type**, with the engine it sends to. Change it there or here; it's one setting.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Search engine** in the sidebar.
3. Under **Address bar**, turn **Suggestions from the search engine** off. Turn it on to get suggestions back.

## Good to know

- Incognito windows never ask the search engine for suggestions, whatever this switch says.
- The same switch covers the search box on the new tab page, and Helm's early connection to the search engine that makes the first search faster. Before setup's Welcome screen, neither happens.
- Suggestions from your own history and bookmarks have their own switches: see [[address-bar-history-bookmarks]].
- Suggestions come from whichever engine is the default. An engine you add yourself only gives suggestions if you fill in its suggestions URL: see [[add-search-engine]].
