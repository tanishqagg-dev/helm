---
title: Open sites in a profile
kind: setting
synonyms: open site in work profile, profile routing, always open in profile, site profile rules, work and personal profiles, route links to a profile, container tabs
origin: helm
status: shipped
path: helm://settings/people
menu: Settings > Profiles > Open sites in a profile
default: No rules
pref: helm.profile_routes | list | [] | Rules as {host, profile}, where profile is the profile's folder name, such as "Profile 1" | local
related: profiles, customize-profile
order: 31
source: patches/helm/profiles/open-sites-in-a-profile.patch
---

Make a site always open in the same profile. For example, send `github.com` to your Work profile: wherever you click a GitHub link, it opens there.

## Steps

1. Press <kbd>⌘,</kbd> and click **Profiles**.
2. Under **Open sites in a profile**, type a site, such as `github.com`.
3. Pick the profile it should open in, and click **Add**.
4. To remove a rule, click its ✕.

## What happens

- Going to that site, or any of its subdomains, from a different profile opens it in the chosen profile instead.
- If a tab was opened just for that link, it closes, so you aren't left with an empty tab.
- Private windows, reloads, back and forward, submitted forms and moving around within the site are left alone.

## Good to know

- You need at least two profiles. With one, the section says "Add a second profile to use this." See [[profiles]].
- Rules apply to the whole browser, whichever profile you're in.
