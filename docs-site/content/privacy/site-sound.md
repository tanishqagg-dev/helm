---
title: Mute sites (sound)
synonyms: autoplay, stop autoplay, videos play by themselves, auto-playing video, sound, mute a site, mute website, unmute site, block sound, stop sites playing sound, silence a site, autoplay sound, mute tab, site muted, no sound from a site, allow sound
origin: chromium
status: shipped
path: helm://settings/content/sound
menu: Settings > Privacy and security > Site settings > Additional content settings > Sound
default: Sites can play sound
related: site-settings-one-site, site-settings
order: 85
source: chrome/browser/resources/settings/site_settings/sound_page.html
source: chrome/browser/resources/settings/route.ts:88
source: components/content_settings/core/browser/content_settings_registry.cc:265
source: chrome/browser/ui/tabs/tab_menu_model.cc:599
source: helium-chromium/patches/helium/core/mute-tab-context-menu.patch
---

Controls whether sites can play sound. Sites can play sound by default. Mute the ones you never want to hear, or mute every site and allow a few.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional content settings** to expand the list.
5. Click **Sound**.
6. Under **Default behavior**, pick **Sites can play sound** or **Don't allow sites to play sound**.

## Mute or allow one site

The quickest way is to right-click the site's tab and choose **Mute Site**. Choose **Unmute Site** to undo it.

From Settings:

1. On the **Sound** page, under **Customized behaviors**, click **Add** next to **Not allowed to play sound** or **Allowed to play sound**.
2. Type the site. `[*.]example.com` covers every subdomain.
3. Click **Add**.

## Good to know

- **Mute Site** adds the site to **Not allowed to play sound**, so it stays muted in every tab until you unmute it. The tab menu also has **Mute Tab**, which mutes only that tab.
