---
title: Page filters
synonyms: grayscale a site, black and white website, invert colours, invert colors, dark mode for a website, force dark mode, more contrast on a site, high contrast website, site filters, make a site grey
origin: helm
status: shipped
path: helm://settings/websiteContent
menu: Settings > Website content > Page filters > Add a site
default: No sites
pref: helium.helm.site_filters | dictionary | {} | Sites and their filters, as {host: {grayscale, invert, contrast}} booleans
related: light-and-dark, font-size, command-bar, increase-contrast
order: 16
source: patches/helm/look/page-filters-and-bar-glass.patch
source: webui/pages/command.js
source: patches/helm/settings/one-control-per-setting.patch
---

Make one site **Grayscale**, **Invert** its colours (a quick dark mode), or give it **More contrast**. Each site keeps its own filters.

## Add a site in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Page filters**, in **Add a site**, type the site, such as `example.com`. A full address works too: Helm keeps only the site, without `www.`.
3. Pick **Grayscale**, **Invert colours** or **More contrast**, then click **Add** or press <kbd>⏎</kbd>.

Add the same site again to give it a second filter.

## From the site itself

1. Open the site.
2. Press <kbd>⌘E</kbd> and type the site's name, or `grayscale`, `invert` or `contrast`.
3. Pick **Grayscale** *site*, **Invert** *site*'**s colours** or **More contrast on** *site*. The page changes at once.
4. To undo, pick the same row again (it now reads **Stop grayscale on** *site*, **Stop inverting** *site* or **Normal contrast on** *site*), or **Clear** *site*'**s filters**.

## See and change every site's filters

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Page filters**, each site has checkboxes for **Grayscale**, **Invert colours** and **More contrast**, and a **Remove** button.

## Good to know

- Filters apply as the page loads, so it never flashes the original colours.
- Inverting turns photos and videos negative too.
