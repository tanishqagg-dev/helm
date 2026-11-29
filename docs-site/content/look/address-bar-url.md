---
title: Full or short URLs in the address bar
synonyms: show full url, always show full urls, show https, show www, hide url path, show only the domain, minimal url, short url, site name only, safari style url, url is cut off, url is hidden, full web address, turn off minimal url
origin: helium
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field > Always show full addresses
default: Both off. The address bar shows the address without https:// and www.
pref: helium.browser.minimal_location_bar | boolean | false | true shows only the site's name, centred, until you click in the field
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

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, next to **Address field**, pick **Site**. See [[address-field-display]].

**Minimal address field**, in the same section, shows just the site's name, centred, until you click in the field.

## Always show the full address

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, turn on **Always show full addresses**. It overrides the **Address field** choice.

Or right-click the address bar and click **Always Show Full URLs**, or use **View** > **Always Show Full URLs**.

## Good to know

- **Address field** chooses between the site, the full address, or the full address on hover. See [[address-field-display]].
