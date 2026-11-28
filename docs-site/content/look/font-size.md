---
title: Text size
synonyms: bigger text, larger text, font size, text too small, text too big, make text bigger, increase font size, smaller text, readable text, default font size, minimum font size
origin: chromium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Appearance > Font size
default: Medium (Recommended), which is 16 points
pref: webkit.webprefs.default_font_size | integer | 16 | 9 = Very small, 12 = Small, 16 = Medium, 20 = Large, 24 = Very large
pref: webkit.webprefs.default_fixed_font_size | integer | 13 | follows the font size, 3 points smaller
pref: webkit.webprefs.minimum_font_size | integer | 0 | the smallest size any text may be; 0 means no limit
related: fonts, page-zoom
order: 20
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:212
source: chrome/browser/resources/settings/appearance_page/appearance_page.ts
source: chrome/browser/resources/settings/appearance_page/appearance_fonts_page.html.ts:25
source: chrome/browser/ui/prefs/prefs_tab_helper.cc:485
---

Sets how big text is on web pages that don't fix their own size. It changes text only, not pictures or layout.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Appearance**, next to **Font size**, choose **Very small**, **Small**, **Medium (Recommended)**, **Large** or **Very large**.

## Set an exact size or a minimum

1. Under **Appearance**, click **Customize fonts**.
2. Drag **Font size** to any size from 9 to 72.
3. Drag **Minimum font size** to stop any text from showing smaller than that size.

## Good to know

- Many sites set their own text size, so this has no effect on them. To make everything on a page bigger, use [[page-zoom]] instead.
- Changing the font size also changes the size of fixed-width text, such as code.
