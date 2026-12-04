---
title: Command chains
kind: feature
synonyms: command chain, chains, macro, macros, several commands at once, one key many commands, sequence of commands, automate the browser, vivaldi command chains, run commands in order, open several sites at once, morning routine, workflow
origin: helm
status: shipped
path: helm://settings/keyboard
menu: Settings > Keyboard & commands > Command chains
default: No chains
helm: Like Vivaldi's command chains. Chrome and Helium have nothing like it.
pref: helium.helm.commands.chains | list | [] | Your chains in order, each {"name", "slot", "steps"}. A step is {"command": id}, {"delay": milliseconds} or {"url": address, "here": true for this tab}. slot (0 to 19) is the chain's command, so its keys stay with it when you reorder.
related: command-bar, change-keyboard-shortcuts, keyboard-shortcuts, presets
order: 4
source: patches/helm/command/command-chains.patch
source: patches/helm/settings/command-bar-and-chains-settings.patch
source: patches/helm/settings/commands-prefs.patch
source: chrome/browser/ui/browser_command_controller.cc
source: chrome/browser/resources/settings/appearance_page/helm_commands_card.ts
---

A command chain runs several commands one after another, from one key or one row in the command bar. For example, one chain can open your mail and calendar in new tabs, wait a second, then put the toolbar in the sidebar.

## Make a chain

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Keyboard & commands**.
2. Under **Command chains**, click **New chain**.
3. Type a name in **Name**.
4. Click **Add step**, then pick what the step does:
   - **Run a command**: any command from **Shortcuts**, such as **New tab**, **Toggle vertical tabs** or a preset.
   - **Wait**: a pause of 0.1 to 60 seconds before the next step.
   - **Open an address**: a web address, **in a new tab** or **in this tab**.
5. Add more steps the same way. Move a step with its up and down arrows, or remove it with ×.
6. Click **Done**.

Changes save as you make them.

## Run a chain

- Press <kbd>⌘E</kbd>, type part of the chain's name and press <kbd>⏎</kbd>. Chains are listed as **Chain:** and their name.
- Or give it keys: click **Give it keys in Shortcuts** in the chain's editor, find **Chain:** and its name, click **Add** and press the keys. See [[change-keyboard-shortcuts]].

## Change, reorder or delete

- **Edit** opens a chain's steps again. **Close** hides them.
- The up and down arrows move a chain in the list. Its keys stay with it.
- **Delete** asks first. Deleting a chain also removes its keys.

## Good to know

- A chain runs in the window you started it from. If that window closes, the rest of the chain stops.
- A step whose command isn't available in that window, such as a Spaces command with Spaces off, is skipped, and the chain goes on.
- A chain can't run another chain, so none can start itself over and over.
- You can have up to 20 chains, each with up to 50 steps.
- Chains can't be toolbar buttons yet.
