---
title: Tab key highlights links
synonyms: tab through links, Tab skips links, Tab only goes to form fields, keyboard navigation, focus links with Tab, tabs to links, move between links with keyboard
origin: chromium
status: shipped
path: helm://settings/system
menu: Settings > System > Pressing Tab on a webpage highlights links, as well as form fields
default: On
pref: webkit.webprefs.tabs_to_links | boolean | true | false = Tab moves between form fields only
related: accessibility
order: 90
source: chrome/browser/resources/settings/system_page/system_page.html.ts:57
source: chrome/browser/ui/prefs/prefs_tab_helper.cc:403
source: third_party/blink/public/common/web_preferences/web_preferences.h:89
---

When this is on, pressing <kbd>Tab</kbd> on a web page moves through links as well as text boxes and buttons. Turn it off and <kbd>Tab</kbd> jumps between form fields only.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **System** in the sidebar.
3. Turn **Pressing Tab on a webpage highlights links, as well as form fields** off or on.

## Good to know

- To see clearly where <kbd>Tab</kbd> landed, turn on the focus highlight in [[accessibility]].
