---
title: Fonts
synonyms: change font, customize fonts, default font, typeface, serif font, sans serif font, monospace font, fixed width font, code font, math font, font family, times new roman, helvetica
origin: chromium
status: shipped
path: helm://settings/fonts
menu: Settings > Appearance and behavior > Appearance > Customize fonts
default: Standard Times, Serif Times, Sans-serif Helvetica, Fixed-width Menlo, Mathematical STIX Two Math
pref: webkit.webprefs.fonts.standard.Zyyy | string | Times | the standard font
pref: webkit.webprefs.fonts.serif.Zyyy | string | Times | the serif font
pref: webkit.webprefs.fonts.sansserif.Zyyy | string | Helvetica | the sans-serif font
pref: webkit.webprefs.fonts.fixed.Zyyy | string | Menlo | the fixed-width font
pref: webkit.webprefs.fonts.math.Zyyy | string | STIX Two Math | the font for maths
related: font-size, page-zoom
order: 21
source: chrome/browser/resources/settings/appearance_page/appearance_fonts_page.html.ts
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:220
source: chrome/browser/resources/settings/route.ts:219
source: chrome/app/resources/locale_settings_mac.grd:126
---

Picks the fonts web pages use when they don't choose their own. You can set a different font for each kind of text.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Appearance**, click **Customize fonts**.
4. Choose a font under **Standard font**, **Serif font**, **Sans-serif font**, **Fixed-width font** or **Mathematical font**. Each shows a sample line as you change it.

## Good to know

- You can go straight to the page at helm://settings/fonts.
- The same page has the **Font size** and **Minimum font size** sliders. See [[font-size]].
- Most sites choose their own fonts, so this mostly changes plain pages and sites that leave it to the browser.
