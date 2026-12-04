---
title: Sites that open in a Space
kind: setting
synonyms: space rules, air traffic control, arc air traffic control, workspace rules, vivaldi workspace rules, open link in space, route links to a space, always open in space, site space rules, send site to space, links from other apps
origin: helm
status: shipped
menu: Sidebar > Space name > Sites that open here…
default: No sites
pref: helium.helm.spaces.sites | dictionary | {} | Each Space's sites by its Space ID, such as {"arc:…": ["github.com", "google.com/maps"]}
pref: helium.helm.spaces.ids | dictionary | {} | Each Space's ID by its tab group, kept across restarts and crashes
related: spaces, open-sites-in-a-profile
order: 7
source: patches/helm/tabs/space-rules-icons-and-ids.patch
source: patches/helm/tabs/space-prefs.patch
---

Choose sites that always open in one Space, like Arc's Air Traffic Control. Put `github.com` in Work, and a GitHub link you click in Personal, or in Mail or Slack, opens in Work and takes you there.

## Steps

1. Go to the Space the sites should open in.
2. Click the Space's name at the top of the sidebar, then **Sites that open here…**. It's also in the Space editor (right-click the name or the Space's dot).
3. Type one site per line, such as `github.com` or `google.com/maps`. The dialog checks each line as you type and lists any it won't save, and why, such as a line with a space in it or a whole domain ending like `com`. It also says when a line saves in a tidier form (`https://www.github.com/` saves as `github.com`) and when a site will move here from another Space.
4. Click **Save**. Lines that aren't sites are left out.

The dialog stays open if you switch to a page or another app to copy a site. **Cancel** or <kbd>Esc</kbd> closes it without saving.

To stop a site opening there, delete its line and click **Save**.

## What a site covers

- A site such as `github.com` covers its subdomains too, like `gist.github.com`. `https://` and `www.` are left off.
- A site with a path, such as `google.com/maps`, covers that page and the pages under it, but not the rest of `google.com`.
- When two Spaces' sites both match, the more exact one wins: `docs.google.com` beats `google.com`.
- A site opens in one Space only. Adding it to a Space takes it out of any other.

## What moves and what doesn't

- A link you click, or an address you type, opens in the site's Space when you're in another Space. The page you were on stays where it was, and the link opens in a new tab in that Space.
- A link from another app opens in the site's Space.
- A new tab opened for the link, or a new tab page you typed it into, moves to that Space instead of staying behind empty.
- A link opened in a background tab (<kbd>⌘</kbd>-click) moves to the Space without taking you there.
- Pages in the site's own Space never move. Neither does moving around inside the site, so a GitHub tab you keep in Personal stays there while you browse GitHub.
- Reloads, back and forward, submitted forms, pop-ups and a page redirecting itself are left alone.

## Good to know

- Sites only move between Spaces while [[spaces|Spaces]] is on, and only to a Space that's open in a window.
- [[open-sites-in-a-profile]] goes first: a site set to open in another profile goes to that profile.
- Each Space keeps its sites, icon and pinned pages after you quit, and after a crash when you choose **Restore** in **Restore pages?**.
