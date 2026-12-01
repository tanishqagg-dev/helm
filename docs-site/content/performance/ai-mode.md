---
title: AI mode
kind: feature
synonyms: ai mode, local model, local models, local llm, local ai, run a model locally, ollama, lm studio, llama.cpp, llama cpp, mlx, free memory for ai, make room for a model, free up ram for a model, low memory mode, browser uses too much memory while running a model, helm slows down my model
origin: helm
status: shipped
menu: ⌘E > Turn on AI mode: free memory for local models
default: Off. Every launch starts with it off.
helm: Helm's own. While a model runs on your Mac, Helm keeps as little memory as it can without closing or reloading a tab.
pref: helium.helm.ai_mode | boolean | false | true while AI mode is on. Helm sets it back to false at every launch
related: memory-saver, how-helm-stays-fast, command-bar, helm-mcp, use-less-memory, change-keyboard-shortcuts
order: 2
source: patches/helm/memory/ai-mode.patch
source: patches/helm/memory/fewer-saved-frames.patch
source: mcp/src/tools/data.ts
source: patches/helm/memory/ai-mode-button-pref.patch
---

AI mode makes room for a model running on your Mac, in an app such as Ollama, LM Studio, llama.cpp or MLX. While it's on, Helm gives back as much memory as it can, and no tab is closed or reloaded. Turn it on before you load a model, and off when you're done.

## Steps

1. Press <kbd>⌘E</kbd> to open the command bar.
2. Type `AI mode`, then choose **Turn on AI mode: free memory for local models**.
3. When you're done, open the command bar again and choose **Turn off AI mode**.

## What it changes

- Helm empties its caches and keeps them empty, in every process. That includes the page cache, fonts and graphics caches.
- Hidden tabs drop the saved picture Helm keeps of them, so switching to one draws it fresh.
- Helm stops keeping the <kbd>⌘E</kbd> and <kbd>⌘T</kbd> card loaded in the background.
- While Helm isn't the front app, it draws at 30 frames a second. It skips this while a tab plays sound or a video is in picture-in-picture.

Turning AI mode off puts every limit back. The caches fill up again as you browse.

## Good to know

- On a development build with six sites open, AI mode took Helm from 1,403 MB to 1,285 MB.
- **Back** and **Forward** stay instant. AI mode leaves the cache of recent pages alone.
- AI mode covers all of Helm, every window and profile. Turn it off from the profile you turned it on in.
- It doesn't put tabs to sleep. For that, set [[memory-saver]] to **Maximum**, which sleeps tabs after 30 minutes.
- A toolbar button for AI mode is planned. The toolbar editor already lists **AI mode**. See [[toolbar-buttons]].
- **Keyboard & commands** > **Shortcuts** lists it too, with no key until you give it one. See [[change-keyboard-shortcuts]].
- An AI agent can turn it on and off with the `ai_mode` tool in Helm's MCP server: `on: true` just before loading the model, `on: false` when it's done. Leave `on` out to read it. See [[helm-mcp]].
