---
title: Tab hover previews
synonyms: tab preview, hover card, tab thumbnail, preview image on hover, tab memory usage, how much memory a tab uses, turn off tab previews, hide tab preview, ram per tab
origin: chromium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Appearance > Tab hover preview card
default: Preview images on, memory usage off
pref: browser.hovercard.image_previews_enabled | boolean | true | true shows a picture of the page in the card
pref: browser.hovercard.memory_usage_enabled | boolean | false | true shows how much memory the tab uses
related: memory-saver, sleeping-tab-icons, vertical-tabs
order: 12
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:183
source: chrome/browser/ui/browser_ui_prefs.cc:79
source: chrome/browser/ui/browser_ui_prefs.cc:81
source: chrome/browser/ui/webui/settings/settings_localized_strings_provider.cc:741
source: chrome/browser/resources/settings/performance_page/performance_page.html.ts:29
---

When you rest the pointer on a tab, a card shows the page's title and site. It can also show a picture of the page and how much memory the tab uses.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Appearance**, find **Tab hover preview card**.
4. Turn **Show tab preview images** and **Show tab memory usage** on or off.

## Good to know

- Memory usage helps you spot heavy tabs. [[memory-saver|Memory Saver]] frees memory from tabs you haven't used for a while.
- **Performance** in Settings has a **Tab hover preview card appearance** row that brings you to the same switches.
