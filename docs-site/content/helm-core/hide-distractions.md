---
title: Hide parts of a page
kind: feature
synonyms: hide distractions, hide an element, remove an element, element picker, element zapper, zap, block element, declutter, distraction free, hide a sidebar on a site, hide recommendations, remove annoying box, ublock picker
origin: helm
status: shipped
menu: Any page > ⌘E > Hide an item on this page
default: Nothing hidden
related: block-ads, block-cookie-banners, command-bar, restyle-sites
order: 5
source: patches/helm/command/native-command-bar.patch
source: webui/pages/command.js
source: webui/pages/restyle.js
---

Point at anything on a page and hide it: a sidebar, a recommendations box, a sticky video. The command bar opens uBlock Origin's picker for you, and what you hide stays hidden every time you come back to that site.

## Hide something for good

1. Press <kbd>⌘E</kbd> and type `hide`.
2. Pick **Hide an item on this page** and press <kbd>⏎</kbd>.
3. Move the pointer over the page and click the item. uBlock Origin highlights it and shows a small panel.
4. Click **Create**. The item disappears, on this visit and later ones.

## Remove something just for now

1. Press <kbd>⌘E</kbd> and pick **Remove an item until reload**.
2. Click each item you want gone. Press <kbd>esc</kbd> when you're done.
3. Reload the page to bring them back.

## Bring hidden items back

On the site itself:

1. Right-click the page and choose **Restyle This Site…**.
2. Under **Hidden items**, click **Show** next to the item. The page reloads with it back.

The panel lists the items you hid on that site, and its **Hide an item…** button opens the same picker. See [[restyle-sites]].

For any site, from uBlock Origin:

1. Click the extensions button (the puzzle piece), then **uBlock Origin**, then the gear button.
2. Open **My filters**. Each line is one thing you hid.
3. Delete the line, then click **Apply changes**.

## Good to know

- Both actions need uBlock Origin to be on. See [[block-ads]].
