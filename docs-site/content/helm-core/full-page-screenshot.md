---
title: Full-page screenshot
kind: feature
synonyms: screenshot, scrolling screenshot, long screenshot, capture the whole page, save page as image, save page as png, screen capture, copy screenshot, snapshot
origin: helm
status: shipped
menu: Any page > ⌘E > Screenshot full page
default: Saves to your downloads folder and copies to the clipboard
related: command-bar, download-location
order: 4
source: patches/helm/command/native-command-bar.patch
source: webui/pages/command.js
---

Helm can capture a whole web page, top to bottom, as one PNG. It saves the picture to your downloads folder and copies it to the clipboard in one go.

## Steps

1. Open the page you want to capture.
2. Press <kbd>⌘E</kbd> and type `screenshot`.
3. Press <kbd>⏎</kbd>. The bar says "Capturing the whole page…", then "Saved to Downloads and copied".
4. Paste the picture anywhere with <kbd>⌘V</kbd>, or find the file in your downloads folder.

## Good to know

- The file is named like `Helm Screenshot 2026-11-28 at 14.15.02.png`.
- It goes to the folder set in **Settings** > **Downloads**. See [[download-location]].
- Helm scrolls to the top to capture, then puts you back where you were.
- If saving fails, the picture is still copied, and the bar says so.
- For part of the screen, macOS's own <kbd>⌘⇧4</kbd> and <kbd>⌘⇧5</kbd> still work.
