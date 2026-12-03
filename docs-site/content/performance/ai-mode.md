---
title: AI mode
kind: feature
synonyms: ai mode, ai mode button, how much memory does helm use, helm memory usage, local model, local models, local llm, local ai, run a model locally, ollama, lm studio, llama.cpp, llama cpp, mlx, free memory for ai, make room for a model, free up ram for a model, low memory mode, browser uses too much memory while running a model, helm slows down my model
origin: helm
status: shipped
menu: ⌘E > Turn on AI mode: free memory for local models
default: Off. Every launch starts with it off.
helm: Helm's own. While a model runs on your Mac, Helm keeps as little memory as it can without closing or reloading a tab.
pref: helium.helm.ai_mode | boolean | false | true while AI mode is on. Helm sets it back to false at every launch
related: ai-features, memory-saver, how-helm-stays-fast, command-bar, helm-mcp, use-less-memory, change-keyboard-shortcuts
order: 2
source: patches/helm/memory/ai-mode.patch
source: patches/helm/memory/fewer-saved-frames.patch
source: mcp/src/tools/data.ts
source: patches/helm/memory/ai-mode-button-pref.patch
source: bench/RESULTS.md
source: patches/helm/ui/track7-toolbar-editor.patch
source: patches/helm/look/council-colour.patch
source: patches/helm/media/apples-player-media-focus-footprint.patch
---

AI mode makes room for a model running on your Mac, in an app such as Ollama, LM Studio, llama.cpp or MLX. While it's on, Helm gives back as much memory as it can, and no tab is closed or reloaded. Turn it on before you load a model, and off when you're done.

## Steps

1. Click **AI mode** in the toolbar, just before **Extensions**. The button fills in while AI mode is on.
2. When you're done, click it again to turn AI mode off.

Or press <kbd>⌘E</kbd>, type `AI mode`, and choose **Turn on AI mode: free memory for local models**, or **Turn off AI mode**.

## See how much memory Helm uses

Point at the **AI mode** button. It says how much memory Helm uses, such as "AI mode is on. Helm uses 3.1 GB, 0.2 GB less than when it turned on." The count includes [[apples-player|Apple's player]] while it's open.

## What it changes

- Helm empties its caches and keeps them empty, in every process. That includes the page cache, fonts and graphics caches.
- Hidden tabs drop the saved picture Helm keeps of them, so switching to one draws it fresh.
- Helm stops keeping the <kbd>⌘E</kbd> and <kbd>⌘T</kbd> card loaded in the background.
- While Helm isn't the front app, it draws at 30 frames a second. It skips this while a tab plays sound or a video is in picture-in-picture.

Turning AI mode off puts every limit back. The caches fill up again as you browse.

## Good to know

- In Helm's first release test, with 30 tabs open and no model running, AI mode took Helm from 3,924 MB to 3,834 MB. Helium used 4,046 MB.
- Most of that memory is the open pages themselves, about 3.1 GB of it, and AI mode leaves them alone. To free more, close tabs, or set [[memory-saver]] to **Maximum** so tabs sleep after 30 minutes.
- **Back** and **Forward** stay instant. AI mode leaves the cache of recent pages alone.
- AI mode covers all of Helm, every window and profile. Turn it off from the profile you turned it on in.
- To hide the button, drag it off the toolbar in the toolbar editor. See [[toolbar-buttons]].
- With **AI features** off in **Settings** > **System**, the button goes, AI mode turns off and stays off, and <kbd>⌘E</kbd> no longer lists it. See [[ai-features]].
- **Keyboard & commands** > **Shortcuts** lists it too, with no key until you give it one. See [[change-keyboard-shortcuts]].
- An AI agent can turn it on and off with the `ai_mode` tool in Helm's MCP server: `on: true` just before loading the model, `on: false` when it's done. Leave `on` out to read it. See [[helm-mcp]].
