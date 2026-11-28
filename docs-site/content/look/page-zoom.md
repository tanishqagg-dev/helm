---
title: Page zoom
synonyms: zoom in, zoom out, make everything bigger, make pages bigger, default zoom, zoom level, page too small, page too big, reset zoom, actual size, magnifier icon, zoom indicator, cmd plus, cmd minus, scale pages
origin: chromium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Appearance > Page zoom
default: 100%
pref: helium.browser.show_zoom_indicator | boolean | true | true shows a zoom icon in the address bar when a page isn't at the default zoom
related: font-size, fonts, address-bar-options
order: 22
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:225
source: third_party/blink/common/page/page_zoom.cc:13
source: chrome/browser/ui/browser_ui_prefs.cc:139
source: chrome/browser/ui/views/zoom/zoom_view_controller.cc:93
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:62
source: chrome/browser/ui/cocoa/main_menu_builder.mm:324
source: chrome/browser/resources/settings/route.ts:102
---

Makes everything on web pages bigger or smaller, including text, pictures and layout. You can set a default for every site, or zoom one site at a time.

## Set the zoom for every site

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Appearance**, next to **Page zoom**, pick a size from 25% to 500%.

## Zoom the page you're on

```shortcuts
⌘+ | Zoom in | View > Zoom In | ⌘= works too
⌘- | Zoom out | View > Zoom Out
⌘0 | Go back to the default zoom | View > Actual Size
```

## Good to know

- Helm remembers the zoom you set for each site. To see or clear those, go to helm://settings/content/zoomLevels.
- While a page isn't at the default zoom, a zoom icon shows in the address bar. To hide it, turn off **Show the zoom indicator in the address bar** under **Page zoom**.
- To change only the size of text, see [[font-size]].
