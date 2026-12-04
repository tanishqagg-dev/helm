---
title: Let a site use Helm's keys
synonyms: site keys, page gets keys first, let site use cmd e, google docs cmd e, center text cmd e, web app shortcuts, page shortcut conflict, site shortcut override, keys for this site, app uses the same shortcut, pass keys to page, figma shortcuts
origin: helm
status: shipped
path: helm://settings/keyboard/shortcuts
menu: View > Let This Site Use ⌘E
default: No sites, so Helm's own keys work before the page
helm: Chrome lets every page try its own keys first, except a few it keeps. Helm keeps its own keys too, and lets you give them back site by site.
pref: helium.helm.keys.page_first | list | [] | Sites that get keys before Helm, each {"site", "keys"}. A key is stored like "Meta+KeyE"; "single" means every single key and every two-step key that starts with one
related: change-keyboard-shortcuts, single-key-shortcuts, two-step-keys, command-bar, keyboard-shortcuts
order: 8
source: patches/helm/keyboard/single-keys-two-step-keys-and-site-keys.patch
source: chrome/browser/ui/views/helm/helm_keys.cc
source: chrome/browser/ui/cocoa/chrome_command_dispatcher_delegate.mm
source: chrome/browser/ui/views/frame/browser_native_widget_mac.mm
source: chrome/browser/resources/settings/system_page/browser_shortcuts_page.ts
---

Give a site some of Helm's keys before Helm uses them. For example, in Google Docs <kbd>⌘E</kbd> centres text, but Helm's <kbd>⌘E</kbd> opens the command bar first. Let docs.google.com use <kbd>⌘E</kbd>, and Docs gets it.

## Which keys work before the page

- Helm's own keys work before the page by default: <kbd>⌘E</kbd>, <kbd>⌘J</kbd>, <kbd>⇧⌘\</kbd>, <kbd>⌃1</kbd> to <kbd>⌃9</kbd> and the keys of chains, presets and web panels. **Keyboard Shortcuts** (<kbd>⌘/</kbd>) is the one exception, because many web apps use <kbd>⌘/</kbd>.
- Chrome's own keys go to the page first, as in Chrome, unless Chrome keeps them for itself: <kbd>⌘T</kbd>, <kbd>⌘W</kbd>, <kbd>⌘N</kbd>, <kbd>⌘⇧N</kbd>, <kbd>⌘⇧T</kbd>, <kbd>⌘Q</kbd>, the next and previous tab keys, <kbd>⌘⇧A</kbd>, <kbd>⌘⇧C</kbd> and the developer tools keys.

A site in the list gets the keys you name, Helm's and Chrome's kept keys included. If the page doesn't use the key, Helm still does.

## From the page

Choose **View** > **Let This Site Use ⌘E** in the menu bar. A tick shows the site has it. Choose it again to take the key back. The item names your command bar key, so if you changed it, it reads that key instead.

You can also press <kbd>⌘E</kbd>, type `let this site` and press <kbd>⏎</kbd>.

## In Settings

1. Press <kbd>⌘,</kbd>, click **Keyboard & commands**, then **Shortcuts**.
2. Under **Sites that get keys first**, click **Add site**.
3. Type the site, such as `docs.google.com`. A site includes its subdomains, so `google.com` covers docs.google.com too.
4. Click the box below and press each key the site gets first.
5. To let the site's own one-key shortcuts work, tick **Single keys too**.
6. Click **Save**.

Each site in the list has **Add** for more keys, an × on each key and **Remove**.

## Good to know

- With **Single keys**, none of your [[single-key-shortcuts]] or two-step keys that start with a single key work on that site, even when the page doesn't use the key.
- Only web pages can be listed. Helm's own pages, such as Settings, always use Helm's keys.
- Export and import in **Shortcuts** include this list. See [[shortcut-sets]].
