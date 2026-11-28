---
title: Automatic picture-in-picture
kind: setting
synonyms: auto pip, video pops out when I switch tabs, stop video popping out, floating video on tab switch, turn off auto picture in picture, automatic pip
origin: helm
status: shipped
path: helm://settings/content/autoPictureInPicture
menu: Settings > Privacy and security > Site settings > Additional permissions > Automatic picture-in-picture
default: On. The site setting shows **Sites can enter picture-in-picture automatically**.
helm: Chrome only does this for sites that ask. Helm pops any playing video out when you switch tabs.
pref: helium.helm.features.auto_pip | boolean | true | Saved by setup. Nothing reads it yet.
related: picture-in-picture, site-settings, troubleshooting
order: 2
source: patches/helm/media/auto-pip-on-tab-switch.patch
source: chrome/browser/resources/settings/route.ts
---

When a video is playing and you switch to another tab, Helm moves the video into a floating picture-in-picture window. Switch back and it returns to the page.

## Turn it off for a site

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security**, then **Site settings**.
3. Open **Additional permissions** and click **Automatic picture-in-picture**.
4. Pick **Don't allow sites to enter picture-in-picture automatically**, or add the site under **Not allowed to enter picture-in-picture automatically**.

## Good to know

- Setup's "auto picture-in-picture" switch is saved as `helium.helm.features.auto_pip`, but nothing reads it yet. Use the site setting above.
