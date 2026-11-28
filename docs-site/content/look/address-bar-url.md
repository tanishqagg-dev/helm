---
title: Full or short URLs in the address bar
synonyms: show full url, always show full urls, show https, show www, hide url path, show only the domain, minimal url, short url, site name only, safari style url, url is cut off, url is hidden, full web address, turn off minimal url
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Layout > Minimal URL in the address bar
default: Both off. The address bar shows the address without https:// and www.
pref: helium.browser.minimal_location_bar | boolean | false | true shows only the site's name, centred, until you click the address bar
pref: omnibox.prevent_url_elisions | boolean | false | true always shows the whole address, including https:// and www.
related: address-bar-options, compact-sidebar
order: 8
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:66
source: chrome/browser/ui/browser_ui_prefs.cc:147
source: chrome/browser/ui/omnibox/chrome_omnibox_client.cc:492
source: chrome/browser/ui/views/omnibox/omnibox_view_views.cc:994
source: chrome/browser/ui/views/omnibox/omnibox_context_menu_mixin.cc:440
source: chrome/browser/ui/cocoa/main_menu_builder.mm:301
source: chrome/browser/ui/toolbar/chrome_location_bar_model_delegate.cc:319
source: patches/helm/omnibox/compact-pill-shows-site.patch
---

You can make the address bar show just the site's name, or always the whole address. Helm starts in between, showing the address without `https://` and `www.`.

## Show only the site's name

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, turn on **Minimal URL in the address bar**.

The address bar then shows `example.com` in the middle instead of `example.com/some/page`. Click the address bar and the full address comes back for editing.

## Always show the full address

1. Right-click the address bar.
2. Click **Always Show Full URLs**.

The same item is in the menu bar under **View** > **Always Show Full URLs**.

## Good to know

- With the toolbar in the sidebar, the address bar shows only the site until you click it. **Always Show Full URLs** turns that off too. See [[compact-sidebar]].
