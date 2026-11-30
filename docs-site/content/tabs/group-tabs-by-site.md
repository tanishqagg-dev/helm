---
title: Group tabs by site
kind: feature
synonyms: group tabs by site, organise tabs, organize tabs, tidy tabs, sort tabs by website, auto group, tab cleanup, folders by site
origin: helm
status: shipped
menu: ⌘E > Group tabs by site
default: Available in the command bar
related: tab-groups, command-bar, spaces, clear-todays-tabs
order: 14
source: patches/helm/command/sources-and-group-by-site.patch
source: webui/pages/command.js
---

Tidy a long list of tabs in one step: Helm puts loose tabs into one folder per site, named after the site.

## Steps

1. Press <kbd>⌘E</kbd> and type `group`.
2. The **Group tabs by site** row previews the folders it would make, such as "github.com (3) · wikipedia.org (2)". Press <kbd>⏎</kbd>.
3. Changed your mind? Within 30 seconds, press <kbd>⌘E</kbd> and pick **Undo grouping by site**. Your tabs go back in their old order, with no folders.

## Good to know

- Only sites with two or more tabs get a folder.
- Pinned tabs, and tabs already in a folder, stay where they are.
- Subdomains count as one site, so `docs.google.com` and `mail.google.com` go into **google.com** together.
- It isn't offered while [[spaces]] is on, because folders are spaces then.
