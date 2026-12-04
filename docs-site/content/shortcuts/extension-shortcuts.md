---
title: Extension shortcuts
synonyms: extension keyboard shortcuts, extension hotkeys, shortcut for an extension, open extension with keyboard, chrome://extensions/shortcuts, configure commands, global shortcut, activate extension, extension keybinding
origin: chromium
status: shipped
path: helm://extensions/shortcuts
menu: Window > Extensions > Keyboard shortcuts
default: Each extension's suggested keys, if Helm and other extensions don't already use them
helm: Helm's own ⌘E and ⌘J aren't listed here. Change them in Settings > Keyboard & commands > Shortcuts.
pref: extensions.commands | dictionary | {} | Maps each shortcut you or an extension set to the extension and command it runs
related: keyboard-shortcuts, change-keyboard-shortcuts, manage-extensions, show-keyboard-shortcuts
order: 3
source: chrome/browser/resources/extensions/keyboard_shortcuts.html.ts
source: chrome/browser/resources/extensions/keyboard_shortcuts.ts:80
source: ui/webui/resources/cr_components/cr_shortcut_input/cr_shortcut_input.ts:195
source: ui/webui/resources/cr_components/cr_shortcut_input/cr_shortcut_util.ts
source: chrome/browser/ui/webui/extensions/extensions_ui.cc:385
source: chrome/browser/extensions/commands/command_service.cc:540
source: chrome/browser/extensions/commands/command_service.cc:312
source: chrome/browser/ui/cocoa/chrome_command_dispatcher_delegate.mm
source: extensions/browser/ui_util.cc:32
source: patches/helm/keyboard/shortcuts-page-conflicts-and-extensions.patch
---

Set the keys that run an extension's commands, such as opening its toolbar pop-up. Each extension that offers commands gets a card on helm://extensions/shortcuts.

## Steps

1. Choose **Window** > **Extensions** in the menu bar, or go to helm://extensions.
2. Click **Keyboard shortcuts** in the sidebar.
3. Find the extension's card. Each of its commands has its own field, showing **Not set** if it has no shortcut.
4. Click **Edit** (the pencil) in the field.
5. Press the keys. Helm saves them as soon as you press a combination it accepts.
6. To use the shortcut while you're in other apps too, change **Scope** from **In Helm** to **Global**.

To take a shortcut away, click **Clear** (the ×) in its field. To stop recording without a change, press <kbd>esc</kbd>.

## Or next to Helm's own shortcuts

**Settings** > **Keyboard & commands** > **Shortcuts** has an **Extensions** section with every extension command. Click **Add** or **Change** to record keys, or the × to remove them. Both pages show the same keys, so a change on one shows on the other.

That page also checks Helm's keys. If you press keys a Helm command or another extension uses, it says which, and **Move it here** takes them from it. See [[change-keyboard-shortcuts]].

## Which keys work

On the Mac, a shortcut needs:

- At least one of <kbd>⌘</kbd>, <kbd>⌃</kbd> or <kbd>⌥</kbd>. <kbd>⇧</kbd> can join them but doesn't count on its own. Otherwise you see **Include Ctrl, Alt, or ⌘**.
- No <kbd>⌥</kbd> together with <kbd>⌘</kbd> or <kbd>⌃</kbd>. Otherwise you see **Invalid combination**.
- A last key that's a letter, a number, an arrow, Space, comma, period, Home, End, Page Up, Page Down, Insert or forward delete (<kbd>⌦</kbd>). Otherwise you see **Type a letter**.

The media keys (play or pause, next track, previous track and stop) are the exception: they work only with no modifier at all.

## Good to know

- Helm's <kbd>⌘E</kbd> command bar and <kbd>⌘J</kbd> agent panel don't appear on this page. Both are browser commands: change their keys in **Settings** > **Keyboard & commands** > **Shortcuts**. See [[change-keyboard-shortcuts]].
- Avoid <kbd>⌘E</kbd> and <kbd>⌘J</kbd> on this page. It doesn't know Helm uses them and won't warn you, and an extension shortcut is checked before Helm's own, so it can stop the command bar or agent panel from opening. Settings > Keyboard & commands > Shortcuts does warn you.
- The same goes for any Helm shortcut: if an extension shortcut uses the same keys, the extension wins.
- If another extension already has the keys you press, they move to the command you're editing.
- When you install an extension, Helm gives it the keys it suggests only if they're free. A suggested global shortcut is only given automatically if it's <kbd>⌘⇧</kbd> plus a number.
- **Scope** is greyed out for the command that opens an extension's toolbar pop-up, and for any command with no shortcut yet.
- To change Helm's own shortcuts, see [[change-keyboard-shortcuts]]. To see every key you have, press <kbd>⌘/</kbd>: see [[show-keyboard-shortcuts]].
