---
title: Toolbar buttons
synonyms: customize toolbar, add button to toolbar, remove toolbar button, hide toolbar buttons, show forward button, reload button, pin to toolbar, toolbar icons, reset toolbar, missing button, extensions button, downloads button
origin: chromium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Appearance > Customize your toolbar
default: Helm's default buttons
pref: browser.show_home_button | boolean | false | true shows the home button
pref: helium.browser.show_vertical_tabs_collapse_button | boolean | true | true shows the Collapse Tabs button in the Vertical layout
pref: helium.browser.show_dynamic_new_tab_button | boolean | true | true shows a new tab button in the Dynamic layout
related: hide-toolbar-buttons, home-button, collapse-sidebar, dynamic-layout, customize-helm
order: 12
source: chrome/browser/resources/settings/appearance_page/appearance_page.html.ts:53
source: chrome/browser/ui/webui/settings/appearance_handler.cc:94
source: chrome/browser/resources/side_panel/customize_chrome/app.html.ts
source: chrome/browser/ui/webui/side_panel/customize_chrome/customize_toolbar/customize_toolbar_handler.cc
source: chrome/browser/ui/browser_ui_prefs.cc:188
---

Choose which buttons show in the toolbar next to the address bar, such as back, forward, reload, home, downloads and extensions.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Appearance**, click **Customize your toolbar**. The **Customize Helm** panel opens on its **Toolbar** page.
4. Turn each button on or off. They're sorted into **Navigation**, **Your Helm** and **Tools and Actions**.

## Put the buttons back as they were

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Next to **Customize your toolbar**, click **Reset to default**. The button only shows when you've changed something.

## Good to know

- To hide Helm's main buttons (back and forward, reload, extensions, media controls, profile, menu) with one switch each, use **Make Helm yours**. See [[hide-toolbar-buttons]].
- The home button also has its own switch in Settings. See [[home-button]].
- **Navigation** includes the **Collapse Tabs** button, which only shows in the Vertical layout, and a new tab button, which only shows in the Dynamic layout.
- You can also open the panel from the **⋮** menu > **Customize Helm**, then click **Toolbar**.
