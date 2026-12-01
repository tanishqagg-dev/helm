---
title: Full or short URLs in the address bar
synonyms: show full url, always show full urls, show https, show www, hide url path, show only the domain, minimal url, short url, site name only, safari style url, url is cut off, url is hidden, full web address, turn off minimal url
origin: helium
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field
default: Site. The address bar shows the site's name.
pref: helium.browser.minimal_location_bar | boolean | false | true for Site, centred
pref: omnibox.prevent_url_elisions | boolean | false | true for Full address, which shows https:// and www.
related: address-field-display, address-bar-options, compact-sidebar
order: 8
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts:66
source: chrome/browser/ui/browser_ui_prefs.cc:147
source: chrome/browser/ui/omnibox/chrome_omnibox_client.cc:492
source: chrome/browser/ui/views/omnibox/omnibox_view_views.cc:994
source: chrome/browser/ui/views/omnibox/omnibox_context_menu_mixin.cc:440
source: chrome/browser/ui/cocoa/main_menu_builder.mm:301
source: chrome/browser/ui/toolbar/chrome_location_bar_model_delegate.cc:319
source: patches/helm/omnibox/compact-pill-shows-site.patch
source: patches/helm/settings/one-control-per-setting.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
---

One setting decides how much of the address the address bar shows: just the site, or the whole address with `https://` and `www.`.

## Show only the site's name

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, next to **Address field**, pick **Site**, or **Site, centred** to centre it in the field. See [[address-field-display]].

## Always show the full address

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, next to **Address field**, pick **Full address**. It includes `https://` and `www.`.

Or right-click the address bar and click **Always Show Full URLs**, or use **View** > **Always Show Full URLs**. Both pick **Full address** in Settings too, and unticking them picks **Site**.

## Good to know

- **Full on hover** shows the site, and the full address while you point at the field. See [[address-field-display]].
- Settings used to have separate **Minimal address field** and **Always show full addresses** switches. They're choices in **Address field** now.
