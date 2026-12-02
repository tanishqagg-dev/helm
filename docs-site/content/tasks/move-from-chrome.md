---
title: Move from Chrome to Helm
kind: task
synonyms: switch from chrome, import from chrome, bring my bookmarks, bring my passwords, migrate, move from safari, move from arc, transfer data, coming from chrome
origin: chromium
status: shipped
menu: Helm > Import Bookmarks and Settings…
related: import-data, default-browser, install-extensions, passwords, keyboard-shortcuts
order: 4
source: chrome/browser/ui/cocoa/main_menu_builder.mm
---

Bring your bookmarks and history over from Chrome or another browser, then make Helm your default. Passwords don't come across: Helm can't save passwords yet.

On Helm's first run, setup's **Bring your cargo** step does most of this, including your sign-ins. See [[setup]]. Later, or to do it by hand:

## Steps

1. Quit Chrome, so its data isn't locked.
2. In Helm, choose **Helm** > **Import Bookmarks and Settings…** in the menu bar.
3. Pick the browser and profile to import from, choose what to bring, and click **Import**. See [[import-data]].
4. Reinstall your extensions from the Chrome Web Store. The button there says **Add to Helm**. See [[install-extensions]].
5. Make Helm your default browser. See [[default-browser]].
6. If you'd like Helm to work like Chrome (tabs on top, Chrome's shortcuts, a new tab page on <kbd>⌘T</kbd>), click the **Chrome** card under **Settings** > **Look** > **Work like…**. See [[presets]].

## Good to know

- Keep using your password manager app or extension for now. See [[passwords]].
- Helm already blocks ads with uBlock Origin, so you can skip reinstalling an ad blocker.
- Most Chrome shortcuts work the same in Helm. Helm adds <kbd>⌘E</kbd> and <kbd>⌘J</kbd>, and Helium changes a few, such as <kbd>⌘S</kbd>, which collapses the tab sidebar instead of saving the page. See [[keyboard-shortcuts]].
