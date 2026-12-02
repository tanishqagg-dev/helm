---
title: Home button
synonyms: show home button, home icon, house button, homepage button, set home page, change home page, home button url, remove home button, go home
origin: chromium
status: shipped
path: helm://settings/toolbarAndAddress
menu: Settings > Toolbar & address > Home button
default: Off. When you turn it on, it opens the new tab page.
pref: browser.show_home_button | boolean | false | true shows the home button in the toolbar
pref: homepage_is_newtabpage | boolean | true | true opens the new tab page; false opens the address in homepage
pref: homepage | string | "" | the custom home page address
related: toolbar-buttons, new-tab-page
order: 13
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:81
source: chrome/browser/ui/browser_ui_prefs.cc:165
source: chrome/browser/ui/browser_ui_prefs.cc:163
source: chrome/browser/profiles/profile_impl.cc:436
source: chrome/browser/ui/cocoa/accelerators_cocoa.mm:100
source: patches/helm/settings/home-button-and-frameless-pins.patch
source: patches/helm/ui/track7-toolbar-editor.patch
---

Adds a house button to the toolbar that takes you to the new tab page or to a page you choose.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Toolbar & address** in the sidebar.
2. Next to **Toolbar buttons**, click **Customize Toolbar…**.
3. Click **Home** in the palette at the foot of the window, then click **Done**.

4. Back in **Toolbar & address**, under **Home button**, which appears once the button is on, next to **Opens**, pick **New tab page** or **A page**.
5. For **A page**, type its address in **Address**. Helm adds `https://` for you, so `example.com` is saved as `https://example.com/`.

## Good to know

- <kbd>⌘⇧H</kbd> goes to your home page, with or without the button.
- The home page is not the page Helm opens at startup. That's under **On startup** in Settings.
