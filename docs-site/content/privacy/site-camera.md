---
title: Camera
synonyms: camera permission, webcam, video camera, block camera, stop sites asking for camera, allow camera for one site, unblock camera, camera not working in browser, choose camera, default camera, facetime camera, video call camera, turn off camera access
origin: chromium
status: shipped
path: helm://settings/content/camera
menu: Settings > Privacy and security > Site settings > Camera
default: Sites can ask to use your camera
related: site-microphone, site-settings-one-site, site-settings
order: 82
source: chrome/browser/resources/settings/site_settings/camera_page.html
source: chrome/browser/resources/settings/route.ts:75
source: components/content_settings/core/browser/content_settings_registry.cc:185
source: chrome/browser/resources/settings/site_settings/site_list.ts:290
---

Controls whether websites can ask to use your camera, for video calls and similar features, and which camera they get. By default sites can ask.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Camera**.
5. To pick which camera sites use, choose it in the **Camera** menu at the top.
6. Under **Default behavior**, pick **Sites can ask to use your camera** or **Don't allow sites to use your camera**.

## Allow or block one site

1. Open the site.
2. Click the site information icon at the left end of the address bar. Its tooltip reads **View site information**.
3. Turn **Camera** on or off. If it isn't listed, click **Site settings** and pick **Allow** or **Block** next to **Camera**.

## Good to know

- The **Camera** page lists sites you've allowed or blocked, but you can't add sites there. Click the delete button next to a site to remove its custom setting.
- macOS must also let Helm use the camera. If it doesn't, the page shows "To use your camera on these sites, give Helm access in system settings" with a link.
- Blocking the camera means features that need it won't work, such as video in calls.
