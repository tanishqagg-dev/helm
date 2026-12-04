---
title: Light and dark mode
synonyms: dark mode, night mode, dark websites, dark mode for sites, dark theme, black theme, light mode, white theme, turn off dark mode, follow system appearance, match macos, auto dark mode, appearance mode, color scheme
origin: chromium
status: shipped
path: helm://settings/appearance
menu: Settings > Look > Colour > Mode
default: System. Helm follows your Mac's light or dark setting.
helm: Helm's dark mode uses its own ink colours, a deep blue-grey that lets the page stand out.
pref: browser.theme.color_scheme2 | integer | 0 | 0 = follow macOS, 1 = Light, 2 = Dark
related: themes, accent-colour, customize-helm, page-filters
order: 10
source: chrome/browser/resources/settings/appearance_page/helm_look_page.html.ts
source: chrome/browser/resources/settings/appearance_page/helm_look_page.ts:92
source: chrome/browser/resources/side_panel/customize_chrome/appearance.html.ts
source: ui/webui/resources/cr_components/customize_color_scheme_mode/customize_color_scheme_mode.html.ts
source: chrome/browser/themes/theme_service.cc:322
source: patches/helm/look/ink-chrome.patch
source: chrome/browser/themes/theme_service.h:77
source: patches/helm/look/make-helm-yours.patch
source: patches/helm/look/council-track3-slop.patch
---

Makes Helm's tabs, toolbar, menus and its own pages light or dark. By default Helm follows the setting in macOS System Settings.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Look** in the sidebar.
2. Under **Colour**, next to **Mode**, click **System**, **Light** or **Dark**.

## Good to know

- **System** means Helm switches when your Mac does.
- To change Helm's colour as well, see [[themes]].
- This changes Helm, not the sites you visit. A site follows its own design, or its dark theme if it has one. To make pages without one dark too, use dark pages in **Website content** > **Page filters**, for every site, every site while Helm is dark, or the sites you choose. See [[page-filters]].
