---
title: What Helm opens when it starts
synonyms: on startup, startup page, start page, launch page, homepage, home page, restore tabs, reopen tabs, reopen last session, restore session, continue where you left off, open new tab on start, open specific pages on startup, tabs disappeared after restart, keep my tabs
origin: chromium
status: shipped
path: helm://settings/onStartup
menu: Settings > On startup
default: Open the new tab page
pref: session.restore_on_startup | integer | 5 | 5 = Open the new tab page, 1 = Continue where you left off, 4 = Open a specific page or set of pages, 6 = Continue where you left off and open a specific set of pages
pref: session.startup_urls | list | [] | the pages used by values 4 and 6
related: startup-pages, new-tab-page, warn-before-quitting, reset-settings
order: 10
source: chrome/browser/resources/settings/on_startup_page/on_startup_page.html.ts:15
source: chrome/browser/resources/settings/on_startup_page/on_startup_page.ts:38
source: chrome/browser/prefs/session_startup_pref.cc:61
source: chrome/browser/prefs/session_startup_pref.cc:68
source: chrome/browser/ui/ui_features.cc:405
---

Choose what you see when you open Helm: a fresh new tab page, the windows and tabs you had open last time, or pages you pick.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **On startup** in the sidebar.
3. Pick one:
   - **Open the new tab page**
   - **Continue where you left off**
   - **Open a specific page or set of pages**

## Good to know

- **Continue where you left off** brings back the windows and tabs that were open when you quit.
- Picking **Open a specific page or set of pages** shows a list where you add the pages. See [[startup-pages]].
- Helm has no separate "homepage" setting here. To open one site every time, use **Open a specific page or set of pages** with that site.
- A fourth choice, **Continue where you left off and open a specific set of pages**, appears only when an administrator sets it.
- The new tab page itself is covered in [[new-tab-page]].
