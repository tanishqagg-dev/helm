---
title: AI features
kind: setting
synonyms: turn off ai, ai off, disable ai, no ai, remove ai, hide ai, ai kill switch, ai switch, turn off ai mode, hide the agent panel, block ai agents, stop ai apps, turn off webmcp, helm without ai
origin: helm
status: shipped
path: helm://settings/system
menu: Settings > System > AI features
default: On
helm: Helm has no AI of its own. This one switch turns off every part of Helm that works with yours.
pref: helium.helm.ai.enabled | boolean | true | false turns off AI mode, the agent panel, agent tab states, AI apps controlling Helm and WebMCP for new pages
pref: helm.ai.off | boolean | false | true while any open profile has AI features off. The server AI apps connect through stays off while it is, into the next launch | local
related: let-ai-agents-control-helm, agent-panel, ai-mode, webmcp, helm-mcp, command-bar
order: 5
source: patches/helm/ai/ai-features-switch.patch
source: patches/helm/ai/everyday-profile-debugging-needs-consent.patch
source: chrome/browser/resources/settings/system_page/system_page.html.ts
---

One switch for every part of Helm that works with AI. With it off, Helm shows nothing to do with AI, and no AI app can connect to it.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **System** in the sidebar.
2. Turn **AI features** off or on. Its line says what Off means.

## What Off turns off

- **AI mode.** The toolbar button goes, AI mode turns off and stays off, and <kbd>⌘E</kbd> no longer lists it. An agent's `ai_mode` tool can't turn it on either. See [[ai-mode]].
- **The agent panel.** The panel closes, and <kbd>⌘J</kbd> and its <kbd>⌘E</kbd> row go. See [[agent-panel]].
- **Agent tab states.** No tab shows an agent working or needing you, and turning the switch off clears the ones showing.
- **AI apps controlling Helm.** **Let AI agents control Helm** is hidden and no app can connect, not even one you always allowed. Helm MCP's `--use-my-profile` can't start your everyday profile with agent access either. See [[let-ai-agents-control-helm]].
- **WebMCP.** New pages can't offer tools to AI agents. Pages already open keep theirs until you reload or close them. See [[webmcp]].

## Good to know

- **Let AI agents control Helm** keeps its value. Turn **AI features** back on and it's as you left it.
- Off doesn't change your AI apps' own settings. If setup connected Claude Code or Codex to Helm MCP, **System** lists them under the switch with **Disconnect AI apps too**, which removes exactly what setup wrote. See [[connect-your-ai]].
- With several profiles open, no AI app can connect while any of them has **AI features** off.
