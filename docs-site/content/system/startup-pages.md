---
title: Open specific pages when Helm starts
kind: task
synonyms: set homepage, set home page, startup pages, add startup page, open my email on launch, open the same sites every time, use current pages, startup URLs, launch with websites, remove startup page
origin: chromium
status: shipped
path: helm://settings/onStartup
menu: Settings > On startup > Open a specific page or set of pages > Add a new page
default: No pages
pref: session.startup_urls | list | [] | addresses Helm opens at launch
pref: session.restore_on_startup | integer | 5 | must be 4 for this list to be used
related: on-startup, new-tab-page
order: 20
source: chrome/browser/resources/settings/on_startup_page/on_startup_page.html.ts:36
source: chrome/browser/resources/settings/on_startup_page/startup_urls_page.html.ts:28
source: chrome/browser/resources/settings/on_startup_page/startup_url_dialog.html.ts:14
source: chrome/browser/resources/settings/on_startup_page/startup_url_entry.html.ts:18
source: chrome/browser/prefs/session_startup_pref.cc:64
---

Make Helm open the same sites, such as your mail and calendar, every time it starts.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **On startup** in the sidebar.
3. Pick **Open a specific page or set of pages**.
4. Click **Add a new page**.
5. Type the address in **Site URL**.
6. Click **Add**. Repeat for each page.

## Use the tabs you have open now

1. Open the sites you want in tabs.
2. In **On startup**, pick **Open a specific page or set of pages**.
3. Click **Use current pages**.

## Change or remove a page

1. Click the ⋮ button next to the page.
2. Choose **Edit** to change the address, or **Remove** to take it off the list.

## Good to know

- If an extension has set your startup pages, the list names the extension and you can't edit it until you turn the extension off.
