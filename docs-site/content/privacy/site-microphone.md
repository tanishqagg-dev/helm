---
title: Microphone
synonyms: microphone permission, mic, block microphone, stop sites asking for microphone, allow microphone for one site, unblock mic, mic not working in browser, choose microphone, default microphone, audio input, video call microphone, turn off mic access
origin: chromium
status: shipped
path: helm://settings/content/microphone
menu: Settings > Privacy and security > Site settings > Microphone
default: Sites can ask to use your microphone
related: site-camera, site-settings-one-site, site-settings
order: 83
source: chrome/browser/resources/settings/site_settings/microphone_page.html
source: chrome/browser/resources/settings/route.ts:91
source: components/content_settings/core/browser/content_settings_registry.cc:172
source: chrome/browser/resources/settings/site_settings/site_list.ts:290
---

Controls whether websites can ask to use your microphone, for calls, voice messages and dictation, and which microphone they get. By default sites can ask.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Microphone**.
5. To pick which microphone sites use, choose it in the **Microphone** menu at the top.
6. Under **Default behavior**, pick **Sites can ask to use your microphone** or **Don't allow sites to use your microphone**.

## Allow or block one site

1. Open the site.
2. Click the site information icon at the left end of the address bar. Its tooltip reads **View site information**.
3. Turn **Microphone** on or off. If it isn't listed, click **Site settings** and pick **Allow** or **Block** next to **Microphone**.

## Good to know

- The **Microphone** page lists sites you've allowed or blocked, but you can't add sites there. Click the delete button next to a site to remove its custom setting.
- macOS must also let Helm use the microphone. If it doesn't, the page shows "To use your microphone on these sites, give Helm access in system settings" with a link.
- Blocking the microphone means features that need it won't work.
