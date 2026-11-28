---
title: Make Helm your default browser
kind: task
synonyms: default browser, set as default, make default, make Helm my default browser, open links in Helm, links open in Safari, links open in Chrome, Helm isn't your default browser, stop asking to be default, don't ask me again, default web browser
origin: chromium
status: shipped
path: helm://settings/defaultBrowser
menu: Settings > Default browser > Make default
default: Not the default until you choose it
pref: helium.browser.default_browser_infobar_rejected | boolean | false | true = never show the "Helm isn't your default browser" bar again | local
related: on-startup
order: 30
source: chrome/browser/resources/settings/default_browser_page/default_browser_page.html.ts:24
source: chrome/browser/ui/startup/default_browser_prompt/default_browser_infobar_delegate.cc:86
source: chrome/browser/ui/startup/default_browser_prompt/default_browser_infobar_delegate.cc:104
source: chrome/browser/ui/startup/infobar_utils.cc:299
source: chrome/browser/ui/browser_ui_prefs.cc:98
---

Make links you click in other apps, such as Mail or Messages, open in Helm.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Default browser** in the sidebar.
3. Click **Make default**.
4. When macOS asks whether to change your default web browser, choose Helm.

## Good to know

- Once Helm is the default, the page says so and the button goes away.
- You can also pick Helm in macOS: **System Settings** > **Desktop & Dock** > **Default web browser**.
- When Helm isn't the default, it may show a bar at launch: **Helm isn't your default browser**, with **Set as default** and **Don't ask me again**. **Don't ask me again** hides the bar for good, for every profile.
