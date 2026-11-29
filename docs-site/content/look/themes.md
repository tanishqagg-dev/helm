---
title: Themes and colours
synonyms: theme, themes, browser colour, browser color, change colour, color picker, custom colour, chrome web store themes, install a theme, remove theme, reset theme, default theme, grey theme, gray, tint, helm colors, chrome colors
origin: chromium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Appearance > Theme
default: No theme and no colour. Helm uses its own default colours.
pref: browser.theme.user_color2 | integer | 0 | the colour you picked, as a number; 0 means none
pref: browser.theme.is_grayscale2 | boolean | false | true when you pick the grey colour
pref: extensions.theme.id | string | "" | the installed theme's ID, or "user_color_theme_id" for a picked colour; empty means none
related: light-and-dark, accent-colour, customize-helm, new-tab-background
order: 11
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:14
source: chrome/browser/resources/settings/appearance_page/appearance_page.ts
source: chrome/browser/ui/webui/settings/appearance_handler.cc:85
source: chrome/browser/resources/side_panel/customize_chrome/appearance.html.ts
source: ui/webui/resources/cr_components/theme_color_picker/theme_color_picker.html.ts
source: chrome/browser/themes/theme_service.cc:318
source: chrome/browser/themes/theme_service.cc:799
---

Tints Helm's tabs and toolbar with a colour you pick, or applies a theme from the Chrome Web Store.

## Pick a colour

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Appearance**, click **Theme**. The **Customize Helm** panel opens at the side of the window.
4. Under **Appearance**, click a colour. The first one is a grey. The last one, **Custom color**, lets you choose any hue.

The **⋮** menu's **Appearance…** opens Make Helm yours, Helm's own colour settings, not this panel. See [[accent-colour]].

## Go back to the default look

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Next to **Theme**, click **Reset to default**. The button shows while a colour or a Chrome Web Store theme is in use.

## Good to know

- Once you pick a colour, the **Theme** row in Settings reads **Helm Colors**.
- A Chrome Web Store theme replaces the colour grid in the panel. The panel names the theme instead.
- The accent colour choices at the top of **Appearance and behavior** change the same colour. See [[accent-colour]].
- For light or dark, see [[light-and-dark]].
