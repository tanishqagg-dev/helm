---
title: Add or switch profiles
kind: task
synonyms: profiles, new profile, add profile, second profile, switch profile, change profile, work profile, personal profile, separate bookmarks, multiple users, guest mode, guest profile, profile picker, manage profiles, Chrome profiles
origin: chromium
status: shipped
path: helm://settings/people
menu: Profiles > Add Profile…
default: One profile
pref: helium.browser.show_avatar_button | boolean | true | false = hide the profile button in the toolbar
related: customize-profile, import-data, toolbar-buttons
order: 140
source: chrome/browser/ui/cocoa/main_menu_builder.mm:439
source: chrome/browser/ui/cocoa/profiles/profile_menu_controller.mm:254
source: chrome/browser/profiles/avatar_menu.cc:128
source: chrome/browser/ui/views/profiles/profile_menu_view.cc:1311
source: chrome/browser/ui/browser_ui_prefs.cc:184
source: chrome/browser/resources/settings/appearance_page/helm_look_page.html.ts:92
---

Each profile keeps its own bookmarks, history, extensions, settings and cookies, in its own windows. Use one for work and another for home.

## Add a profile

1. In the menu bar, choose **Profiles** > **Add Profile…**.
2. Follow the steps in the window that opens.

## Switch profiles

1. In the menu bar, click **Profiles**.
2. Click the profile's name. Its window opens.

You can also click the profile button in the toolbar and pick a profile under **Other Helm Profiles**.

## Good to know

- To make some sites always open in a particular profile, see [[open-sites-in-a-profile]].
- The profile button's menu also has **Add Helm Profile**, **Open Guest Profile** and **Manage Helm Profiles**.
- A Guest profile saves nothing after you close its windows.
- **Manage Helm Profiles** opens the profile picker, which lists every profile.
- To rename a profile or change its color, see [[customize-profile]].
- To bring bookmarks and history into a new profile from another browser, see [[import-data]].
- If you can't see the profile button, turn it back on in Appearance settings. See [[toolbar-buttons]].
