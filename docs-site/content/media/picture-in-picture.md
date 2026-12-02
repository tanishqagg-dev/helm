---
title: Picture-in-picture
kind: feature
synonyms: pip, floating video, pop out video, video on top, mini player, watch while browsing, netflix picture in picture, prime video pip, video in a small window
origin: helm
status: shipped
menu: Right-click a video > Picture in picture
default: Allowed on every site, including ones that try to block it
helm: Sites can't turn picture-in-picture off any more. In Chrome, some sites block it.
related: auto-picture-in-picture, shift-right-click
order: 1
source: patches/helm/media/pip-ignore-disable-attribute.patch
source: chrome/app/generated_resources.grd
---

Pop a video out into a small floating window that stays on top while you use other tabs and apps.

## Steps

1. Start the video.
2. Right-click the video and choose **Picture in picture**. If the site shows its own menu instead, hold <kbd>⇧</kbd> while you right-click to get Helm's.
3. Move the floating window wherever you like. Close it, or click the button to send it back to the tab.

## Good to know

- Helm ignores the setting some sites use to block picture-in-picture (`disablePictureInPicture`). Netflix and Prime Video are among them. Prime Video needs [[site-protected-content|Play protected content]], and Netflix plays in [[apples-player|Apple's player]] rather than a Helm tab. That window's title bar has its own **Picture in Picture** button.
- Helm can also pop a playing video out on its own when you switch tabs. See [[auto-picture-in-picture]].
