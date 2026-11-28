---
title: Connect your AI
kind: feature
synonyms: hitch, connect claude, connect claude code, connect codex, connect t3 code, use my ai subscription, link ai, mcp, ai setup, agent setup
origin: helm
status: shipped
menu: Setup > Connect your AI
default: None connected
pref: helium.helm.ai.client | string | "none" | "none", "claude", "codex" or "t3code": the agent you picked in setup. Nothing reads it yet.
related: helm-mcp, agent-panel, for-ai-agents
order: 2
source: onboarding/CONTRACT.md
source: mcp/README.md
source: patches/helm/core/helm-prefs-and-sidebar-default.patch
---

Helm doesn't come with its own AI. You connect the agent you already use, such as Claude Code, Codex or T3 Code, and it works in Helm for you.

## Today: Helm's MCP server

Add Helm's MCP server to your agent and ask it to do things in Helm. It opens tabs, reads and fills pages, signs in without seeing your passwords, and changes Helm's settings. Setup takes a few commands in Terminal. See [[helm-mcp]].

To let it use your everyday Helm, with your own tabs and sign-ins, turn on [[let-ai-agents-control-helm]].

## Coming soon: Hitch

- In setup, **Connect your AI** lets you pick your agent with one tap and no terminal. Helm saves the pick as `helium.helm.ai.client`, but nothing reads it yet.
- Hitch connects that agent for you, and the [[agent-panel]] (<kbd>⌘J</kbd>) lets you give it tasks from inside Helm. Until Hitch ships, the panel shows "Connect Claude Code, Codex or T3 Code with Hitch".
