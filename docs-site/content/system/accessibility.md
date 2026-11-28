---
title: Accessibility settings
synonyms: accessibility, a11y, caret browsing, F7, text cursor, navigate with keyboard, focus highlight, focus ring, highlight focused item, captions, subtitles, caption size, closed captions, swipe between pages, swipe to go back, trackpad back gesture, turn off swipe navigation, toasts, link copied message, copied to clipboard popup, VoiceOver
origin: chromium
status: shipped
path: helm://settings/accessibility
menu: Settings > Accessibility
default: All off except confirmation toasts
pref: settings.a11y.caretbrowsing.enabled | boolean | false | true = a text cursor you move with the arrow keys
pref: settings.a11y.focus_highlight | boolean | false | true = flash a highlight on the focused item
pref: settings.toast.alert_level | integer | 0 | 0 = show all confirmation toasts, 1 = only toasts with a button
related: interface-density, keyboard-shortcuts, tab-to-links
order: 60
source: chrome/browser/resources/settings/a11y_page/a11y_page.html.ts
source: chrome/browser/resources/settings/a11y_page/a11y_page.ts:149
source: chrome/browser/ui/toasts/toast_metrics.h:16
source: chrome/browser/ui/browser_ui_prefs.cc:270
source: chrome/browser/ui/browser_ui_prefs.cc:278
source: chrome/browser/prefs/browser_prefs.cc:2036
source: chrome/browser/ui/accelerator_table.cc:51
---

The Accessibility page holds Helm's settings for keyboard use, captions, trackpad gestures and the small messages Helm shows after some actions.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Accessibility** in the sidebar.
3. Turn on or off the setting you want from the list below.

## What's on the page

| Setting | What it does | Default |
|---|---|---|
| **Caption preferences** | Opens the macOS caption settings, where you set caption size and style. Some sites use them too. | macOS |
| **Interface density** | Makes tabs and buttons roomier. See [[interface-density]]. | **Default** |
| **Show a quick highlight on the focused object** | Flashes a ring around whatever gets keyboard focus, so you can see where <kbd>Tab</kbd> took you. | Off |
| **Navigate pages with a text cursor** | Caret browsing: puts a text cursor in web pages that you move with the arrow keys. | Off |
| **Swipe between pages** | Opens the macOS trackpad settings. Select **More Gestures**, then turn on **Swipe between pages** to go back and forward with a swipe. | macOS |
| **Background action confirmation toasts** | Shows a short message when you copy a link or an image. Off means you only see messages that have a button. | On |

## Good to know

- Press <kbd>F7</kbd> anywhere to turn caret browsing on or off. On many Mac keyboards that's <kbd>fn F7</kbd>.
- Swipe navigation is a macOS setting, so Helm's row only opens System Settings.
- Making <kbd>Tab</kbd> stop on links is in System: see [[tab-to-links]].
