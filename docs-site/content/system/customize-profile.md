---
title: Rename a profile or change its color and picture
kind: task
synonyms: rename profile, profile name, change profile name, profile color, profile theme color, profile picture, profile icon, avatar, change avatar, customize profile, edit profile, Customize Profile
origin: chromium
status: shipped
path: helm://settings/manageProfile
menu: Settings > Profiles > (your profile) > Customize profile
default: -
related: profiles
order: 150
source: chrome/browser/resources/settings/people_page/people_page.html.ts:18
source: chrome/browser/resources/settings/people_page/people_page.ts:302
source: chrome/browser/resources/settings/people_page/manage_profile.html.ts
source: chrome/browser/profiles/avatar_menu.cc:137
---

Give a profile a name, a theme color and a picture so you can tell its windows apart.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Profiles** in the sidebar.
3. Click your profile's name at the top. **Customize profile** opens.
4. Under **Name your Helm profile**, type a new name.
5. Under **Pick a theme color**, click a color.
6. Under **Pick an avatar**, click a picture.

## Good to know

- Changes save as you make them. There's no Save button.
- The same page opens from the menu bar: **Profiles** > **Edit…**, or from the profile button's **Customize Profile**.
- Each profile has its own page. Open Settings from a window of the profile you want to change.
