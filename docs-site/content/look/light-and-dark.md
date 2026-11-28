---
title: Light and dark mode
synonyms: dark mode, night mode, dark theme, black theme, light mode, white theme, turn off dark mode, follow system appearance, match macos, auto dark mode, appearance mode, color scheme
origin: chromium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Mode
default: System. Helm follows your Mac's light or dark setting.
helm: Helm's dark mode uses its own ink colours, a deep blue-grey that lets the page stand out.
pref: browser.theme.color_scheme2 | integer | 0 | 0 = follow macOS, 1 = Light, 2 = Dark
related: themes, accent-colour, customize-helm
order: 10
source: chrome/browser/resources/settings/appearance_page/helm_look_page.html.ts
source: chrome/browser/resources/settings/appearance_page/helm_look_page.ts:92
source: chrome/browser/resources/side_panel/customize_chrome/appearance.html.ts
source: ui/webui/resources/cr_components/customize_color_scheme_mode/customize_color_scheme_mode.html.ts
source: chrome/browser/themes/theme_service.cc:322
source: patches/helm/look/ink-chrome.patch
source: chrome/browser/themes/theme_service.h:77
source: patches/helm/look/make-helm-yours.patch
---

Makes Helm's tabs, toolbar, menus and its own pages light or dark. By default Helm follows the setting in macOS System Settings.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Next to **Mode**, at the top of the page, click **Dark**, **Light** or **System**.

## Or use the Customize Helm panel

1. Click the **⋮** menu.
2. Click **Customize Helm**.
3. Under **Appearance**, click **Light**, **Dark** or **Device**.

## Good to know

- **System** in Settings and **Device** in the panel are the same choice. Helm switches when your Mac does.
- To change Helm's colour as well, see [[themes]].
