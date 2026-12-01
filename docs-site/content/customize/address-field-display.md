---
title: Address field: site or full address
kind: setting
synonyms: address field, show full url, show site only, full address on hover, url display, show path, domain only, minimal address field, centred address, centered url, site name centred, show https, show www, always show full urls
origin: helm
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Address field
default: Site
pref: helium.helm.look.address_display | integer | 0 | 0 = Site, 1 = Full address, 2 = Full on hover. Site, centred is 0 with the minimal field on
pref: helium.browser.minimal_location_bar | boolean | false | true for Site, centred
pref: omnibox.prevent_url_elisions | boolean | false | true for Full address, which shows https:// and www.
related: address-bar-url, address-in-tab, compact-sidebar, customize-helm
order: 21
source: patches/helm/look/track3-prefs.patch
source: patches/helm/tabs/quick-window-space-pins-and-overview.patch
source: patches/helm/omnibox/full-address-while-editing.patch
source: patches/helm/settings/one-control-per-setting.patch
source: patches/helm/settings/layout-names-and-full-urls.patch
---

Chooses what the address field shows when you're not typing in it. One choice covers it all: there are no separate switches for a minimal field or full addresses.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Under **Address field**, next to **Address field**, pick **Site**, **Site, centred**, **Full address** or **Full on hover**.

## The choices

| Choice | What the field shows |
|---|---|
| **Site** | The site's name, such as `example.com` |
| **Site, centred** | The site's name, centred in the field |
| **Full address** | The whole address, including `https://` and `www.` |
| **Full on hover** | The site's name, and the full address while you point at the field |

## Good to know

- With **Site**, Helm's own pages show their name, such as "Settings – Sidebar & tabs" or "History", until you click in.
- Clicking in the field, or pressing <kbd>⌘L</kbd>, always shows and selects the full address, such as `https://example.com/some/path?x=1`. It goes back to your choice when you leave the field, unless you left typed text there.
- **View** > **Always Show Full URLs** in the menu bar, and the same item when you right-click the address bar, is a shortcut to this setting. Ticking it picks **Full address**; unticking it picks **Site**. See [[address-bar-url]].
