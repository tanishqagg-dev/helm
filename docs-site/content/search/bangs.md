---
title: Bangs (!w, !gh and more)
synonyms: bangs, !bangs, bang shortcuts, DuckDuckGo bangs, Kagi bangs, !g, !w, !yt, !gh, exclamation mark search, search Wikipedia quickly, turn off bangs, bangs not working
origin: helium
status: shipped
path: helm://settings/privacy/services
menu: Settings > Privacy and security > Helm services > Allow downloading the !bangs list
default: On
pref: helium.services.bangs | boolean | true | false = Helm doesn't download the list and bangs don't work
pref: helium.services.enabled | boolean | true | false = no Helm services at all, so no bangs
related: site-search-shortcuts, default-search-engine, helium-services
order: 80
source: chrome/browser/resources/settings/privacy_page/services_page.html:97
source: chrome/browser/ui/browser_ui_prefs.cc:286
source: components/helium_services/helium_services_helpers.cc:96
source: components/search_engines/template_url_data_util.cc:539
source: components/omnibox/browser/autocomplete_input.cc:913
source: patches/helm/ntp/new-tab-search-bangs.patch
---

A bang sends one search straight to another site. Add `!w` to search Wikipedia or `!gh` to search GitHub, at the start of your search or after it. Helm downloads the list of bangs from Helm services.

## Use a bang

1. Click the address bar, or press <kbd>⌘L</kbd>. The search box on the new tab page and the <kbd>⌘T</kbd> search card take bangs too.
2. Type your search with a bang, for example `!w lighthouse` or `lighthouse !w`.
3. Press <kbd>⏎</kbd>.

## Turn bangs off or on

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Helm services**.
4. Turn **Allow downloading the !bangs list** off or on.

## Good to know

- A bang on its own, such as `!w`, opens the site's home page.
- A bang in the middle of a search needs a space before it. `lighthouse !w` works, `lighthouse!w` doesn't.
- Bangs need **Allow connecting to Helm services** on, on the same page. If the page shows **Complete setup**, finish setup first.
- Bangs sit alongside your own site search shortcuts. See [[site-search-shortcuts]].
