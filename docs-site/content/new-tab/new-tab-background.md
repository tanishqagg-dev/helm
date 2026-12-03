---
title: New tab background
kind: setting
synonyms: new tab wallpaper, new tab colour, background image, aurora, glow background, plain background, paper background, white new tab, dark new tab, my own photo, custom background, upload a picture, photo background, dim photo, blur photo, automatic background
origin: helm
status: shipped
path: helm://newtab
path: helm://settings/newTabPage
menu: New tab page > Customise > Background
default: Automatic: Aurora in dark mode, Paper in light mode
related: new-tab-page, light-and-dark, accent-colour
order: 3
source: webui/pages/newtab.html
source: webui/pages/newtab.js
source: webui/pages/photo.js
source: webui/pages/glow.js
source: patches/helm/ntp/ntp-council-track2.patch
source: patches/helm/ntp/ntp-council-round2.patch
pref: helium.helm.look.ntp_glow | boolean | true | false stops the glow and makes Automatic use Plain
source: patches/helm/settings/one-page-per-topic.patch
source: patches/helm/settings/new-tab-page-options.patch
source: patches/helm/ntp/glow-follows-motion.patch
---

The new tab page has five backgrounds: **Automatic**, **Plain**, **Aurora** (the moving Helm glow), **Paper** (a warm light page) and **Your photo**.

## Steps

1. Open the new tab page and click **Customise** in the bottom right.
2. Under **Background**, click **Automatic**, **Plain**, **Aurora**, **Paper** or **Your photo**.
3. For **Your photo**, pick a picture from your Mac. Then set **Dim** (0 to 60%) and blur (**No blur**, **Soft** or **Strong**) so the page stays readable. **Change photo** and **Remove** show while your photo is the background.

## Or in Settings

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **New tab page** in the sidebar.
2. Next to **Background**, pick **Automatic**, **Plain**, **Paper** or **Aurora**. A photo background is only in the page's own **Customise** panel.

## Good to know

- **Automatic** follows the window: Aurora when Helm is dark, Paper when it's light.
- **Plain** and **Aurora** take your window colour: every part of the glow is your accent's hue, so with Graphite it's a soft blue-grey. With **Ink**, both are grey. See [[accent-colour]].
- On a photo, the search box gets a frosted backdrop.
- Your photo stays on this Mac, saved with the new tab page. It isn't uploaded anywhere.
- The Aurora glow starts as a still picture. It only starts moving once you move the pointer or press a key on the page, and stops again 5 seconds after you stop, to save battery.
- **Settings** > **Motion** > **Motion** reaches the glow too. **Subtle** keeps the glow still, as macOS's **Reduce motion** does, though it still fades in. **Off** animates nothing, not even that fade. See [[motion]].
- To stop the glow moving at all, turn off **Moving glow** in **Settings** > **New tab page**, or under **Effects** in **Settings** > **Motion** (the same switch). With it off, **Automatic** uses **Plain**.
- The Aurora glow is drawn on a small canvas by the Mac's processor, not with WebGL.
