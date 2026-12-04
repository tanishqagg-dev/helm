---
title: Mouse gestures
kind: feature
synonyms: mouse gestures, gestures, right drag, right-click drag, draw with the mouse, mouse strokes, flick to go back, rocker gestures, rocker, hold right click left, hold left click right, vivaldi gestures, opera gestures, alt drag, option drag, gesture trail, context menu on mouse up
origin: helm
status: shipped
path: helm://settings/keyboard
menu: Settings > Keyboard & commands > Mouse & trackpad
default: Off
helm: Like Vivaldi's mouse and rocker gestures. Chrome and Helium have neither.
pref: helium.helm.input.gestures.enabled | boolean | false | Mouse gestures on or off.
pref: helium.helm.input.gestures.button | string | right | What you draw with: "right" (the right button) or "alt_left" (⌥ and the left button).
pref: helium.helm.input.gestures.min_stroke | integer | 30 | How far, in points, you move before a stroke counts. Settings offers 20, 30 and 50; Helm reads 10 to 200.
pref: helium.helm.input.gestures.trail | boolean | true | Show a line where you draw and the name of the command it will run.
pref: helium.helm.input.gestures.map | dictionary | {"L": 33000, "R": 33001, "DR": 34015, "UD": 33002, "DU": 34027, "U": 34014, "LU": 34028} | Each shape and its command id. A shape is its strokes in order: U, D, L and R, such as "DR" for down, then right.
pref: helium.helm.input.rocker.enabled | boolean | false | Rocker gestures on or off.
pref: helium.helm.input.rocker.hold_right | integer | 33001 | The command for holding right and clicking left. 33001 is Forward.
pref: helium.helm.input.rocker.hold_left | integer | 33000 | The command for holding left and clicking right. 33000 is Back.
related: trackpad-and-mouse, command-chains, change-keyboard-shortcuts, keyboard-shortcuts
order: 5
source: chrome/browser/renderer_host/helm_mouse_input_mac.mm
source: chrome/browser/renderer_host/chrome_render_widget_host_view_mac_delegate.mm
source: chrome/browser/resources/settings/appearance_page/helm_gestures_card.ts
source: patches/helm/input/mouse-gestures.patch
source: patches/helm/input/input-prefs.patch
source: patches/helm/input/mouse-and-trackpad-settings.patch
---

Hold the right mouse button, draw a short shape over the page and let go. Helm runs the command that shape is set to, such as Back for a line to the left. Mouse gestures are off until you turn them on.

## Turn them on

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands**.
2. Under **Mouse & trackpad**, turn on **Mouse gestures**.

## Draw a gesture

Hold the right button over a page, move the mouse in one or more straight strokes, then let go. Each stroke is up, down, left or right. A line shows where you draw, and a label in the middle of the page names the command it will run, such as "↓ →   Close tab". **No command** means that shape isn't set to anything, and letting go does nothing.

Press <kbd>Esc</kbd> before you let go to drop the gesture.

These shapes are set to start with:

| Shape | Command |
|---|---|
| Left | Back |
| Right | Forward |
| Up | New tab |
| Down, then right | Close tab |
| Up, then down | Reload |
| Down, then up | Duplicate tab |
| Left, then up | Reopen closed tab |

## The right-click menu

On a Mac the right-click menu usually opens as soon as you press the button. While gestures are on, Helm waits until you let go: if the mouse didn't move further than one stroke, the menu opens then. So a right-click still gives you the menu, just on the way up.

## Change your gestures

Under **Mouse & trackpad**, with **Mouse gestures** on:

- **Draw with**: **Right button**, or **⌥ and left button**. With ⌥ and the left button, the right-click menu opens at once as usual, and an ⌥-click without moving still does what it did.
- **Stroke length**: how far you move before a stroke counts: **Short**, **Medium** or **Long**. Anything shorter is a click.
- **Show the trail**: the line and the label. Turn it off to draw without them.
- **Gestures** lists each shape with a drawing of it and its command. Pick another command from its menu, or click × to remove it. **Reset gestures** puts back the shapes above.
- **Add a gesture**: click the arrows in the order you draw them (up to four strokes), pick a command, then click **Add**. If that shape already runs something, Settings says so, and **Add** replaces it.

The menus list every command in **Shortcuts**, so a gesture can run a [[command-chains|command chain]] or a preset too.

## Rocker gestures

Turn on **Rocker gestures** to use both buttons together:

- Hold the right button and click the left: **Forward**.
- Hold the left button and click the right: **Back**.

Change either from its menu, to any command, chain or preset. While rocker gestures are on, the right-click menu also opens when you let go, for the same reason as above.

## Good to know

- Gestures work over web pages in tabs, including Settings. They don't work over the sidebar, the toolbar or the side panel.
- A page that has locked the pointer, such as a game, gets the right button to itself.
- With gestures on, pages can't use a right-button drag themselves, for example to rotate a map. Draw with **⌥ and left button**, or turn gestures off, if a site needs it.
- A command that can't run in that window, such as a Spaces command with Spaces off, does nothing.
