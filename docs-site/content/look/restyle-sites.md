---
title: Restyle a site
kind: feature
synonyms: restyle this site, restyle a website, change how a site looks, tint a site, colour a website, color a website, change a site's font, bigger text on one site, narrower text, reading width, line length, custom css, user css, user style, stylish, stylus, site themes, arc boosts, zen boosts, boost a site, make a site easier to read, share a site style, export a style, import a style
origin: helm
status: shipped
path: helm://settings/websiteContent
menu: Right-click a page > Restyle This Site…
default: No sites. Restyles on.
pref: helium.helm.restyle.sites | dictionary | {} | Sites and their restyles, as {host: {subdomains, tint, tint_strength, dark_wash, font, text_size, width, css}}. subdomains true covers the host and every subdomain
pref: helium.helm.restyle.enabled | boolean | true | Off turns every restyle off without deleting them
related: page-filters, hide-distractions, light-and-dark, font-size, fonts, page-zoom
order: 17
source: patches/helm/look/restyle-sites.patch
source: patches/helm/look/restyle-sites-prefs.patch
source: patches/helm/look/restyle-sites-settings.patch
source: patches/helm/look/restyle-sites-ublock.patch
source: webui/pages/restyle.js
---

Give one site your own look: a colour tint, a different font, bigger text, shorter lines, a dark page, fewer distractions and your own CSS. It's all in one panel, every change shows on the page as you make it, and it never touches any other site.

## Open the panel

On the site, do one of these:

- Right-click the page and choose **Restyle This Site…**.
- Press <kbd>⌘E</kbd>, type `restyle` and pick **Restyle this site**.
- Click the site information icon at the left of the address bar, then **Restyle this site**.

The panel sits at the top right of the page. It stays open while you scroll and click the page, so you can see each change. Click **Done** or press <kbd>esc</kbd> to close it. Your changes are already saved.

## What you can change

| Part | What it does |
|---|---|
| **Tint** | Washes the page's lightest colours, mostly its backgrounds, with a colour: Linen, Sun, Sage, Harbour, Iris, Rose or any colour you pick. Text and darker colours stay as they are, so only the brightest parts of a photo take a little of the tint. **Strength** sets how far the backgrounds move toward the tint. |
| **Font** | **System**, **Serif**, **Mono** or any font on your Mac. Code and icon fonts keep theirs. **Site's own** puts the site's font back. |
| **Text size** | 80% to 150% of the site's normal size. |
| **Text width** | Stops very long lines of text at about 90 (**Wide**), 72 (**Medium**) or 58 (**Narrow**) characters. |
| **Dark page** | The same switch as in [[page-filters]], for this site. |
| **Hidden items** | The items you hid on this site with [[hide-distractions]]. Click **Show** to bring one back, or **Hide an item…** to hide another. |
| **Your CSS** | Your own CSS for the site. |

The tint keeps text readable. Under the colours, the panel shows the text contrast before and after, measured from the page's own colours. Helm stops the tint before text drops below 4.5:1, the usual minimum for body text, and says so when it does. On a dark site the tint lifts the dark background toward the colour instead of darkening the text.

## Choose where it applies

At the top of the panel, pick one:

- **All of** *site*: the site and every subdomain, such as `news.example.com` and `www.example.com`.
- **Only** *host*: just the address you're on.

A restyle never runs on any other site. Inside a page, it only reaches frames from the same site, so an embedded video or ad from somewhere else keeps its look, and the site stays itself when another site embeds it.

## Reset

Click **Reset** to put the site back as it made itself. **Undo reset** brings your restyle back until you change something else. Dark page and hidden items aren't part of the reset: change them with their own controls.

## Share a restyle

1. Click **Export…** and save the file.
   - A `.json` file holds everything: tint, font, text size and width, and your CSS.
   - A `.css` file holds your CSS, with the other settings in a comment at the top, so it also works in other user-style tools.
2. To use one, open the site, open the panel and click **Import…**. Pick a `.json` or `.css` file.
3. The panel lists what the file changes, such as "Tint: Sage at 60%" or "Your CSS: 12 lines". It says so if the file was made for a different site. Click **Apply**, or **Cancel** to leave the site as it is.

A plain `.css` file without Helm's comment imports as **Your CSS** only.

## See and change every restyled site

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Website content** in the sidebar.
2. Under **Restyled sites**, each site shows what its restyle changes.
3. Click **Edit** to open the site in a new tab with its panel, or **Remove** to delete its restyle.

To turn every restyle off at once, turn off **Restyle sites**. Your restyles stay saved, and come back when you turn it on.

## Good to know

- **Your CSS runs only on the site you chose, and only as a style sheet.** CSS can't run scripts, but it can hide or move anything on the page, so only paste CSS you trust. The panel says which sites it runs on.
- Helm adds a restyle as each page's document starts loading, through the same style sheet route extensions use for `insertCSS`, so most pages show the restyle from their first frame. The tint, font and width are a user style sheet, which wins over the site's own rules. Your CSS is an author style sheet added after the site's, so it wins a tie; add `!important` to beat a site rule that uses it.
- Sites without a restyle cost nothing. Helm checks the address when a page loads and sends nothing to pages that have no restyle.
- **Text size** changes the site's default text size, the same way [[font-size]] does for every site. Text a site sets in exact pixels doesn't change; use [[page-zoom]] for that.
- Grayscale and More contrast from [[page-filters]] still apply on a restyled site.
- A restyled page isn't kept in the back/forward cache, so going back to it loads it again.
- Restyles aren't in presets, and a preset never changes them.
