---
title: Connect your AI
kind: feature
synonyms: hitch, connect claude, connect claude code, connect codex, connect t3 code, use my ai subscription, link ai, mcp, mcp server, ai setup, agent setup
origin: helm
status: coming-soon
menu: Setup > Connect your AI
default: None connected
pref: helium.helm.ai.client | string | "none" | "none", "claude", "codex" or "t3code": the agent you picked in setup
related: agent-panel, for-ai-agents, command-bar
order: 3
source: onboarding/CONTRACT.md
source: patches/helm/core/helm-prefs-and-sidebar-default.patch
source: extension/helm-core/README.md
---

Helm doesn't come with its own AI. You connect the agent you already pay for (Claude Code, Codex or T3 Code) through Hitch, Helm's companion app, and that agent works in Helm for you.

## What's planned

- In setup, **Connect your AI** lets you pick your agent with one tap and no terminal steps. Helm saves the pick as `helium.helm.ai.client`.
- Hitch reads that pref and connects the agent itself.
- Once connected, the [[agent-panel]] (<kbd>⌘J</kbd>) sends it tasks for the tab you're in.
- Helm's MCP server lets agents control pages and change settings by pref name. See [[for-ai-agents]].

## What works today

Setup saves your pick. Hitch isn't released yet, so the agent panel shows "Connect Claude Code, Codex or T3 Code with Hitch".
