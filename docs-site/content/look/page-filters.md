---
title: Page filters and dark pages
synonyms: grayscale a site, black and white website, dark pages, dark page, dark mode for a website, dark mode for every site, force dark mode, dark reader, night mode for sites, smart dark mode, auto dark mode, invert colours, invert colors, more contrast on a site, high contrast website, site filters, make a site grey, keep a site light, never dark
origin: helm
status: shipped
path: helm://settings/websiteContent
menu: Settings > Website content > Page filters
default: No sites. Dark pages only on the sites you choose.
pref: helium.helm.site_filters | dictionary | {} | Sites and their filters, as {host: {grayscale, dark, light, contrast}} booleans. light keeps a site as it is when dark pages are on for every site; invert, the old filter, counts as dark
pref: helium.helm.dark_pages | integer | 0 | 0 = only sites you choose, 1 = every site, 2 = every site while Helm is dark
related: restyle-sites, light-and-dark, font-size, command-bar, increase-contrast
order: 16
source: patches/helm/look/page-filters-and-bar-glass.patch
source: patches/helm/look/dark-pages.patch
source: patches/helm/command/quickwins-command-bar-and-settings.patch
source: patches/helm/settings/quickwins-prefs.patch
source: webui/pages/command.js
source: patches/helm/settings/one-control-per-setting.patch
---

Make one site **Grayscale**, give it a **Dark page**, or **More contrast**. Each site keeps its own filters. Dark pages can also cover every site, or every site while Helm is dark.

For more than a filter, such as a tint, another font, shorter lines or your own CSS, see [[restyle-sites]]. Its panel has the same **Dark page** switch.

## Dark pages

A dark page uses Chromium's own dark mode for web pages, not a colour filter. Light backgrounds turn dark and dark text turns light, while photos and videos keep their colours. A site that has a dark theme of its own shows that theme instead, and a page that's already dark stays as it is.

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Page filters**, next to **Dark pages**, pick **Sites you choose**, **When Helm is dark** or **Every site**.

**When Helm is dark** follows **Look** > **Colour** > **Mode**, so with **System** your pages turn dark when your Mac does. See [[light-and-dark]].

To keep one site as it is while dark pages cover every site, add it with **Never dark**.

## Add a site in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Page filters**, in **Add a site**, type the site, such as `example.com`. A full address works too: Helm keeps only the site, without `www.`.
3. Pick **Grayscale**, **Dark page**, **Never dark** or **More contrast**, then click **Add** or press <kbd>⏎</kbd>.

Add the same site again to give it a second filter.

## From the site itself

1. Open the site.
2. Press <kbd>⌘E</kbd> and type the site's name, or `grayscale`, `dark` or `contrast`.
3. Pick **Grayscale** *site*, **Dark page for** *site* or **More contrast on** *site*. The page changes at once.
4. To undo, pick the same row again (it now reads **Stop grayscale on** *site*, **Turn off dark page on** *site* or **Normal contrast on** *site*), or **Clear** *site*'**s filters**.

## From the restyle panel

Right-click the page and choose **Restyle This Site…**, then turn **Dark page** on or off. It's the same setting as here. See [[restyle-sites]].

## See and change every site's filters

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Page filters**, each site has checkboxes for **Grayscale**, **Dark page**, **Never dark** and **More contrast**, and a **Remove** button.

## Good to know

- Filters apply as the page loads, so it never flashes the original colours.
- A site without a dark page costs nothing: Helm hands it Chromium's usual settings, and the dark mode code never runs there.
- Sites you set to **Invert colours** before Helm had dark pages now get a dark page instead, so photos and videos no longer turn negative.
